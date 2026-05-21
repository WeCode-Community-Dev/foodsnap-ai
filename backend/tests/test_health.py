import pytest
import pytest_asyncio
import uuid
from httpx import AsyncClient, ASGITransport
from datetime import datetime, timedelta, timezone
from sqlalchemy import select, delete

from app.main import app
from app.database import async_session_factory
from app.models import User, FoodLog
from app.services.health_service import calculate_tdee, generate_weekly_checkin

TEST_PASSWORD = "testpassword123"

@pytest_asyncio.fixture
async def auth_client():
    user_uuid = str(uuid.uuid4())
    email = f"health_{user_uuid}@example.com"
    
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        # Register
        reg_res = await ac.post(
            "/api/auth/register",
            json={"email": email, "password": TEST_PASSWORD}
        )
        assert reg_res.status_code == 201
        
        # Login
        login_res = await ac.post(
            "/api/auth/login",
            json={"email": email, "password": TEST_PASSWORD}
        )
        assert login_res.status_code == 200
        token = login_res.json()["access_token"]
        user_id = login_res.json()["user"]["user_id"]
        
        ac.headers.update({"Authorization": f"Bearer {token}"})
        yield ac, user_id
        
        # Cleanup
        async with async_session_factory() as session:
            await session.execute(delete(User).where(User.id == uuid.UUID(user_id)))
            await session.commit()

def test_tdee_calculation():
    # BMR = 10*70 + 6.25*175 - 5*30 - 78 = 1565.75
    # TDEE = 1565.75 * 1.2 = 1878.9 -> 1900
    val = calculate_tdee(70.0, 175.0, 30, "sedentary", "maintain")
    assert val == 1900

    # TDEE = 1565.75 * 1.725 - 500 = 2200.9 -> 2200
    val = calculate_tdee(70.0, 175.0, 30, "active", "lose_weight")
    assert val == 2200

    # Floor test
    val = calculate_tdee(40.0, 150.0, 60, "sedentary", "lose_weight")
    assert val == 1200

@pytest.mark.asyncio
async def test_weekly_checkin_logic(auth_client):
    ac, user_id = auth_client
    async with async_session_factory() as session:
        now = datetime.now(timezone.utc)
        
        logs = [
            FoodLog(
                user_id=uuid.UUID(user_id),
                total_calories=2500,
                analyzed_at=now - timedelta(days=1),
                image_url="test1",
                meal_type="dinner"
            ),
            FoodLog(
                user_id=uuid.UUID(user_id),
                total_calories=2200,
                analyzed_at=now - timedelta(days=2),
                image_url="test2",
                meal_type="dinner"
            ),
            FoodLog(
                user_id=uuid.UUID(user_id),
                total_calories=2800,
                analyzed_at=now - timedelta(days=3),
                image_url="test3",
                meal_type="dinner"
            )
        ]
        session.add_all(logs)
        await session.commit()
        
        checkin = await generate_weekly_checkin(user_id, session, 2000)
        
        assert checkin["days_logged"] == 3
        assert checkin["average_daily_calories"] == pytest.approx(1071.4, 0.1)
        assert checkin["status"] == "under_goal"
        assert "missed several days" in checkin["insight"]

@pytest.mark.asyncio
async def test_profile_update_autocalc(auth_client):
    ac, user_id = auth_client
    
    response = await ac.put(
        "/api/user/profile",
        json={
            "weight_kg": 70.0,
            "height_cm": 175.0,
            "age": 30,
            "activity_level": "sedentary",
            "goal": "maintain"
        }
    )
    assert response.status_code == 200
    data = response.json()
    assert data["daily_calorie_goal"] == 1900
    assert float(data["weight_kg"]) == 70.0

@pytest.mark.asyncio
async def test_get_stats_with_goals(auth_client):
    ac, user_id = auth_client
    
    # Set goal first
    await ac.put("/api/user/profile", json={"daily_calorie_goal": 2000})
    
    # Add a log for today
    async with async_session_factory() as session:
        log = FoodLog(
            user_id=uuid.UUID(user_id),
            total_calories=2500,
            analyzed_at=datetime.now(timezone.utc),
            image_url="test",
            meal_type="lunch"
        )
        session.add(log)
        await session.commit()
        
    response = await ac.get("/api/stats?range=week")
    assert response.status_code == 200
    data = response.json()
    
    today_str = datetime.now(timezone.utc).date().isoformat()
    today_stat = next(d for d in data if d["date"] == today_str)
    
    assert today_stat["calorie_goal"] == 2000
    assert today_stat["calories_vs_goal"] == 500.0
    assert today_stat["goal_status"] == "over_goal"
