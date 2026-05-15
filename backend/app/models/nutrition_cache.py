"""
NutritionCache model — caches USDA nutrition data to reduce API calls.
"""

from sqlalchemy import DateTime, Integer, Numeric, String, text
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class NutritionCache(Base):
    __tablename__ = "nutrition_cache"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    food_name_normalized: Mapped[str] = mapped_column(
        String(200), unique=True, nullable=False
    )
    usda_id: Mapped[int] = mapped_column(Integer, nullable=False)
    calories_per_100g: Mapped[float | None] = mapped_column(Numeric(8, 2))
    protein_per_100g: Mapped[float | None] = mapped_column(Numeric(8, 2))
    fat_per_100g: Mapped[float | None] = mapped_column(Numeric(8, 2))
    carbs_per_100g: Mapped[float | None] = mapped_column(Numeric(8, 2))
    last_verified: Mapped[str] = mapped_column(
        DateTime(timezone=True), server_default=text("now()")
    )

    def __repr__(self) -> str:
        return f"<NutritionCache {self.food_name_normalized}>"
