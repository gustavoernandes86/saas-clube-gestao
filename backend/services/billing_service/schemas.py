from pydantic import BaseModel
from typing import Optional
from datetime import date, datetime

class InvoiceCreate(BaseModel):
    member_id: int
    amount: float
    due_date: date
    description: Optional[str] = None

class InvoiceResponse(BaseModel):
    id: int
    member_id: int
    amount: float
    due_date: date
    paid_at: Optional[datetime]
    status: str
    description: Optional[str]

    class Config:
        from_attributes = True

class BillingSummary(BaseModel):
    total_invoices: int
    pending_count: int
    paid_count: int
    overdue_count: int
    total_received: float
    total_pending_amount: float
