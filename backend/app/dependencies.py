from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.database import get_db
from app.services import auth_service
from app.models.users import User
from uuid import UUID
import logging

logger = logging.getLogger(__name__)
security = HTTPBearer()

async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: AsyncSession = Depends(get_db)
) -> UUID:
    """
    Dependency that extracts the Bearer token, verifies it with Supabase,
    and ensures the user exists in the local database (lazy sync).
    Returns the user's UUID.
    """
    token = credentials.credentials
    user_info = await auth_service.get_current_user_info(token)
    
    try:
        user_id = UUID(user_info.id)
    except (ValueError, AttributeError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid user identification"
        )

    # Lazy Sync: Check if user exists in local database
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalars().first()
    
    if not user:
        logger.info(f"User {user_id} not found in local DB. Performing lazy sync...")
        try:
            new_user = User(
                id=user_id,
                email=user_info.email,
                display_name=user_info.email.split("@")[0]
            )
            db.add(new_user)
            await db.flush()
            await db.refresh(new_user)
            logger.info(f"Lazy sync successful for user {user_id}")
        except Exception as e:
            logger.error(f"Failed to perform lazy sync for user {user_id}: {e}")
            # We don't fail the request here, as they ARE authenticated in Supabase
            # But subsequent DB operations might fail if they rely on the user existing
            await db.rollback()
            
    return user_id
