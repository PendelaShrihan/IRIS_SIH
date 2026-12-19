from datetime import date, datetime, timedelta, timezone
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Request, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.api.deps import record_audit, require_role
from app.db.session import get_db
from app.models import (
    AuditLog,
    ConsumerComplaint,
    Finding,
    Inspection,
    ProductCategory,
    Rule,
    RuleApplicability,
    RuleSet,
    RuleVersion,
    User,
)
from app.services.rule_compiler import RuleCompilationError, compile_yaml_rules

router = APIRouter(prefix="/admin", tags=["admin"])


class CompileYamlRequest(BaseModel):
    yaml_source: str


class RuleOut(BaseModel):
    id: str
    rule_code: str
    field_name: str
    primitive: str
    severity: str
    constraint_json: dict[str, Any]
    description: str | None
    violations_30d: int = 0


class RuleVersionOut(BaseModel):
    id: str
    rule_set_code: str
    rule_set_name: str
    version: str
    effective_from: date
    effective_to: date | None
    is_active: bool
    rule_count: int
    created_at: datetime


class RuleVersionDetailOut(RuleVersionOut):
    yaml_source: str | None
    rules: list[RuleOut]


class AuditLogOut(BaseModel):
    id: str
    actor_id: str | None
    actor_name: str | None = None
    actor_email: str | None = None
    action: str
    resource_type: str
    resource_id: str | None
    details: dict[str, Any] | None
    ip_address: str | None = None
    created_at: datetime


class AdminSummaryOut(BaseModel):
    total_users: int
    active_users: int
    inactive_users: int
    active_rule_versions: int
    active_rules: int
    total_inspections_30d: int
    non_compliant_30d: int
    violation_rate_pct: float
    open_consumer_complaints: int


class ConsumerComplaintAdminOut(BaseModel):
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


class ComplaintOut(BaseModel):
    inspection_id: str
    officer_id: str
    category_id: str | None
    decision_reason: str | None
    violations: list[str]
    created_at: datetime


@router.get("/rules", response_model=list[RuleVersionOut])
def list_rule_versions(
    _: User = Depends(require_role("ADMIN")),
    db: Session = Depends(get_db),
):
    rows = db.query(RuleVersion).order_by(RuleVersion.created_at.desc()).all()
    return [
        RuleVersionOut(
            id=rv.id,
            rule_set_code=rv.rule_set.code,
            rule_set_name=rv.rule_set.name,
            version=rv.version,
            effective_from=rv.effective_from,
            effective_to=rv.effective_to,
            is_active=rv.is_active,
            rule_count=len(rv.rules),
            created_at=rv.created_at,
        )
        for rv in rows
    ]


