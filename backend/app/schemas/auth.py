from pydantic import BaseModel, EmailStr, Field, field_validator
from typing import Optional, Dict, Any
from uuid import UUID

class UserRegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=6)

class UserLoginRequest(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    user_id: str
    email: EmailStr
    display_name: Optional[str] = None

    @field_validator('user_id', mode='before')
    @classmethod
    def convert_uuid(cls, v):
        if isinstance(v, UUID):
            return str(v)
        return v

class TokenResponse(BaseModel):
    access_token: str
    refresh_token: Optional[str] = None
    user: UserResponse
