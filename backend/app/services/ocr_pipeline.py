from dataclasses import asdict, dataclass
import logging
import shutil
from typing import Any, Protocol

import cv2
import numpy as np

from app.services.image_preprocess import sauvola_binarize

logger = logging.getLogger(__name__)

TIER1_CONF_PASS = 0.85
TIER2_CONF_MIN = 0.70


@dataclass(frozen=True)
class OcrToken:
    text: str
    bbox: list[int]  # [x_min, y_min, x_max, y_max]
    confidence: float
    surface_layer: str = "PRIMARY"  # PRIMARY | STICKER_OVERLAY | OUTER_CARTON

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


@dataclass(frozen=True)
class FrameOcrOutput:
    tier: str  # "TIER1_FAST" | "TIER1_VARIANT_A" | "TIER1_VARIANT_B" | "TIER1_VARIANT_C" | "TIER2_FALLBACK" | "OCR_FAILED"
    mean_confidence: float
    status: str  # "PASS" | "LOW_CONFIDENCE" | "REVIEW_REQUIRED" | "OCR_FAILED"
    tokens: list[OcrToken]
    frame_width: int
    frame_height: int
    ocr_backend: str = "UNKNOWN"


class OcrEngine(Protocol):
    backend_name: str

    def recognize(self, image: np.ndarray) -> list[OcrToken]: ...


def apply_variant_a_sauvola(roi: np.ndarray) -> np.ndarray:
    """Variant A: Integral-image Sauvola adaptive binarization for low-contrast / glossy ROIs."""
    gray = cv2.cvtColor(roi, cv2.COLOR_BGR2GRAY) if roi.ndim == 3 else roi
    return sauvola_binarize(gray)


def apply_variant_b_morphological(roi: np.ndarray) -> np.ndarray:
    """Variant B: Morphological dilation/erosion for broken dot-matrix / thermal prints."""
    gray = cv2.cvtColor(roi, cv2.COLOR_BGR2GRAY) if roi.ndim == 3 else roi
    kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (2, 2))
    dilated = cv2.dilate(gray, kernel, iterations=1)
    return cv2.erode(dilated, kernel, iterations=1)


def apply_variant_c_gamma_clahe(roi: np.ndarray, gamma: float = 1.5) -> np.ndarray:
    """Variant C: Gamma + CLAHE adjustment for reflective metallic foil text."""
    gray = cv2.cvtColor(roi, cv2.COLOR_BGR2GRAY) if roi.ndim == 3 else roi
    inv_gamma = 1.0 / gamma
    table = np.array([((i / 255.0) ** inv_gamma) * 255 for i in range(256)], dtype=np.uint8)
    gamma_corrected = cv2.LUT(gray, table)
    clahe = cv2.createCLAHE(clipLimit=3.0, tileGridSize=(8, 8))
    return clahe.apply(gamma_corrected)


class PaddleOcrBackend:
    """Optional PaddleOCR backend when installed in the worker container."""

    backend_name = "PaddleOCR"

    def __init__(self) -> None:
        from paddleocr import PaddleOCR  # type: ignore

        self._ocr = PaddleOCR(use_angle_cls=True, lang="en", show_log=False)

    def recognize(self, image: np.ndarray) -> list[OcrToken]:
        result = self._ocr.ocr(image, cls=True)
        tokens: list[OcrToken] = []
        if not result:
            return tokens
        for line in result[0] or []:
            box, (text, conf) = line
            xs = [int(pt[0]) for pt in box]
            ys = [int(pt[1]) for pt in box]
            tokens.append(
                OcrToken(
                    text=str(text),
                    bbox=[min(xs), min(ys), max(xs), max(ys)],
                    confidence=float(conf),
                )
            )
        return tokens


_rapid_ocr_singleton: Any = None


class RapidOcrBackend:
    """ONNX-accelerated PP-OCR backend (PaddleOCR models without PaddlePaddle)."""

    backend_name = "RapidOCR"

    def __init__(self) -> None:
        global _rapid_ocr_singleton
        if _rapid_ocr_singleton is None:
            from rapidocr_onnxruntime import RapidOCR  # type: ignore

            _rapid_ocr_singleton = RapidOCR()
        self._ocr = _rapid_ocr_singleton

    def recognize(self, image: np.ndarray) -> list[OcrToken]:
        h, w = image.shape[:2]
        scale = 1.0
        proc = image
        if w > 0 and w < 1200:
            scale = 1200.0 / float(w)
            proc = cv2.resize(
                image,
                (1200, max(1, int(round(h * scale)))),
                interpolation=cv2.INTER_CUBIC,
            )

        result, _ = self._ocr(proc)
        tokens: list[OcrToken] = []
        if not result:
            return tokens
        for box, text, conf in result:
            xs = [int(round(pt[0] / scale)) for pt in box]
            ys = [int(round(pt[1] / scale)) for pt in box]
            tokens.append(
                OcrToken(
                    text=str(text),
                    bbox=[min(xs), min(ys), max(xs), max(ys)],
                    confidence=round(float(conf), 4),
                )
            )
        return tokens


