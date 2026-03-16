from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import date

# ─── PLANS ────────────────────────────────────────────────────────────────────

class PlanCreate(BaseModel):
    name: str
    description: Optional[str] = None
    price: float

class PlanUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    price: Optional[float] = None
    is_active: Optional[bool] = None

class PlanResponse(BaseModel):
    id: int
    name: str
    description: Optional[str]
    price: float
    is_active: bool

    class Config:
        from_attributes = True

# ─── MEMBERS ──────────────────────────────────────────────────────────────────

class MemberCreate(BaseModel):
    name: str
    cpf: str
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    birth_date: Optional[date] = None
    address: Optional[str] = None
    plan_id: Optional[int] = None

class MemberUpdate(BaseModel):
    name: Optional[str] = None
    cpf: Optional[str] = None
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    birth_date: Optional[date] = None
    address: Optional[str] = None
    plan_id: Optional[int] = None
    status: Optional[str] = None

class MemberResponse(BaseModel):
    id: int
    name: str
    cpf: str
    email: Optional[str]
    phone: Optional[str]
    birth_date: Optional[date]
    address: Optional[str]
    status: str
    plan_id: Optional[int]

    class Config:
        from_attributes = True

class MemberSummary(BaseModel):
    total: int
    active: int
    inactive: int
    overdue: int
