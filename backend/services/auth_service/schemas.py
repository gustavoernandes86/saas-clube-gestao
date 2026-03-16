from pydantic import BaseModel, EmailStr

class ClubRegisterRequest(BaseModel):
    club_name: str
    admin_email: EmailStr
    admin_password: str

class ClubRegisterResponse(BaseModel):
    tenant_id: int
    user_id: int
    message: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    is_admin: bool = False

class UserResponse(BaseModel):
    id: int
    email: EmailStr
    is_admin: bool

    class Config:
        from_attributes = True
