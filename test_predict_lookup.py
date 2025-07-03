from ultralytics import YOLO
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from nutrition_db import FoodItem

model=YOLO(r'C:\Users\Abner\foodsnap-ai\best.pt')
results=model.predict(r'C:\Users\Abner\foodsnap-ai\5_jpg.rf.02c52ae493e88e0f8019532695f866d0.jpg')

engine=create_engine('sqlite:///nutrition.db')
Session=sessionmaker(bind=engine)
session=Session()

for result in results:
    for box in result.boxes:
        class_id=int(box.cls)
        label=model.names[class_id]
        print(f"Detected:{label}")

        food=session.query(FoodItem).filter_by(name=label).first()
        if food:
            print(f"Calories:{food.calories}kcal")
            print(f"Protein:{food.protein}g, Fat{food.fat}g, Carbs:{food.carbs}g")
        else:
            print("No nutrition info. found for this food item.")

session.close()