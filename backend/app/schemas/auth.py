from datetime import datetime
from typing import Annotated
from pydantic import BaseModel, ConfigDict, Field

EmailString = Annotated[str, Field(pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$")]


class LoginRequest(BaseModel):
    email: EmailString
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str
    user_id: str
    full_name: str


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    email: str
    full_name: str
    role: str
    zone: str | None = None
    is_active: bool
    scan_count: int = 0
    created_at: datetime


class UserCreate(BaseModel):
    email: EmailString
    full_name: str
    password: str
    role_name: str = "OFFICER"
    zone: str | None = None


class UserUpdate(BaseModel):
    full_name: str | None = None
    zone: str | None = None
    role_name: str | None = None
    is_active: bool | None = None


class ProfileUpdate(BaseModel):
    full_name: str | None = None
    zone: str | None = None


class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str = Field(min_length=6)
