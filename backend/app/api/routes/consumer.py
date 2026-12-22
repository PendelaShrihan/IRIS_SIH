from datetime import datetime
import logging
from typing import Annotated

from fastapi import APIRouter, Depends, File, Form, HTTPException, Request, UploadFile, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, get_optional_user, record_audit
from app.core.config import settings
from app.db.session import get_db
from app.models import BarcodeRegistry, ConsumerComplaint, Inspection, User
from app.services.evidence_fusion import FieldInput, fuse_multi_image_evidence
from app.services.evidence_gate import evaluate_evidence_gate
from app.services.field_extractor import extract_fields_from_tokens
from app.services.image_preprocess import preprocess_image
from app.services.image_quality import assess_image_quality
from app.services.ocr_pipeline import run_cascade_ocr
from app.services.product_classifier import classify_product
from app.services.rule_evaluator import evaluate_rules_ast
from app.services.rule_selector import select_rule_version

router = APIRouter(prefix="/consumer", tags=["consumer"])
logger = logging.getLogger(__name__)

ALLOWED_MIME_TYPES = {"image/jpeg", "image/png", "image/webp"}

FIELD_LABELS = {
    "mrp": "MRP (Incl. all taxes)",
    "net_quantity": "Net Weight / Quantity",
    "manufacture_date": "Date of Manufacture",
    "expiry_date": "Best Before / Expiry",
    "manufacturer": "Manufacturer Address",
    "consumer_care": "Customer Care Number",
    "generic_name": "Product Name",
    "country_of_origin": "Country of Origin",
    "barcode": "Barcode (EAN/GTIN)",
}


class ConsumerFieldOut(BaseModel):
    field_name: str
    label: str
    value: str | None
    unit: str | None = None
    status: str  # PASS | FAIL | WARN


class ConsumerScanOut(BaseModel):
    barcode: str | None = None
    product_name: str | None = None
    brand: str | None = None
    category_id: str | None = None
    status: str  # COMPLIANT | NON_COMPLIANT | REVIEW_REQUIRED
    decision_reason: str | None = None
    quality_passed: bool = True
    quality_status: str = "PASS"
    fields: list[ConsumerFieldOut]
    violations: list[str]


class ConsumerComplaintCreate(BaseModel):
    barcode: str | None = None
    product_name: str
    field_name: str | None = None
    issue_summary: str
    location: str | None = None
    reporter_contact: str | None = None


class ConsumerComplaintOut(BaseModel):
    id: str
    user_id: str | None
    barcode: str | None
    product_name: str
    field_name: str | None
    issue_summary: str
    location: str | None
    reporter_contact: str | None
    status: str
    created_at: datetime


