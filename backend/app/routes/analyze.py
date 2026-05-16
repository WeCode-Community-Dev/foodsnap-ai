import base64
import logging
from datetime import datetime
from uuid import uuid4, UUID
from fastapi import APIRouter, Depends, UploadFile, File, Form, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.dependencies import get_current_user, get_db
from app.utils.image_handler import process_image
from app.services.storage_service import upload_image
from app.services.ai_service import analyze_food_image
from app.services.nutrition_service import lookup_nutrition, calculate_macros
from app.models import FoodLog, FoodItem
from app.schemas.analysis import AnalysisResponse, FoodItemResult, MealTotals

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api", tags=["analysis"])

@router.post("/analyze", response_model=AnalysisResponse)
async def analyze_meal(
    image: UploadFile = File(...),
    meal_type: str = Form("unspecified"),
    user_id: UUID = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    warnings = []
    unmatched_items = []
    
    # 1. Process Image
    try:
        clean_bytes, _ = process_image(image)
    except HTTPException as e:
        raise e
    except Exception as e:
        logger.error(f"Image processing failed: {e}")
        raise HTTPException(status_code=500, detail="Failed to process image")

    # 2. Upload to Storage
    try:
        image_url, _ = upload_image(clean_bytes, user_id)
    except Exception as e:
        logger.error(f"Upload failed: {e}")
        raise HTTPException(status_code=503, detail="Storage service unavailable")

    # 3. AI Identification
    image_base64 = base64.b64encode(clean_bytes).decode("utf-8")
    detected_foods = analyze_food_image(image_base64)
    
    if not detected_foods:
        warnings.append("No food items detected in image")
        # Still return a valid response but with empty items
        return AnalysisResponse(
            log_id=str(uuid4()), # Placeholder since we won't save empty logs usually, or should we?
            image_url=image_url,
            meal_type=meal_type,
            analyzed_at=datetime.utcnow().isoformat(),
            items=[],
            totals=MealTotals(calories=0, protein_g=0, fat_g=0, carbs_g=0),
            unmatched_items=[],
            warnings=warnings
        )

    # 4. Nutrition Lookup & Calculation
    final_items = []
    total_cal = 0.0
    total_prot = 0.0
    total_fat = 0.0
    total_carb = 0.0
    
    for food in detected_foods:
        nutrition = await lookup_nutrition(food.name, db)
        
        if nutrition:
            macros = calculate_macros(nutrition, food.weight_grams)
            item_result = FoodItemResult(
                name=food.name,
                usda_match=nutrition.usda_name,
                usda_id=nutrition.usda_id,
                confidence=food.confidence,
                weight_grams=food.weight_grams,
                calories=macros["calories"],
                protein_g=macros["protein_g"],
                fat_g=macros["fat_g"],
                carbs_g=macros["carbs_g"],
                matched=True
            )
            total_cal += macros["calories"]
            total_prot += macros["protein_g"]
            total_fat += macros["fat_g"]
            total_carb += macros["carbs_g"]
        else:
            unmatched_items.append(food.name)
            item_result = FoodItemResult(
                name=food.name,
                confidence=food.confidence,
                weight_grams=food.weight_grams,
                calories=0,
                protein_g=0,
                fat_g=0,
                carbs_g=0,
                matched=False
            )
        
        final_items.append(item_result)

    # 5. Database Storage
    log_id = uuid4()
    try:
        new_log = FoodLog(
            id=log_id,
            user_id=user_id,
            image_url=image_url,
            meal_type=meal_type,
            total_calories=total_cal,
            total_protein_g=total_prot,
            total_fat_g=total_fat,
            total_carbs_g=total_carb
        )
        db.add(new_log)
        
        for item in final_items:
            db.add(FoodItem(
                food_log_id=log_id,
                name=item.name,
                usda_id=item.usda_id,
                usda_match_name=item.usda_match,
                confidence=item.confidence,
                weight_grams=item.weight_grams,
                calories=item.calories,
                protein_g=item.protein_g,
                fat_g=item.fat_g,
                carbs_g=item.carbs_g
            ))
            
        await db.commit()
    except Exception as e:
        logger.error(f"Database save failed: {e}")
        await db.rollback()
        warnings.append("Results not saved to log due to database error")

    return AnalysisResponse(
        log_id=str(log_id),
        image_url=image_url,
        meal_type=meal_type,
        analyzed_at=datetime.utcnow().isoformat(),
        items=final_items,
        totals=MealTotals(
            calories=round(total_cal, 1),
            protein_g=round(total_prot, 1),
            fat_g=round(total_fat, 1),
            carbs_g=round(total_carb, 1)
        ),
        unmatched_items=unmatched_items,
        warnings=warnings
    )
