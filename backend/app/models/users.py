"""
User model — stores account info, dietary preferences, and calorie goals.
"""

import uuid

from sqlalchemy import DateTime, Integer, JSON, String, text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class User(Base):
    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        server_default=text("gen_random_uuid()"),
    )
    email: Mapped[str] = mapped_column(
        String(255), unique=True, nullable=False
    )
    display_name: Mapped[str | None] = mapped_column(
        String(100), nullable=True
    )
    daily_calorie_goal: Mapped[int] = mapped_column(
        Integer, default=2000, server_default=text("2000")
    )
    dietary_restrictions: Mapped[dict | list] = mapped_column(
        JSON, default=list, server_default=text("'[]'::json")
    )
    preferred_units: Mapped[str] = mapped_column(
        String(10), default="metric", server_default=text("'metric'")
    )
    created_at: Mapped[str] = mapped_column(
        DateTime(timezone=True), server_default=text("now()")
    )
    updated_at: Mapped[str] = mapped_column(
        DateTime(timezone=True), server_default=text("now()")
    )

    def __repr__(self) -> str:
        return f"<User {self.email}>"