@router.post("/scan", response_model=ConsumerScanOut)
async def consumer_scan_product(
    file: Annotated[UploadFile | None, File()] = None,
    barcode: Annotated[str | None, Form()] = None,
    db: Session = Depends(get_db),
):
    if file is None and not (barcode and barcode.strip()):
        raise HTTPException(status_code=400, detail="Provide either an image file or a barcode.")

    clean_barcode = barcode.strip() if barcode and barcode.strip() else None

    if file is not None:
        mime = (file.content_type or "").lower()
        if mime not in ALLOWED_MIME_TYPES:
            raise HTTPException(
                status_code=400,
                detail=f"Unsupported MIME type '{mime}'. Allowed: {sorted(ALLOWED_MIME_TYPES)}",
            )
        data = await file.read()
        if not data:
            raise HTTPException(status_code=400, detail="Uploaded file is empty.")
        if len(data) > settings.MAX_IMAGE_SIZE_BYTES:
            raise HTTPException(
                status_code=413,
                detail=f"File exceeds max size of {settings.MAX_IMAGE_SIZE_BYTES} bytes.",
            )

        qa = assess_image_quality(data)
        if not qa.passed:
            logger.info(
                "Consumer QA flagged: blur_score=%.2f failed_metric=%s",
                qa.blur_score,
                qa.failed_metric,
            )
            return ConsumerScanOut(
                barcode=clean_barcode,
                status="REVIEW_REQUIRED",
                decision_reason=qa.failed_metric or "UNREADABLE_VIEW_FLAGGED",
                quality_passed=False,
                quality_status=qa.status,
                fields=[],
                violations=[],
            )

        prep = preprocess_image(data)
        ocr_input_bytes = prep.image_bytes if (prep.success and prep.image_bytes is not None) else data
        ocr_out = run_cascade_ocr(ocr_input_bytes)
        logger.info(
            "Consumer scan OCR: blur_score=%.2f failed_metric=%s warnings=%s ocr_backend=%s tier=%s conf=%.4f",
            qa.blur_score,
            qa.failed_metric,
            list(qa.warnings),
            ocr_out.ocr_backend,
            ocr_out.tier,
            ocr_out.mean_confidence,
        )
        if ocr_out.status == "OCR_FAILED":
            return ConsumerScanOut(
                barcode=clean_barcode,
                status="REVIEW_REQUIRED",
                decision_reason="OCR_UNAVAILABLE_OR_FAILED",
                quality_passed=True,
                quality_status=qa.status,
                fields=[],
                violations=[],
            )

        extracted = extract_fields_from_tokens(
            ocr_out.tokens,
            ocr_out.frame_width or qa.width or 1200,
            ocr_out.frame_height or qa.height or 900,
        )
        field_inputs = [
            FieldInput(
                field_name=c.field_name,
                raw_value=c.raw_value,
                canonical_value=c.canonical_value,
                unit=c.unit,
                si_base_value=c.si_base_value,
                si_base_unit=c.si_base_unit,
                confidence=c.confidence,
                bbox_norm=c.bbox_norm,
                surface_layer=c.surface_layer,
                status=c.violation_flag or c.status,
                blur_score=qa.blur_score,
            )
            for c in extracted
        ]
        all_texts = [t.text for t in ocr_out.tokens if t.text]
        fusion = fuse_multi_image_evidence(field_inputs, raw_texts=all_texts)

        detected_barcodes = [n.resolved_value for n in fusion.nodes if n.field_name == "barcode" and n.resolved_value]
        if clean_barcode and clean_barcode not in detected_barcodes:
            detected_barcodes.insert(0, clean_barcode)
        resolved_barcode = detected_barcodes[0] if detected_barcodes else clean_barcode

        reg = (
            db.query(BarcodeRegistry).filter(BarcodeRegistry.gtin == resolved_barcode).first()
            if resolved_barcode
            else None
        )
        cls_res = classify_product(db, barcodes=detected_barcodes, all_texts=all_texts)
        cat_id = cls_res.category_id or (reg.category_id if reg else None)

        gate = evaluate_evidence_gate(fusion)
        violations: list[str] = []
        status_out = "REVIEW_REQUIRED"
        reason_out = gate.reason

        if gate.status == "NON_COMPLIANT":
            status_out = "NON_COMPLIANT"
            if gate.reason:
                violations.append(gate.reason)
        elif cat_id:
            mfg_node = next((n for n in fusion.nodes if n.field_name == "manufacture_date"), None)
            rule_sel = select_rule_version(
                db,
                category_id=cat_id,
                manufacture_date_iso=mfg_node.resolved_value if mfg_node else None,
            )
            if rule_sel.selected and rule_sel.rule_version:
                eval_out = evaluate_rules_ast(
                    rule_sel.rule_version.compiled_ast,
                    fusion.nodes,
                    tamper_detected=fusion.tamper_detected,
                )
                violations = [f.violation_flag or f.message for f in eval_out.findings if f.status == "FAIL"]
                if eval_out.r_eval == "HAS_FAILURES" or eval_out.v_visual == "FAIL":
                    status_out = "NON_COMPLIANT"
                    reason_out = "STATUTORY_VIOLATION_DETECTED"
                elif gate.status == "GATE_PASS":
                    status_out = "COMPLIANT"
                    reason_out = "ALL_STATUTORY_CHECKS_PASSED"

        generic_node = next((n for n in fusion.nodes if n.field_name == "generic_name"), None)
        product_name = (reg.product_name if reg else None) or (generic_node.resolved_value if generic_node else None)

        fields_out = [
            ConsumerFieldOut(
                field_name=n.field_name,
                label=FIELD_LABELS.get(n.field_name, n.field_name.replace("_", " ").title()),
                value=n.resolved_value,
                unit=n.unit,
                status="FAIL" if n.resolution_status in ("MISSING", "LEGAL_VIOLATION") else "WARN" if n.resolution_status == "UNRESOLVED_AMBIGUITY" else "PASS",
            )
            for n in fusion.nodes
        ]
        return ConsumerScanOut(
            barcode=resolved_barcode,
            product_name=product_name,
            brand=reg.brand if reg else None,
            category_id=cat_id,
            status=status_out,
            decision_reason=reason_out,
            quality_passed=True,
            quality_status=qa.status,
            fields=fields_out,
            violations=violations,
        )

    # Barcode-only lookup in BarcodeRegistry + recent inspections
    reg = db.query(BarcodeRegistry).filter(BarcodeRegistry.gtin == clean_barcode).first()
    insp = (
        db.query(Inspection)
        .filter(Inspection.barcode == clean_barcode)
        .order_by(Inspection.created_at.desc())
        .first()
    )
    if not reg and not insp:
        raise HTTPException(status_code=404, detail="Product barcode not found in registry or prior inspections.")

    fields_out: list[ConsumerFieldOut] = []
    violations: list[str] = []
    status_out = "REVIEW_REQUIRED"
    reason_out: str | None = "REGISTRY_MATCH_NO_SCAN"

    if insp:
        status_out = insp.status if insp.status in ("COMPLIANT", "NON_COMPLIANT", "REVIEW_REQUIRED") else "REVIEW_REQUIRED"
        reason_out = insp.decision_reason
        violations = [f.violation_flag or f.message for f in insp.findings if f.status == "FAIL"]
        fields_out = [
            ConsumerFieldOut(
                field_name=e.field_name,
                label=FIELD_LABELS.get(e.field_name, e.field_name.replace("_", " ").title()),
                value=e.resolved_value,
                unit=e.unit,
                status="FAIL" if e.resolution_status in ("MISSING", "LEGAL_VIOLATION") else "WARN" if e.resolution_status == "UNRESOLVED_AMBIGUITY" else "PASS",
            )
            for e in insp.evidences
        ]

    return ConsumerScanOut(
        barcode=clean_barcode,
        product_name=(reg.product_name if reg else None) or (insp.product_name if insp else None),
        brand=reg.brand if reg else None,
        category_id=(reg.category_id if reg else None) or (insp.category_id if insp else None),
        status=status_out,
        decision_reason=reason_out,
        quality_passed=True,
        quality_status="PASS",
        fields=fields_out,
        violations=violations,
    )


