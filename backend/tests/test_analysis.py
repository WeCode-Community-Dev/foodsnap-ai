import pytest
import pytest_asyncio
import uuid
from httpx import AsyncClient, ASGITransport
from app.main import app
from app.services.nutrition_service import lookup_nutrition, calculate_macros, NutritionData
from app.database import async_session_factory
from sqlalchemy import text

@pytest.mark.asyncio
async def test_nutrition_lookup_real_usda():
    """
    Test real USDA API lookup for a known food.
    """
    async with async_session_factory() as session:
        # Using a very common food to ensure USDA has it
        result = await lookup_nutrition("salmon, raw", session)
        
        assert result is not None
        assert result.usda_id is not None
        assert 100 <= result.calories_per_100g <= 250
        assert result.protein_per_100g > 15
        assert "salmon" in result.usda_name.lower()

@pytest.mark.asyncio
async def test_nutrition_caching():
    """
    Test that nutrition results are cached in the database.
    """
    food_name = f"test_food_{uuid.uuid4()}"
    
    async with async_session_factory() as session:
        # First call: Should go to USDA (or return None if fake name, but let's use a known one)
        # To test cache specifically, we can manually insert into cache
        await session.execute(text(
            "INSERT INTO nutrition_cache (food_name_normalized, usda_id, calories_per_100g, "
            "protein_per_100g, fat_per_100g, carbs_per_100g) "
            "VALUES (:name, 12345, 100.0, 10.0, 5.0, 2.0)"
        ), {"name": food_name})
        await session.commit()
        
        # Second call: Should hit cache
        result = await lookup_nutrition(food_name, session)
        
        assert result is not None
        assert result.usda_id == 12345
        assert result.calories_per_100g == 100.0
        assert result.protein_per_100g == 10.0

def test_macro_calculation():
    """
    Test macro calculation logic.
    """
    nutrition = NutritionData(
        calories_per_100g=165.0,
        protein_per_100g=31.0,
        fat_per_100g=3.6,
        carbs_per_100g=0.0,
        usda_id=123,
        usda_name="Test Food"
    )
    
    # 150g weight
    macros = calculate_macros(nutrition, 150.0)
    
    # 165 * 1.5 = 247.5
    assert macros["calories"] == 247.5
    # 31 * 1.5 = 46.5
    assert macros["protein_g"] == 46.5
    # 3.6 * 1.5 = 5.4
    assert macros["fat_g"] == 5.4
    assert macros["carbs_g"] == 0.0

@pytest.mark.asyncio
async def test_unknown_food_handling():
    """
    Test handling of non-existent food names.
    """
    async with async_session_factory() as session:
        result = await lookup_nutrition("xyznonexistentfood123", session)
        assert result is None

@pytest.mark.integration
@pytest.mark.asyncio
async def test_full_pipeline_structure():
    """
    Test the structure of the full analysis pipeline response.
    """
    # Create a small red square image (simulating a tomato)
    from PIL import Image
    import io
    import base64
    
    img = Image.new('RGB', (100, 100), color='red')
    img_byte_arr = io.BytesIO()
    img.save(img_byte_arr, format='JPEG')
    img_bytes = img_byte_arr.getvalue()
    
    # Mock authentication - we'll need a real token or a bypass
    # For simplicity in this test, we might just check the endpoint existence
    # but the user requested a full pipeline test.
    # We'll use the AsyncClient with a mock user dependency if possible.
    
    from app.dependencies import get_current_user
    mock_id = uuid.uuid4()
    app.dependency_overrides[get_current_user] = lambda: mock_id
    
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        files = {"image": ("tomato.jpg", img_bytes, "image/jpeg")}
        data = {"meal_type": "lunch"}
        
        response = await ac.post("/api/analyze", files=files, data=data)
        
    app.dependency_overrides.clear()
    
    assert response.status_code == 200
    res_json = response.json()
    assert "log_id" in res_json
    assert "items" in res_json
    assert "totals" in res_json
    assert isinstance(res_json["items"], list)
    
    # Even if AI doesn't find food in a red square, the structure should be correct
    if res_json["items"]:
        item = res_json["items"][0]
        assert "name" in item
        assert "calories" in item
