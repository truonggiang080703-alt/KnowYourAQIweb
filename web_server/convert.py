import os  # Thư viện thao tác với đường dẫn file/thư mục trong hệ điều hành
import tensorflow as tf  # Thư viện TensorFlow dùng để load model Keras và chuyển đổi sang TFLite

BASE_DIR = os.path.dirname(os.path.abspath(__file__))  # Lấy đường dẫn tuyệt đối tới thư mục đang chứa file Python hiện tại

h5_path = os.path.join(BASE_DIR, "best_lstm_model.h5")  # Tạo đường dẫn tới file model Keras đã huấn luyện dạng .h5
output_path = os.path.join(BASE_DIR, "model.tflite")  # Tạo đường dẫn lưu file model sau khi convert sang định dạng .tflite

print("TensorFlow version:", tf.__version__)  # In phiên bản TensorFlow đang sử dụng để kiểm tra môi trường convert
print("Loading model from:", h5_path)  # In đường dẫn file .h5 sẽ được load
print("Saving TFLite model to:", output_path)  # In đường dẫn file .tflite sẽ được tạo ra

model = tf.keras.models.load_model(h5_path, compile=False)  # Load mô hình LSTM từ file .h5, không cần compile vì chỉ dùng để convert/dự báo

converter = tf.lite.TFLiteConverter.from_keras_model(model)  # Tạo bộ chuyển đổi TFLite từ mô hình Keras đã load

converter.target_spec.supported_ops = [tf.lite.OpsSet.TFLITE_BUILTINS]  # Chỉ sử dụng các toán tử TFLite chuẩn để tăng khả năng chạy trên server nhẹ
converter.optimizations = []  # Không bật tối ưu hóa/quantization để giữ độ chính xác gần với model gốc nhất

tflite_model = converter.convert()  # Thực hiện quá trình chuyển đổi mô hình từ Keras .h5 sang TFLite

with open(output_path, "wb") as f:  # Mở file đầu ra ở chế độ ghi nhị phân
    f.write(tflite_model)  # Ghi nội dung model TFLite vào file model.tflite

print("Done. New model.tflite size:", os.path.getsize(output_path), "bytes")  # In thông báo hoàn tất và kích thước file TFLite

