from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime

class FoodItemFromAI(BaseModel):
    """What the AI returns for each detected food item"""
    name: str
    confidence: float
    weight_grams: float

class AIAnalysisResult(BaseModel):
    """Structured response from the AI"""
    foods: List[FoodItemFromAI]

class NutritionData(BaseModel):
    """Nutrition info per 100g from USDA"""
    calories_per_100g: float
    protein_per_100g: float
    fat_per_100g: float
    carbs_per_100g: float
    usda_id: int
    usda_name: str

class FoodItemResult(BaseModel):
    """Final result for one food item with calculated macros"""
    name: str
    usda_match: Optional[str] = None
    usda_id: Optional[int] = None
    confidence: float
    weight_grams: float
    calories: float
    protein_g: float
    fat_g: float
    carbs_g: float
    matched: bool

class MealTotals(BaseModel):
    calories: float
    protein_g: float
    fat_g: float
    carbs_g: float

class AnalysisResponse(BaseModel):
    log_id: str
    image_url: str
    meal_type: str
    analyzed_at: str
    items: List[FoodItemResult]
    totals: MealTotals
    unmatched_items: List[str]
    warnings: List[str] = []
