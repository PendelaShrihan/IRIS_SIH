from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models import Inspection, ProductCategory, User

router = APIRouter(prefix="/analytics", tags=["analytics"])

PERIOD_DAYS = {"7d": 7, "30d": 30, "90d": 90}


class DailyActivityItem(BaseModel):
    date: str
    label: str
    total: int
    pass_count: int
    fail_count: int


class CategoryBreakdownItem(BaseModel):
    category_id: str
    category_name: str
    count: int
    compliance_pct: float


class TopViolationItem(BaseModel):
    violation_flag: str
    field_name: str
    count: int


class AnalyticsOut(BaseModel):
    period: str
    total_scans: int
    compliant_count: int
    non_compliant_count: int
    review_required_count: int
    compliance_rate_pct: float
    avg_score_pct: float
    daily_activity: list[DailyActivityItem]
    by_category: list[CategoryBreakdownItem]
    top_violations: list[TopViolationItem]


def _ensure_utc(dt: datetime) -> datetime:
    return dt.replace(tzinfo=timezone.utc) if dt.tzinfo is None else dt.astimezone(timezone.utc)


@router.get("", response_model=AnalyticsOut)
def get_analytics(
    period: str = "7d",
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if period not in PERIOD_DAYS:
        raise HTTPException(status_code=400, detail="Invalid period. Allowed: 7d, 30d, 90d.")

    days = PERIOD_DAYS[period]
    now = datetime.now(timezone.utc)
    since = now - timedelta(days=days)

    query = db.query(Inspection)
    if current_user.role.name not in ("ADMIN", "AUDITOR"):
        query = query.filter(Inspection.officer_id == current_user.id)

    all_rows = query.all()
    rows = [r for r in all_rows if _ensure_utc(r.created_at) >= since]

    total_scans = len(rows)
    compliant_count = sum(1 for r in rows if r.status == "COMPLIANT")
    non_compliant_count = sum(1 for r in rows if r.status == "NON_COMPLIANT")
    review_required_count = sum(
        1 for r in rows if r.status in ("REVIEW_REQUIRED", "REINSPECTION_REQUESTED")
    )

    compliance_rate_pct = round((compliant_count / total_scans) * 100.0, 1) if total_scans else 0.0

    scores: list[float] = []
    for r in rows:
        if r.findings:
            p = sum(1 for f in r.findings if f.status == "PASS")
            scores.append((p / len(r.findings)) * 100.0)
    avg_score_pct = round(sum(scores) / len(scores), 1) if scores else 0.0

    # Daily buckets for the last min(days, 7) days (or full range for 7d)
    bucket_days = 7 if days == 7 else min(days, 14)
    daily_map: dict[str, dict[str, int]] = {}
    day_keys: list[tuple[str, str]] = []
    for offset in range(bucket_days - 1, -1, -1):
        d = (now - timedelta(days=offset)).date()
        iso = d.isoformat()
        label = d.strftime("%a") if bucket_days <= 7 else d.strftime("%d %b")
        daily_map[iso] = {"total": 0, "pass": 0, "fail": 0}
        day_keys.append((iso, label))

    for r in rows:
        d_iso = _ensure_utc(r.created_at).date().isoformat()
        if d_iso in daily_map:
            daily_map[d_iso]["total"] += 1
            if r.status == "COMPLIANT":
                daily_map[d_iso]["pass"] += 1
            elif r.status == "NON_COMPLIANT":
                daily_map[d_iso]["fail"] += 1

    daily_activity = [
        DailyActivityItem(
            date=iso,
            label=label,
            total=daily_map[iso]["total"],
            pass_count=daily_map[iso]["pass"],
            fail_count=daily_map[iso]["fail"],
        )
        for iso, label in day_keys
    ]

    # Category breakdown
    cats_by_id = {c.id: c.name for c in db.query(ProductCategory).all()}
    cat_stats: dict[str, dict[str, int]] = {}
    for r in rows:
        cid = r.category_id or "UNCATEGORIZED"
        bucket = cat_stats.setdefault(cid, {"total": 0, "compliant": 0})
        bucket["total"] += 1
        if r.status == "COMPLIANT":
            bucket["compliant"] += 1

    by_category = [
        CategoryBreakdownItem(
            category_id=cid,
            category_name=cats_by_id.get(cid, "Uncategorized"),
            count=st["total"],
            compliance_pct=round((st["compliant"] / st["total"]) * 100.0, 1) if st["total"] else 0.0,
        )
        for cid, st in sorted(cat_stats.items(), key=lambda item: item[1]["total"], reverse=True)
    ]

    # Top violations
    viol_map: dict[tuple[str, str], int] = {}
    for r in rows:
        for f in r.findings:
            if f.status == "FAIL" or f.violation_flag:
                flag = f.violation_flag or f.rule_code
                key = (flag, f.field_name)
                viol_map[key] = viol_map.get(key, 0) + 1

    top_violations = [
        TopViolationItem(violation_flag=flag, field_name=fname, count=cnt)
        for (flag, fname), cnt in sorted(viol_map.items(), key=lambda x: x[1], reverse=True)[:10]
    ]

    return AnalyticsOut(
        period=period,
        total_scans=total_scans,
        compliant_count=compliant_count,
        non_compliant_count=non_compliant_count,
        review_required_count=review_required_count,
        compliance_rate_pct=compliance_rate_pct,
        avg_score_pct=avg_score_pct,
        daily_activity=daily_activity,
        by_category=by_category,
        top_violations=top_violations,
    )
