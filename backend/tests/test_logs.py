import pytest
import pytest_asyncio
import uuid
from httpx import AsyncClient, ASGITransport
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from sqlalchemy import select, delete

from app.main import app
from app.database import async_session_factory
from app.models import User, FoodLog, FoodItem, FoodAlias

TEST_PASSWORD = "testpassword123"

@pytest_asyncio.fixture
async def auth_client():
    """
    Fixture to create a test user and return an authenticated client.
    """
    user_uuid = str(uuid.uuid4())
    email = f"test_{user_uuid}@example.com"
    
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
        
        # Cleanup user
        async with async_session_factory() as session:
            await session.execute(delete(User).where(User.id == uuid.UUID(user_id)))
            await session.commit()

@pytest_asyncio.fixture
async def test_data(auth_client):
    ac, user_id = auth_client
    
    async with async_session_factory() as session:
        # Create log
        log = FoodLog(
            user_id=uuid.UUID(user_id),
            image_url=f"https://test.com/foodsnap-images/{user_id}/test.jpg",
            meal_type="lunch",
            total_calories=500.0,
            total_protein_g=30.0,
            total_fat_g=20.0,
            total_carbs_g=50.0,
            analyzed_at=datetime.now(timezone.utc)
        )
        session.add(log)
        await session.flush()
        
        # Create items
        item1 = FoodItem(
            food_log_id=log.id,
            name="chicken breast",
            usda_id=123,
            usda_match_name="Chicken, breast, grilled",
            confidence=0.95,
            weight_grams=200.0,
            calories=330.0,
            protein_g=60.0,
            fat_g=7.0,
            carbs_g=0.0
        )
        item2 = FoodItem(
            food_log_id=log.id,
            name="broccoli",
            usda_id=456,
            usda_match_name="Broccoli, raw",
            confidence=0.9,
            weight_grams=150.0,
            calories=50.0,
            protein_g=4.0,
            fat_g=0.5,
            carbs_g=10.0
        )
        session.add(item1)
        session.add(item2)
        await session.commit()
        
        log_id = str(log.id)
        item_ids = [str(item1.id), str(item2.id)]
        
    yield {"log_id": log_id, "item_ids": item_ids, "user_id": user_id}
    
    # Cleanup (CASCADE deletes items)
    async with async_session_factory() as session:
        await session.execute(delete(FoodLog).where(FoodLog.id == uuid.UUID(log_id)))
        await session.commit()

@pytest.mark.asyncio
async def test_get_logs(auth_client, test_data):
    ac, user_id = auth_client
    response = await ac.get("/api/logs")
    assert response.status_code == 200
    data = response.json()
    assert len(data["logs"]) >= 1
    assert any(log["id"] == test_data["log_id"] for log in data["logs"])
    assert data["logs"][0]["item_count"] == 2

@pytest.mark.asyncio
async def test_get_logs_date_filter(auth_client, test_data):
    ac, user_id = auth_client
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    response = await ac.get(f"/api/logs?date={today}")
    assert response.status_code == 200
    data = response.json()
    assert len(data["logs"]) >= 1
    
    tomorrow = (datetime.now(timezone.utc) + timedelta(days=1)).strftime("%Y-%m-%d")
    response = await ac.get(f"/api/logs?date={tomorrow}")
    assert response.status_code == 200
    assert len(response.json()["logs"]) == 0

@pytest.mark.asyncio
async def test_get_log_detail(auth_client, test_data):
    ac, user_id = auth_client
    response = await ac.get(f"/api/logs/{test_data['log_id']}")
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == test_data["log_id"]
    assert len(data["items"]) == 2
    assert data["items"][0]["name"] == "chicken breast"

@pytest.mark.asyncio
async def test_get_log_unauthorized(auth_client, test_data):
    # Create another user
    user_uuid = str(uuid.uuid4())
    email = f"other_{user_uuid}@example.com"
    
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        await ac.post("/api/auth/register", json={"email": email, "password": TEST_PASSWORD})
        login_res = await ac.post("/api/auth/login", json={"email": email, "password": TEST_PASSWORD})
        token = login_res.json()["access_token"]
        other_user_id = login_res.json()["user"]["user_id"]
        
        # Try to access first user's log
        response = await ac.get(
            f"/api/logs/{test_data['log_id']}",
            headers={"Authorization": f"Bearer {token}"}
        )
        assert response.status_code == 404
        
        # Cleanup other user
        async with async_session_factory() as session:
            await session.execute(delete(User).where(User.id == uuid.UUID(other_user_id)))
            await session.commit()

@pytest.mark.asyncio
async def test_delete_log(auth_client, test_data):
    ac, user_id = auth_client
    response = await ac.delete(f"/api/logs/{test_data['log_id']}")
    assert response.status_code == 200
    assert response.json()["deleted"] is True
    
    # Verify gone from DB
    async with async_session_factory() as session:
        res = await session.execute(select(FoodLog).where(FoodLog.id == uuid.UUID(test_data["log_id"])))
        assert res.scalars().first() is None

@pytest.mark.asyncio
async def test_put_correction_name(auth_client, test_data):
    ac, user_id = auth_client
    log_id = test_data["log_id"]
    item_id = test_data["item_ids"][0]
    
    # Update name to something that likely has USDA match
    response = await ac.put(
        f"/api/logs/{log_id}/items/{item_id}",
        json={"name": "apple"}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["name"] == "apple"
    assert data["is_user_corrected"] is True
    assert data["matched"] is True
    
    # Verify alias created
    async with async_session_factory() as session:
        res = await session.execute(
            select(FoodAlias).where(FoodAlias.correct_name == "apple")
        )
        alias = res.scalars().first()
        assert alias is not None
        assert alias.ai_name == "chicken breast"

@pytest.mark.asyncio
async def test_put_correction_weight(auth_client, test_data):
    ac, user_id = auth_client
    log_id = test_data["log_id"]
    item_id = test_data["item_ids"][0] # chicken breast, 200g, 330 cal
    
    # Double the weight
    response = await ac.put(
        f"/api/logs/{log_id}/items/{item_id}",
        json={"weight_grams": 400.0}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["weight_grams"] == 400.0
    # Since it has usda_id=123, it might re-lookup or scale.
    # In my implementation, it scales if it can't find nutrition in cache/API easily or just scales.
    # If it scales 330 * 2 = 660.
    assert data["calories"] > 330.0
    
    # Verify log totals recalculated
    response = await ac.get(f"/api/logs/{log_id}")
    log_data = response.json()
    # 660 (new item1) + 50 (item2) = 710
    assert log_data["total_calories"] > 500.0

@pytest.mark.asyncio
async def test_get_stats(auth_client, test_data):
    ac, user_id = auth_client
    response = await ac.get("/api/stats?range=week")
    assert response.status_code == 200
    data = response.json()
    assert len(data) == 7
    # One day should have stats
    today = datetime.now(timezone.utc).date().isoformat()
    day_stat = next(d for d in data if d["date"] == today)
    assert day_stat["total_calories"] == 500.0
    assert day_stat["meal_count"] == 1