@router.post("/rules/compile-yaml", response_model=RuleVersionOut, status_code=status.HTTP_201_CREATED)
def compile_and_publish_yaml(
    payload: CompileYamlRequest,
    request: Request,
    admin: User = Depends(require_role("ADMIN")),
    db: Session = Depends(get_db),
):
    try:
        ast = compile_yaml_rules(payload.yaml_source)
    except RuleCompilationError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    rs_info = ast["rule_set"]
    rule_set = db.query(RuleSet).filter(RuleSet.code == rs_info["code"]).first()
    if not rule_set:
        rule_set = RuleSet(
            code=rs_info["code"],
            name=rs_info["name"],
            description=rs_info.get("description"),
        )
        db.add(rule_set)
        db.flush()

    existing_ver = (
        db.query(RuleVersion)
        .filter(RuleVersion.rule_set_id == rule_set.id, RuleVersion.version == ast["version"])
        .first()
    )
    if existing_ver:
        raise HTTPException(
            status_code=400,
            detail=f"Version '{ast['version']}' already exists for rule set '{rs_info['code']}'.",
        )

    for cat_code in rs_info.get("categories", []):
        cat = db.query(ProductCategory).filter(ProductCategory.id == cat_code).first()
        if not cat:
            raise HTTPException(status_code=400, detail=f"Unknown product category '{cat_code}'.")
        app_exists = (
            db.query(RuleApplicability)
            .filter(RuleApplicability.rule_set_id == rule_set.id, RuleApplicability.category_id == cat_code)
            .first()
        )
        if not app_exists:
            db.add(RuleApplicability(rule_set_id=rule_set.id, category_id=cat_code, priority=100))

    rv = RuleVersion(
        rule_set_id=rule_set.id,
        version=ast["version"],
        effective_from=date.fromisoformat(ast["effective_from"]),
        effective_to=date.fromisoformat(ast["effective_to"]) if ast["effective_to"] else None,
        compiled_ast=ast,
        yaml_source=payload.yaml_source,
        is_active=True,
        created_by=admin.id,
    )
    db.add(rv)
    db.flush()

    for node in ast["nodes"]:
        db.add(
            Rule(
                rule_version_id=rv.id,
                rule_code=node["rule_code"],
                field_name=node["field_name"],
                primitive=node["primitive"],
                severity=node["severity"],
                constraint_json=node["constraint"],
                description=node.get("description"),
            )
        )

    record_audit(
        db,
        actor_id=admin.id,
        action="RULE_VERSION_PUBLISHED",
        resource_type="RULE_VERSION",
        resource_id=rv.id,
        details={"rule_set": rs_info["code"], "version": rv.version, "rules": len(ast["nodes"])},
        request=request,
    )
    db.commit()
    db.refresh(rv)
    return RuleVersionOut(
        id=rv.id,
        rule_set_code=rule_set.code,
        rule_set_name=rule_set.name,
        version=rv.version,
        effective_from=rv.effective_from,
        effective_to=rv.effective_to,
        is_active=rv.is_active,
        rule_count=len(rv.rules),
        created_at=rv.created_at,
    )


@router.get("/rules/{rule_version_id}", response_model=RuleVersionDetailOut)
def get_rule_version_detail(
    rule_version_id: str,
    _: User = Depends(require_role("ADMIN")),
    db: Session = Depends(get_db),
):
    rv = db.query(RuleVersion).filter(RuleVersion.id == rule_version_id).first()
    if not rv:
        raise HTTPException(status_code=404, detail="Rule version not found.")

    since = datetime.now(timezone.utc) - timedelta(days=30)
    recent_fails = (
        db.query(Finding)
        .filter(Finding.status == "FAIL", Finding.created_at >= since)
        .all()
    )
    viol_counts: dict[str, int] = {}
    for f in recent_fails:
        viol_counts[f.rule_code] = viol_counts.get(f.rule_code, 0) + 1

    return RuleVersionDetailOut(
        id=rv.id,
        rule_set_code=rv.rule_set.code,
        rule_set_name=rv.rule_set.name,
        version=rv.version,
        effective_from=rv.effective_from,
        effective_to=rv.effective_to,
        is_active=rv.is_active,
        rule_count=len(rv.rules),
        created_at=rv.created_at,
        yaml_source=rv.yaml_source,
        rules=[
            RuleOut(
                id=r.id,
                rule_code=r.rule_code,
                field_name=r.field_name,
                primitive=r.primitive,
                severity=r.severity,
                constraint_json=r.constraint_json,
                description=r.description,
                violations_30d=viol_counts.get(r.rule_code, 0),
            )
            for r in rv.rules
        ],
    )


@router.patch("/rules/{rule_version_id}/toggle", response_model=RuleVersionOut)
def toggle_rule_version(
    rule_version_id: str,
    request: Request,
    admin: User = Depends(require_role("ADMIN")),
    db: Session = Depends(get_db),
):
    rv = db.query(RuleVersion).filter(RuleVersion.id == rule_version_id).first()
    if not rv:
        raise HTTPException(status_code=404, detail="Rule version not found.")
    rv.is_active = not rv.is_active
    record_audit(
        db,
        actor_id=admin.id,
        action="RULE_VERSION_TOGGLED",
        resource_type="RULE_VERSION",
        resource_id=rv.id,
        details={"version": rv.version, "is_active": rv.is_active},
        request=request,
    )
    db.commit()
    db.refresh(rv)
    return RuleVersionOut(
        id=rv.id,
        rule_set_code=rv.rule_set.code,
        rule_set_name=rv.rule_set.name,
        version=rv.version,
        effective_from=rv.effective_from,
        effective_to=rv.effective_to,
        is_active=rv.is_active,
        rule_count=len(rv.rules),
        created_at=rv.created_at,
    )


