from sqlalchemy import create_engine,Integer,Column,String,Float
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker

Base=declarative_base()

class FoodItem(Base):
    __tablename__='food_items'

    id = Column(Integer,primary_key=True)
    name = Column(String,unique=True,nullable=False)
    calories = Column(Float)
    protein = Column(Float)
    carbs = Column(Float)
    fat = Column(Float)

engine=create_engine('sqlite:///nutrition.db')

Base.metadata.create_all(engine)

Session=sessionmaker(bind=engine)
session=Session()

foods=[
    FoodItem(name='Chapathi',calories=120,protein=3.5,carbs=22,fat=2.0),
    FoodItem(name='Apple',calories=51,protein=0.6,carbs=11.6,fat=0.5),
    FoodItem(name='Chicken Gravy',calories=180,protein=17.0,carbs=4,fat=11),
    FoodItem(name='Fries',calories=312,protein=3.4,carbs=41,fat=15),
    FoodItem(name='Idli',calories=128,protein=2.7,carbs=27,fat=0.4),
    FoodItem(name='Pizza',calories=266,protein=11.0,carbs=33.0,fat=10),
    FoodItem(name="Rice", calories=130, protein=2.7, carbs=28, fat=0.3),
    FoodItem(name="Vada", calories=320, protein=6.5, carbs=35, fat=20),
    FoodItem(name="Banana", calories=89, protein=1.1, carbs=23, fat=0.3),
    FoodItem(name="Burger", calories=295, protein=13.0, carbs=30, fat=14),
    FoodItem(name="Soda", calories=42, protein=0.0, carbs=11, fat=0.0),
    FoodItem(name='Tomato',calories=16,protein=0.7,carbs=3.5,fat=0.2)

]
for food in foods:
    if not session.query(FoodItem).filter_by(name=food.name).first():
        session.add(food)

session.commit()
session.close()
print("Food data inserted succesfully.")