class TesseractOcrBackend:
    """Lightweight Tesseract OCR fallback when PaddleOCR/RapidOCR are unavailable."""

    backend_name = "Tesseract"

    def __init__(self) -> None:
        import pytesseract  # type: ignore

        if not shutil.which("tesseract"):
            raise RuntimeError("tesseract binary not found")
        self._pytesseract = pytesseract

    def recognize(self, image: np.ndarray) -> list[OcrToken]:
        proc = apply_variant_a_sauvola(image) if image.ndim == 3 else image
        data = self._pytesseract.image_to_data(
            proc,
            lang="eng",
            config="--psm 6",
            output_type=self._pytesseract.Output.DICT,
        )
        grouped: dict[tuple[int, int, int], dict[str, Any]] = {}
        n = len(data.get("text", []))
        for i in range(n):
            txt = str(data["text"][i] or "").strip()
            if not txt:
                continue
            try:
                conf_raw = float(data["conf"][i])
            except (TypeError, ValueError):
                conf_raw = -1.0
            if conf_raw < 0:
                continue

            key = (
                int(data["block_num"][i]),
                int(data["par_num"][i]),
                int(data["line_num"][i]),
            )
            x1 = int(data["left"][i])
            y1 = int(data["top"][i])
            x2 = x1 + int(data["width"][i])
            y2 = y1 + int(data["height"][i])
            conf = max(0.0, min(1.0, conf_raw / 100.0))

            entry = grouped.get(key)
            if entry is None:
                grouped[key] = {
                    "words": [txt],
                    "confs": [conf],
                    "x1": x1,
                    "y1": y1,
                    "x2": x2,
                    "y2": y2,
                }
            else:
                entry["words"].append(txt)
                entry["confs"].append(conf)
                entry["x1"] = min(entry["x1"], x1)
                entry["y1"] = min(entry["y1"], y1)
                entry["x2"] = max(entry["x2"], x2)
                entry["y2"] = max(entry["y2"], y2)

        tokens: list[OcrToken] = []
        for entry in grouped.values():
            mean_c = sum(entry["confs"]) / len(entry["confs"])
            tokens.append(
                OcrToken(
                    text=" ".join(entry["words"]),
                    bbox=[entry["x1"], entry["y1"], entry["x2"], entry["y2"]],
                    confidence=round(mean_c, 4),
                )
            )
        return tokens


def get_default_tier1_engine() -> OcrEngine | None:
    for backend_cls in (PaddleOcrBackend, RapidOcrBackend, TesseractOcrBackend):
        name = getattr(backend_cls, "backend_name", backend_cls.__name__)
        try:
            engine = backend_cls()
            logger.info("Initialized Tier-1 OCR backend: %s", name)
            return engine
        except Exception as exc:
            logger.warning("Tier-1 OCR backend '%s' initialization failed: %s", name, exc, exc_info=exc)

    logger.error("No Tier-1 OCR backend could be initialized (PaddleOCR, RapidOCR, Tesseract all failed).")
    return None


def _backend_label(engine: Any) -> str:
    if engine is None:
        return "NONE"
    return str(getattr(engine, "backend_name", type(engine).__name__))


def _mean_conf(tokens: list[OcrToken]) -> float:
    if not tokens:
        return 0.0
    return round(sum(t.confidence for t in tokens) / len(tokens), 4)


