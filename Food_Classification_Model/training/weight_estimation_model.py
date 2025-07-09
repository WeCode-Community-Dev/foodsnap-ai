
# dataset
# !git clone https://huggingface.co/datasets/mmathys/food-nutrients

import json
import pandas as pd
from pathlib import Path
import tensorflow as tf
from sklearn.model_selection import train_test_split

import numpy as np
from sklearn.metrics import r2_score

jsonl_path = Path("/content/food-nutrients/metadata.jsonl")
image_base_path = Path("/content/food-nutrients/")

rows = []
with open(jsonl_path, "r") as f:
    for line in f:
        entry = json.loads(line)
        image_path = image_base_path / entry["file_name"].replace("\\", "/")
        total_mass = entry["total_mass"]
        rows.append({"image_path": str(image_path), "mass": total_mass})

image_df = pd.DataFrame(rows)

train_df, test_df = train_test_split(image_df, train_size=0.7, shuffle=True, random_state=1)

train_generator = tf.keras.preprocessing.image.ImageDataGenerator(
    rescale=1./255,
    validation_split=0.2
)

test_generator = tf.keras.preprocessing.image.ImageDataGenerator(
    rescale=1./255
)

train_images = train_generator.flow_from_dataframe(
    dataframe=train_df,
    x_col='image_path',
    y_col='mass',
    target_size=(224, 224),
    color_mode='rgb',
    class_mode='raw',
    batch_size=32,
    shuffle=True,
    seed=42,
    subset='training'
)

val_images = train_generator.flow_from_dataframe(
    dataframe=train_df,
    x_col='image_path',
    y_col='mass',
    target_size=(224, 224),
    color_mode='rgb',
    class_mode='raw',
    batch_size=32,
    shuffle=True,
    seed=42,
    subset='validation'
)

test_images = test_generator.flow_from_dataframe(
    dataframe=test_df,
    x_col='image_path',
    y_col='mass',
    target_size=(224, 224),
    color_mode='rgb',
    class_mode='raw',
    batch_size=32,
    shuffle=False
)

inputs = tf.keras.Input(shape=(224, 224, 3))

x = tf.keras.layers.Conv2D(filters=16, kernel_size=(3, 3), activation='relu')(inputs)
x = tf.keras.layers.MaxPool2D()(x)
x = tf.keras.layers.Conv2D(filters=32, kernel_size=(3, 3), activation='relu')(x)
x = tf.keras.layers.MaxPool2D()(x)
x = tf.keras.layers.GlobalAveragePooling2D()(x)
x = tf.keras.layers.Dense(64, activation='relu')(x)
x = tf.keras.layers.Dense(64, activation='relu')(x)

outputs = tf.keras.layers.Dense(1, activation='linear')(x)

model = tf.keras.Model(inputs=inputs, outputs=outputs)

model.compile(
    optimizer='adam',
    loss='mse'
)

history = model.fit(
    train_images,
    validation_data=val_images,
    epochs=100,
    callbacks=[
        tf.keras.callbacks.EarlyStopping(
            monitor='val_loss',
            patience=5,
            restore_best_weights=True
        )
    ]
)

model.save('weight_estimation_model.h5')

predicted_weights = np.squeeze(model.predict(test_images))
true_weights = test_images.labels

rmse = np.sqrt(model.evaluate(test_images, verbose=0))
print("Test RMSE: {:.5f}".format(rmse))

r2 = r2_score(true_weights, predicted_weights)
print("Test R^2 Score: {:.5f}".format(r2))

null_rmse = np.sqrt(np.sum((true_weights - np.mean(true_weights))**2) / len(true_weights))
print("Null/Baseline Model Test RMSE: {:.5f}".format(null_rmse))

print(model.summary())