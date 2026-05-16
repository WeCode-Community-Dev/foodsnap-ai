from datetime import datetime, timedelta
from typing import Dict, Any
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.food_logs import FoodLog

ACTIVITY_MULTIPLIERS = {
    "sedentary": 1.2,
    "light": 1.375,
    "moderate": 1.55,
    "active": 1.725,
    "very_active": 1.9
}

GOAL_ADJUSTMENTS = {
    "lose_weight": -500,
    "maintain": 0,
    "gain_muscle": +300
}

def calculate_tdee(weight_kg: float, height_cm: float, 
                   age: int, activity_level: str, 
                   goal: str) -> int:
    # Mifflin-St Jeor (sex-neutral average):
    bmr = 10 * weight_kg + 6.25 * height_cm - 5 * age - 78
    tdee = bmr * ACTIVITY_MULTIPLIERS.get(activity_level, 1.55)
    tdee += GOAL_ADJUSTMENTS.get(goal, 0)
    # Ensure minimum floor and round to nearest 50
    tdee = max(1200, round(tdee / 50) * 50)
    return int(tdee)

async def generate_weekly_checkin(user_id: str, 
                                   db: AsyncSession,
                                   calorie_goal: int) -> Dict[str, Any]:
    # Last 7 days range
    end_date = datetime.now()
    start_date = end_date - timedelta(days=7)
    
    # Query logs
    query = select(FoodLog).where(
        FoodLog.user_id == user_id,
        FoodLog.analyzed_at >= start_date,
        FoodLog.analyzed_at <= end_date
    )
    result = await db.execute(query)
    logs = result.scalars().all()
    
    # Aggregates
    days_data = {}
    total_protein = 0
    total_fat = 0
    total_carbs = 0
    
    for log in logs:
        day_str = log.analyzed_at.date().isoformat()
        if day_str not in days_data:
            days_data[day_str] = 0
        days_data[day_str] += log.total_calories or 0
        total_protein += log.total_protein_g or 0
        total_fat += log.total_fat_g or 0
        total_carbs += log.total_carbs_g or 0

    days_logged = len(days_data)
    days_missed = 7 - days_logged
    
    avg_calories = sum(days_data.values()) / 7 if days_logged > 0 else 0
    avg_protein = total_protein / 7 if days_logged > 0 else 0
    avg_fat = total_fat / 7 if days_logged > 0 else 0
    avg_carbs = total_carbs / 7 if days_logged > 0 else 0
    
    variance = avg_calories - calorie_goal
    
    # Status rules
    if avg_calories > calorie_goal + 200:
        status = "over_goal"
    elif avg_calories < calorie_goal - 300:
        status = "under_goal"
    else:
        status = "on_track"
        
    # Insights (rule-based)
    if days_logged < 4:
        insight = "Try to log more consistently! You missed several days this week."
    elif status == "on_track":
        insight = "Great job! You're staying consistent with your calorie goals."
    elif status == "over_goal":
        insight = "You're slightly above your target. Watch out for hidden calories in sauces or snacks."
    else:
        insight = "You're below your calorie floor. Make sure you're eating enough to sustain your activity level."

    return {
        "period": "last_7_days",
        "average_daily_calories": round(avg_calories, 1),
        "calorie_goal": calorie_goal,
        "variance": round(variance, 1),
        "status": status,
        "average_protein_g": round(avg_protein, 1),
        "average_fat_g": round(avg_fat, 1),
        "average_carbs_g": round(avg_carbs, 1),
        "days_logged": days_logged,
        "days_missed": days_missed,
        "insight": insight
    }
