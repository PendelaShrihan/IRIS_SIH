from dataclasses import asdict, dataclass
from datetime import date
import re
from typing import Any

from app.services.ocr_pipeline import OcrToken

TOKEN_MIN_CONFIDENCE = 0.50
VERTICAL_IOU_THRESHOLD = 0.70
ANCHOR_MAX_LEVENSHTEIN = 2

STATUTORY_UNITS = {"g", "kg", "ml", "l", "n", "units"}
NON_STATUTORY_UNITS = {"lbs", "lb", "oz", "fl oz"}
UNIT_ALIASES = {
    "gms": "g",
    "gm": "g",
    "grams": "g",
    "gram": "g",
    "g": "g",
    "kgs": "kg",
    "kg": "kg",
    "kilograms": "kg",
    "ml": "ml",
    "millilitres": "ml",
    "milliliters": "ml",
    "l": "l",
    "ltr": "l",
    "ltrs": "l",
    "litres": "l",
    "liters": "l",
    "litre": "l",
    "liter": "l",
    "n": "N",
    "units": "units",
    "unit": "units",
    "pcs": "units",
}

ANCHOR_LEXICONS: dict[str, list[str]] = {
    "mrp": ["MRP", "M.R.P", "Max Ret Price", "Maximum Retail Price", "अधिकतम खुदरा मूल्य"],
    "net_quantity": ["Net Qty", "Net Vol", "Net Weight", "Net Wt", "शुद्ध मात्रा"],
    "manufacture_date": ["Date of Manufacture", "Date of Mfg", "Mfg Date", "Mfd", "MFG DATE", "Packed", "Pkd Date", "Pkd.", "Pkd", "निर्माण तिथि"],
    "expiry_date": ["Exp Date", "Expiry Date", "Exp.", "Exp", "Best Before", "Use By", "समाप्ति तिथि"],
    "manufacturer": ["Manufactured & Marketed by", "Mfg by", "Mfd by", "Manufactured by", "Packed by", "Marketed by", "निर्मित"],
    "consumer_care": ["Customer Care Details", "Consumer Care", "Customer Care", "Helpline", "Toll Free"],
    "generic_name": ["Generic Name", "Commodity", "Product Name"],
}

MONTH_MAP = {
    "jan": 1, "january": 1, "feb": 2, "february": 2, "mar": 3, "march": 3,
    "apr": 4, "april": 4, "may": 5, "jun": 6, "june": 6,
    "jul": 7, "july": 7, "aug": 8, "august": 8, "sep": 9, "sept": 9, "september": 9,
    "oct": 10, "october": 10, "nov": 11, "november": 11, "dec": 12, "december": 12,
}

_OCR_DIGIT_TRANS = str.maketrans({
    "O": "0",
    "o": "0",
    "Q": "0",
    "D": "0",
    "I": "1",
    "l": "1",
    "|": "1",
    "S": "5",
    "s": "5",
    "B": "8",
    "Z": "2",
    "z": "2",
})
_CONFUSION_DIGIT_CHARS = set("0123456789OoQDIIl|SsBZz")


def _translate_numeric_span(span: str, *, allow_all_confusion: bool = False) -> str:
    """Map visual OCR confusions (O->0, I/l->1, S->5, B->8, Z->2) only inside numeric spans."""
    has_digit = any(ch.isdigit() for ch in span)
    if not has_digit and not allow_all_confusion:
        return span
    return span.translate(_OCR_DIGIT_TRANS)


