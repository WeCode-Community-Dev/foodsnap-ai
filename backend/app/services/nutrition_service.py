import logging
import httpx
import difflib
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, insert
from app.config import settings
from app.schemas.analysis import NutritionData
from app.models import NutritionCache, FoodAlias

logger = logging.getLogger(__name__)

KNOWN_ZERO_CAL_FOODS = {"water", "club soda", "sparkling water", "black coffee", "tea, unsweetened"}

async def lookup_nutrition(food_name: str, db: AsyncSession) -> NutritionData | None:
    """
    Looks up nutrition data for a food name using Cache -> Alias -> USDA API.
    """
    normalized_name = food_name.lower().strip()
    
    # 1. Check Cache
    result = await db.execute(
        select(NutritionCache).where(NutritionCache.food_name_normalized == normalized_name)
    )
    cached = result.scalars().first()
    if cached:
        logger.info(f"Cache hit for: {normalized_name}")
        return NutritionData(
            calories_per_100g=cached.calories_per_100g,
            protein_per_100g=cached.protein_per_100g,
            fat_per_100g=cached.fat_per_100g,
            carbs_per_100g=cached.carbs_per_100g,
            usda_id=cached.usda_id,
            usda_name=cached.food_name_normalized # We store normalized name as the key
        )
    
    # 2. Check Alias
    query_name = normalized_name
    result = await db.execute(
        select(FoodAlias).where(FoodAlias.ai_name == normalized_name)
    )
    alias = result.scalars().first()
    if alias:
        logger.info(f"Alias found: {normalized_name} -> {alias.correct_name}")
        query_name = alias.correct_name

    # 3. Call USDA API
    usda_data = await _call_usda_api(query_name)
    if not usda_data:
        return None

    # 4. Cache and Return
    if usda_data.calories_per_100g == 0 and normalized_name not in KNOWN_ZERO_CAL_FOODS:
        logger.warning(
            f"Zero calories extracted for '{normalized_name}' "
            f"(USDA ID: {usda_data.usda_id}). Skipping cache to avoid bad data."
        )
        return usda_data # Return but don't cache

    try:
        new_cache = NutritionCache(
            food_name_normalized=normalized_name,
            usda_id=usda_data.usda_id,
            calories_per_100g=usda_data.calories_per_100g,
            protein_per_100g=usda_data.protein_per_100g,
            fat_per_100g=usda_data.fat_per_100g,
            carbs_per_100g=usda_data.carbs_per_100g
        )
        db.add(new_cache)
        await db.commit()
    except Exception as e:
        logger.error(f"Failed to cache nutrition data: {e}")
        await db.rollback()
        
    return usda_data

async def _call_usda_api(food_name: str) -> NutritionData | None:
    """Helper to call USDA API and find best match"""
    if not settings.USDA_API_KEY:
        logger.warning("USDA_API_KEY not configured")
        return None
        
    url = "https://api.nal.usda.gov/fdc/v1/foods/search"
    params = {
        "query": food_name,
        "api_key": settings.USDA_API_KEY,
        "dataType": "Foundation,SR Legacy",
        "pageSize": 5
    }
    
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.get(url, params=params)
            response.raise_for_status()
            data = response.json()
            
        foods = data.get("foods", [])
        if not foods:
            return None
            
        # Find best match using difflib
        best_match = None
        highest_ratio = 0.0
        
        for food in foods:
            desc = food.get("description", "").lower()
            ratio = difflib.SequenceMatcher(None, food_name.lower(), desc).ratio()
            if ratio > highest_ratio:
                highest_ratio = ratio
                best_match = food
                
        if highest_ratio < 0.4:
            logger.info(f"No good USDA match for '{food_name}' (Best: {highest_ratio:.2f})")
            return None
            
        # Extract nutrients
        nutrients = best_match.get("foodNutrients", [])
        
        def get_nutrient(nids):
            if isinstance(nids, int):
                nids = [nids]
            for nid in nids:
                for n in nutrients:
                    curr_id = (
                        n.get("nutrientId") or 
                        n.get("nutrient", {}).get("id") or 
                        0
                    )
                    if curr_id == nid:
                        val = (
                            n.get("value") or 
                            n.get("amount") or 
                            n.get("nutrientAmount") or 
                            0.0
                        )
                        return float(val)
            return 0.0
            
        return NutritionData(
            calories_per_100g=get_nutrient([1008, 2047, 2048]),
            protein_per_100g=get_nutrient(1003),
            fat_per_100g=get_nutrient(1004),
            carbs_per_100g=get_nutrient(1005),
            usda_id=best_match.get("fdcId"),
            usda_name=best_match.get("description")
        )
        
    except Exception as e:
        logger.error(f"USDA API error: {e}")
        return None

def calculate_macros(nutrition: NutritionData, weight_grams: float) -> dict:
    """
    Calculates total macros for a specific weight based on per-100g data.
    """
    factor = weight_grams / 100.0
    return {
        "calories": round(nutrition.calories_per_100g * factor, 1),
        "protein_g": round(nutrition.protein_per_100g * factor, 1),
        "fat_g": round(nutrition.fat_per_100g * factor, 1),
        "carbs_g": round(nutrition.carbs_per_100g * factor, 1)
    }
