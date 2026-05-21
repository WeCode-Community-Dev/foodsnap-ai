from fastapi import APIRouter, Depends, UploadFile, File, HTTPException, status
from app.dependencies import get_current_user
from app.utils.image_handler import process_image
from app.services.storage_service import upload_image
from uuid import UUID

router = APIRouter(prefix="/api", tags=["upload"])

@router.post("/upload")
async def upload_food_image(
    image: UploadFile = File(...),
    user_id: UUID = Depends(get_current_user)
):
    """
    Protected endpoint to upload a food image.
    Processes the image (strips EXIF, resizes) and uploads to Supabase Storage.
    """
    # 1. Process image
    clean_bytes, original_filename = process_image(image)
    
    # 2. Upload to storage
    public_url, storage_path = upload_image(clean_bytes, str(user_id))
    
    return {
        "image_url": public_url,
        "file_path": storage_path,
        "size_bytes": len(clean_bytes)
    }
