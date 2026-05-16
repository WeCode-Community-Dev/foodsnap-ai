from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_
from typing import List
from uuid import UUID
from datetime import datetime, timedelta, timezone

from app.database import get_db
from app.dependencies import get_current_user
from app.models import User, FoodLog
from app.schemas.food_log import DailyStats, WeeklyCheckin
from app.services.health_service import generate_weekly_checkin

router = APIRouter(prefix="/api/stats", tags=["stats"])

async def get_user_from_db(user_id: UUID, db: AsyncSession) -> User:
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalars().first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@router.get("/checkin", response_model=WeeklyCheckin)
async def get_weekly_checkin(
    user_id: UUID = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    user = await get_user_from_db(user_id, db)
    return await generate_weekly_checkin(
        user_id=str(user.id),
        db=db,
        calorie_goal=user.daily_calorie_goal
    )

@router.get("", response_model=List[DailyStats])
async def get_stats(
    time_range: str = Query("week", alias="range", pattern="^(week|month)$"),
    user_id: UUID = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    user = await get_user_from_db(user_id, db)
    days = 7 if time_range == "week" else 30
    now = datetime.now(timezone.utc)
    start_date = (now - timedelta(days=days-1)).date()
    
    query = select(
        func.date(FoodLog.analyzed_at).label("date"),
        func.sum(FoodLog.total_calories).label("total_calories"),
        func.sum(FoodLog.total_protein_g).label("total_protein_g"),
        func.sum(FoodLog.total_fat_g).label("total_fat_g"),
        func.sum(FoodLog.total_carbs_g).label("total_carbs_g"),
        func.count(FoodLog.id).label("meal_count")
    ).where(
        and_(
            FoodLog.user_id == user.id,
            func.date(FoodLog.analyzed_at) >= start_date
        )
    ).group_by(func.date(FoodLog.analyzed_at)).order_by(func.date(FoodLog.analyzed_at))
    
    result = await db.execute(query)
    stats_rows = result.mappings().all()
    
    stats_dict = {row["date"].isoformat(): row for row in stats_rows}
    full_stats = []
    
    calorie_goal = user.daily_calorie_goal
    
    for i in range(days):
        d_obj = (start_date + timedelta(days=i))
        d = d_obj.isoformat()
        
        total_calories = 0
        total_protein = 0
        total_fat = 0
        total_carbs = 0
        meal_count = 0
        
        if d in stats_dict:
            row = stats_dict[d]
            total_calories = float(row["total_calories"] or 0)
            total_protein = float(row["total_protein_g"] or 0)
            total_fat = float(row["total_fat_g"] or 0)
            total_carbs = float(row["total_carbs_g"] or 0)
            meal_count = int(row["meal_count"])
            
        variance = total_calories - calorie_goal
        
        if total_calories == 0:
            status = "no_data"
        elif total_calories > calorie_goal + 200:
            status = "over_goal"
        elif total_calories < calorie_goal - 300:
            status = "under_goal"
        else:
            status = "on_track"
            
        full_stats.append(DailyStats(
            date=d,
            total_calories=total_calories,
            total_protein_g=total_protein,
            total_fat_g=total_fat,
            total_carbs_g=total_carbs,
            meal_count=meal_count,
            calorie_goal=calorie_goal,
            calories_vs_goal=round(variance, 1),
            goal_status=status
        ))
            
    return full_stats
