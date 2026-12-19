from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, record_audit, require_role
from app.core.security import create_access_token, hash_password, verify_password
from app.db.session import get_db
from app.models import Inspection, Role, User
from app.schemas.auth import (
    ChangePasswordRequest,
    LoginRequest,
    ProfileUpdate,
    TokenResponse,
    UserCreate,
    UserOut,
    UserUpdate,
)

router = APIRouter(tags=["auth"])


def _to_user_out(user: User, db: Session | None = None) -> UserOut:
    scan_count = (
        db.query(Inspection).filter(Inspection.officer_id == user.id).count()
        if db is not None
        else len(user.inspections)
    )
    return UserOut(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        role=user.role.name,
        zone=user.zone,
        is_active=user.is_active,
        scan_count=scan_count,
        created_at=user.created_at,
    )


@router.post("/auth/login", response_model=TokenResponse)
def login(payload: LoginRequest, request: Request, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email).first()
    if not user or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is inactive.",
        )
    token = create_access_token(subject=user.id, role=user.role.name)
    record_audit(
        db,
        actor_id=user.id,
        action="USER_LOGIN",
        resource_type="USER",
        resource_id=user.id,
        request=request,
    )
    db.commit()
    return TokenResponse(
        access_token=token,
        role=user.role.name,
        user_id=user.id,
        full_name=user.full_name,
    )


@router.get("/auth/me", response_model=UserOut)
def get_me(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return _to_user_out(current_user, db)


@router.patch("/auth/me", response_model=UserOut)
def update_me(
    payload: ProfileUpdate,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if payload.full_name is not None:
        current_user.full_name = payload.full_name.strip() or current_user.full_name
    if payload.zone is not None:
        current_user.zone = payload.zone.strip() or None
    record_audit(
        db,
        actor_id=current_user.id,
        action="USER_PROFILE_UPDATED",
        resource_type="USER",
        resource_id=current_user.id,
        details={"full_name": current_user.full_name, "zone": current_user.zone},
        request=request,
    )
    db.commit()
    db.refresh(current_user)
    return _to_user_out(current_user, db)


@router.post("/auth/change-password")
def change_password(
    payload: ChangePasswordRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not verify_password(payload.current_password, current_user.hashed_password):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Current password is incorrect.")
    current_user.hashed_password = hash_password(payload.new_password)
    record_audit(
        db,
        actor_id=current_user.id,
        action="USER_PASSWORD_CHANGED",
        resource_type="USER",
        resource_id=current_user.id,
        request=request,
    )
    db.commit()
    return {"status": "ok", "message": "Password updated successfully."}


@router.get("/admin/users", response_model=list[UserOut])
def list_users(
    _: User = Depends(require_role("ADMIN")),
    db: Session = Depends(get_db),
):
    users = db.query(User).order_by(User.created_at.desc()).all()
    return [_to_user_out(u, db) for u in users]


@router.post("/admin/users", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def create_user(
    payload: UserCreate,
    request: Request,
    admin: User = Depends(require_role("ADMIN")),
    db: Session = Depends(get_db),
):
    if db.query(User).filter(User.email == payload.email).first():
        raise HTTPException(status_code=400, detail="Email already registered.")
    role = db.query(Role).filter(Role.name == payload.role_name.upper()).first()
    if not role:
        raise HTTPException(status_code=400, detail=f"Unknown role '{payload.role_name}'.")
    user = User(
        email=payload.email,
        full_name=payload.full_name,
        hashed_password=hash_password(payload.password),
        role_id=role.id,
        zone=payload.zone,
        is_active=True,
    )
    db.add(user)
    db.flush()
    record_audit(
        db,
        actor_id=admin.id,
        action="ADMIN_CREATE_USER",
        resource_type="USER",
        resource_id=user.id,
        details={"email": user.email, "role": role.name, "zone": user.zone},
        request=request,
    )
    db.commit()
    db.refresh(user)
    return _to_user_out(user, db)


@router.patch("/admin/users/{user_id}", response_model=UserOut)
def update_user(
    user_id: str,
    payload: UserUpdate,
    request: Request,
    admin: User = Depends(require_role("ADMIN")),
    db: Session = Depends(get_db),
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")

    changes: dict[str, str | bool | None] = {}
    if payload.full_name is not None:
        user.full_name = payload.full_name.strip() or user.full_name
        changes["full_name"] = user.full_name
    if payload.zone is not None:
        user.zone = payload.zone.strip() or None
        changes["zone"] = user.zone
    if payload.is_active is not None:
        user.is_active = payload.is_active
        changes["is_active"] = user.is_active
    if payload.role_name is not None:
        role = db.query(Role).filter(Role.name == payload.role_name.upper()).first()
        if not role:
            raise HTTPException(status_code=400, detail=f"Unknown role '{payload.role_name}'.")
        user.role_id = role.id
        changes["role"] = role.name

    record_audit(
        db,
        actor_id=admin.id,
        action="ADMIN_UPDATE_USER",
        resource_type="USER",
        resource_id=user.id,
        details=changes,
        request=request,
    )
    db.commit()
    db.refresh(user)
    return _to_user_out(user, db)