def normalize_numeric_ocr_span(text: str, *, field_scope: str = "generic") -> str:
    """Field-scoped OCR numeric confusion normalizer for MRP, net weight, FSSAI, barcode, and dates."""
    if not text:
        return text

    if field_scope == "net_quantity":
        unit_pat = (
            r"(?P<num>[0-9OoQDIl|SsBZz]+(?:[.,][0-9OoQDIl|SsBZz]+)?)"
            r"(?P<gap>\s*)(?P<unit>fl\s*oz|lbs|lb|oz|kgs?|kilograms?|gms?|grams?|g|"
            r"ml|millilit(?:res|ers)|ltrs?|lit(?:res|ers|re|er)|l|units?|pcs|N)\b"
        )
        def _repl_qty(m: re.Match[str]) -> str:
            num_raw = m.group("num").replace(",", ".")
            fixed = _translate_numeric_span(num_raw, allow_all_confusion=num_raw in {"l", "I"})
            return f"{fixed}{m.group('gap')}{m.group('unit')}"
        out = re.sub(unit_pat, _repl_qty, text, flags=re.IGNORECASE)
        if out != text:
            return out
        return re.sub(r"\b[0-9OoQDIl|SsBZz]+(?:[.,][0-9OoQDIl|SsBZz]+)?\b", lambda m: _translate_numeric_span(m.group(0)), text)

    if field_scope in ("date", "manufacture_date", "expiry_date"):
        def _repl_date_part(m: re.Match[str]) -> str:
            seg = m.group(0)
            if seg.isalpha() and len(seg) >= 3 and seg.lower() in MONTH_MAP:
                return seg
            return _translate_numeric_span(seg)
        # Normalize day/year numeric tokens around separators while keeping 3+ letter month words intact
        out = re.sub(
            r"(?<!\w)([0-9OoQDIl|SsBZz]{1,4})(?=[-/\s.])|(?<=[-/\s.])([0-9OoQDIl|SsBZz]{2,4})(?!\w)",
            lambda m: _repl_date_part(m),
            text,
        )
        return out

    if field_scope in ("barcode", "fssai"):
        def _repl_code(m: re.Match[str]) -> str:
            seg = m.group(0)
            digit_ratio = sum(ch.isdigit() for ch in seg) / float(len(seg))
            if digit_ratio >= 0.5:
                return seg.translate(_OCR_DIGIT_TRANS)
            return seg
        return re.sub(r"\b[0-9OoQDIl|SsBZz]{8,16}\b", _repl_code, text)

    if field_scope == "mrp":
        def _repl_mrp(m: re.Match[str]) -> str:
            seg = m.group(0).replace(",", "")
            return _translate_numeric_span(seg)
        return re.sub(r"[0-9OoQDIl|SsBZz]+(?:[.,][0-9OoQDIl|SsBZz]{1,2})?", _repl_mrp, text)

    return re.sub(r"\b[0-9OoQDIl|SsBZz]+(?:[.,][0-9OoQDIl|SsBZz]+)?\b", lambda m: _translate_numeric_span(m.group(0)), text)


@dataclass(frozen=True)
class NormalizedToken:
    text: str
    bbox_norm: list[int]  # 1000x1000 normalized [x_min, y_min, x_max, y_max]
    confidence: float
    surface_layer: str


@dataclass(frozen=True)
class ExtractedFieldCandidate:
    field_name: str
    raw_value: str
    canonical_value: str | None
    unit: str | None
    si_base_value: float | None
    si_base_unit: str | None
    confidence: float
    bbox_norm: list[int]
    surface_layer: str
    status: str  # "VALID" | "MISSING" | "NON_COMPLIANT"
    violation_flag: str | None = None

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


def levenshtein_distance(a: str, b: str) -> int:
    a, b = a.lower().strip(), b.lower().strip()
    if a == b:
        return 0
    if not a:
        return len(b)
    if not b:
        return len(a)
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a, start=1):
        curr = [i]
        for j, cb in enumerate(b, start=1):
            cost = 0 if ca == cb else 1
            curr.append(min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost))
        prev = curr
    return prev[-1]


def normalize_bbox(bbox: list[int], frame_w: int, frame_h: int) -> list[int]:
    if frame_w <= 0 or frame_h <= 0:
        return [0, 0, 0, 0]
    return [
        int(bbox[0] / frame_w * 1000),
        int(bbox[1] / frame_h * 1000),
        int(bbox[2] / frame_w * 1000),
        int(bbox[3] / frame_h * 1000),
    ]


def vertical_overlap(b1: list[int], b2: list[int]) -> float:
    h1 = max(1, b1[3] - b1[1])
    h2 = max(1, b2[3] - b2[1])
    inter = max(0, min(b1[3], b2[3]) - max(b1[1], b2[1]))
    return inter / float(min(h1, h2))


def build_logical_lines(tokens: list[NormalizedToken]) -> list[list[NormalizedToken]]:
    """Group tokens into logical lines via vertical IoU overlap > 0.70."""
    sorted_toks = sorted(tokens, key=lambda t: (t.bbox_norm[1], t.bbox_norm[0]))
    lines: list[list[NormalizedToken]] = []
    for tok in sorted_toks:
        placed = False
        for line in lines:
            if vertical_overlap(line[0].bbox_norm, tok.bbox_norm) > VERTICAL_IOU_THRESHOLD:
                line.append(tok)
                placed = True
                break
        if not placed:
            lines.append([tok])
    for line in lines:
        line.sort(key=lambda t: t.bbox_norm[0])
    return lines


def _matches_anchor(text: str, anchors: list[str]) -> str | None:
    norm_text = re.sub(r"[.:]", "", text.lower())
    compact_text = re.sub(r"[\s.:/&_-]", "", text.lower())
    words = re.findall(r"[\w]+", norm_text)
    for anchor in anchors:
        al = re.sub(r"[.:]", "", anchor.lower()).strip()
        if not al:
            continue
        if al in norm_text:
            return anchor
        compact_al = re.sub(r"[\s.:/&_-]", "", al)
        if len(compact_al) >= 5 and compact_al in compact_text:
            return anchor
        # Scale Levenshtein tolerance by anchor length so short 3-char anchors (MRP, Mfd) don't cross-match
        max_dist = 1 if len(al) <= 4 else ANCHOR_MAX_LEVENSHTEIN
        anchor_len = len(al.split())
        for i in range(max(1, len(words) - anchor_len + 1)):
            chunk = " ".join(words[i : i + anchor_len])
            if levenshtein_distance(chunk, al) <= max_dist:
                return anchor
    return None


