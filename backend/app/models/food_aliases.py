"""
FoodAlias model — learns from user corrections to improve AI accuracy over time.
"""

from sqlalchemy import Integer, String, UniqueConstraint, text
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class FoodAlias(Base):
    __tablename__ = "food_aliases"

    __table_args__ = (
        UniqueConstraint("ai_name", "correct_name", name="uq_ai_correct_name"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    ai_name: Mapped[str] = mapped_column(String(200), nullable=False)
    correct_name: Mapped[str] = mapped_column(String(200), nullable=False)
    usda_id: Mapped[int | None] = mapped_column(Integer, nullable=True)
    frequency: Mapped[int] = mapped_column(
        Integer, default=1, server_default=text("1")
    )

    def __repr__(self) -> str:
        return f"<FoodAlias '{self.ai_name}' → '{self.correct_name}' (×{self.frequency})>"
