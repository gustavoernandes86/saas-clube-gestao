import os
import sys
import json
import asyncio
from datetime import date, timedelta, datetime
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '../..')))

from typing import Optional, List
from fastapi import FastAPI, Depends, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import func as sql_func

from shared.database import get_db, AsyncSessionLocal, engine, Base
from shared.models import Invoice, Member
from shared.auth import get_current_tenant_id
from shared.redis_client import subscribe_event
from services.billing_service.schemas import (
    InvoiceCreate, InvoiceResponse, BillingSummary
)

app = FastAPI(title="SaaS Club - Billing Service")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

async def member_created_worker():
    """Background task: auto-create initial invoice when a member is registered"""
    pubsub = await subscribe_event("MEMBER_CREATED")
    print("Billing Service: Listening for MEMBER_CREATED events...")
    async for message in pubsub.listen():
        if message["type"] == "message":
            data = json.loads(message["data"])
            tenant_id = data["tenant_id"]
            member_id = data["member_id"]
            async with AsyncSessionLocal() as db:
                new_invoice = Invoice(
                    tenant_id=tenant_id,
                    member_id=member_id,
                    amount=100.00,
                    due_date=date.today() + timedelta(days=30),
                    status="PENDING",
                    description="Mensalidade inicial"
                )
                db.add(new_invoice)
                await db.commit()
                print(f"Created initial invoice for member {member_id} (Tenant {tenant_id})")

@app.on_event("startup")
async def startup():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    asyncio.create_task(member_created_worker())

@app.get("/health")
async def health():
    return {"status": "ok", "service": "billing"}

# ─── INVOICES ────────────────────────────────────────────────────────────────

@app.post("/invoices", response_model=InvoiceResponse, status_code=201)
async def generate_invoice(
    invoice_in: InvoiceCreate,
    db: AsyncSession = Depends(get_db),
    tenant_id: int = Depends(get_current_tenant_id)
):
    new_invoice = Invoice(
        tenant_id=tenant_id,
        member_id=invoice_in.member_id,
        amount=invoice_in.amount,
        due_date=invoice_in.due_date,
        status="PENDING",
        description=invoice_in.description
    )
    db.add(new_invoice)
    await db.commit()
    await db.refresh(new_invoice)
    return new_invoice

@app.get("/invoices", response_model=List[InvoiceResponse])
async def list_invoices(
    db: AsyncSession = Depends(get_db),
    tenant_id: int = Depends(get_current_tenant_id),
    member_id: Optional[int] = Query(None),
    status: Optional[str] = Query(None, description="PENDING, PAID, OVERDUE, CANCELED"),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
):
    query = select(Invoice).where(Invoice.tenant_id == tenant_id)
    if member_id:
        query = query.where(Invoice.member_id == member_id)
    if status:
        query = query.where(Invoice.status == status)
    query = query.order_by(Invoice.due_date.desc()).offset(skip).limit(limit)
    result = await db.execute(query)
    return result.scalars().all()

@app.get("/invoices/summary", response_model=BillingSummary)
async def billing_summary(
    db: AsyncSession = Depends(get_db),
    tenant_id: int = Depends(get_current_tenant_id)
):
    total_invoices = await db.execute(
        select(sql_func.count(Invoice.id)).where(Invoice.tenant_id == tenant_id)
    )
    pending_count = await db.execute(
        select(sql_func.count(Invoice.id)).where(Invoice.tenant_id == tenant_id, Invoice.status == "PENDING")
    )
    paid_count = await db.execute(
        select(sql_func.count(Invoice.id)).where(Invoice.tenant_id == tenant_id, Invoice.status == "PAID")
    )
    overdue_count = await db.execute(
        select(sql_func.count(Invoice.id)).where(Invoice.tenant_id == tenant_id, Invoice.status == "OVERDUE")
    )
    total_received = await db.execute(
        select(sql_func.coalesce(sql_func.sum(Invoice.amount), 0.0)).where(
            Invoice.tenant_id == tenant_id, Invoice.status == "PAID"
        )
    )
    total_pending_amount = await db.execute(
        select(sql_func.coalesce(sql_func.sum(Invoice.amount), 0.0)).where(
            Invoice.tenant_id == tenant_id, Invoice.status.in_(["PENDING", "OVERDUE"])
        )
    )
    return BillingSummary(
        total_invoices=total_invoices.scalar(),
        pending_count=pending_count.scalar(),
        paid_count=paid_count.scalar(),
        overdue_count=overdue_count.scalar(),
        total_received=float(total_received.scalar()),
        total_pending_amount=float(total_pending_amount.scalar()),
    )

@app.get("/invoices/{invoice_id}", response_model=InvoiceResponse)
async def get_invoice(
    invoice_id: int,
    db: AsyncSession = Depends(get_db),
    tenant_id: int = Depends(get_current_tenant_id)
):
    result = await db.execute(
        select(Invoice).where(Invoice.id == invoice_id, Invoice.tenant_id == tenant_id)
    )
    invoice = result.scalars().first()
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    return invoice

@app.post("/invoices/{invoice_id}/pay")
async def register_payment(
    invoice_id: int,
    db: AsyncSession = Depends(get_db),
    tenant_id: int = Depends(get_current_tenant_id)
):
    result = await db.execute(
        select(Invoice).where(Invoice.id == invoice_id, Invoice.tenant_id == tenant_id)
    )
    invoice = result.scalars().first()
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    if invoice.status == "PAID":
        raise HTTPException(status_code=400, detail="Invoice already paid")

    invoice.status = "PAID"
    invoice.paid_at = datetime.utcnow()
    await db.commit()

    # Update member status back to ACTIVE if was OVERDUE
    member_result = await db.execute(
        select(Member).where(Member.id == invoice.member_id, Member.tenant_id == tenant_id)
    )
    member = member_result.scalars().first()
    if member and member.status == "OVERDUE":
        member.status = "ACTIVE"
        await db.commit()

    return {"message": "Payment successful", "invoice_id": invoice.id, "paid_at": invoice.paid_at}

@app.post("/invoices/{invoice_id}/cancel")
async def cancel_invoice(
    invoice_id: int,
    db: AsyncSession = Depends(get_db),
    tenant_id: int = Depends(get_current_tenant_id)
):
    result = await db.execute(
        select(Invoice).where(Invoice.id == invoice_id, Invoice.tenant_id == tenant_id)
    )
    invoice = result.scalars().first()
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    if invoice.status == "PAID":
        raise HTTPException(status_code=400, detail="Cannot cancel a paid invoice")
    invoice.status = "CANCELED"
    await db.commit()
    return {"message": "Invoice canceled", "invoice_id": invoice.id}

@app.post("/invoices/mark-overdue")
async def mark_overdue_invoices(
    db: AsyncSession = Depends(get_db),
    tenant_id: int = Depends(get_current_tenant_id)
):
    """Mark all past-due PENDING invoices as OVERDUE and update member status"""
    today = date.today()
    result = await db.execute(
        select(Invoice).where(
            Invoice.tenant_id == tenant_id,
            Invoice.status == "PENDING",
            Invoice.due_date < today
        )
    )
    invoices = result.scalars().all()
    updated = 0
    for inv in invoices:
        inv.status = "OVERDUE"
        # Also mark member as OVERDUE
        m_result = await db.execute(
            select(Member).where(Member.id == inv.member_id, Member.tenant_id == tenant_id)
        )
        member = m_result.scalars().first()
        if member and member.status == "ACTIVE":
            member.status = "OVERDUE"
        updated += 1
    await db.commit()
    return {"message": f"{updated} invoices marked as OVERDUE"}