def _is_non_value_header(text: str) -> bool:
    t = text.strip()
    if t.endswith(":") and not any(ch.isdigit() for ch in t):
        return True
    compact = re.sub(r"[\s.:/&_-]", "", t.lower())
    if compact in {"lotno", "batchno", "usp", "uspe", "inclofalltaxes", "mrp", "netwt", "useby", "dateofmfg"}:
        return True
    return False


def _is_instruction_prose(text: str) -> bool:
    u = re.sub(r"\s+", " ", text.upper())
    return any(
        cue in u
        for cue in (
            "WHICHEVER",
            "EARLIER",
            "WHICHEVERISEARLER",
            "SEE BELOW",
            "SEEBELOW",
            "ONCE OPENED",
            "APPRECIATE YOUR",
        )
    )


def _has_contact_details(text: str) -> bool:
    t = text.strip()
    digits = re.sub(r"\D", "", t)
    if "@" in t or re.search(r"\b(?:www\.|https?://|\.[a-z]{2,3}\b)", t, re.IGNORECASE):
        return True
    if len(digits) >= 7:
        return True
    return False


def _find_spatial_value(
    anchor_tok: NormalizedToken,
    all_tokens: list[NormalizedToken],
    *,
    field_name: str = "",
    is_numeric: bool = False,
    eps_y: int = 55,
    eps_x: int = 90,
) -> NormalizedToken | None:
    ax1, ay1, ax2, ay2 = anchor_tok.bbox_norm
    ay_c = (ay1 + ay2) / 2.0
    ax_c = (ax1 + ax2) / 2.0

    search_eps_y = max(eps_y, 140) if field_name == "consumer_care" else eps_y
    search_eps_x = max(eps_x, 220) if field_name == "consumer_care" else eps_x

    best_horiz: NormalizedToken | None = None
    best_horiz_dist = float("inf")
    best_vert: NormalizedToken | None = None
    best_vert_dist = float("inf")
    best_care_contact: NormalizedToken | None = None
    best_care_dist = float("inf")

    for cand in all_tokens:
        if cand is anchor_tok or cand.surface_layer != anchor_tok.surface_layer:
            continue
        if _is_non_value_header(cand.text):
            continue
        if is_numeric:
            norm_scope = field_name or "generic"
            if not any(ch.isdigit() for ch in normalize_numeric_ocr_span(cand.text, field_scope=norm_scope)):
                continue
        if field_name == "mrp" and re.search(r"\d{5,}/", cand.text):
            continue
        if field_name in ("manufacture_date", "expiry_date"):
            if re.search(r"(?:fssai|lic\s*[:.]?\s*no)", cand.text, re.IGNORECASE):
                continue
            cand_date_text = normalize_numeric_ocr_span(cand.text, field_scope="date")
            if not re.search(
                r"(\d{1,2}[-/]\d{2,4}|\d{1,2}[-/\s.][A-Za-z0-9]{3,9}[-/\s.]\d{2,4}|20\d{2}|[A-Za-z]{3,9}\s+20\d{2})",
                cand_date_text,
            ):
                continue

        cx1, cy1, cx2, cy2 = cand.bbox_norm
        cy_c = (cy1 + cy2) / 2.0
        cx_c = (cx1 + cx2) / 2.0

        if field_name == "consumer_care" and _has_contact_details(cand.text):
            same_or_below = cy1 >= ay1 - 20 and abs(cx_c - ax_c) <= search_eps_x
            if same_or_below:
                d = max(0.0, cy1 - ay2) + abs(cx_c - ax_c) * 0.4
                if d < best_care_dist:
                    best_care_dist = d
                    best_care_contact = cand

        # Horizontal right on same line (preferred)
        if cx1 >= ax2 - 5 and abs(cy_c - ay_c) <= search_eps_y:
            dist = cx1 - ax2 + abs(cy_c - ay_c) * 0.5
            if dist < best_horiz_dist:
                best_horiz_dist = dist
                best_horiz = cand
        # Vertical below
        elif cy1 >= ay2 - 5 and abs(cx_c - ax_c) <= search_eps_x:
            dist = (cy1 - ay2) + abs(cx_c - ax_c) * 0.5
            if dist < best_vert_dist:
                best_vert_dist = dist
                best_vert = cand

    if field_name == "consumer_care" and best_care_contact is not None:
        return best_care_contact
    return best_horiz if best_horiz is not None else best_vert


