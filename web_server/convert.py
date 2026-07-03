import os
import tensorflow as tf

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

old_h5_path = os.path.join(BASE_DIR, "best_lstm_model.h5")
new_h5_path = os.path.join(BASE_DIR, "best_lstm_model_unroll.h5")
output_path = os.path.join(BASE_DIR, "model.tflite")

print("TensorFlow version:", tf.__version__)
print("Loading old model from:", old_h5_path)

old_model = tf.keras.models.load_model(old_h5_path, compile=False)

print("Old model summary:")
old_model.summary()

# Lấy input shape, ví dụ: (24, 5)
input_shape = old_model.input_shape[1:]
print("Input shape:", input_shape)

# Tìm layer LSTM trong model cũ
old_lstm_layer = None
for layer in old_model.layers:
    if isinstance(layer, tf.keras.layers.LSTM):
        old_lstm_layer = layer
        break

if old_lstm_layer is None:
    raise RuntimeError("Không tìm thấy layer LSTM trong model cũ.")

lstm_units = old_lstm_layer.units
print("LSTM units:", lstm_units)

# Tìm layer Dense cuối trong model cũ
old_dense_layer = None
for layer in reversed(old_model.layers):
    if isinstance(layer, tf.keras.layers.Dense):
        old_dense_layer = layer
        break

if old_dense_layer is None:
    raise RuntimeError("Không tìm thấy layer Dense cuối trong model cũ.")

output_units = old_dense_layer.units
print("Output units:", output_units)

# Tạo model mới dạng unroll=True để tránh lỗi TensorListReserve
new_model = tf.keras.Sequential([
    tf.keras.layers.Input(shape=input_shape),
    tf.keras.layers.LSTM(
        lstm_units,
        activation="tanh",
        recurrent_activation="sigmoid",
        unroll=True
    ),
    tf.keras.layers.Dense(output_units)
])

# Build model mới
new_model.build((None,) + input_shape)

# Copy trọng số LSTM và Dense từ model cũ sang model mới
new_model.layers[0].set_weights(old_lstm_layer.get_weights())
new_model.layers[1].set_weights(old_dense_layer.get_weights())

print("New model summary:")
new_model.summary()

new_model.save(new_h5_path)
print("Saved unrolled model to:", new_h5_path)

# Convert sang TFLite KHÔNG dùng SELECT_TF_OPS
converter = tf.lite.TFLiteConverter.from_keras_model(new_model)

converter.target_spec.supported_ops = [
    tf.lite.OpsSet.TFLITE_BUILTINS
]

converter.optimizations = []

print("Converting to TFLite...")
tflite_model = converter.convert()

with open(output_path, "wb") as f:
    f.write(tflite_model)

print("Done. Saved TFLite model to:", output_path)
print("TFLite size:", os.path.getsize(output_path), "bytes")

# Kiểm tra model có còn Flex ops không
with open(output_path, "rb") as f:
    content = f.read()

if b"Flex" in content:
    print("WARNING: model.tflite vẫn còn Flex ops. Render có thể không chạy được.")
else:
    print("OK: model.tflite không chứa Flex ops.")