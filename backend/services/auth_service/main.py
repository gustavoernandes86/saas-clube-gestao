import os
import sys
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '../..')))

from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from passlib.context import CryptContext

from shared.database import get_db, engine, Base
from shared.models import Tenant, User
from shared.auth import create_access_token, verify_token, TokenData
from services.auth_service.schemas import (
    ClubRegisterRequest, ClubRegisterResponse, TokenResponse,
    UserCreate, UserResponse
)
from typing import List

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

app = FastAPI(title="SaaS Club - Auth & IAM Service")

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
    return {"status": "ok", "service": "auth"}

@app.post("/register_club", response_model=ClubRegisterResponse, status_code=status.HTTP_201_CREATED)
async def register_club(data: ClubRegisterRequest, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.email == data.admin_email))
    existing_user = result.scalars().first()
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")

    # 1. Cria o Tenant (Clube)
    new_tenant = Tenant(name=data.club_name)
    db.add(new_tenant)
    await db.commit()
    await db.refresh(new_tenant)

    # 2. Cria o Usuário Admin
    hashed_pwd = pwd_context.hash(data.admin_password)

    new_user = User(
        tenant_id=new_tenant.id,
        email=data.admin_email,
        hashed_password=hashed_pwd,
        is_admin=True
    )
    db.add(new_user)
    await db.commit()
    await db.refresh(new_user)

    return ClubRegisterResponse(
        tenant_id=new_tenant.id,
        user_id=new_user.id,
        message="Club and Admin user created successfully"
    )

@app.post("/login", response_model=TokenResponse)
async def login(form_data: OAuth2PasswordRequestForm = Depends(), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.email == form_data.username))
    user = result.scalars().first()

    if not user or not pwd_context.verify(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    access_token = create_access_token(
        data={"user_id": user.id, "tenant_id": user.tenant_id, "is_admin": user.is_admin}
    )

    return TokenResponse(access_token=access_token, token_type="bearer")

@app.get("/users", response_model=List[UserResponse])
async def list_users(
    db: AsyncSession = Depends(get_db),
    token_data: TokenData = Depends(verify_token)
):
    if not token_data.is_admin:
        raise HTTPException(status_code=403, detail="Apenas administradores podem listar usuários")
        
    result = await db.execute(select(User).where(User.tenant_id == token_data.tenant_id))
    return result.scalars().all()

@app.post("/users", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def create_user(
    data: UserCreate,
    db: AsyncSession = Depends(get_db),
    token_data: TokenData = Depends(verify_token)
):
    if not token_data.is_admin:
        raise HTTPException(status_code=403, detail="Apenas administradores podem criar usuários")
        
    result = await db.execute(select(User).where(User.email == data.email))
    if result.scalars().first():
        raise HTTPException(status_code=400, detail="E-mail já está em uso")
        
    hashed_pwd = pwd_context.hash(data.password)
    new_user = User(
        tenant_id=token_data.tenant_id,
        email=data.email,
        hashed_password=hashed_pwd,
        is_admin=data.is_admin
    )
    db.add(new_user)
    await db.commit()
    await db.refresh(new_user)
    return new_user

@app.delete("/users/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_user(
    user_id: int,
    db: AsyncSession = Depends(get_db),
    token_data: TokenData = Depends(verify_token)
):
    if not token_data.is_admin:
        raise HTTPException(status_code=403, detail="Apenas administradores podem excluir usuários")
        
    result = await db.execute(select(User).where(User.id == user_id, User.tenant_id == token_data.tenant_id))
    user = result.scalars().first()
    if not user:
        raise HTTPException(status_code=404, detail="Usuário não encontrado")
    
    if user.id == token_data.user_id:
        raise HTTPException(status_code=400, detail="Não é possível excluir o próprio usuário")
        
    await db.delete(user)
    await db.commit()
