from datetime import datetime, timezone
import json
import logging
from pathlib import Path
from typing import Annotated

from fastapi import APIRouter, Depends, File, Form, HTTPException, Request, Response, UploadFile, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, record_audit
from app.core.config import settings
from app.db.session import get_db
from app.models import (
    ExtractedField,
    Image,
    Inspection,
    OcrResult,
    ProductCategory,
    Report,
    Review,
    RuleVersion,
    User,
)
from app.schemas.inspection import (
    CategoryOut,
    EvaluateRequest,
    EvidenceOut,
    ExtractedFieldOut,
    FindingOut,
    ImageOut,
    InspectionDetailOut,
    InspectionFieldsOut,
    InspectionResultsOut,
    InspectionSummaryOut,
    ManualInspectionRequest,
    OcrResultOut,
    OcrRunRequest,
    PatchFieldsRequest,
    ReportOut,
    ReviewOut,
    ReviewRequest,
)
from app.services.field_extractor import (
    extract_fields_from_tokens,
    normalize_date,
    normalize_mrp,
    normalize_net_quantity,
)
from app.services.image_preprocess import preprocess_image
from app.services.image_quality import assess_image_quality
from app.services.ocr_pipeline import OcrToken, run_cascade_ocr
from app.services.pipeline_orchestrator import run_evaluation_pipeline
from app.services.storage import get_storage

router = APIRouter(prefix="/inspections", tags=["inspections"])
logger = logging.getLogger(__name__)

ALLOWED_MIME_TYPES = {"image/jpeg", "image/png", "image/webp"}


def _to_image_out(img: Image) -> ImageOut:
    return ImageOut(
        id=img.id,
        frame_index=img.frame_index,
        mime_type=img.mime_type,
        file_size=img.file_size,
        width=img.width,
        height=img.height,
        quality_status=img.quality_status,
        quality_metrics=img.quality_metrics,
        has_preprocessed=bool(img.preprocessed_key),
    )


def _summary_metrics(insp: Inspection) -> dict[str, object]:
    sorted_imgs = sorted(insp.images, key=lambda x: x.frame_index)
    first_image_id = sorted_imgs[0].id if sorted_imgs else None
    pass_count = sum(1 for f in insp.findings if f.status == "PASS")
    fail_count = sum(1 for f in insp.findings if f.status == "FAIL")
    total_f = len(insp.findings)
    score_pct = round((pass_count / total_f) * 100) if total_f > 0 else None
    ev_map = {e.field_name: e.resolved_value for e in insp.evidences if e.resolved_value}
    return {
        "first_image_id": first_image_id,
        "pass_count": pass_count,
        "fail_count": fail_count,
        "score_pct": score_pct,
        "product_name": insp.product_name or ev_map.get("generic_name"),
        "barcode": insp.barcode or ev_map.get("barcode"),
    }


def _to_detail_out(insp: Inspection) -> InspectionDetailOut:
    m = _summary_metrics(insp)
    return InspectionDetailOut(
        id=insp.id,
        officer_id=insp.officer_id,
        status=insp.status,
        decision_reason=insp.decision_reason,
        category_id=insp.category_id,
        pdp_area_cm2=insp.pdp_area_cm2,
        source=insp.source,
        product_name=m["product_name"],  # type: ignore[arg-type]
        barcode=m["barcode"],  # type: ignore[arg-type]
        location=insp.location,
        first_image_id=m["first_image_id"],  # type: ignore[arg-type]
        pass_count=m["pass_count"],  # type: ignore[arg-type]
        fail_count=m["fail_count"],  # type: ignore[arg-type]
        score_pct=m["score_pct"],  # type: ignore[arg-type]
        created_at=insp.created_at,
        updated_at=insp.updated_at,
        image_count=len(insp.images),
        images=[_to_image_out(i) for i in sorted(insp.images, key=lambda x: x.frame_index)],
    )


def _check_ownership(insp: Inspection, user: User) -> None:
    if user.role.name in ("ADMIN", "AUDITOR"):
        return
    if insp.officer_id != user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have access to this inspection.",
        )


def _require_inspector(user: User) -> None:
    if user.role.name not in ("ADMIN", "OFFICER", "AUDITOR"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Role '{user.role.name}' is not authorized to perform inspections.",
        )


