from fastapi import APIRouter, Depends, HTTPException
from fastapi.encoders import jsonable_encoder
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from uuid import UUID
from app.database import get_db
from app.dependencies import get_current_user
from app.models.users import User
from app.schemas.user import UserProfile, UserUpdate
from app.services.health_service import calculate_tdee

router = APIRouter(prefix="/api/user", tags=["user"])

@router.get("/profile", response_model=UserProfile)
async def get_profile(
    user_id: UUID = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalars().first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@router.put("/profile", response_model=UserProfile)
async def update_profile(
    update_data: UserUpdate,
    user_id: UUID = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalars().first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    # Update fields
    update_dict = update_data.model_dump(exclude_unset=True)
    
    for key, value in update_dict.items():
        setattr(user, key, value)
    
    # Auto-calculate TDEE if all required fields are present
    health_fields = [
        user.weight_kg,
        user.height_cm,
        user.age,
        user.activity_level,
        user.goal
    ]
    
    if all(field is not None for field in health_fields):
        new_goal = calculate_tdee(
            weight_kg=float(user.weight_kg),
            height_cm=float(user.height_cm),
            age=int(user.age),
            activity_level=user.activity_level,
            goal=user.goal
        )
        user.daily_calorie_goal = new_goal
    elif update_data.daily_calorie_goal is not None:
        # If not auto-calculating, use provided goal if it was in update
        user.daily_calorie_goal = update_data.daily_calorie_goal

    await db.commit()
    await db.refresh(user)
    return user
