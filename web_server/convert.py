import tensorflow as tf

# 1. Đọc file mô hình AI khổng lồ của bạn (Nhớ đổi tên file cho đúng nhé)
model = tf.keras.models.load_model('best_lstm_model.h5', compile=False) 

# 2. KHÓA CỨNG HÌNH DÁNG DỮ LIỆU
# Khai báo rõ ràng: Mạng KnowYourAQI chỉ nhận 1 mẫu, 24 giờ, 5 đặc trưng
run_model = tf.function(lambda x: model(x))
concrete_func = run_model.get_concrete_function(
    tf.TensorSpec([1, 24, 5], tf.float32)
)

# 2. Khởi tạo công cụ chuyển đổi
converter = tf.lite.TFLiteConverter.from_concrete_functions([concrete_func])

converter.optimizations = [tf.lite.Optimize.DEFAULT]
converter.target_spec.supported_ops = [tf.lite.OpsSet.TFLITE_BUILTINS]

# 4. Tiến hành chuyển đổi
tflite_model = converter.convert()

# 5. Lưu ra một file mới tinh, nhỏ gọn
with open('model.tflite', 'wb') as f:
    f.write(tflite_model)

print("Đã giảm dung lượng mô hình thành công! File mới: model.tflite")