import os
import tensorflow as tf

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

h5_path = os.path.join(BASE_DIR, "best_lstm_model.h5")
output_path = os.path.join(BASE_DIR, "model.tflite")

print("TensorFlow version:", tf.__version__)
print("Loading model from:", h5_path)
print("Saving TFLite model to:", output_path)

model = tf.keras.models.load_model(h5_path, compile=False)

converter = tf.lite.TFLiteConverter.from_keras_model(model)
converter.target_spec.supported_ops = [tf.lite.OpsSet.TFLITE_BUILTINS]
converter.optimizations = []

tflite_model = converter.convert()

with open(output_path, "wb") as f:
    f.write(tflite_model)

print("Done. New model.tflite size:", os.path.getsize(output_path), "bytes")