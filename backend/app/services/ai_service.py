import json
import logging
from google import genai
from google.genai import types
from app.config import settings
from app.schemas.analysis import FoodItemFromAI, AIAnalysisResult

logger = logging.getLogger(__name__)

# Initialize Gemini Client
client = genai.Client(api_key=settings.GOOGLE_API_KEY)

SYSTEM_PROMPT = """You are a food identification system. Analyze 
the provided image and identify all distinct food items visible.

For each item provide:
1. The food name in English using USDA-compatible terminology 
   (e.g., "chicken breast, grilled" not "grilled chicken")
2. Your confidence level from 0.0 to 1.0
3. Estimated weight in grams based on visual portion size

Rules:
- Use USDA-style naming: "rice, white, cooked" not "steamed rice"
- Include sauces, dressings, condiments as separate items
- If unsure about an item, include it with confidence below 0.3
- If the image contains no food, return empty foods array
- Estimate weight conservatively (better to underestimate)
- For mixed dishes (curry, stew), name the dish and estimate total weight

Respond ONLY with JSON.
Format: {"foods": [{"name": "...", "confidence": 0.0, "weight_grams": 0}]}"""

def analyze_food_image(image_base64: str) -> list[FoodItemFromAI]:
    """
    Sends a base64 encoded image to Google Gemini for food identification.
    Returns a list of detected food items.
    """
    try:
        import base64
        image_bytes = base64.b64decode(image_base64)
        
        # Call Gemini using the new SDK
        response = client.models.generate_content(
            model="gemini-flash-latest",
            contents=[
                SYSTEM_PROMPT,
                types.Part.from_bytes(
                    data=image_bytes,
                    mime_type="image/jpeg",
                ),
            ],
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=AIAnalysisResult,
                temperature=0.1
            )
        )
        
        if not response.parsed:
            logger.warning("No parsed data in Gemini response")
            return []
            
        # The new SDK automatically parses into the Pydantic model if response_schema is provided
        validated_result: AIAnalysisResult = response.parsed
        return [item for item in validated_result.foods if item.name.strip()]
        
    except Exception as e:
        logger.error(f"Gemini API error: {e}")
        return []
