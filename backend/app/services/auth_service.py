import httpx
import uuid
from fastapi import HTTPException, status
from supabase import create_client, Client
from app.config import settings
from app.models.users import User
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from gotrue.errors import AuthApiError
import logging

logger = logging.getLogger(__name__)

# Initialize Supabase client
# Using service role key if available, otherwise fallback to anon key
supabase_key = settings.SUPABASE_SERVICE_ROLE_KEY or settings.SUPABASE_KEY
supabase: Client = create_client(settings.SUPABASE_URL, supabase_key)

async def sign_up(email: str, password: str, db: AsyncSession):
    """
    Registers a new user in Supabase Auth and creates a corresponding record in the local database.
    """
    try:
        # 1. Sign up with Supabase
        # Note: If email confirmation is enabled, session might be null
        response = supabase.auth.sign_up({"email": email, "password": password})
        
        if not response.user:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to create user in Supabase"
            )

        user_id = response.user.id
        
        # 2. Try to create local user record
        try:
            result = await db.execute(select(User).where(User.id == uuid.UUID(user_id)))
            existing_user = result.scalars().first()
            
            if not existing_user:
                new_user = User(
                    id=uuid.UUID(user_id),
                    email=email,
                    display_name=email.split("@")[0] # Default display name
                )
                db.add(new_user)
                await db.flush()
                await db.refresh(new_user)
                logger.info(f"Successfully synced user {user_id} to local database")
        except Exception as e:
            # CRITICAL: If local sync fails, we log it but don't fail the registration
            logger.critical(f"CRITICAL: Failed to sync user {user_id} to local database: {e}")
            # Ensure we don't leave a pending transaction
            await db.rollback()
        
        return {
            "user_id": user_id,
            "email": email,
            "access_token": response.session.access_token if response.session else None
        }

    except AuthApiError as e:
        logger.error(f"Supabase Auth error during sign_up: {e.message} (Status: {e.status})")
        if "already registered" in str(e).lower() or e.status == 400:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Email already exists"
            )
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Supabase error: {e.message}"
        )
    except Exception as e:
        logger.exception(f"Unexpected error during sign_up: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An unexpected error occurred"
        )

async def sign_in(email: str, password: str):
    """
    Authenticates a user via Supabase Auth.
    """
    try:
        response = supabase.auth.sign_in_with_password({"email": email, "password": password})
        
        if not response.session:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid credentials"
            )
            
        return response
    except AuthApiError as e:
        logger.error(f"Supabase Auth error during sign_in: {e}")
        if e.status == 400 or "invalid login credentials" in str(e).lower():
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password"
            )
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Authentication service is currently unavailable"
        )
    except Exception as e:
        logger.exception(f"Unexpected error during sign_in: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An unexpected error occurred"
        )

async def get_current_user_info(token: str):
    """
    Verifies the JWT token and returns user information.
    """
    try:
        # Use the token to get the user from Supabase
        # This validates the token signature and expiration
        response = supabase.auth.get_user(token)
        
        if not response.user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or expired token"
            )
            
        return response.user
    except AuthApiError as e:
        logger.error(f"Supabase Auth error during get_user: {e}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token"
        )
    except Exception as e:
        logger.exception(f"Unexpected error during get_user: {e}")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Authentication service is currently unavailable"
        )

async def sync_all_users(db: AsyncSession):
    """
    Batch recovery tool: Syncs all users from Supabase Auth to the local database.
    Returns statistics about the operation.
    """
    stats = {"synced": 0, "already_exists": 0, "errors": 0}
    
    try:
        # 1. Fetch all users from Supabase (requires service role key)
        # We might need to handle pagination if there are many users
        response = supabase.auth.admin.list_users()
        sb_users = response
        
        for sb_user in sb_users:
            try:
                user_id = uuid.UUID(sb_user.id)
                # Check if exists
                result = await db.execute(select(User).where(User.id == user_id))
                if result.scalars().first():
                    stats["already_exists"] += 1
                    continue
                
                # Create if missing
                new_user = User(
                    id=user_id,
                    email=sb_user.email,
                    display_name=sb_user.email.split("@")[0]
                )
                db.add(new_user)
                stats["synced"] += 1
            except Exception as e:
                logger.error(f"Error syncing user {sb_user.id}: {e}")
                stats["errors"] += 1
        
        # We can flush here, but get_db will commit anyway
        await db.flush()
        return stats

    except Exception as e:
        logger.error(f"Failed to sync all users: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Batch sync failed: {str(e)}"
        )
