"""
Health-check endpoint for liveness / readiness probes.
"""

from fastapi import APIRouter

from app.config import settings

router = APIRouter(tags=["health"])


@router.get("/health")
async def health_check() -> dict:
    """Return application health status and version."""
    return {
        "status": "ok",
        "version": settings.APP_VERSION,
    }
