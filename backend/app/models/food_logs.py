"""
FoodLog model — represents one analyzed meal/image upload.
"""

import uuid

from sqlalchemy import DateTime, ForeignKey, Numeric, String, text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class FoodLog(Base):
    __tablename__ = "food_logs"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        server_default=text("gen_random_uuid()"),
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
    )
    image_url: Mapped[str] = mapped_column(
        String(500), nullable=False
    )
    meal_type: Mapped[str] = mapped_column(
        String(20), default="unspecified", server_default=text("'unspecified'")
    )
    total_calories: Mapped[float | None] = mapped_column(Numeric(8, 2))
    total_protein_g: Mapped[float | None] = mapped_column(Numeric(8, 2))
    total_fat_g: Mapped[float | None] = mapped_column(Numeric(8, 2))
    total_carbs_g: Mapped[float | None] = mapped_column(Numeric(8, 2))
    analyzed_at: Mapped[str] = mapped_column(
        DateTime(timezone=True), server_default=text("now()")
    )

    # Relationships
    items = relationship("FoodItem", back_populates="food_log", cascade="all, delete-orphan")

    def __repr__(self) -> str:
        return f"<FoodLog {self.id} meal={self.meal_type}>"