def normalize_mrp(raw: str) -> tuple[str | None, str | None, str, str | None]:
    cleaned = normalize_numeric_ocr_span(raw, field_scope="mrp")
    m_lead = re.match(r"^\s*(\d+(?:\.\d{1,2})?)\s*[:;]?\s*(?:Rs\.?|₹|U[S5]P)\b", cleaned, re.IGNORECASE)
    m = m_lead or re.search(r"(?:Rs\.?|₹|\bMRP\b)\s*[.:/-]?\s*(\d+(?:\.\d{1,2})?)", cleaned, re.IGNORECASE)
    if not m:
        m = re.search(r"(\d+(?:\.\d{1,2})?)", cleaned)
    if not m:
        return None, None, "MISSING", None
    val = f"{float(m.group(1)):.2f}"
    return val, "INR", "VALID", None


def normalize_net_quantity(raw: str) -> tuple[str | None, str | None, float | None, str | None, str, str | None]:
    cleaned = normalize_numeric_ocr_span(raw, field_scope="net_quantity")
    m = re.search(
        r"(\d+(?:\.\d+)?)\s*(fl\s*oz|lbs|lb|oz|kg|kgs|kilograms|gms|gm|grams|gram|g|ml|millilitres|milliliters|ltrs|ltr|litres|liters|litre|liter|l|units|unit|pcs|N)\b",
        cleaned,
        re.IGNORECASE,
    )
    if not m:
        # Check if numeric is present without unit
        num_only = re.search(r"\b(\d+(?:\.\d+)?)\b", cleaned)
        if num_only:
            return num_only.group(1), None, None, None, "NON_COMPLIANT", "NON_STANDARD_UNIT_DECLARATION"
        return None, None, None, None, "MISSING", None

    num = float(m.group(1))
    raw_unit = re.sub(r"\s+", " ", m.group(2).strip().lower())
    if raw_unit in NON_STATUTORY_UNITS:
        return str(num), raw_unit, None, None, "NON_COMPLIANT", "NON_STANDARD_UNIT_DECLARATION"

    unit = UNIT_ALIASES.get(raw_unit, raw_unit)
    if unit.lower() not in STATUTORY_UNITS:
        return str(num), raw_unit, None, None, "NON_COMPLIANT", "NON_STANDARD_UNIT_DECLARATION"

    si_val = num
    si_unit = unit
    if unit == "kg":
        si_val = num * 1000.0
        si_unit = "g"
    elif unit == "l":
        si_val = num * 1000.0
        si_unit = "ml"

    return f"{num:g}", unit, round(si_val, 4), si_unit, "VALID", None


def _parse_month_token(tok: str) -> int | None:
    t = tok.strip().lower()
    if t in MONTH_MAP:
        return MONTH_MAP[t]
    mapped = t.translate(str.maketrans({"5": "s", "0": "o", "1": "i", "2": "z", "8": "b"}))
    if mapped in MONTH_MAP:
        return MONTH_MAP[mapped]
    short_months = ("jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec")
    if len(mapped) == 2:
        prefix_matches = [m for m in short_months if m.startswith(mapped)]
        if len(prefix_matches) == 1:
            return MONTH_MAP[prefix_matches[0]]
    if len(t) == 3 and any(ch.isdigit() for ch in t):
        close = [m for m in short_months if levenshtein_distance(mapped, m) == 1]
        if len(close) == 1:
            return MONTH_MAP[close[0]]
    return None


def _valid_gs1_check_digit(digits: str) -> bool:
    """Validate standard GS1 Mod-10 check digit for 12/13/14-digit barcodes."""
    if len(digits) not in (12, 13, 14) or not digits.isdigit():
        return False
    body = [int(ch) for ch in digits[:-1]]
    total = sum(d * (3 if idx % 2 == 0 else 1) for idx, d in enumerate(reversed(body)))
    return ((10 - (total % 10)) % 10) == int(digits[-1])


def normalize_barcode_digits(digits: str) -> str | None:
    """Normalize OCR-read barcode digit sequences, trimming single edge guard-bar artifacts ('1'/'7')."""
    if not digits.isdigit():
        return None
    if 12 <= len(digits) <= 14:
        return digits
    if len(digits) == 15:
        for cand in (digits[:-1], digits[1:], digits[:-2], digits[1:-1], digits[2:]):
            if _valid_gs1_check_digit(cand):
                return cand
        if digits[-1] in ("1", "7"):
            return digits[:-1]
        if digits[0] in ("1", "7"):
            return digits[1:]
    return None