def _augment_small_print_tokens(
    img: np.ndarray,
    tokens: list[OcrToken],
    engine: OcrEngine,
) -> list[OcrToken]:
    """Recover dense small-print lines around Lic/FSSAI/NetWt/Care anchors, keeping highest confidence."""
    if not isinstance(engine, (RapidOcrBackend, PaddleOcrBackend, TesseractOcrBackend)):
        return tokens
    h, w = img.shape[:2]
    if h < 400 or w < 400 or not tokens:
        return tokens

    anchor_toks = [
        t
        for t in tokens
        if any(
            k in t.text.lower()
            for k in (
                "lic.no",
                "lic:",
                "lic",
                "fssai",
                "fssat",
                "ssal",
                "customercare",
                "customer care",
                "netwt",
                "net wt",
            )
        )
    ]
    if not anchor_toks:
        return tokens

    min_y = min(t.bbox[1] for t in anchor_toks)
    y0 = max(0, min_y - int(h * 0.18))
    y1 = min(h, min_y + int(h * 0.06))
    if y1 - y0 < 30:
        return tokens

    band = img[y0:y1, :]
    scale = 2.5
    up = cv2.resize(
        band,
        (max(1, int(round(w * scale))), max(1, int(round((y1 - y0) * scale)))),
        interpolation=cv2.INTER_CUBIC,
    )
    band_binary = apply_variant_a_sauvola(up)
    extra = engine.recognize(band_binary)
    if not extra:
        return tokens

    merged: list[OcrToken] = []
    norm_index: dict[str, int] = {}
    for t in tokens:
        norm_txt = "".join(ch for ch in t.text.lower() if ch.isalnum())
        if len(norm_txt) >= 4 and norm_txt in norm_index:
            prev_idx = norm_index[norm_txt]
            if t.confidence > merged[prev_idx].confidence:
                merged[prev_idx] = t
            continue
        if len(norm_txt) >= 4:
            norm_index[norm_txt] = len(merged)
        merged.append(t)

    for et in extra:
        if et.confidence < 0.50:
            continue
        norm_txt = "".join(ch for ch in et.text.lower() if ch.isalnum())
        if len(norm_txt) < 4:
            continue
        bx1, by1, bx2, by2 = et.bbox
        mapped_tok = OcrToken(
            text=et.text,
            bbox=[
                max(0, int(round(bx1 / scale))),
                max(0, y0 + int(round(by1 / scale))),
                min(w, int(round(bx2 / scale))),
                min(h, y0 + int(round(by2 / scale))),
            ],
            confidence=et.confidence,
            surface_layer=et.surface_layer,
        )
        if norm_txt in norm_index:
            prev_idx = norm_index[norm_txt]
            if mapped_tok.confidence > merged[prev_idx].confidence:
                merged[prev_idx] = mapped_tok
        else:
            norm_index[norm_txt] = len(merged)
            merged.append(mapped_tok)

    return merged


