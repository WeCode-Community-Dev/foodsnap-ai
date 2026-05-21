"""
FoodSnap AI — FastAPI application entry point.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.routes.health import router as health_router
from app.routes.auth import router as auth_router
from app.routes.admin import router as admin_router
from app.routes.upload import router as upload_router
from app.routes.analyze import router as analyze_router
from app.routes.logs import router as logs_router
from app.routes.users import router as users_router
from app.routes.stats import router as stats_router

app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="AI-powered food calorie estimation API",
)

# ---------------------------------------------------------------------------
# CORS — allow all origins during development
# ---------------------------------------------------------------------------
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Routers
# ---------------------------------------------------------------------------
app.include_router(health_router)
app.include_router(auth_router)
app.include_router(admin_router)
app.include_router(upload_router)
app.include_router(analyze_router)
app.include_router(logs_router, prefix="/api")
app.include_router(users_router)
app.include_router(stats_router)