def normalize_date(raw: str, *, forbid_future: bool = False, today: date | None = None) -> tuple[str | None, str, str | None]:
    ref_today = today or date.today()
    cleaned = normalize_numeric_ocr_span(raw, field_scope="date")
    iso_val: str | None = None

    # ISO YYYY-MM-DD
    m_iso = re.search(r"\b(20\d{2})[-/](\d{1,2})[-/](\d{1,2})\b", cleaned)
    if m_iso:
        y, mo, d = int(m_iso.group(1)), int(m_iso.group(2)), int(m_iso.group(3))
        try:
            iso_val = date(y, mo, d).isoformat()
        except ValueError:
            iso_val = None

    # DD/MMM/YY or DD-MMM-YYYY (handles dot-matrix OCR like 19/SEP/26, 19/5ER/26, or 19/5E/27)
    if iso_val is None:
        m_dmomy = re.search(r"\b(\d{1,2})[-/\s.]([A-Za-z0-9]{2,9})[-/\s.](\d{2,4})\b", cleaned)
        if m_dmomy and not m_dmomy.group(2).isdigit():
            d = int(m_dmomy.group(1))
            mo = _parse_month_token(m_dmomy.group(2))
            y = int(m_dmomy.group(3))
            if y < 100:
                y += 2000
            if mo is not None:
                try:
                    iso_val = date(y, mo, d).isoformat()
                except ValueError:
                    iso_val = None

    # DD/MM/YYYY or MM/YYYY
    if iso_val is None:
        m_dmy = re.search(r"\b(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})\b", cleaned)
        if m_dmy:
            d, mo, y = int(m_dmy.group(1)), int(m_dmy.group(2)), int(m_dmy.group(3))
            if y < 100:
                y += 2000
            try:
                iso_val = date(y, mo, d).isoformat()
            except ValueError:
                iso_val = None

    if iso_val is None:
        m_my = re.search(r"\b(\d{1,2})[-/](20\d{2})\b", cleaned)
        if m_my:
            mo, y = int(m_my.group(1)), int(m_my.group(2))
            if 1 <= mo <= 12:
                iso_val = date(y, mo, 1).isoformat()

    if iso_val is None:
        m_mon = re.search(r"\b([A-Za-z]{3,9})\s+(20\d{2})\b", cleaned)
        if m_mon:
            mo = MONTH_MAP.get(m_mon.group(1).lower())
            y = int(m_mon.group(2))
            if mo:
                iso_val = date(y, mo, 1).isoformat()

    if iso_val is None:
        return None, "MISSING", None

    if forbid_future and date.fromisoformat(iso_val) > ref_today:
        return iso_val, "NON_COMPLIANT", "POST_DATED_PACKAGING"

    return iso_val, "VALID", None


