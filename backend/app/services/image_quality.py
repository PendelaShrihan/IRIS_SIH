from dataclasses import asdict, dataclass, field
from typing import Any

import cv2
import numpy as np

from app.core.config import settings

BLUR_REFERENCE_WIDTH_PX = settings.BLUR_REFERENCE_WIDTH_PX
BLUR_PATCH_GRID_SIZE = settings.BLUR_PATCH_GRID_SIZE
BLUR_PATCH_PERCENTILE = settings.BLUR_PATCH_PERCENTILE
BLUR_HARD_THRESHOLD = settings.BLUR_HARD_THRESHOLD
BLUR_SOFT_THRESHOLD = settings.BLUR_SOFT_THRESHOLD
BLUR_MIN_THRESHOLD = BLUR_HARD_THRESHOLD  # backwards-compatible alias
GLARE_MAX_RATIO = 0.15
MIN_TEXT_HEIGHT_PX = 12.0
MIN_FRAMING_RATIO = 0.40


@dataclass(frozen=True)
class QualityAssessmentResult:
    passed: bool
    status: str  # "PASS" | "UNREADABLE_VIEW_FLAGGED"
    failed_metric: str | None
    blur_score: float
    glare_ratio: float
    estimated_text_height_px: float
    framing_ratio: float
    width: int
    height: int
    blur_warning: bool = False
    warning_metric: str | None = None
    warnings: tuple[str, ...] = field(default_factory=tuple)

    def to_dict(self) -> dict[str, Any]:
        data = asdict(self)
        data["warnings"] = list(self.warnings)
        return data


def decode_image_bytes(image_bytes: bytes) -> np.ndarray | None:
    arr = np.frombuffer(image_bytes, dtype=np.uint8)
    if arr.size == 0:
        return None
    return cv2.imdecode(arr, cv2.IMREAD_COLOR)