@router.post("/complaints", response_model=ConsumerComplaintOut, status_code=status.HTTP_201_CREATED)
def submit_consumer_complaint(
    payload: ConsumerComplaintCreate,
    request: Request,
    current_user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    complaint = ConsumerComplaint(
        user_id=current_user.id if current_user else None,
        barcode=payload.barcode.strip() if payload.barcode else None,
        product_name=payload.product_name.strip(),
        field_name=payload.field_name.strip() if payload.field_name else None,
        issue_summary=payload.issue_summary.strip(),
        location=payload.location.strip() if payload.location else None,
        reporter_contact=payload.reporter_contact.strip() if payload.reporter_contact else None,
        status="OPEN",
    )
    db.add(complaint)
    db.flush()
    record_audit(
        db,
        actor_id=current_user.id if current_user else None,
        action="CONSUMER_COMPLAINT_SUBMITTED",
        resource_type="CONSUMER_COMPLAINT",
        resource_id=complaint.id,
        details={"product_name": complaint.product_name, "barcode": complaint.barcode},
        request=request,
    )
    db.commit()
    db.refresh(complaint)
    return ConsumerComplaintOut(
        id=complaint.id,
        user_id=complaint.user_id,
        barcode=complaint.barcode,
        product_name=complaint.product_name,
        field_name=complaint.field_name,
        issue_summary=complaint.issue_summary,
        location=complaint.location,
        reporter_contact=complaint.reporter_contact,
        status=complaint.status,
        created_at=complaint.created_at,
    )


@router.get("/complaints", response_model=list[ConsumerComplaintOut])
def list_my_consumer_complaints(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(ConsumerComplaint)
    if current_user.role.name == "CONSUMER":
        query = query.filter(ConsumerComplaint.user_id == current_user.id)
    rows = query.order_by(ConsumerComplaint.created_at.desc()).all()
    return [
        ConsumerComplaintOut(
            id=r.id,
            user_id=r.user_id,
            barcode=r.barcode,
            product_name=r.product_name,
            field_name=r.field_name,
            issue_summary=r.issue_summary,
            location=r.location,
            reporter_contact=r.reporter_contact,
            status=r.status,
            created_at=r.created_at,
        )
        for r in rows
    ]
