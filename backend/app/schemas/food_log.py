from pydantic import BaseModel, model_validator, ConfigDict
from uuid import UUID
from datetime import datetime

class FoodItemSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: UUID
    name: str
    usda_match: str | None = None
    confidence: float
    weight_grams: float
    calories: float
    protein_g: float
    fat_g: float
    carbs_g: float
    matched: bool
    is_user_corrected: bool

class FoodLogSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: UUID
    image_url: str
    meal_type: str
    total_calories: float
    total_protein_g: float
    total_fat_g: float
    total_carbs_g: float
    item_count: int
    analyzed_at: datetime

class FoodLogDetail(FoodLogSummary):
    items: list[FoodItemSummary]

class FoodItemUpdateRequest(BaseModel):
    name: str | None = None
    weight_grams: float | None = None
    
    @model_validator(mode='after')
    def at_least_one_field(self):
        if self.name is None and self.weight_grams is None:
            raise ValueError('At least one of name or weight_grams must be provided')
        return self

class DailyStats(BaseModel):
    date: str
    total_calories: float
    total_protein_g: float
    total_fat_g: float
    total_carbs_g: float
    meal_count: int
    calorie_goal: int | None = None
    calories_vs_goal: float | None = None
    goal_status: str | None = None

class WeeklyCheckin(BaseModel):
    period: str
    average_daily_calories: float
    calorie_goal: int
    variance: float
    status: str
    average_protein_g: float
    average_fat_g: float
    average_carbs_g: float
    days_logged: int
    days_missed: int
    insight: str
