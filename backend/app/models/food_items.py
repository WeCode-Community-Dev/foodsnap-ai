"""
FoodItem model — individual food detected within a FoodLog.
"""

import uuid

from sqlalchemy import Boolean, ForeignKey, Integer, Numeric, String, text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class FoodItem(Base):
    __tablename__ = "food_items"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        server_default=text("gen_random_uuid()"),
    )
    food_log_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("food_logs.id", ondelete="CASCADE"),
        nullable=False,
    )
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    usda_id: Mapped[int | None] = mapped_column(Integer, nullable=True)
    usda_match_name: Mapped[str | None] = mapped_column(String(200), nullable=True)
    confidence: Mapped[float | None] = mapped_column(Numeric(3, 2))
    weight_grams: Mapped[float] = mapped_column(Numeric(8, 2), nullable=False)
    calories: Mapped[float | None] = mapped_column(Numeric(8, 2))
    protein_g: Mapped[float | None] = mapped_column(Numeric(8, 2))
    fat_g: Mapped[float | None] = mapped_column(Numeric(8, 2))
    carbs_g: Mapped[float | None] = mapped_column(Numeric(8, 2))
    is_user_corrected: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default=text("false")
    )
    original_ai_name: Mapped[str | None] = mapped_column(String(200), nullable=True)

    # Relationships
    food_log = relationship("FoodLog", back_populates="items")

    def __repr__(self) -> str:
        return f"<FoodItem {self.name} ({self.calories} cal)>"
