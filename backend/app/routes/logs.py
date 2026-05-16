from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, delete, desc, and_, update
from sqlalchemy.dialects.postgresql import insert as pg_insert
from typing import List
from uuid import UUID
from datetime import datetime, timedelta, timezone

from app.database import get_db
from app.dependencies import get_current_user
from app.models import User, FoodLog, FoodItem, FoodAlias
from app.schemas.food_log import (
    FoodLogSummary, FoodLogDetail, FoodItemSummary, 
    FoodItemUpdateRequest, DailyStats
)
import logging
from app.services import nutrition_service, storage_service

logger = logging.getLogger(__name__)

class FoodLogListResponse(BaseModel):
    logs: list[FoodLogSummary]
    total: int
    page: int

router = APIRouter(tags=["Logs"])

@router.get("/logs", response_model=FoodLogListResponse)
async def get_logs(
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=50),
    date: str | None = Query(None, regex=r"^\d{4}-\d{2}-\d{2}$"),
    current_user_id: UUID = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    offset = (page - 1) * limit
    
    # Subquery for item_count
    item_count_subquery = (
        select(func.count(FoodItem.id))
        .where(FoodItem.food_log_id == FoodLog.id)
        .scalar_subquery()
    )
    
    query = select(
        FoodLog.id,
        FoodLog.image_url,
        FoodLog.meal_type,
        FoodLog.total_calories,
        FoodLog.total_protein_g,
        FoodLog.total_fat_g,
        FoodLog.total_carbs_g,
        FoodLog.analyzed_at,
        item_count_subquery.label("item_count")
    ).where(FoodLog.user_id == current_user_id)
    
    if date:
        target_date = datetime.strptime(date, "%Y-%m-%d").date()
        query = query.where(func.date(FoodLog.analyzed_at) == target_date)
    
    # Total count for pagination
    count_query = select(func.count()).select_from(query.subquery())
    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0
    
    # Execute paginated query
    query = query.order_by(desc(FoodLog.analyzed_at)).offset(offset).limit(limit)
    result = await db.execute(query)
    logs = result.mappings().all()
    
    return {
        "logs": logs,
        "total": total,
        "page": page
    }

@router.get("/logs/{log_id}", response_model=FoodLogDetail)
async def get_log_detail(
    log_id: UUID,
    current_user_id: UUID = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    # Security: If log exists but belongs to another user, return 404
    query = select(FoodLog).where(
        and_(FoodLog.id == log_id, FoodLog.user_id == current_user_id)
    )
    result = await db.execute(query)
    log = result.scalars().first()
    
    if not log:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Log not found"
        )
    
    # Fetch items
    items_query = select(FoodItem).where(FoodItem.food_log_id == log_id)
    items_result = await db.execute(items_query)
    items = items_result.scalars().all()
    
    # Map items to include 'matched' boolean (True if usda_id is not None)
    item_summaries = []
    for item in items:
        item_dict = {
            "id": item.id,
            "name": item.name,
            "usda_match": item.usda_match_name,
            "confidence": float(item.confidence) if item.confidence is not None else 0.0,
            "weight_grams": float(item.weight_grams),
            "calories": float(item.calories) if item.calories is not None else 0.0,
            "protein_g": float(item.protein_g) if item.protein_g is not None else 0.0,
            "fat_g": float(item.fat_g) if item.fat_g is not None else 0.0,
            "carbs_g": float(item.carbs_g) if item.carbs_g is not None else 0.0,
            "matched": item.usda_id is not None,
            "is_user_corrected": item.is_user_corrected
        }
        item_summaries.append(item_dict)
    
    return {
        "id": log.id,
        "image_url": log.image_url,
        "meal_type": log.meal_type,
        "total_calories": float(log.total_calories) if log.total_calories is not None else 0.0,
        "total_protein_g": float(log.total_protein_g) if log.total_protein_g is not None else 0.0,
        "total_fat_g": float(log.total_fat_g) if log.total_fat_g is not None else 0.0,
        "total_carbs_g": float(log.total_carbs_g) if log.total_carbs_g is not None else 0.0,
        "item_count": len(items),
        "analyzed_at": log.analyzed_at.isoformat(),
        "items": item_summaries
    }

@router.delete("/logs/{log_id}")
async def delete_log(
    log_id: UUID,
    current_user_id: UUID = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    query = select(FoodLog).where(
        and_(FoodLog.id == log_id, FoodLog.user_id == current_user_id)
    )
    result = await db.execute(query)
    log = result.scalars().first()
    
    if not log:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Log not found"
        )
    
    # Extract file_path from image_url
    # Example URL: .../storage/v1/object/public/foodsnap-images/USER_ID/UUID.jpg
    # Path is everything after /foodsnap-images/
    url_parts = log.image_url.split("/foodsnap-images/")
    if len(url_parts) > 1:
        file_path = url_parts[1]
        storage_service.delete_image(file_path)
    
    await db.delete(log)
    await db.commit()
    
    return {"deleted": True, "log_id": str(log_id)}