def extract_fields_from_tokens(
    tokens: list[OcrToken],
    frame_w: int,
    frame_h: int,
    *,
    today: date | None = None,
) -> list[ExtractedFieldCandidate]:
    """Stage 4: Noise filter -> 1000x1000 norm -> line clustering -> anchor + K-NN -> canonical normalization."""
    filtered = [
        NormalizedToken(
            text=t.text.strip(),
            bbox_norm=normalize_bbox(t.bbox, frame_w, frame_h),
            confidence=t.confidence,
            surface_layer=t.surface_layer,
        )
        for t in tokens
        if t.confidence >= TOKEN_MIN_CONFIDENCE and t.text.strip()
    ]

    lines = build_logical_lines(filtered)
    candidates: list[ExtractedFieldCandidate] = []

    # Collect known FSSAI / Lic license regions and digit strings so cropped license tokens aren't misread as barcodes
    lic_digit_strings = [
        re.sub(r"\D", "", normalize_numeric_ocr_span(tok.text, field_scope="fssai"))
        for tok in filtered
        if re.search(r"(?:fssai|fssa['`]?|lic\s*[:.]?\s*no|\blic\b)", tok.text, re.IGNORECASE)
    ]
    fssai_anchors = [
        tok for tok in filtered
        if re.search(r"(?:fssai|fssa['`]?|lic\s*[:.]?\s*no|\blic\b)", tok.text, re.IGNORECASE)
    ]

    def _is_fssai_number(digits: str, cand_tok: NormalizedToken) -> bool:
        if any(digits in lic_d for lic_d in lic_digit_strings if len(lic_d) >= 12):
            return True
        for ft in fssai_anchors:
            if cand_tok.surface_layer == ft.surface_layer:
                dy = cand_tok.bbox_norm[1] - ft.bbox_norm[1]
                if -15 <= dy <= 55 and abs(cand_tok.bbox_norm[0] - ft.bbox_norm[0]) <= 220:
                    return True
        return False

    # Also detect barcode (EAN-13 / UPC-A), skipping FSSAI license numbers and merging split digit groups per line
    seen_barcodes: set[str] = set()
    for line in lines:
        line_joined = " ".join(t.text for t in line)
        if re.search(r"(?:fssai|fssa['`]?|lic\s*[:.]?\s*no|\blic\b)", line_joined, re.IGNORECASE):
            continue
        digit_parts = [
            (t, normalize_numeric_ocr_span(t.text, field_scope="barcode").strip())
            for t in line
        ]
        digit_parts = [(t, norm_p) for t, norm_p in digit_parts if re.fullmatch(r"\d{4,10}", norm_p)]
        if len(digit_parts) >= 2:
            merged_digits = normalize_barcode_digits("".join(norm_p for _, norm_p in digit_parts))
            if merged_digits and merged_digits not in seen_barcodes:
                if _is_fssai_number(merged_digits, digit_parts[0][0]):
                    continue
                seen_barcodes.add(merged_digits)
                candidates.append(
                    ExtractedFieldCandidate(
                        field_name="barcode",
                        raw_value=merged_digits,
                        canonical_value=merged_digits,
                        unit=None,
                        si_base_value=None,
                        si_base_unit=None,
                        confidence=min(t.confidence for t, _ in digit_parts),
                        bbox_norm=digit_parts[0][0].bbox_norm,
                        surface_layer=digit_parts[0][0].surface_layer,
                        status="VALID",
                    )
                )
    for tok in filtered:
        if re.search(r"(?:fssai|fssa['`]?|lic\s*[:.]?\s*no|\blic\b)", tok.text, re.IGNORECASE):
            continue
        tok_barcode_norm = normalize_numeric_ocr_span(tok.text, field_scope="barcode")
        m_bar = re.search(r"\b(\d{12,15})\b", tok_barcode_norm)
        norm_bar = normalize_barcode_digits(m_bar.group(1)) if m_bar else None
        if norm_bar and norm_bar not in seen_barcodes:
            if _is_fssai_number(norm_bar, tok):
                continue
            seen_barcodes.add(norm_bar)
            candidates.append(
                ExtractedFieldCandidate(
                    field_name="barcode",
                    raw_value=norm_bar,
                    canonical_value=norm_bar,
                    unit=None,
                    si_base_value=None,
                    si_base_unit=None,
                    confidence=tok.confidence,
                    bbox_norm=tok.bbox_norm,
                    surface_layer=tok.surface_layer,
                    status="VALID",
                )
            )

    # Sort (field_name, anchor) by anchor length descending so specific anchors ("Mfd by") beat short ones ("Mfd")
    ranked_anchors = sorted(
        ((fname, anchor) for fname, alist in ANCHOR_LEXICONS.items() for anchor in alist),
        key=lambda pair: len(pair[1]),
        reverse=True,
    )

    for line in lines:
        for tok in line:
            if _is_instruction_prose(tok.text):
                continue
            for field_name, anchor in ranked_anchors:
                matched_anchor = _matches_anchor(tok.text, [anchor])
                if not matched_anchor:
                    continue

                # Check if value is inline in the same token after the anchor
                anchor_pattern = r"[\s.:/-]*".join(re.escape(ch) for ch in re.sub(r"[.:]", "", matched_anchor))
                stripped = re.sub(anchor_pattern, "", tok.text, flags=re.IGNORECASE).strip(" :.-")
                is_numeric_field = field_name in ("mrp", "net_quantity", "manufacture_date", "expiry_date")
                if field_name == "consumer_care":
                    has_inline_val = _has_contact_details(stripped)
                else:
                    norm_stripped = normalize_numeric_ocr_span(stripped, field_scope=field_name) if is_numeric_field else stripped
                    has_inline_val = (
                        any(ch.isdigit() for ch in norm_stripped)
                        if is_numeric_field
                        else (len(stripped) >= 2 and any(ch.isalnum() for ch in stripped))
                    )
                val_tok = tok if has_inline_val else None
                if val_tok is None:
                    val_tok = _find_spatial_value(
                        tok,
                        filtered,
                        field_name=field_name,
                        is_numeric=is_numeric_field,
                    )

                if val_tok is None:
                    continue

                raw_val = val_tok.text
                conf = min(tok.confidence, val_tok.confidence)

                if field_name == "mrp":
                    cval, unit, status, vflag = normalize_mrp(raw_val)
                    if cval is None:
                        continue
                    candidates.append(
                        ExtractedFieldCandidate(
                            field_name="mrp",
                            raw_value=raw_val,
                            canonical_value=cval,
                            unit=unit,
                            si_base_value=float(cval) if cval else None,
                            si_base_unit=unit,
                            confidence=conf,
                            bbox_norm=val_tok.bbox_norm,
                            surface_layer=val_tok.surface_layer,
                            status=status,
                            violation_flag=vflag,
                        )
                    )
                elif field_name == "net_quantity":
                    cval, unit, si_val, si_unit, status, vflag = normalize_net_quantity(raw_val)
                    candidates.append(
                        ExtractedFieldCandidate(
                            field_name="net_quantity",
                            raw_value=raw_val,
                            canonical_value=cval,
                            unit=unit,
                            si_base_value=si_val,
                            si_base_unit=si_unit,
                            confidence=conf,
                            bbox_norm=val_tok.bbox_norm,
                            surface_layer=val_tok.surface_layer,
                            status=status,
                            violation_flag=vflag,
                        )
                    )
                elif field_name in ("manufacture_date", "expiry_date"):
                    cval, status, vflag = normalize_date(
                        raw_val,
                        forbid_future=(field_name == "manufacture_date"),
                        today=today,
                    )
                    if cval is None:
                        continue
                    candidates.append(
                        ExtractedFieldCandidate(
                            field_name=field_name,
                            raw_value=raw_val,
                            canonical_value=cval,
                            unit="ISO_DATE",
                            si_base_value=None,
                            si_base_unit=None,
                            confidence=conf,
                            bbox_norm=val_tok.bbox_norm,
                            surface_layer=val_tok.surface_layer,
                            status=status,
                            violation_flag=vflag,
                        )
                    )
                else:
                    if field_name == "consumer_care" and ("@" in raw_val or _has_contact_details(raw_val)):
                        clean_text = raw_val
                    else:
                        clean_text = stripped if val_tok is tok else raw_val
                    if field_name == "consumer_care":
                        clean_text = re.sub(r"\(\s*\)|（\s*）|\[\s*\]", "", clean_text).strip(" :-")
                    candidates.append(
                        ExtractedFieldCandidate(
                            field_name=field_name,
                            raw_value=raw_val,
                            canonical_value=clean_text,
                            unit=None,
                            si_base_value=None,
                            si_base_unit=None,
                            confidence=conf,
                            bbox_norm=val_tok.bbox_norm,
                            surface_layer=val_tok.surface_layer,
                            status="VALID",
                        )
                    )
                break  # One token matches at most one anchor field

    # Disambiguate vertically shifted MFG / EXP inkjet stamps when both anchors collide on one date token
    mfg_idx = next((i for i, c in enumerate(candidates) if c.field_name == "manufacture_date"), None)
    exp_idx = next((i for i, c in enumerate(candidates) if c.field_name == "expiry_date"), None)
    if mfg_idx is not None and exp_idx is not None:
        mfg_c = candidates[mfg_idx]
        exp_c = candidates[exp_idx]
        if mfg_c.surface_layer == exp_c.surface_layer and mfg_c.canonical_value == exp_c.canonical_value:
            col_x = exp_c.bbox_norm[0]
            col_y = exp_c.bbox_norm[1]
            col_dates: list[tuple[NormalizedToken, str]] = []
            for tok in filtered:
                if tok.surface_layer != exp_c.surface_layer:
                    continue
                if abs(tok.bbox_norm[0] - col_x) <= 80 and abs(tok.bbox_norm[1] - col_y) <= 150:
                    iso_d, _, _ = normalize_date(tok.text, forbid_future=False, today=today)
                    if iso_d is not None:
                        col_dates.append((tok, iso_d))
            col_dates.sort(key=lambda pair: pair[0].bbox_norm[1])
            if len(col_dates) >= 2 and col_dates[0][1] != col_dates[-1][1]:
                top_tok, _ = col_dates[0]
                bot_tok, _ = col_dates[-1]
                mfg_iso, mfg_status, mfg_flag = normalize_date(top_tok.text, forbid_future=True, today=today)
                exp_iso, exp_status, exp_flag = normalize_date(bot_tok.text, forbid_future=False, today=today)
                candidates[mfg_idx] = ExtractedFieldCandidate(
                    field_name="manufacture_date",
                    raw_value=top_tok.text,
                    canonical_value=mfg_iso,
                    unit="ISO_DATE",
                    si_base_value=None,
                    si_base_unit=None,
                    confidence=top_tok.confidence,
                    bbox_norm=top_tok.bbox_norm,
                    surface_layer=top_tok.surface_layer,
                    status=mfg_status,
                    violation_flag=mfg_flag,
                )
                candidates[exp_idx] = ExtractedFieldCandidate(
                    field_name="expiry_date",
                    raw_value=bot_tok.text,
                    canonical_value=exp_iso,
                    unit="ISO_DATE",
                    si_base_value=None,
                    si_base_unit=None,
                    confidence=bot_tok.confidence,
                    bbox_norm=bot_tok.bbox_norm,
                    surface_layer=bot_tok.surface_layer,
                    status=exp_status,
                    violation_flag=exp_flag,
                )

    # Fallback recovery for manufacturer when anchor prefix (e.g. "Mfd & Mkt by:") is garbled in small print
    if not any(c.field_name == "manufacturer" for c in candidates):
        mfg_tok: NormalizedToken | None = None
        for tok in filtered:
            u = tok.text.upper()
            if re.search(r"\b(?:PVT|LTD|LLP|LIMITED|PRIVATE)\b", u) or (
                any(k in u for k in ("FOODS", "INDUSTRIES", "FOODPARK", "FOOD PARK", "PVTLTD"))
                and not any(bad in u for bad in ("PACKAGING", "PROBIOTIC"))
            ):
                mfg_tok = tok
                break
        if mfg_tok is not None:
            cleaned_mfg = re.sub(r"^[^A-Za-z0-9]*(?:[A-Z&.\s:]{1,20}BY\s*[:\-]\s*)", "", mfg_tok.text, flags=re.IGNORECASE).strip(" :.-")
            # Merge immediate continuation line below containing address/state/pin
            addr_next: NormalizedToken | None = None
            for cand in filtered:
                if cand is mfg_tok or cand.surface_layer != mfg_tok.surface_layer:
                    continue
                dy = cand.bbox_norm[1] - mfg_tok.bbox_norm[3]
                if -5 <= dy <= 55 and abs(cand.bbox_norm[0] - mfg_tok.bbox_norm[0]) <= 120:
                    cu = cand.text.upper()
                    if any(k in cu for k in ("PLOT", "PHASE", "ROAD", "HOBLI", "INDIA", "KARNATAKA", "MAHARASHTRA", "DELHI", "GUJARAT", "TAMIL", "BENGALURU", "MUMBAI")) or re.search(r"\d{3,6}", cu):
                        if not _is_non_value_header(cand.text) and "NET" not in cu and "FSSAI" not in cu and "LIC" not in cu:
                            addr_next = cand
                            break
            full_mfg = f"{cleaned_mfg}, {addr_next.text}" if addr_next else cleaned_mfg
            full_mfg = full_mfg.strip(" ,.-")
            if len(full_mfg) >= 4:
                candidates.append(
                    ExtractedFieldCandidate(
                        field_name="manufacturer",
                        raw_value=mfg_tok.text,
                        canonical_value=full_mfg,
                        unit=None,
                        si_base_value=None,
                        si_base_unit=None,
                        confidence=mfg_tok.confidence,
                        bbox_norm=mfg_tok.bbox_norm,
                        surface_layer=mfg_tok.surface_layer,
                        status="VALID",
                    )
                )

    # Fallback recovery for generic_name / commodity when "COMMODITY:" has minor OCR prefix corruption or standalone food class
    if not any(c.field_name == "generic_name" for c in candidates):
        gen_tok: NormalizedToken | None = None
        gen_val: str | None = None
        for tok in filtered:
            m_comm = re.search(r"(?:C?O?M{0,2}O?D|J?D?O)ITY\s*[:\-]\s*(.+)", tok.text, re.IGNORECASE)
            if m_comm:
                val = m_comm.group(1).strip(" .:-")
                val = re.sub(r"^\d+(?:\.\d+)?\s*", "", val)
                val = re.sub(r"PRDBIDTICFOOD", "PROBIOTIC FOOD", val, flags=re.IGNORECASE)
                val = re.sub(r"PROBIOTICFOOD", "PROBIOTIC FOOD", val, flags=re.IGNORECASE)
                if len(val) >= 3:
                    gen_tok = tok
                    gen_val = val
                    break
        if gen_tok is None:
            for tok in filtered:
                if tok.confidence >= 0.75 and re.search(r"\b(?:PROBIOTIC\s*FOOD|PROPRIETARY\s*FOOD|READY\s*TO\s*(?:EAT|COOK)|BREAKFAST\s*CEREAL)\b", tok.text, re.IGNORECASE):
                    gen_tok = tok
                    gen_val = re.sub(r"PROBIOTICFOOD", "PROBIOTIC FOOD", tok.text.strip(" .:-"), flags=re.IGNORECASE)
                    break
        if gen_tok is not None and gen_val:
            candidates.append(
                ExtractedFieldCandidate(
                    field_name="generic_name",
                    raw_value=gen_tok.text,
                    canonical_value=gen_val,
                    unit=None,
                    si_base_value=None,
                    si_base_unit=None,
                    confidence=gen_tok.confidence,
                    bbox_norm=gen_tok.bbox_norm,
                    surface_layer=gen_tok.surface_layer,
                    status="VALID",
                )
            )

    # Fallback recovery for MRP in USP / see-below inkjet blocks (e.g. "110:U5P 0.37/")
    if not any(c.field_name == "mrp" for c in candidates):
        for tok in filtered:
            m_usp = re.match(r"^\s*(?:Rs\.?|₹)?\s*(\d+(?:\.\d{1,2})?)\s*[:;]?\s*(?:Rs\.?|₹|U[S5]P)\b", tok.text, re.IGNORECASE)
            if m_usp:
                cval, unit, status, vflag = normalize_mrp(tok.text)
                if cval is not None:
                    candidates.append(
                        ExtractedFieldCandidate(
                            field_name="mrp",
                            raw_value=tok.text,
                            canonical_value=cval,
                            unit=unit,
                            si_base_value=float(cval),
                            si_base_unit=unit,
                            confidence=tok.confidence,
                            bbox_norm=tok.bbox_norm,
                            surface_layer=tok.surface_layer,
                            status=status,
                            violation_flag=vflag,
                        )
                    )
                    break

    return candidates