def compute_scale_invariant_blur_score(
    gray: np.ndarray,
    *,
    reference_width: int | None = None,
    grid_size: int | None = None,
    percentile: float | None = None,
) -> float:
    """Compute scale-invariant Laplacian variance over grid tiles so smooth packaging isn't penalized."""
    h, w = gray.shape[:2]
    if h == 0 or w == 0:
        return 0.0

    ref_w = max(64, int(reference_width or settings.BLUR_REFERENCE_WIDTH_PX))
    n_grid = max(2, int(grid_size or settings.BLUR_PATCH_GRID_SIZE))
    pct = float(percentile if percentile is not None else settings.BLUR_PATCH_PERCENTILE)

    if w != ref_w:
        scale = ref_w / float(w)
        new_h = max(n_grid, int(round(h * scale)))
        interp = cv2.INTER_AREA if scale < 1.0 else cv2.INTER_CUBIC
        gray_norm = cv2.resize(gray, (ref_w, new_h), interpolation=interp)
    else:
        gray_norm = gray

    lap = cv2.Laplacian(gray_norm, cv2.CV_64F)
    nh, nw = lap.shape[:2]
    tile_h = max(1, nh // n_grid)
    tile_w = max(1, nw // n_grid)

    patch_vars: list[float] = []
    for r in range(n_grid):
        y0 = r * tile_h
        y1 = nh if r == n_grid - 1 else min(nh, y0 + tile_h)
        if y1 <= y0:
            continue
        for c in range(n_grid):
            x0 = c * tile_w
            x1 = nw if c == n_grid - 1 else min(nw, x0 + tile_w)
            if x1 <= x0:
                continue
            patch_vars.append(float(lap[y0:y1, x0:x1].var()))

    if not patch_vars:
        return float(lap.var())
    return float(np.percentile(patch_vars, pct))


def _estimate_text_block_height(gray: np.ndarray) -> float:
    """Estimate target text block height using morphological gradient and horizontal dilation."""
    grad_kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
    grad = cv2.morphologyEx(gray, cv2.MORPH_GRADIENT, grad_kernel)
    _, bw = cv2.threshold(grad, 0, 255, cv2.THRESH_BINARY | cv2.THRESH_OTSU)
    horiz_kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (9, 1))
    connected = cv2.dilate(bw, horiz_kernel, iterations=1)
    contours, _ = cv2.findContours(connected, cv2.RETR_LIST, cv2.CHAIN_APPROX_SIMPLE)

    heights: list[int] = []
    img_h, img_w = gray.shape
    for cnt in contours:
        x, y, w, h = cv2.boundingRect(cnt)
        if w >= 12 and 6 <= h <= img_h * 0.25 and w <= img_w * 0.85:
            heights.append(h)

    if not heights:
        return 0.0
    return float(np.percentile(heights, 75))


def _estimate_framing_ratio(gray: np.ndarray) -> float:
    """Estimate fraction of frame occupied by the primary package canvas."""
    h, w = gray.shape
    total_area = float(h * w)
    if total_area == 0:
        return 0.0

    blurred = cv2.GaussianBlur(gray, (5, 5), 0)
    edges = cv2.Canny(blurred, 30, 120)
    dilated = cv2.dilate(edges, np.ones((7, 7), np.uint8), iterations=2)
    contours, _ = cv2.findContours(dilated, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    if not contours:
        return 0.0

    largest = max(contours, key=cv2.contourArea)
    _, _, bw, bh = cv2.boundingRect(largest)
    bbox_area = float(bw * bh)

    # Also compute the union box of all significant label contours so multi-panel close-ups aren't penalized
    min_cnt_area = total_area * 0.002
    sig_boxes = [cv2.boundingRect(c) for c in contours if cv2.contourArea(c) >= min_cnt_area]
    if sig_boxes:
        ux1 = min(x for x, _, _, _ in sig_boxes)
        uy1 = min(y for _, y, _, _ in sig_boxes)
        ux2 = max(x + cw for x, _, cw, _ in sig_boxes)
        uy2 = max(y + ch for _, y, _, ch in sig_boxes)
        union_area = float((ux2 - ux1) * (uy2 - uy1))
        bbox_area = max(bbox_area, union_area)

    return min(1.0, bbox_area / total_area)


def assess_image_quality(image_bytes: bytes) -> QualityAssessmentResult:
    """Stage 1 Gatekeeper: run scale-invariant blur, glare, resolution, and framing checks."""
    img = decode_image_bytes(image_bytes)
    if img is None:
        return QualityAssessmentResult(
            passed=False,
            status="UNREADABLE_VIEW_FLAGGED",
            failed_metric="INVALID_IMAGE",
            blur_score=0.0,
            glare_ratio=1.0,
            estimated_text_height_px=0.0,
            framing_ratio=0.0,
            width=0,
            height=0,
        )

    height, width = img.shape[:2]
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)

    # 1. Blur (Scale-invariant tiled Laplacian percentile)
    blur_score = compute_scale_invariant_blur_score(gray)
    hard_thresh = float(settings.BLUR_HARD_THRESHOLD)
    soft_thresh = max(hard_thresh, float(settings.BLUR_SOFT_THRESHOLD))

    # 2. Specular glare ratio: contiguous blown-out patches (gray > 245) larger than text spacing
    overexposed = (gray > 245).astype(np.uint8)
    glare_k = max(25, min(height, width) // 10)
    if glare_k % 2 == 0:
        glare_k += 1
    glare_core = cv2.erode(overexposed, np.ones((glare_k, glare_k), np.uint8))
    glare_ratio = float(np.count_nonzero(glare_core)) / float(gray.size)

    # 3. Minimum text resolution
    text_height_px = _estimate_text_block_height(gray)

    # 4. Framing ratio
    framing_ratio = _estimate_framing_ratio(gray)

    warnings: list[str] = []
    blur_warning = False
    warning_metric: str | None = None
    if hard_thresh <= blur_score < soft_thresh:
        blur_warning = True
        warning_metric = "BLUR_RETAKE"
        warnings.append("BLUR_WARNING")

    failed_metric: str | None = None
    if blur_score < hard_thresh:
        failed_metric = "BLUR_RETAKE"
    elif glare_ratio > GLARE_MAX_RATIO:
        failed_metric = "GLARE_RETAKE"
    elif text_height_px < MIN_TEXT_HEIGHT_PX:
        failed_metric = "LOW_RESOLUTION_RETAKE"
    elif framing_ratio < MIN_FRAMING_RATIO:
        failed_metric = "FRAMING_RETAKE"

    passed = failed_metric is None
    return QualityAssessmentResult(
        passed=passed,
        status="PASS" if passed else "UNREADABLE_VIEW_FLAGGED",
        failed_metric=failed_metric,
        blur_score=round(blur_score, 2),
        glare_ratio=round(glare_ratio, 4),
        estimated_text_height_px=round(text_height_px, 2),
        framing_ratio=round(framing_ratio, 4),
        width=width,
        height=height,
        blur_warning=blur_warning,
        warning_metric=warning_metric,
        warnings=tuple(warnings),
    )