@router.put("/logs/{log_id}/items/{item_id}", response_model=FoodItemSummary)
async def update_food_item(
    log_id: UUID,
    item_id: UUID,
    request: FoodItemUpdateRequest,
    current_user_id: UUID = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    # Verify ownership
    logger.info(f"Verifying ownership for log_id={log_id}, user_id={current_user_id}")
    log_query = select(FoodLog).where(
        and_(FoodLog.id == log_id, FoodLog.user_id == current_user_id)
    )
    log_result = await db.execute(log_query)
    log = log_result.scalars().first()
    
    if not log:
        logger.warning(f"Log {log_id} not found for user {current_user_id}")
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Log not found"
        )
    
    item_query = select(FoodItem).where(
        and_(FoodItem.id == item_id, FoodItem.food_log_id == log_id)
    )
    item_result = await db.execute(item_query)
    item = item_result.scalars().first()
    
    if not item:
        logger.warning(f"Item {item_id} not found in log {log_id}")
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Item not found"
        )
    
    original_ai_name = item.original_ai_name or item.name
    
    if request.name:
        # a. Store original_ai_name if not already set
        if not item.original_ai_name:
            item.original_ai_name = item.name
            
        # b. Look up nutrition for the NEW name
        nutrition = await nutrition_service.lookup_nutrition(request.name, db)
        
        item.name = request.name
        item.is_user_corrected = True
        
        if nutrition:
            # c. Recalculate macros with new nutrition + current weight
            weight = request.weight_grams or float(item.weight_grams)
            macros = nutrition_service.calculate_macros(nutrition, weight)
            item.calories = macros["calories"]
            item.protein_g = macros["protein_g"]
            item.fat_g = macros["fat_g"]
            item.carbs_g = macros["carbs_g"]
            item.usda_id = nutrition.usda_id
            item.usda_match_name = nutrition.usda_name
        else:
            # d. Not matched: keep current macros, set matched=False
            item.usda_id = None
            item.usda_match_name = None
            
        # g. Upsert food_aliases
        original_name = original_ai_name.lower().strip()
        new_name = request.name.lower().strip()
        logger.info(f"Attempting alias upsert: ai_name={original_name}, correct_name={new_name}")
        
        stmt = pg_insert(FoodAlias).values(
            ai_name=original_name,
            correct_name=new_name,
            usda_id=item.usda_id,
            frequency=1
        ).on_conflict_do_update(
            index_elements=["ai_name", "correct_name"],
            set_={
                "frequency": FoodAlias.frequency + 1,
                "usda_id": item.usda_id
            }
        )
        result = await db.execute(stmt)
        logger.info(f"Alias upsert result: {result.rowcount} rows affected")

    if request.weight_grams and not request.name: # If name changed, weight was handled above
        old_weight = float(item.weight_grams)
        new_weight = float(request.weight_grams)
        
        if item.usda_id:
            # a. Recalculate all macros with new weight
            # We need the per-100g data. We can fetch from cache or USDA again.
            # For simplicity, if we have usda_id, we can scale proportionally IF we don't want to re-lookup.
            # But prompt says "recalculate all macros with new weight" if it has usda_id.
            # Scaling proportionally is effectively the same as recalculating if we don't have the per-100g data handy.
            # Let's try to lookup again to get fresh data or just scale.
            # Actually, calculate_macros uses nutrition.calories_per_100g.
            # Let's just scale if we don't want to hit the API again, or lookup by name (which hits cache).
            nutrition = await nutrition_service.lookup_nutrition(item.name, db)
            if nutrition:
                macros = nutrition_service.calculate_macros(nutrition, new_weight)
                item.calories = macros["calories"]
                item.protein_g = macros["protein_g"]
                item.fat_g = macros["fat_g"]
                item.carbs_g = macros["carbs_g"]
            else:
                # Fallback to scaling if lookup fails
                ratio = new_weight / old_weight
                item.calories = float(item.calories) * ratio
                item.protein_g = float(item.protein_g) * ratio
                item.fat_g = float(item.fat_g) * ratio
                item.carbs_g = float(item.carbs_g) * ratio
        else:
            # b. scale macros proportionally
            ratio = new_weight / old_weight
            item.calories = float(item.calories) * ratio
            item.protein_g = float(item.protein_g) * ratio
            item.fat_g = float(item.fat_g) * ratio
            item.carbs_g = float(item.carbs_g) * ratio
            
        item.weight_grams = new_weight
        item.is_user_corrected = True

    await db.flush()
    
    # ALWAYS after any update: Recalculate food_log totals
    items_query = select(FoodItem).where(FoodItem.food_log_id == log_id)
    items_result = await db.execute(items_query)
    all_items = items_result.scalars().all()
    
    log.total_calories = sum(float(i.calories or 0) for i in all_items)
    log.total_protein_g = sum(float(i.protein_g or 0) for i in all_items)
    log.total_fat_g = sum(float(i.fat_g or 0) for i in all_items)
    log.total_carbs_g = sum(float(i.carbs_g or 0) for i in all_items)
    
    await db.commit()
    await db.refresh(item)
    
    return {
        "id": item.id,
        "name": item.name,
        "usda_match": item.usda_match_name,
        "confidence": float(item.confidence) if item.confidence is not None else 0.0,
        "weight_grams": float(item.weight_grams),
        "calories": float(item.calories) if item.calories is not None else 0.0,
        "protein_g": float(item.protein_g) if item.protein_g is not None else 0.0,
        "fat_g": float(item.fat_g) if item.fat_g is not None else 0.0,
        "carbs_g": float(item.carbs_g) if item.carbs_g is not None else 0.0,
        "matched": item.usda_id is not None,
        "is_user_corrected": item.is_user_corrected
    }