def run_cascade_ocr(
    image_bytes: bytes,
    *,
    tier1_engine: OcrEngine | None = None,
    tier2_engine: OcrEngine | None = None,
    prebuilt_tokens: list[OcrToken] | None = None,
) -> FrameOcrOutput:
    """Stage 3 Two-Tier Cascade OCR with per-box preprocessing variants A/B/C."""
    arr = np.frombuffer(image_bytes, dtype=np.uint8)
    img = cv2.imdecode(arr, cv2.IMREAD_COLOR) if arr.size > 0 else None
    if img is None:
        return FrameOcrOutput(
            tier="OCR_FAILED",
            mean_confidence=0.0,
            status="OCR_FAILED",
            tokens=[],
            frame_width=0,
            frame_height=0,
            ocr_backend="NONE",
        )

    h, w = img.shape[:2]

    # Deterministic token injection (used in unit tests or pre-extracted OCR payloads)
    if prebuilt_tokens is not None:
        mean_c = _mean_conf(prebuilt_tokens)
        if not prebuilt_tokens or mean_c < TIER2_CONF_MIN:
            return FrameOcrOutput(
                tier="TIER1_FAST",
                mean_confidence=mean_c,
                status="REVIEW_REQUIRED",
                tokens=prebuilt_tokens,
                frame_width=w,
                frame_height=h,
                ocr_backend="PREBUILT",
            )
        status = "PASS" if mean_c >= TIER1_CONF_PASS else "LOW_CONFIDENCE"
        return FrameOcrOutput(
            tier="TIER1_FAST",
            mean_confidence=mean_c,
            status=status,
            tokens=prebuilt_tokens,
            frame_width=w,
            frame_height=h,
            ocr_backend="PREBUILT",
        )

    engine1 = tier1_engine or get_default_tier1_engine()
    if engine1 is None:
        return FrameOcrOutput(
            tier="OCR_FAILED",
            mean_confidence=0.0,
            status="OCR_FAILED",
            tokens=[],
            frame_width=w,
            frame_height=h,
            ocr_backend="NONE",
        )

    active_backend = _backend_label(engine1)
    tokens = engine1.recognize(img)
    mean_c = _mean_conf(tokens)
    if tokens and mean_c >= TIER1_CONF_PASS:
        tokens = _augment_small_print_tokens(img, tokens, engine1)
        final_conf = _mean_conf(tokens)
        logger.info(
            "Cascade OCR complete: backend=%s tier=TIER1_FAST status=PASS mean_conf=%.4f tokens=%d",
            active_backend,
            final_conf,
            len(tokens),
        )
        return FrameOcrOutput(
            tier="TIER1_FAST",
            mean_confidence=final_conf,
            status="PASS",
            tokens=tokens,
            frame_width=w,
            frame_height=h,
            ocr_backend=active_backend,
        )

    # Low confidence: apply targeted preprocessing variants A, B, C on low-conf ROIs (or full frame if empty)
    variants = [
        ("TIER1_VARIANT_A", apply_variant_a_sauvola),
        ("TIER1_VARIANT_B", apply_variant_b_morphological),
        ("TIER1_VARIANT_C", apply_variant_c_gamma_clahe),
    ]
    best_tokens = tokens
    best_conf = mean_c
    best_tier = "TIER1_FAST"

    low_conf_count = sum(1 for t in tokens if t.confidence < TIER1_CONF_PASS)
    use_per_roi = bool(tokens) and low_conf_count <= 8

    for tier_name, fn in variants:
        if use_per_roi:
            updated: list[OcrToken] = []
            for tok in tokens:
                if tok.confidence >= TIER1_CONF_PASS:
                    updated.append(tok)
                    continue
                x1, y1, x2, y2 = tok.bbox
                x1c, y1c = max(0, x1), max(0, y1)
                x2c, y2c = min(w, x2), min(h, y2)
                if x2c <= x1c or y2c <= y1c:
                    updated.append(tok)
                    continue
                roi_proc = fn(img[y1c:y2c, x1c:x2c])
                roi_tokens = engine1.recognize(roi_proc)
                if roi_tokens and _mean_conf(roi_tokens) > tok.confidence:
                    merged_text = " ".join(rt.text for rt in roi_tokens)
                    updated.append(
                        OcrToken(
                            text=merged_text,
                            bbox=tok.bbox,
                            confidence=_mean_conf(roi_tokens),
                            surface_layer=tok.surface_layer,
                        )
                    )
                else:
                    updated.append(tok)
            cand_conf = _mean_conf(updated)
        else:
            updated = engine1.recognize(fn(img))
            cand_conf = _mean_conf(updated)

        if cand_conf > best_conf:
            best_tokens = updated
            best_conf = cand_conf
            best_tier = tier_name

        if best_tokens and best_conf >= TIER1_CONF_PASS:
            best_tokens = _augment_small_print_tokens(img, best_tokens, engine1)
            final_conf = _mean_conf(best_tokens)
            logger.info(
                "Cascade OCR complete: backend=%s tier=%s status=PASS mean_conf=%.4f tokens=%d",
                active_backend,
                best_tier,
                final_conf,
                len(best_tokens),
            )
            return FrameOcrOutput(
                tier=best_tier,
                mean_confidence=final_conf,
                status="PASS",
                tokens=best_tokens,
                frame_width=w,
                frame_height=h,
                ocr_backend=active_backend,
            )

    # Tier 2 Fallback OCR
    if tier2_engine is not None:
        t2_name = _backend_label(tier2_engine)
        try:
            t2_tokens = tier2_engine.recognize(img)
            t2_conf = _mean_conf(t2_tokens)
            if t2_conf > best_conf:
                best_tokens = t2_tokens
                best_conf = t2_conf
                best_tier = "TIER2_FALLBACK"
                active_backend = t2_name
        except Exception as exc:
            logger.warning("Tier-2 fallback OCR backend '%s' failed: %s", t2_name, exc, exc_info=exc)
            return FrameOcrOutput(
                tier="OCR_FAILED",
                mean_confidence=best_conf,
                status="OCR_FAILED",
                tokens=best_tokens,
                frame_width=w,
                frame_height=h,
                ocr_backend=t2_name,
            )

    if not best_tokens or best_conf < TIER2_CONF_MIN:
        logger.info(
            "Cascade OCR low confidence: backend=%s tier=%s status=REVIEW_REQUIRED mean_conf=%.4f tokens=%d",
            active_backend,
            best_tier,
            best_conf,
            len(best_tokens),
        )
        return FrameOcrOutput(
            tier=best_tier,
            mean_confidence=best_conf,
            status="REVIEW_REQUIRED",
            tokens=best_tokens,
            frame_width=w,
            frame_height=h,
            ocr_backend=active_backend,
        )

    best_tokens = _augment_small_print_tokens(img, best_tokens, engine1)
    final_conf = _mean_conf(best_tokens)
    logger.info(
        "Cascade OCR complete: backend=%s tier=%s status=LOW_CONFIDENCE mean_conf=%.4f tokens=%d",
        active_backend,
        best_tier,
        final_conf,
        len(best_tokens),
    )
    return FrameOcrOutput(
        tier=best_tier,
        mean_confidence=final_conf,
        status="LOW_CONFIDENCE",
        tokens=best_tokens,
        frame_width=w,
        frame_height=h,
        ocr_backend=active_backend,
    )
