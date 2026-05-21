from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.database import get_db
from app.schemas.auth import UserRegisterRequest, UserLoginRequest, TokenResponse, UserResponse
from app.services import auth_service
from app.dependencies import get_current_user
from app.models.users import User
from uuid import UUID

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def register(request: UserRegisterRequest, db: AsyncSession = Depends(get_db)):
    """
    Register a new user and sync to local database.
    """
    result = await auth_service.sign_up(request.email, request.password, db)
    return {
        "user_id": result["user_id"],
        "email": result["email"],
        "display_name": result["email"].split("@")[0]
    }

@router.post("/login", response_model=TokenResponse)
async def login(request: UserLoginRequest, db: AsyncSession = Depends(get_db)):
    """
    Login with email and password to receive access and refresh tokens.
    """
    response = await auth_service.sign_in(request.email, request.password)
    
    # Get user details from local DB
    result = await db.execute(select(User).where(User.id == UUID(response.user.id)))
    user = result.scalars().first()
    
    if not user:
        # Fallback if sync failed during registration
        user_response = {
            "user_id": response.user.id,
            "email": response.user.email,
            "display_name": response.user.email.split("@")[0]
        }
    else:
        user_response = {
            "user_id": user.id,
            "email": user.email,
            "display_name": user.display_name
        }

    return {
        "access_token": response.session.access_token,
        "refresh_token": response.session.refresh_token,
        "user": user_response
    }

@router.get("/me", response_model=UserResponse)
async def get_me(user_id: UUID = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    """
    Get current user information (Protected).
    """
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalars().first()
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found in local database"
        )
        
    return {
        "user_id": user.id,
        "email": user.email,
        "display_name": user.display_name
    }
