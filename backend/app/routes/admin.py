from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.services import auth_service

router = APIRouter(prefix="/api/admin", tags=["Admin"])

@router.post("/sync-users")
async def sync_users(db: AsyncSession = Depends(get_db)):
    """
    Manual recovery tool to sync all Supabase users to the local database.
    """
    stats = await auth_service.sync_all_users(db)
    return stats
