import requests
import csv

def get_food_data(food_item):
    url = "https://www.nutritionix.com/track-api/v2/natural/nutrients"

    headers = {
        "accept": "application/json, text/plain, */*",
        "accept-language": "en-GB,en-US;q=0.9,en;q=0.8",
        "content-type": "application/json",
        "priority": "u=1, i",
        "referer": f"https://www.nutritionix.com/food/{food_item}",
    }

    payload = {
        "query": food_item,
        "include_subrecipe": True,
        "use_raw_foods": False,
        "line_delimited": True,
        "claims": True,
        "taxonomy": True,
        "ingredient_statement": True
    }

    try:
        response = requests.post(url, headers=headers, json=payload)
        response.raise_for_status()
        data = response.json()
        if data and 'foods' in data and data['foods']:
            food_data = data['foods'][0]
            return {
                "name": food_data.get("food_name", "Unknown"),
                "code": food_item,
                "serving_size": food_data.get("serving_weight_grams", 1),
                "calories": food_data.get("nf_calories", 0),
                "protein": food_data.get("nf_protein", 0),
                "carbs": food_data.get("nf_total_carbohydrate", 0),
                "fat": food_data.get("nf_total_fat", 0),
                "sugar": food_data.get("nf_sugars", 0),
                "fiber": food_data.get("nf_dietary_fiber", 0),
            }
    except requests.RequestException as e:
        print(f"Request error for '{food_item}':", e)
    return None

food_items = [
    "burger", "butter_naan", "chai", "chapati", "chole_bhature", "dal_makhani",
    "dhokla", "fried_rice", "idli", "jalebi", "kaathi_rolls", "kadai_paneer",
    "kulfi", "masala_dosa", "momos", "paani_puri", "pakode", "pav_bhaji",
    "pizza", "samosa"
]

with open('food_data.csv', mode='w', newline='', encoding='utf-8') as csvfile:
    writer = csv.writer(csvfile)
    writer.writerow(['Name', 'Code', 'ServingSize', 'Calories', 'Protein', 'Carbs', 'Fat', 'Sugar', 'Fiber'])

    for food_item in food_items:
        food_data = get_food_data(food_item)
        if food_data:
            serving_size = float(food_data['serving_size']) or 1
            writer.writerow([
                food_data['name'],
                food_data['code'],
                serving_size,
                round(float(food_data['calories']) / serving_size, 4),
                round(float(food_data['protein']) / serving_size, 4),
                round(float(food_data['carbs']) / serving_size, 4),
                round(float(food_data['fat']) / serving_size, 4),
                round(float(food_data['sugar']) / serving_size, 4),
                round(float(food_data['fiber']) / serving_size, 4)
            ])
            print(f"Data written for: {food_item}")
        else:
            print(f"No data for: {food_item}")