@router.get("/audit-logs", response_model=list[AuditLogOut])
def list_audit_logs(
    limit: int = 100,
    _: User = Depends(require_role("ADMIN")),
    db: Session = Depends(get_db),
):
    rows = db.query(AuditLog).order_by(AuditLog.created_at.desc()).limit(min(limit, 500)).all()
    actor_ids = {r.actor_id for r in rows if r.actor_id}
    users_by_id = (
        {u.id: u for u in db.query(User).filter(User.id.in_(actor_ids)).all()}
        if actor_ids
        else {}
    )
    return [
        AuditLogOut(
            id=r.id,
            actor_id=r.actor_id,
            actor_name=users_by_id[r.actor_id].full_name if r.actor_id in users_by_id else None,
            actor_email=users_by_id[r.actor_id].email if r.actor_id in users_by_id else None,
            action=r.action,
            resource_type=r.resource_type,
            resource_id=r.resource_id,
            details=r.details,
            ip_address=r.ip_address,
            created_at=r.created_at,
        )
        for r in rows
    ]


@router.get("/summary", response_model=AdminSummaryOut)
def get_admin_summary(
    _: User = Depends(require_role("ADMIN")),
    db: Session = Depends(get_db),
):
    users = db.query(User).all()
    active_users = sum(1 for u in users if u.is_active)
    rule_versions = db.query(RuleVersion).filter(RuleVersion.is_active.is_(True)).all()
    active_rules = sum(len(rv.rules) for rv in rule_versions)

    since = datetime.now(timezone.utc) - timedelta(days=30)
    insps_30d = db.query(Inspection).filter(Inspection.created_at >= since).all()
    non_compliant_30d = sum(1 for i in insps_30d if i.status == "NON_COMPLIANT")
    total_30d = len(insps_30d)
    rate = round((non_compliant_30d / total_30d) * 100.0, 1) if total_30d else 0.0
    open_complaints = db.query(ConsumerComplaint).filter(ConsumerComplaint.status == "OPEN").count()

    return AdminSummaryOut(
        total_users=len(users),
        active_users=active_users,
        inactive_users=len(users) - active_users,
        active_rule_versions=len(rule_versions),
        active_rules=active_rules,
        total_inspections_30d=total_30d,
        non_compliant_30d=non_compliant_30d,
        violation_rate_pct=rate,
        open_consumer_complaints=open_complaints,
    )


@router.get("/consumer-complaints", response_model=list[ConsumerComplaintAdminOut])
def list_consumer_complaints(
    _: User = Depends(require_role("ADMIN", "AUDITOR")),
    db: Session = Depends(get_db),
):
    rows = db.query(ConsumerComplaint).order_by(ConsumerComplaint.created_at.desc()).all()
    return [
        ConsumerComplaintAdminOut(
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


@router.get("/complaints", response_model=list[ComplaintOut])
def list_non_compliant_complaints(
    _: User = Depends(require_role("ADMIN")),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(Inspection)
        .filter(Inspection.status == "NON_COMPLIANT")
        .order_by(Inspection.created_at.desc())
        .all()
    )
    return [
        ComplaintOut(
            inspection_id=r.id,
            officer_id=r.officer_id,
            category_id=r.category_id,
            decision_reason=r.decision_reason,
            violations=[f.violation_flag for f in r.findings if f.violation_flag],
            created_at=r.created_at,
        )
        for r in rows
    ]
