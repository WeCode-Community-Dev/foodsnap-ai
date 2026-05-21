---
name: nutrition-api
description: Knowledge about the USDA FoodData Central API for nutrition lookups
---

# USDA FoodData Central API

## Base URL
https://api.nal.usda.gov/fdc/v1/

## Authentication
All requests require an API key as query parameter: ?api_key=YOUR_KEY
Get a free key at: https://fdc.nal.usda.gov/api-key-signup.html

## Key Endpoints

### Search Foods
GET /foods/search?query={query}&api_key={key}
- Returns a list of matching foods with basic nutrition info
- Use dataType=Foundation,SR%20Legacy for best results
- pageSize default is 50, max 200

### Get Food Details
GET /food/{fdcId}?api_key={key}
- Returns complete nutrition profile for a specific food
- fdcId is the numeric identifier from search results

## Important Notes
- Rate limit: 3,600 requests per hour per API key (generous)
- Nutrient IDs: 1008=calories, 1003=protein, 1004=fat, 1005=carbs
- Values are per 100g unless otherwise specified
- Some foods have multiple data types; prefer "Foundation" over "Survey"
