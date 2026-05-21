import logging
from uuid import uuid4
from fastapi import HTTPException, status
from supabase import create_client, Client
from app.config import settings

logger = logging.getLogger(__name__)

# Initialize Supabase client specifically with service role key to bypass RLS
storage_supabase: Client = create_client(settings.SUPABASE_URL, settings.SUPABASE_SERVICE_ROLE_KEY)

def upload_image(file_bytes: bytes, user_id: str) -> str:
    """
    Uploads an image to Supabase Storage and returns the public URL.
    """
    file_path = f"{user_id}/{uuid4()}.jpg"
    
    try:
        # Use service role key (bypasses RLS)
        response = storage_supabase.storage.from_(settings.STORAGE_BUCKET).upload(
            path=file_path,
            file=file_bytes,
            file_options={"content-type": "image/jpeg"}
        )
        
        # Check for errors in response if needed (supabase-py usually raises exceptions)
        
        return get_public_url(file_path), file_path
        
    except Exception as e:
        logger.error(f"Image upload failed for user {user_id}: {e}")
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Image upload failed"
        )

def delete_image(file_path: str) -> bool:
    """
    Deletes an image from Supabase Storage.
    """
    try:
        storage_supabase.storage.from_(settings.STORAGE_BUCKET).remove([file_path])
        return True
    except Exception as e:
        logger.error(f"Failed to delete image at {file_path}: {e}")
        return False

def get_public_url(file_path: str) -> str:
    """
    Constructs the public URL for a given file path.
    """
    # Constructing manually as requested:
    # f"{SUPABASE_URL}/storage/v1/object/public/foodsnap-images/{file_path}"
    return f"{settings.SUPABASE_URL}/storage/v1/object/public/{settings.STORAGE_BUCKET}/{file_path}"
