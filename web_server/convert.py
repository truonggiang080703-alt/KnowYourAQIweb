import tensorflow as tf

# 1. Đọc file mô hình AI khổng lồ của bạn (Nhớ đổi tên file cho đúng nhé)
model = tf.keras.models.load_model('best_lstm_model.h5', compile=False) 

# 2. Khởi tạo công cụ chuyển đổi
converter = tf.lite.TFLiteConverter.from_keras_model(model)

# 3. Kích hoạt tính năng Lượng tử hóa để nén dung lượng tối đa
converter.optimizations = [tf.lite.Optimize.DEFAULT]

converter.target_spec.supported_ops = [
    tf.lite.OpsSet.TFLITE_BUILTINS, # Dùng công cụ lõi của TFLite
    tf.lite.OpsSet.SELECT_TF_OPS    # Mượn thêm công cụ của TF gốc
]
converter._experimental_lower_tensor_list_ops = False

# 4. Tiến hành chuyển đổi
tflite_model = converter.convert()

# 5. Lưu ra một file mới tinh, nhỏ gọn
with open('model.tflite', 'wb') as f:
    f.write(tflite_model)

print("Đã giảm dung lượng mô hình thành công! File mới: model.tflite")