@router.post("", response_model=InspectionDetailOut, status_code=status.HTTP_201_CREATED)
async def create_inspection(
    request: Request,
    files: Annotated[list[UploadFile], File(...)],
    idempotency_key: Annotated[str | None, Form()] = None,
    pdp_area_cm2: Annotated[float | None, Form()] = None,
    enforce_batch_min: Annotated[bool, Form()] = True,
    product_name: Annotated[str | None, Form()] = None,
    barcode: Annotated[str | None, Form()] = None,
    location: Annotated[str | None, Form()] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_inspector(current_user)
    if not files:
        raise HTTPException(status_code=400, detail="At least one image must be uploaded.")
    if len(files) > settings.MAX_UPLOAD_IMAGES:
        raise HTTPException(
            status_code=400,
            detail=f"Maximum {settings.MAX_UPLOAD_IMAGES} images allowed per inspection.",
        )

    if idempotency_key:
        existing = db.query(Inspection).filter(Inspection.idempotency_key == idempotency_key).first()
        if existing:
            _check_ownership(existing, current_user)
            return _to_detail_out(existing)

    raw_payloads: list[tuple[int, str, str, bytes]] = []
    for idx, upload in enumerate(files, start=1):
        mime = (upload.content_type or "").lower()
        if mime not in ALLOWED_MIME_TYPES:
            raise HTTPException(
                status_code=400,
                detail=f"Unsupported MIME type '{mime}' on file #{idx}. Allowed: {sorted(ALLOWED_MIME_TYPES)}",
            )
        data = await upload.read()
        if not data:
            raise HTTPException(status_code=400, detail=f"Uploaded file #{idx} is empty.")
        if len(data) > settings.MAX_IMAGE_SIZE_BYTES:
            raise HTTPException(
                status_code=413,
                detail=f"File #{idx} exceeds max size of {settings.MAX_IMAGE_SIZE_BYTES} bytes.",
            )
        ext = Path(upload.filename or "frame.jpg").suffix or ".jpg"
        raw_payloads.append((idx, mime, ext, data))

    inspection = Inspection(
        officer_id=current_user.id,
        idempotency_key=idempotency_key,
        status="PROCESSING",
        pdp_area_cm2=pdp_area_cm2,
        source="SCAN",
        product_name=product_name,
        barcode=barcode,
        location=location,
    )
    db.add(inspection)
    db.flush()

    storage = get_storage()
    passing_count = 0

    for idx, mime, ext, data in raw_payloads:
        raw_key = f"inspections/{inspection.id}/raw/frame_{idx}{ext}"
        storage.put_bytes(raw_key, data, mime)

        qa = assess_image_quality(data)
        quality_status = qa.status
        metrics = qa.to_dict()
        preprocessed_key: str | None = None

        logger.info(
            "Stage 1 QA inspection=%s frame=%d status=%s blur_score=%.2f failed_metric=%s warnings=%s",
            inspection.id,
            idx,
            qa.status,
            qa.blur_score,
            qa.failed_metric,
            metrics.get("warnings"),
        )

        if qa.passed:
            prep = preprocess_image(data)
            metrics["preprocess"] = {
                "success": prep.success,
                "deskew_angle_deg": prep.deskew_angle_deg,
                "upscaled": prep.upscaled,
                "reason": prep.reason,
            }
            if prep.success and prep.image_bytes is not None:
                preprocessed_key = f"inspections/{inspection.id}/preprocessed/frame_{idx}.png"
                storage.put_bytes(preprocessed_key, prep.image_bytes, "image/png")
                passing_count += 1
            else:
                quality_status = "PREPROCESSING_FAILED"

        db.add(
            Image(
                inspection_id=inspection.id,
                frame_index=idx,
                object_key=raw_key,
                preprocessed_key=preprocessed_key,
                mime_type=mime,
                file_size=len(data),
                width=qa.width,
                height=qa.height,
                quality_status=quality_status,
                quality_metrics=metrics,
            )
        )

    # Partial Batch Grace Protocol: 6 of 8 (or all if <6 uploaded when enforce_batch_min=False)
    required_passing = settings.MIN_PASSING_FRAMES if (enforce_batch_min and len(raw_payloads) >= 6) else 1
    if passing_count < required_passing:
        inspection.status = "REVIEW_REQUIRED"
        inspection.decision_reason = "INSUFFICIENT_IMAGE_COVERAGE"
    else:
        inspection.status = "PREPROCESSED"
        inspection.decision_reason = None

    record_audit(
        db,
        actor_id=current_user.id,
        action="INSPECTION_CREATED",
        resource_type="INSPECTION",
        resource_id=inspection.id,
        details={
            "total_frames": len(raw_payloads),
            "passing_frames": passing_count,
            "status": inspection.status,
        },
        request=request,
    )
    db.commit()
    db.refresh(inspection)
    return _to_detail_out(inspection)


@router.post("/manual", response_model=InspectionResultsOut, status_code=status.HTTP_201_CREATED)
def create_manual_inspection(
    payload: ManualInspectionRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_inspector(current_user)
    declared = [
        payload.barcode,
        payload.product_name,
        payload.mrp,
        payload.net_quantity,
        payload.manufacture_date,
        payload.expiry_date,
        payload.manufacturer,
        payload.consumer_care,
        payload.country_of_origin,
    ]
    if sum(1 for v in declared if v and v.strip()) < 2:
        raise HTTPException(status_code=400, detail="At least two label fields must be provided for manual entry.")

    if payload.category_id:
        cat = db.query(ProductCategory).filter(ProductCategory.id == payload.category_id).first()
        if not cat:
            raise HTTPException(status_code=400, detail=f"Unknown product category '{payload.category_id}'.")

    inspection = Inspection(
        officer_id=current_user.id,
        status="OCR_COMPLETED",
        pdp_area_cm2=payload.pdp_area_cm2,
        source="MANUAL",
        product_name=payload.product_name.strip() if payload.product_name else None,
        barcode=payload.barcode.strip() if payload.barcode else None,
        location=payload.location.strip() if payload.location else None,
        category_id=payload.category_id,
    )
    db.add(inspection)
    db.flush()

    synthetic_lines: list[str] = []
    if payload.product_name and payload.product_name.strip():
        synthetic_lines.append(f"Generic Name: {payload.product_name.strip()}")
    if payload.mrp and payload.mrp.strip():
        synthetic_lines.append(f"MRP Rs. {payload.mrp.strip()}")
    if payload.net_quantity and payload.net_quantity.strip():
        synthetic_lines.append(f"NET QTY: {payload.net_quantity.strip()}")
    if payload.manufacture_date and payload.manufacture_date.strip():
        synthetic_lines.append(f"MFG DATE: {payload.manufacture_date.strip()}")
    if payload.expiry_date and payload.expiry_date.strip():
        synthetic_lines.append(f"EXP DATE: {payload.expiry_date.strip()}")
    if payload.manufacturer and payload.manufacturer.strip():
        synthetic_lines.append(f"Mfd by: {payload.manufacturer.strip()}")
    if payload.consumer_care and payload.consumer_care.strip():
        synthetic_lines.append(f"Consumer Care: {payload.consumer_care.strip()}")

    tokens = [
        OcrToken(text=line, bbox=[50, 50 + idx * 50, 450, 90 + idx * 50], confidence=1.0)
        for idx, line in enumerate(synthetic_lines)
    ]
    extracted = extract_fields_from_tokens(tokens, 1200, 900) if tokens else []

    for cand in extracted:
        db.add(
            ExtractedField(
                inspection_id=inspection.id,
                image_id=None,
                field_name=cand.field_name,
                raw_value=cand.raw_value,
                canonical_value=cand.canonical_value,
                unit=cand.unit,
                si_base_value=cand.si_base_value,
                si_base_unit=cand.si_base_unit,
                confidence=cand.confidence,
                bbox_norm=cand.bbox_norm,
                surface_layer=cand.surface_layer,
                status=cand.violation_flag or cand.status,
            )
        )

    if payload.barcode and payload.barcode.strip():
        bc = payload.barcode.strip()
        if not any(c.field_name == "barcode" for c in extracted):
            db.add(
                ExtractedField(
                    inspection_id=inspection.id,
                    image_id=None,
                    field_name="barcode",
                    raw_value=bc,
                    canonical_value=bc,
                    confidence=1.0,
                    surface_layer="PRIMARY",
                    status="EXTRACTED",
                )
            )

    if payload.country_of_origin and payload.country_of_origin.strip():
        coo = payload.country_of_origin.strip()
        db.add(
            ExtractedField(
                inspection_id=inspection.id,
                image_id=None,
                field_name="country_of_origin",
                raw_value=coo,
                canonical_value=coo,
                confidence=1.0,
                surface_layer="PRIMARY",
                status="EXTRACTED",
            )
        )

    record_audit(
        db,
        actor_id=current_user.id,
        action="INSPECTION_CREATED",
        resource_type="INSPECTION",
        resource_id=inspection.id,
        details={"source": "MANUAL", "barcode": inspection.barcode, "product_name": inspection.product_name},
        request=request,
    )
    db.flush()

    updated = run_evaluation_pipeline(
        db,
        inspection.id,
        actor_id=current_user.id,
        override_category_id=payload.category_id,
    )
    return _to_results_out(updated)


@router.get("", response_model=list[InspectionSummaryOut])
def list_inspections(
    status_filter: str | None = None,
    status: str | None = None,
    search: str | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_inspector(current_user)
    query = db.query(Inspection)
    if current_user.role.name not in ("ADMIN", "AUDITOR"):
        query = query.filter(Inspection.officer_id == current_user.id)

    effective_status = (status or status_filter or "").strip().upper()
    if effective_status:
        query = query.filter(Inspection.status == effective_status)

    rows = query.order_by(Inspection.created_at.desc()).all()
    q_lower = (search or "").strip().lower()
    results: list[InspectionSummaryOut] = []
    for r in rows:
        m = _summary_metrics(r)
        pname = str(m["product_name"] or "")
        bc = str(m["barcode"] or "")
        if q_lower and q_lower not in pname.lower() and q_lower not in bc.lower() and q_lower not in r.id.lower():
            continue
        results.append(
            InspectionSummaryOut(
                id=r.id,
                officer_id=r.officer_id,
                status=r.status,
                decision_reason=r.decision_reason,
                category_id=r.category_id,
                pdp_area_cm2=r.pdp_area_cm2,
                source=r.source,
                product_name=m["product_name"],  # type: ignore[arg-type]
                barcode=m["barcode"],  # type: ignore[arg-type]
                location=r.location,
                first_image_id=m["first_image_id"],  # type: ignore[arg-type]
                pass_count=m["pass_count"],  # type: ignore[arg-type]
                fail_count=m["fail_count"],  # type: ignore[arg-type]
                score_pct=m["score_pct"],  # type: ignore[arg-type]
                created_at=r.created_at,
                updated_at=r.updated_at,
                image_count=len(r.images),
            )
        )
    return results


@router.get("/{inspection_id}", response_model=InspectionDetailOut)
def get_inspection(
    inspection_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    insp = db.query(Inspection).filter(Inspection.id == inspection_id).first()
    if not insp:
        raise HTTPException(status_code=404, detail="Inspection not found.")
    _check_ownership(insp, current_user)
    return _to_detail_out(insp)


@router.get("/{inspection_id}/images/{image_id}/file")
def get_image_file(
    inspection_id: str,
    image_id: str,
    variant: str = "raw",
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    insp = db.query(Inspection).filter(Inspection.id == inspection_id).first()
    if not insp:
        raise HTTPException(status_code=404, detail="Inspection not found.")
    _check_ownership(insp, current_user)

    img = db.query(Image).filter(Image.id == image_id, Image.inspection_id == inspection_id).first()
    if not img:
        raise HTTPException(status_code=404, detail="Image not found.")

    key = img.preprocessed_key if variant == "preprocessed" and img.preprocessed_key else img.object_key
    media_type = "image/png" if key == img.preprocessed_key else img.mime_type
    data = get_storage().get_bytes(key)
    return Response(content=data, media_type=media_type)


@router.post("/{inspection_id}/ocr", response_model=InspectionFieldsOut)
def run_inspection_ocr(
    inspection_id: str,
    request: Request,
    payload: OcrRunRequest | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    insp = db.query(Inspection).filter(Inspection.id == inspection_id).first()
    if not insp:
        raise HTTPException(status_code=404, detail="Inspection not found.")
    _check_ownership(insp, current_user)

    passing_images = [
        img for img in sorted(insp.images, key=lambda x: x.frame_index) if img.quality_status == "PASS"
    ]
    if not passing_images:
        raise HTTPException(status_code=400, detail="No passing images available for OCR.")

    # Clear prior OCR / extracted fields if re-running
    db.query(ExtractedField).filter(ExtractedField.inspection_id == insp.id).delete()
    db.query(OcrResult).filter(OcrResult.inspection_id == insp.id).delete()
    db.flush()

    storage = get_storage()
    tokens_map = payload.tokens_by_frame if payload and payload.tokens_by_frame else {}

    ocr_rows: list[OcrResult] = []
    ocr_backends_by_image: dict[str, str] = {}
    frame_diagnostics: list[dict[str, object]] = []
    field_rows: list[ExtractedField] = []
    any_ocr_success = False

    for img in passing_images:
        raw_toks = tokens_map.get(img.frame_index)
        key = img.preprocessed_key or img.object_key
        img_bytes = storage.get_bytes(key)
        prebuilt = (
            [
                OcrToken(
                    text=t.text,
                    bbox=t.bbox,
                    confidence=t.confidence,
                    surface_layer=t.surface_layer,
                )
                for t in raw_toks
            ]
            if raw_toks is not None
            else None
        )

        ocr_out = run_cascade_ocr(img_bytes, prebuilt_tokens=prebuilt)
        if ocr_out.status in ("PASS", "LOW_CONFIDENCE"):
            any_ocr_success = True

        qa_meta = dict(img.quality_metrics or {})
        qa_meta["ocr_backend"] = ocr_out.ocr_backend
        qa_meta["ocr_tier"] = ocr_out.tier
        qa_meta["ocr_mean_confidence"] = ocr_out.mean_confidence
        img.quality_metrics = qa_meta
        ocr_backends_by_image[img.id] = ocr_out.ocr_backend

        blur_val = qa_meta.get("blur_score")
        failed_val = qa_meta.get("failed_metric")
        frame_diagnostics.append(
            {
                "image_id": img.id,
                "frame_index": img.frame_index,
                "source_key_variant": "preprocessed" if img.preprocessed_key and key == img.preprocessed_key else "raw",
                "blur_score": blur_val,
                "failed_metric": failed_val,
                "warnings": qa_meta.get("warnings", []),
                "ocr_backend": ocr_out.ocr_backend,
                "ocr_tier": ocr_out.tier,
            }
        )
        logger.info(
            "Stage 3 OCR inspection=%s frame=%d key_variant=%s blur_score=%s failed_metric=%s ocr_backend=%s tier=%s conf=%.4f",
            insp.id,
            img.frame_index,
            "preprocessed" if img.preprocessed_key and key == img.preprocessed_key else "raw",
            blur_val,
            failed_val,
            ocr_out.ocr_backend,
            ocr_out.tier,
            ocr_out.mean_confidence,
        )

        ocr_row = OcrResult(
            image_id=img.id,
            inspection_id=insp.id,
            tier=ocr_out.tier,
            mean_confidence=ocr_out.mean_confidence,
            tokens=[t.to_dict() for t in ocr_out.tokens],
        )
        db.add(ocr_row)
        ocr_rows.append(ocr_row)

        extracted = extract_fields_from_tokens(
            ocr_out.tokens,
            ocr_out.frame_width or (img.width or 1200),
            ocr_out.frame_height or (img.height or 900),
        )
        for cand in extracted:
            ef = ExtractedField(
                inspection_id=insp.id,
                image_id=img.id,
                field_name=cand.field_name,
                raw_value=cand.raw_value,
                canonical_value=cand.canonical_value,
                unit=cand.unit,
                si_base_value=cand.si_base_value,
                si_base_unit=cand.si_base_unit,
                confidence=cand.confidence,
                bbox_norm=cand.bbox_norm,
                surface_layer=cand.surface_layer,
                status=cand.violation_flag or cand.status,
            )
            db.add(ef)
            field_rows.append(ef)

    if any_ocr_success and insp.status != "REVIEW_REQUIRED":
        insp.status = "OCR_COMPLETED"
    elif not any_ocr_success:
        insp.status = "REVIEW_REQUIRED"
        insp.decision_reason = "OCR_EXTRACTION_INSUFFICIENT"

    active_ocr_backend = next(iter(ocr_backends_by_image.values()), None)
    record_audit(
        db,
        actor_id=current_user.id,
        action="INSPECTION_OCR_COMPLETED",
        resource_type="INSPECTION",
        resource_id=insp.id,
        details={
            "frames_processed": len(passing_images),
            "fields_extracted": len(field_rows),
            "ocr_backend": active_ocr_backend,
            "frame_diagnostics": frame_diagnostics,
        },
        request=request,
    )
    db.commit()
    for r in ocr_rows:
        db.refresh(r)
    for f in field_rows:
        db.refresh(f)

    ocr_out_list = [
        OcrResultOut.model_validate(r).model_copy(
            update={"ocr_backend": ocr_backends_by_image.get(r.image_id)}
        )
        for r in ocr_rows
    ]
    return InspectionFieldsOut(
        inspection_id=insp.id,
        status=insp.status,
        active_ocr_backend=active_ocr_backend,
        frame_quality=frame_diagnostics,
        ocr_results=ocr_out_list,
        extracted_fields=[ExtractedFieldOut.model_validate(f) for f in field_rows],
    )


@router.get("/{inspection_id}/fields", response_model=InspectionFieldsOut)
def get_inspection_fields(
    inspection_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    insp = db.query(Inspection).filter(Inspection.id == inspection_id).first()
    if not insp:
        raise HTTPException(status_code=404, detail="Inspection not found.")
    _check_ownership(insp, current_user)
    img_meta_map = {img.id: (img.quality_metrics or {}) for img in insp.images}
    frame_quality = [
        {
            "image_id": img.id,
            "frame_index": img.frame_index,
            "blur_score": (img.quality_metrics or {}).get("blur_score"),
            "failed_metric": (img.quality_metrics or {}).get("failed_metric"),
            "warnings": (img.quality_metrics or {}).get("warnings", []),
            "ocr_backend": (img.quality_metrics or {}).get("ocr_backend"),
        }
        for img in sorted(insp.images, key=lambda x: x.frame_index)
    ]
    ocr_out_list = [
        OcrResultOut.model_validate(r).model_copy(
            update={"ocr_backend": img_meta_map.get(r.image_id, {}).get("ocr_backend")}
        )
        for r in insp.ocr_results
    ]
    active_ocr_backend = next((o.ocr_backend for o in ocr_out_list if o.ocr_backend), None)
    return InspectionFieldsOut(
        inspection_id=insp.id,
        status=insp.status,
        active_ocr_backend=active_ocr_backend,
        frame_quality=frame_quality,
        ocr_results=ocr_out_list,
        extracted_fields=[ExtractedFieldOut.model_validate(f) for f in insp.extracted_fields],
    )


def _replace_extracted_field(
    db: Session,
    *,
    inspection_id: str,
    field_name: str,
    raw_value: str,
    canonical_value: str | None,
    unit: str | None = None,
    si_base_value: float | None = None,
    si_base_unit: str | None = None,
    field_status: str = "VALID",
) -> None:
    db.query(ExtractedField).filter(
        ExtractedField.inspection_id == inspection_id,
        ExtractedField.field_name == field_name,
    ).delete()
    db.add(
        ExtractedField(
            inspection_id=inspection_id,
            image_id=None,
            field_name=field_name,
            raw_value=raw_value,
            canonical_value=canonical_value,
            unit=unit,
            si_base_value=si_base_value,
            si_base_unit=si_base_unit,
            confidence=1.0,
            bbox_norm=None,
            surface_layer="PRIMARY",
            status=field_status,
        )
    )


@router.patch("/{inspection_id}/fields", response_model=InspectionResultsOut)
def patch_inspection_fields(
    inspection_id: str,
    payload: PatchFieldsRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Allow an inspecting officer to supply/correct extracted declarations and immediately re-evaluate LMPC rules."""
    _require_inspector(current_user)
    insp = db.query(Inspection).filter(Inspection.id == inspection_id).first()
    if not insp:
        raise HTTPException(status_code=404, detail="Inspection not found.")
    _check_ownership(insp, current_user)

    if payload.category_id:
        cat = db.query(ProductCategory).filter(ProductCategory.id == payload.category_id).first()
        if not cat:
            raise HTTPException(status_code=400, detail=f"Unknown product category '{payload.category_id}'.")
        insp.category_id = cat.id
        insp.category_method = "officer_override"
        insp.category_confidence = 1.0

    if payload.pdp_area_cm2 is not None:
        insp.pdp_area_cm2 = payload.pdp_area_cm2

    updated_keys: list[str] = []

    if payload.product_name and payload.product_name.strip():
        pname = payload.product_name.strip()
        insp.product_name = pname
        updated_keys.append("product_name")
        if not (payload.generic_name and payload.generic_name.strip()):
            _replace_extracted_field(db, inspection_id=insp.id, field_name="generic_name", raw_value=pname, canonical_value=pname)
            updated_keys.append("generic_name")

    if payload.generic_name and payload.generic_name.strip():
        gname = payload.generic_name.strip()
        if not insp.product_name:
            insp.product_name = gname
        _replace_extracted_field(db, inspection_id=insp.id, field_name="generic_name", raw_value=gname, canonical_value=gname)
        updated_keys.append("generic_name")

    if payload.barcode and payload.barcode.strip():
        bc = payload.barcode.strip()
        insp.barcode = bc
        _replace_extracted_field(db, inspection_id=insp.id, field_name="barcode", raw_value=bc, canonical_value=bc)
        updated_keys.append("barcode")

    if payload.mrp and payload.mrp.strip():
        raw_mrp = payload.mrp.strip()
        cval, unit, fstatus, vflag = normalize_mrp(raw_mrp)
        _replace_extracted_field(
            db,
            inspection_id=insp.id,
            field_name="mrp",
            raw_value=raw_mrp,
            canonical_value=cval or raw_mrp,
            unit=unit or "INR",
            si_base_value=float(cval) if cval else None,
            si_base_unit=unit or "INR",
            field_status=vflag or fstatus,
        )
        updated_keys.append("mrp")

    if payload.net_quantity and payload.net_quantity.strip():
        raw_qty = payload.net_quantity.strip()
        cval, unit, si_val, si_unit, fstatus, vflag = normalize_net_quantity(raw_qty)
        _replace_extracted_field(
            db,
            inspection_id=insp.id,
            field_name="net_quantity",
            raw_value=raw_qty,
            canonical_value=cval or raw_qty,
            unit=unit,
            si_base_value=si_val,
            si_base_unit=si_unit,
            field_status=vflag or fstatus,
        )
        updated_keys.append("net_quantity")

    for date_key, raw_date in (("manufacture_date", payload.manufacture_date), ("expiry_date", payload.expiry_date)):
        if raw_date and raw_date.strip():
            rd = raw_date.strip()
            cval, fstatus, vflag = normalize_date(rd, forbid_future=(date_key == "manufacture_date"))
            _replace_extracted_field(
                db,
                inspection_id=insp.id,
                field_name=date_key,
                raw_value=rd,
                canonical_value=cval or rd,
                unit="ISO_DATE",
                field_status=vflag or fstatus,
            )
            updated_keys.append(date_key)

    for text_key, raw_text in (
        ("manufacturer", payload.manufacturer),
        ("consumer_care", payload.consumer_care),
        ("country_of_origin", payload.country_of_origin),
    ):
        if raw_text and raw_text.strip():
            rt = raw_text.strip()
            _replace_extracted_field(db, inspection_id=insp.id, field_name=text_key, raw_value=rt, canonical_value=rt)
            updated_keys.append(text_key)

    record_audit(
        db,
        actor_id=current_user.id,
        action="OFFICER_PATCHED_FIELDS",
        resource_type="INSPECTION",
        resource_id=insp.id,
        details={"updated_fields": updated_keys, "category_id": insp.category_id},
        request=request,
    )
    db.flush()

    updated = run_evaluation_pipeline(
        db,
        insp.id,
        actor_id=current_user.id,
        override_category_id=insp.category_id,
    )
    return _to_results_out(updated)


def _to_results_out(insp: Inspection) -> InspectionResultsOut:
    m = _summary_metrics(insp)
    return InspectionResultsOut(
        inspection_id=insp.id,
        status=insp.status,
        decision_reason=insp.decision_reason,
        category_id=insp.category_id,
        category_confidence=insp.category_confidence,
        category_method=insp.category_method,
        locked_rule_version_id=insp.locked_rule_version_id,
        source=insp.source,
        product_name=m["product_name"],  # type: ignore[arg-type]
        barcode=m["barcode"],  # type: ignore[arg-type]
        location=insp.location,
        pdp_area_cm2=insp.pdp_area_cm2,
        created_at=insp.created_at,
        first_image_id=m["first_image_id"],  # type: ignore[arg-type]
        pass_count=m["pass_count"],  # type: ignore[arg-type]
        fail_count=m["fail_count"],  # type: ignore[arg-type]
        score_pct=m["score_pct"],  # type: ignore[arg-type]
        state_vector=insp.state_vector,
        evidences=[EvidenceOut.model_validate(e) for e in insp.evidences],
        findings=[FindingOut.model_validate(f) for f in insp.findings],
    )


@router.post("/{inspection_id}/evaluate", response_model=InspectionResultsOut)
def evaluate_inspection(
    inspection_id: str,
    payload: EvaluateRequest | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    insp = db.query(Inspection).filter(Inspection.id == inspection_id).first()
    if not insp:
        raise HTTPException(status_code=404, detail="Inspection not found.")
    _check_ownership(insp, current_user)

    if payload and payload.async_mode:
        from app.worker import enqueue_inspection

        insp.status = "QUEUED"
        db.commit()
        enqueue_inspection(insp.id, actor_id=current_user.id)
        db.refresh(insp)
        return _to_results_out(insp)

    updated = run_evaluation_pipeline(
        db,
        insp.id,
        actor_id=current_user.id,
        override_category_id=payload.override_category_id if payload else None,
    )
    return _to_results_out(updated)


@router.get("/{inspection_id}/results", response_model=InspectionResultsOut)
def get_inspection_results(
    inspection_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    insp = db.query(Inspection).filter(Inspection.id == inspection_id).first()
    if not insp:
        raise HTTPException(status_code=404, detail="Inspection not found.")
    _check_ownership(insp, current_user)
    return _to_results_out(insp)


@router.get("/meta/categories", response_model=list[CategoryOut])
def list_categories(
    _: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return [CategoryOut.model_validate(c) for c in db.query(ProductCategory).order_by(ProductCategory.name).all()]


@router.get("/meta/rules")
def list_active_rules_for_officers(
    _: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(RuleVersion)
        .filter(RuleVersion.is_active.is_(True))
        .order_by(RuleVersion.effective_from.desc())
        .all()
    )
    return [
        {
            "id": rv.id,
            "rule_set_code": rv.rule_set.code,
            "rule_set_name": rv.rule_set.name,
            "version": rv.version,
            "effective_from": rv.effective_from,
            "effective_to": rv.effective_to,
            "rules": [
                {
                    "rule_code": r.rule_code,
                    "field_name": r.field_name,
                    "primitive": r.primitive,
                    "severity": r.severity,
                    "description": r.description,
                }
                for r in rv.rules
            ],
        }
        for rv in rows
    ]


@router.post("/{inspection_id}/review", response_model=ReviewOut, status_code=status.HTTP_201_CREATED)
def submit_officer_review(
    inspection_id: str,
    payload: ReviewRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    insp = db.query(Inspection).filter(Inspection.id == inspection_id).first()
    if not insp:
        raise HTTPException(status_code=404, detail="Inspection not found.")
    _check_ownership(insp, current_user)

    action = payload.action.upper().strip()
    valid_actions = {
        "ACCEPT",
        "OVERRIDE_COMPLIANT",
        "OVERRIDE_NON_COMPLIANT",
        "REQUEST_REINSPECTION",
        "SELECT_CATEGORY",
    }
    if action not in valid_actions:
        raise HTTPException(status_code=400, detail=f"Invalid review action '{action}'.")

    prev_status = insp.status

    if action == "SELECT_CATEGORY":
        if not payload.selected_category_id:
            raise HTTPException(status_code=400, detail="selected_category_id is required for SELECT_CATEGORY.")
        cat = db.query(ProductCategory).filter(ProductCategory.id == payload.selected_category_id).first()
        if not cat:
            raise HTTPException(status_code=400, detail="Unknown product category.")
        insp.category_id = cat.id
        insp.category_method = "officer_override"
        insp.category_confidence = 1.0
        db.flush()
        insp = run_evaluation_pipeline(db, insp.id, actor_id=current_user.id, override_category_id=cat.id)
        new_status = insp.status
    elif action == "OVERRIDE_COMPLIANT":
        insp.status = "COMPLIANT"
        insp.decision_reason = "OFFICER_OVERRIDE_COMPLIANT"
        insp.completed_at = datetime.now(timezone.utc)
        new_status = "COMPLIANT"
    elif action == "OVERRIDE_NON_COMPLIANT":
        insp.status = "NON_COMPLIANT"
        insp.decision_reason = "OFFICER_OVERRIDE_NON_COMPLIANT"
        insp.completed_at = datetime.now(timezone.utc)
        new_status = "NON_COMPLIANT"
    elif action == "REQUEST_REINSPECTION":
        insp.status = "REINSPECTION_REQUESTED"
        insp.decision_reason = "OFFICER_REQUESTED_REINSPECTION"
        new_status = "REINSPECTION_REQUESTED"
    else:  # ACCEPT
        new_status = insp.status
        insp.completed_at = insp.completed_at or datetime.now(timezone.utc)

    review = Review(
        inspection_id=insp.id,
        officer_id=current_user.id,
        action=action,
        previous_status=prev_status,
        new_status=new_status,
        notes=payload.notes,
        selected_category_id=payload.selected_category_id,
    )
    db.add(review)
    record_audit(
        db,
        actor_id=current_user.id,
        action=f"OFFICER_REVIEW_{action}",
        resource_type="INSPECTION",
        resource_id=insp.id,
        details={"previous_status": prev_status, "new_status": new_status, "notes": payload.notes},
        request=request,
    )
    db.commit()
    db.refresh(review)
    return ReviewOut.model_validate(review)


@router.post("/{inspection_id}/report", response_model=ReportOut, status_code=status.HTTP_201_CREATED)
def generate_report(
    inspection_id: str,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    insp = db.query(Inspection).filter(Inspection.id == inspection_id).first()
    if not insp:
        raise HTTPException(status_code=404, detail="Inspection not found.")
    _check_ownership(insp, current_user)

    summary = {
        "inspection_id": insp.id,
        "officer_id": insp.officer_id,
        "terminal_status": insp.status,
        "decision_reason": insp.decision_reason,
        "category_id": insp.category_id,
        "locked_rule_version_id": insp.locked_rule_version_id,
        "state_vector": insp.state_vector,
        "evidences": [
            {
                "field_name": e.field_name,
                "resolution_status": e.resolution_status,
                "resolved_value": e.resolved_value,
                "unit": e.unit,
                "confidence": e.confidence,
            }
            for e in insp.evidences
        ],
        "findings": [
            {
                "rule_code": f.rule_code,
                "field_name": f.field_name,
                "status": f.status,
                "violation_flag": f.violation_flag,
                "message": f.message,
            }
            for f in insp.findings
        ],
        "reviews": [
            {
                "action": r.action,
                "previous_status": r.previous_status,
                "new_status": r.new_status,
                "notes": r.notes,
            }
            for r in insp.reviews
        ],
    }

    report_num = f"LMPC-{insp.id[:8].upper()}-{len(insp.reports) + 1}"
    obj_key = f"inspections/{insp.id}/reports/{report_num}.json"
    get_storage().put_bytes(obj_key, json.dumps(summary, indent=2).encode("utf-8"), "application/json")

    report = Report(
        inspection_id=insp.id,
        report_number=report_num,
        terminal_status=insp.status,
        summary=summary,
        object_key=obj_key,
        generated_by=current_user.id,
    )
    db.add(report)
    record_audit(
        db,
        actor_id=current_user.id,
        action="REPORT_GENERATED",
        resource_type="REPORT",
        resource_id=report_num,
        details={"inspection_id": insp.id, "terminal_status": insp.status},
        request=request,
    )
    db.commit()
    db.refresh(report)
    return ReportOut.model_validate(report)


@router.get("/{inspection_id}/report", response_model=list[ReportOut])
def get_reports(
    inspection_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    insp = db.query(Inspection).filter(Inspection.id == inspection_id).first()
    if not insp:
        raise HTTPException(status_code=404, detail="Inspection not found.")
    _check_ownership(insp, current_user)
    return [ReportOut.model_validate(r) for r in sorted(insp.reports, key=lambda x: x.created_at, reverse=True)]
