import os
import sys
import json
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '../..')))

from typing import Optional, List
from fastapi import FastAPI, Depends, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import func as sql_func

from shared.database import get_db, engine, Base
from shared.models import Member, Plan, Invoice
from shared.auth import get_current_tenant_id
from shared.redis_client import publish_event
from services.member_service.schemas import (
    MemberCreate, MemberUpdate, MemberResponse,
    PlanCreate, PlanUpdate, PlanResponse,
    MemberSummary
)

app = FastAPI(title="SaaS Club - Member Service")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
async def startup():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

@app.get("/health")
async def health():
    return {"status": "ok", "service": "member"}

# ─── PLANS ───────────────────────────────────────────────────────────────────

@app.post("/plans", response_model=PlanResponse, status_code=201)
async def create_plan(
    plan_in: PlanCreate,
    db: AsyncSession = Depends(get_db),
    tenant_id: int = Depends(get_current_tenant_id)
):
    plan = Plan(
        tenant_id=tenant_id,
        name=plan_in.name,
        description=plan_in.description,
        price=plan_in.price,
        is_active=True
    )
    db.add(plan)
    await db.commit()
    await db.refresh(plan)
    return plan

@app.get("/plans", response_model=List[PlanResponse])
async def list_plans(
    db: AsyncSession = Depends(get_db),
    tenant_id: int = Depends(get_current_tenant_id)
):
    result = await db.execute(select(Plan).where(Plan.tenant_id == tenant_id))
    return result.scalars().all()

@app.put("/plans/{plan_id}", response_model=PlanResponse)
async def update_plan(
    plan_id: int,
    plan_in: PlanUpdate,
    db: AsyncSession = Depends(get_db),
    tenant_id: int = Depends(get_current_tenant_id)
):
    result = await db.execute(select(Plan).where(Plan.id == plan_id, Plan.tenant_id == tenant_id))
    plan = result.scalars().first()
    if not plan:
        raise HTTPException(status_code=404, detail="Plan not found")
    for field, value in plan_in.model_dump(exclude_unset=True).items():
        setattr(plan, field, value)
    await db.commit()
    await db.refresh(plan)
    return plan

@app.delete("/plans/{plan_id}", status_code=204)
async def delete_plan(
    plan_id: int,
    db: AsyncSession = Depends(get_db),
    tenant_id: int = Depends(get_current_tenant_id)
):
    result = await db.execute(select(Plan).where(Plan.id == plan_id, Plan.tenant_id == tenant_id))
    plan = result.scalars().first()
    if not plan:
        raise HTTPException(status_code=404, detail="Plan not found")
    await db.delete(plan)
    await db.commit()

# ─── MEMBERS ─────────────────────────────────────────────────────────────────

@app.post("/members", response_model=MemberResponse, status_code=201)
async def create_member(
    member_in: MemberCreate,
    db: AsyncSession = Depends(get_db),
    tenant_id: int = Depends(get_current_tenant_id)
):
    new_member = Member(
        tenant_id=tenant_id,
        name=member_in.name,
        cpf=member_in.cpf,
        email=member_in.email,
        phone=member_in.phone,
        birth_date=member_in.birth_date,
        address=member_in.address,
        plan_id=member_in.plan_id,
        status="ACTIVE"
    )
    db.add(new_member)
    await db.commit()
    await db.refresh(new_member)

    event_data = {"tenant_id": tenant_id, "member_id": new_member.id, "cpf": new_member.cpf}
    await publish_event("MEMBER_CREATED", event_data)

    return new_member

@app.get("/members", response_model=List[MemberResponse])
async def list_members(
    db: AsyncSession = Depends(get_db),
    tenant_id: int = Depends(get_current_tenant_id),
    status: Optional[str] = Query(None, description="Filter by status: ACTIVE, INACTIVE, OVERDUE"),
    plan_id: Optional[int] = Query(None),
    search: Optional[str] = Query(None, description="Search by name, CPF or email"),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
):
    query = select(Member).where(Member.tenant_id == tenant_id)
    if status:
        query = query.where(Member.status == status)
    if plan_id:
        query = query.where(Member.plan_id == plan_id)
    if search:
        like = f"%{search}%"
        query = query.where(
            Member.name.ilike(like) | Member.cpf.ilike(like) | Member.email.ilike(like)
        )
    query = query.offset(skip).limit(limit)
    result = await db.execute(query)
    return result.scalars().all()

@app.get("/members/summary", response_model=MemberSummary)
async def members_summary(
    db: AsyncSession = Depends(get_db),
    tenant_id: int = Depends(get_current_tenant_id)
):
    total = await db.execute(select(sql_func.count(Member.id)).where(Member.tenant_id == tenant_id))
    active = await db.execute(select(sql_func.count(Member.id)).where(Member.tenant_id == tenant_id, Member.status == "ACTIVE"))
    inactive = await db.execute(select(sql_func.count(Member.id)).where(Member.tenant_id == tenant_id, Member.status == "INACTIVE"))
    overdue = await db.execute(select(sql_func.count(Member.id)).where(Member.tenant_id == tenant_id, Member.status == "OVERDUE"))
    return MemberSummary(
        total=total.scalar(),
        active=active.scalar(),
        inactive=inactive.scalar(),
        overdue=overdue.scalar(),
    )

@app.get("/members/{member_id}", response_model=MemberResponse)
async def get_member(
    member_id: int,
    db: AsyncSession = Depends(get_db),
    tenant_id: int = Depends(get_current_tenant_id)
):
    result = await db.execute(
        select(Member).where(Member.id == member_id, Member.tenant_id == tenant_id)
    )
    member = result.scalars().first()
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")
    return member

@app.put("/members/{member_id}", response_model=MemberResponse)
async def update_member(
    member_id: int,
    member_in: MemberUpdate,
    db: AsyncSession = Depends(get_db),
    tenant_id: int = Depends(get_current_tenant_id)
):
    result = await db.execute(
        select(Member).where(Member.id == member_id, Member.tenant_id == tenant_id)
    )
    member = result.scalars().first()
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")
    for field, value in member_in.model_dump(exclude_unset=True).items():
        setattr(member, field, value)
    await db.commit()
    await db.refresh(member)
    return member

@app.delete("/members/{member_id}", status_code=204)
async def delete_member(
    member_id: int,
    db: AsyncSession = Depends(get_db),
    tenant_id: int = Depends(get_current_tenant_id)
):
    result = await db.execute(
        select(Member).where(Member.id == member_id, Member.tenant_id == tenant_id)
    )
    member = result.scalars().first()
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")
    await db.delete(member)
    await db.commit()

@app.patch("/members/{member_id}/status")
async def update_member_status(
    member_id: int,
    new_status: str = Query(..., regex="^(ACTIVE|INACTIVE|OVERDUE)$"),
    db: AsyncSession = Depends(get_db),
    tenant_id: int = Depends(get_current_tenant_id)
):
    result = await db.execute(
        select(Member).where(Member.id == member_id, Member.tenant_id == tenant_id)
    )
    member = result.scalars().first()
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")
    member.status = new_status
    await db.commit()
    return {"message": f"Member status updated to {new_status}"}
