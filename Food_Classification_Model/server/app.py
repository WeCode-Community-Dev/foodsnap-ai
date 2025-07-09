from flask import Flask, request, jsonify
from PIL import Image
import numpy as np
import time
import io
import json
from pathlib import Path
from tensorflow.keras.models import load_model
from tensorflow.keras.preprocessing import image
from tensorflow.keras.applications.mobilenet_v2 import preprocess_input

app = Flask(__name__)

base_path = Path(__file__).parent

food_model = load_model(base_path/'trained_models'/'food_classification_model.h5')
weight_model = load_model(base_path/'trained_models'/'weight_estimation_model.h5', compile=False)

with open(base_path/'class_names.json', 'r') as f:
    class_names = json.load(f)

@app.route('/predict', methods=['POST'])
def classify():
    file = request.files['foodImage']

    startTime = time.time() 

    # open the image
    img = Image.open(io.BytesIO(file.read())).convert("RGB")
    img = img.resize((224, 224))

    # Convert and preprocess
    img_array = image.img_to_array(img)
    img_array = np.expand_dims(img_array, axis=0)
    img_array = preprocess_input(img_array)

    # Predict
    food_result = food_model.predict(img_array)
    predicted_index = np.argmax(food_result[0])
    predicted_label = class_names[predicted_index]
    confidence = float(food_result[0][predicted_index])
    confidence = confidence * 100

    weight_result = weight_model.predict(img_array)
    predicted_weight = float(weight_result[0][0])

    time_taken = f"{time.time() - startTime:.2f} seconds"
    formated_label = predicted_label.replace('_', ' ').title()

    print(f"Prediction: {predicted_label}, Weight: {predicted_weight}, Confidence: {confidence}, Time taken: {time_taken}")


    return jsonify({
        "food_name": formated_label,
        "food_code": predicted_label,
        "weight": predicted_weight,
        "confidence": confidence,
        "time_taken": time_taken
    })


if __name__ == '__main__':
    app.run(debug=True)