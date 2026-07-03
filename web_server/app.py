# File: app.py
# Chức năng: Server Flask cho hệ thống KnowYourAQI.
# Nhiệm vụ chính: nhận dữ liệu MQTT, lưu PostgreSQL, cung cấp API dashboard, quản lý tài khoản/thiết bị, cảnh báo, dự báo PM2.5 bằng mô hình LSTM TFLite.
#------------------------------------------------------------------

# CHƯƠNG 1. IMPORT THƯ VIỆN
#------------------------------------------------------------------
# Các thư viện được khi báo bao gồm:
#smtplib (để gửi email), time, requests, json, paho.mqtt.client (MQTT), threading, math, openpyxl (Excel), flask (web server), flask_sqlalchemy (ORM), sqlalchemy (SQL), 
# io (BytesIO), datetime (thời gian), flask_login (quản lý đăng nhập), werkzeug.security (mã hóa mật khẩu), email.mime (gửi email HTML), flask_apscheduler (lập lịch công việc), 
# dotenv (biến môi trường), numpy, joblib (load scaler), random, os.
# try-except để kiểm tra xem có thư viện LiteRT mới hay không, nếu không thì dùng tflite_runtime cũ.

import smtplib
import time
import requests
import json
import paho.mqtt.client as mqtt
import threading 
import math 
from openpyxl import Workbook, load_workbook
from flask import Flask, request, jsonify, render_template, redirect, url_for, send_file
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy import text
from io import BytesIO
from datetime import datetime, timedelta
from flask_login import LoginManager, UserMixin, login_user, login_required, logout_user, current_user
from werkzeug.security import generate_password_hash, check_password_hash
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from flask_apscheduler import APScheduler
from dotenv import load_dotenv
import numpy as np
import joblib
import random
import os

try:
    from ai_edge_litert.interpreter import Interpreter
    print("Đang chạy AI bằng LiteRT mới!", flush=True)
except ImportError:
    from tflite_runtime.interpreter import Interpreter
    print("Đang chạy AI bằng tflite-runtime cũ!", flush=True)
#------------------------------------------------------------------

# CHƯƠNG 2. KHỞI TẠO FLASK APP, DATABASE, LOGIN, SCHEDULER
#------------------------------------------------------------------
# Chức năng: Khởi tạo Flask app, cấu hình database PostgreSQL, cấu hình bảo mật, lập lịch công việc

app = Flask(__name__)
app.config['SQLALCHEMY_DATABASE_URI'] = os.getenv('DATABASE_URL', 'postgresql://postgres:Giangd19e910@localhost:5432/knowyouraqi')
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['SQLALCHEMY_ENGINE_OPTIONS'] = {
    "pool_pre_ping": True,
    "pool_recycle": 280,
    "pool_size": 5,
    "max_overflow": 2,
}
app.config['SECRET_KEY'] = 'mot-chuoi-bi-mat-kho-doan-cho-knowyouraqi'
app.config['SCHEDULER_API_ENABLED'] = True
scheduler = APScheduler()
scheduler.init_app(app)

# Khởi tạo Login Manager và SQLAlchemy
#------------------------------------------------------------------
# Chức năng:
# - Khởi tạo Flask-Login để quản lý tài khoản người dùng
# - Khởi tạo SQLAlchemy để thao tác với PostgreSQL
# - Đọc biến môi trường phục vụ gửi email
# - Khai báo các bảng dữ liệu chính của hệ thống

# Khởi tạo bộ quản lý đăng nhập cho Flask và SQLAlchemy để thao tác với cơ sở dữ liệu PostgreSQL
login_manager = LoginManager()
login_manager.init_app(app)
login_manager.login_view = 'login'
db = SQLAlchemy(app)


# Đọc file email.env chứa thông tin email/API key
basedir = os.path.abspath(os.path.dirname(__file__))  # 1. Tìm đường dẫn tuyệt đối của thư mục chứa file app.py này (thư mục web_server)
env_path = os.path.join(basedir, 'email.env') # 2. Ghép tên thư mục đó với chữ '.env' để ép Python phải đọc đúng chỗ
load_dotenv(env_path) # 3. Đánh thức file .env bằng đường dẫn đích danh vừa tạo
load_dotenv() 

# Lấy thông tin email từ biến môi trường
EXPORT_DIR = os.path.join(basedir, "exports")
os.makedirs(EXPORT_DIR, exist_ok=True)

# Sau đó mới lấy biến ra
SENDER_EMAIL = os.getenv("EMAIL_USER")
APP_PASSWORD = os.getenv("EMAIL_PASS")

print(f"Debug: Đã lấy được email: {SENDER_EMAIL}") 


# Cấu hình SMTP phục vụ gửi email
app.config['MAIL_SERVER'] = 'smtp.gmail.com'
app.config['MAIL_PORT'] = 587
app.config['MAIL_USE_TLS'] = True 
app.config['MAIL_USE_SSL'] = True

#------------------------------------------------------------------
# CHƯƠNG 3. ĐỊNH NGHĨA DATABASE MODEL
#------------------------------------------------------------------
# Bản lưu dữ liệu đo từ các trạm cảm biến, trạm quan trắc
class SensorData(db.Model):
    __tablename__ = 'data'
    id = db.Column(db.Integer, primary_key=True)
    timestamp = db.Column(db.String(50))
    device_id = db.Column(db.String(50))
    pm25 = db.Column(db.Float, nullable=True)
    pm10 = db.Column(db.Float, nullable=True)
    temp = db.Column(db.Float, nullable=True)
    hum = db.Column(db.Float, nullable=True)
    co2 = db.Column(db.Float, nullable=True)
    aqi = db.Column(db.Float, nullable=True)
    co = db.Column(db.Float, nullable=True)
    no2 = db.Column(db.Float, nullable=True)
    so2 = db.Column(db.Float, nullable=True)
    lat = db.Column(db.Float, nullable=True)
    lng = db.Column(db.Float, nullable=True)

# Bảng lưu thông tin thiết bị/trạm đo
class Device(db.Model):
    __tablename__ = 'devices'
    id = db.Column(db.String(50), primary_key=True)
    name = db.Column(db.String(100))                
    status = db.Column(db.String(20)) 
    last_active = db.Column(db.DateTime, default=datetime.now)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'))
    lat = db.Column(db.Float, nullable=True) 
    lng = db.Column(db.Float, nullable=True)

# Bảng lưu thiết bị đã xóa để tránh MQTT tự tạo lại
class DeletedDevice(db.Model):
    __tablename__ = 'deleted_devices'

    id = db.Column(db.String(50), primary_key=True)
    deleted_at = db.Column(db.DateTime, default=datetime.now)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True)

# Bảng lưu tài khoản người dùng
class User(UserMixin, db.Model):
    __tablename__ = 'users'
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(50), unique=True, nullable=False)
    password_hash = db.Column(db.String(255), nullable=False) # Lưu mật khẩu đã bị băm nát
    role = db.Column(db.String(20), default='user') # Phân quyền: admin hoặc user
    email = db.Column(db.String(100), unique=True, nullable=False) # Thêm trường email để gửi cảnh báo
    OTP_code = db.Column(db.String(10), nullable=True) # Lưu mã OTP tạm thời cho việc reset mật khẩu
    OTP_expire_time = db.Column(db.DateTime, nullable=True) # Thời gian hết hạn của mã OTP
    OTP_attempts = db.Column(db.Integer, default=0) # Số lần thử nhập OTP sai

# Bảng lưu lịch sử cảnh báo của hệ thống
class Alert(db.Model):
    __tablename__ = 'alerts'

    id = db.Column(db.Integer, primary_key=True)
    created_at = db.Column(db.DateTime, default=datetime.now)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True)
    device_id = db.Column(db.String(50), db.ForeignKey('devices.id'), nullable=False)

    alert_type = db.Column(db.String(30), nullable=False)  
    # Ví dụ: aqi, pm25, pm10, co2, co, offline

    level = db.Column(db.String(20), nullable=False)       
    # warning, danger, critical

    title = db.Column(db.String(150), nullable=False)
    message = db.Column(db.Text, nullable=False)

    value = db.Column(db.Float, nullable=True)
    threshold = db.Column(db.Float, nullable=True)

    status = db.Column(db.String(20), default='new')
    # new = chưa xử lý, acknowledged = đã xử lý

# Login Manager tìm ra người dùng trong Database thông qua ID
@login_manager.user_loader
def load_user(user_id):
    try:
        return db.session.get(User, int(user_id))
    except Exception as e:
        print(f"Lỗi load_user: {e}")
        db.session.rollback()
        return None             

# Tạo bảng trong database nếu chưa có
with app.app_context():
    db.create_all()

    try:
        db.session.execute(text("ALTER TABLE data ADD COLUMN IF NOT EXISTS lat DOUBLE PRECISION"))
        db.session.execute(text("ALTER TABLE data ADD COLUMN IF NOT EXISTS lng DOUBLE PRECISION"))
        db.session.commit()
        print("[DB] Đã kiểm tra/thêm cột lat, lng cho bảng data.")
    except Exception as e:
        db.session.rollback()
        print("[DB] Lỗi khi thêm cột lat/lng:", e)

#------------------------------------------------------------------
# CHƯƠNG 4. HÀM TIỆN ÍCH CHUNG
#------------------------------------------------------------------
VN_TIME_OFFSET = timedelta(hours=7)

def format_vn_time(timestamp_value):
    # Nếu timestamp rỗng thì trả về chuỗi rỗng
    if not timestamp_value:
        return ""

    try:
        # Trường hợp timestamp trong database là kiểu datetime
        if isinstance(timestamp_value, datetime):
            vn_time = timestamp_value + VN_TIME_OFFSET
            return vn_time.strftime('%H:%M:%S')

        # Trường hợp timestamp đang là chuỗi
        timestamp_str = str(timestamp_value)

        # Thử parse dạng: 2026-06-30 03:58:12
        try:
            dt = datetime.strptime(timestamp_str, '%Y-%m-%d %H:%M:%S')
        except ValueError:
            # Thử parse dạng có phần mili giây: 2026-06-30 03:58:12.123456
            dt = datetime.strptime(timestamp_str, '%Y-%m-%d %H:%M:%S.%f')

        # Cộng 7 giờ để chuyển từ UTC sang giờ Việt Nam
        vn_time = dt + VN_TIME_OFFSET

        # Trả về phần giờ:phút:giây để làm nhãn biểu đồ
        return vn_time.strftime('%H:%M:%S')

    except Exception:
        # Nếu không parse được thì trả về dữ liệu gốc để tránh làm lỗi API
        return str(timestamp_value)

def format_vn_datetime(timestamp_value):
    if not timestamp_value:
        return ""

    try:
        if isinstance(timestamp_value, datetime):
            vn_time = timestamp_value + VN_TIME_OFFSET
            return vn_time.strftime('%d/%m/%Y %H:%M:%S')

        timestamp_str = str(timestamp_value)

        try:
            dt = datetime.strptime(timestamp_str, '%Y-%m-%d %H:%M:%S')
        except ValueError:
            dt = datetime.strptime(timestamp_str, '%Y-%m-%d %H:%M:%S.%f')

        vn_time = dt + VN_TIME_OFFSET
        return vn_time.strftime('%d/%m/%Y %H:%M:%S')

    except Exception:
        return str(timestamp_value)

#------------------------------------------------------------------
# CHƯƠNG 5. EMAIL, OTP VÀ CẢNH BÁO
#------------------------------------------------------------------


#Tạo OTP để thiết lập lại mật khẩu
def generate_otp():
    return str(random.randint(100000, 999999))
#Gửi mã OTP để người quên bấm lại dêể khôi phục mật khẩu
def send_otp_email(email, otp_code):
    try:
        url = "https://api.brevo.com/v3/smtp/email"
        api_key = os.getenv("BREVO_API_KEY") 
        
        headers = {
            "accept": "application/json",
            "api-key": api_key,
            "content-type": "application/json"
        }
        
        # Cấu hình nội dung thư
        payload = {
            # Dùng Email đã xác thực trên Brevo
            "sender": {"name": "KnowYourAQI System", "email": "huugiangtruongngo@gmail.com"},
            "to": [{"email": email}],
            "subject": "Mã OTP xác nhận khôi phục mật khẩu",
            "htmlContent": f"<h3>Chào bạn,</h3><p>Mã OTP khôi phục mật khẩu của bạn là: <strong style='color:red; font-size:20px;'>{otp_code}</strong></p><p>Mã này có hiệu lực trong 5 phút.</p>"
        }
        
        # Bắn lệnh gửi đi qua cổng 443
        response = requests.post(url, json=payload, headers=headers)
        
        if response.status_code == 201:
            print("Gửi OTP qua Brevo API thành công!")
            return True
        else:
            print(f"Lỗi gửi mail API: {response.text}")
            return False
            
    except Exception as e:
        print(f"Lỗi hệ thống khi gọi API gửi mail: {e}")
        return False
 
#gửi email khi chất lượng không khí ở mức xấu 
def send_aqi_alert_email(to_email, device_name, device_id, aqi_value, timestamp):
    try:
        url = "https://api.brevo.com/v3/smtp/email"
        api_key = os.getenv("BREVO_API_KEY")

        if not api_key:
            print("[EMAIL ALERT] Chưa cấu hình BREVO_API_KEY!")
            return False

        headers = {
            "accept": "application/json",
            "api-key": api_key,
            "content-type": "application/json"
        }

        subject = f"[KnowYourAQI] Cảnh báo chất lượng không khí xấu - AQI {aqi_value:.1f}"

        html_content = f"""
        <div style="font-family: Arial, sans-serif; line-height: 1.6;">
            <h2 style="color: #dc3545;">CẢNH BÁO CHẤT LƯỢNG KHÔNG KHÍ XẤU</h2>

            <p>Hệ thống <strong>KnowYourAQI</strong> ghi nhận chất lượng không khí tại trạm đo đang ở mức xấu.</p>

            <table style="border-collapse: collapse; width: 100%; max-width: 600px;">
                <tr>
                    <td style="border: 1px solid #ddd; padding: 8px;"><strong>Trạm đo</strong></td>
                    <td style="border: 1px solid #ddd; padding: 8px;">{device_name}</td>
                </tr>
                <tr>
                    <td style="border: 1px solid #ddd; padding: 8px;"><strong>Mã thiết bị</strong></td>
                    <td style="border: 1px solid #ddd; padding: 8px;">{device_id}</td>
                </tr>
                <tr>
                    <td style="border: 1px solid #ddd; padding: 8px;"><strong>Chỉ số VN_AQI</strong></td>
                    <td style="border: 1px solid #ddd; padding: 8px; color: #dc3545;">
                        <strong>{aqi_value:.1f}</strong>
                    </td>
                </tr>
                <tr>
                    <td style="border: 1px solid #ddd; padding: 8px;"><strong>Ngưỡng cảnh báo</strong></td>
                    <td style="border: 1px solid #ddd; padding: 8px;">{AQI_EMAIL_THRESHOLD}</td>
                </tr>
                <tr>
                    <td style="border: 1px solid #ddd; padding: 8px;"><strong>Thời gian ghi nhận</strong></td>
                    <td style="border: 1px solid #ddd; padding: 8px;">{timestamp}</td>
                </tr>
            </table>

            <p style="margin-top: 16px;">
                Khuyến nghị: hạn chế hoạt động ngoài trời, đóng cửa sổ nếu cần thiết và cân nhắc sử dụng khẩu trang hoặc thiết bị lọc không khí.
            </p>

            <p style="color: #6c757d; font-size: 13px;">
                Email này được gửi tự động. Vui lòng không trả lời.
                Nếu chỉ số AQI tiếp tục duy trì trên ngưỡng {AQI_EMAIL_THRESHOLD}, hệ thống sẽ nhắc lại sau mỗi 3 giờ.
            </p>
        </div>
        """

        payload = {
            "sender": {
                "name": "KnowYourAQI Alert System",
                "email": "huugiangtruongngo@gmail.com"
            },
            "to": [
                {"email": to_email}
            ],
            "subject": subject,
            "htmlContent": html_content
        }

        response = requests.post(url, json=payload, headers=headers)
        # Nếu trả lời, gửi cảnh báo, phất lờ đi bằng không gửi cảnh báo
        if response.status_code == 201:
            print(f"[EMAIL ALERT] Đã gửi cảnh báo AQI tới {to_email}")
            return True
        else:
            print(f"[EMAIL ALERT] Lỗi gửi email: {response.status_code} | {response.text}")
            return False

    except Exception as e:
        print(f"[EMAIL ALERT] Lỗi hệ thống khi gửi email: {e}")
        return False   
    
#------------------------------------------------------------------
# 3.1: API XÁC ĐỊNH MỨC CẢNH BÁO
#------------------------------------------------------------------
ALERT_COOLDOWN = 120  # giây
last_alert_times = {}
# -- CẤU HÌNH CẢNH BÁO EMAIL AQI --
AQI_EMAIL_THRESHOLD = 150
AQI_EMAIL_REPEAT_INTERVAL = 3 * 60 * 60  # 3 giờ, tính bằng giây
aqi_email_states = {}

#Mốc cảnh báo
ALERT_RULES = {
    "aqi": {
        "label": "VN_AQI",
        "unit": "",
        "warning": 100,
        "danger": 150,
        "critical": 200
    },
    "pm25": {
        "label": "PM2.5",
        "unit": "µg/m³",
        "warning": 50,
        "danger": 80,
        "critical": 150
    },
    "pm10": {
        "label": "PM10",
        "unit": "µg/m³",
        "warning": 150,
        "danger": 250,
        "critical": 350
    },
    "co2": {
        "label": "CO2",
        "unit": "ppm",
        "warning": 1000,
        "danger": 1500,
        "critical": 2000
    },
    "co": {
        "label": "CO",
        "unit": "µg/m³",
        "warning": 10000,
        "danger": 30000,
        "critical": 60000
    }
}

def get_alert_level(value, rule):
    if value is None:
        return None, None

    try:
        value = float(value)
    except:
        return None, None

    if value >= rule["critical"]:
        return "critical", rule["critical"]
    elif value >= rule["danger"]:
        return "danger", rule["danger"]
    elif value >= rule["warning"]:
        return "warning", rule["warning"]

    return None, None

# Hàm này kiểm tra một giá trị đo có vượt ngưỡng cảnh báo hay không
# Nếu giá trị không tồn tại thì không cảnh báo (if value is None)
# value = float(value): Ép giá trị về dạng số để so sánh ngưỡng.
#value >= rule["critical"]	Nếu vượt ngưỡng cao nhất thì trả về critical.
#value >= rule["danger"]	Nếu vượt ngưỡng nguy hiểm thì trả về danger.
#value >= rule["warning"]	Nếu vượt ngưỡng cảnh báo nhẹ thì trả về warning.
#return None, None	Nếu không vượt ngưỡng nào thì không tạo cảnh báo.

def should_create_alert(device_id, alert_type, level):
    """
    Chống spam cảnh báo.
    Ví dụ: nếu AQI vẫn cao liên tục thì không tạo cảnh báo mỗi 2 giây.
    """
    global last_alert_times

    key = f"{device_id}_{alert_type}_{level}"
    now = time.time()

    if key not in last_alert_times:
        last_alert_times[key] = now
        return True

    if now - last_alert_times[key] >= ALERT_COOLDOWN:
        last_alert_times[key] = now
        return True

    return False
# Hàm def này dùng để tránh việc hệ thống tạo quá nhiều cảnh báo liên tục khi một thông số vẫn đang vượt ngưỡng.
# Trong đó:
# - key = f"{device_id}_{alert_type}_{level}"	Tạo khóa riêng cho từng thiết bị, từng loại cảnh báo, từng mức cảnh báo.
# - now = time.time()	Lấy thời điểm hiện tại theo giây.
# - if key not in last_alert_times	Nếu cảnh báo loại này chưa từng tạo, cho phép tạo ngay.
# - now - last_alert_times[key] >= ALERT_COOLDOWN	Nếu đã qua thời gian chờ, cho phép tạo cảnh báo mới.
# - return False	Nếu chưa hết thời gian chờ, không tạo cảnh báo mới.


# Hàm tạo bản ghi cảnh báo
def create_alert(device, alert_type, level, title, message, value=None, threshold=None):
    new_alert = Alert(
        user_id=device.user_id,
        device_id=device.id,
        alert_type=alert_type,
        level=level,
        title=title,
        message=message,
        value=value,
        threshold=threshold,
        status="new"
    )

    db.session.add(new_alert)


def evaluate_measurement_alerts(device, data, timestamp):
    """
    Kiểm tra dữ liệu cảm biến mới nhất và tạo cảnh báo nếu vượt ngưỡng.
    Nó nhận dữ liệu cảm biến mới nhất từ gói MQTT, so sánh từng thông số 
    với bộ ngưỡng trong ALERT_RULES, sau đó tạo cảnh báo nếu thông số vượt ngưỡng. 
    Hàm này thường được gọi trong on_message() sau khi server nhận được dữ liệu từ
    thiết bị.
    """
    for key, rule in ALERT_RULES.items():
        value = data.get(key)

        level, threshold = get_alert_level(value, rule)

        if level is None:
            continue

        if not should_create_alert(device.id, key, level):
            continue

        level_text = {
            "warning": "Cần chú ý",
            "danger": "Xấu",
            "critical": "Nguy hiểm"
        }.get(level, "Cảnh báo")

        unit = rule["unit"]
        label = rule["label"]

        title = f"{label} vượt ngưỡng {level_text}"
        message = (
            f"Trạm {device.name} ghi nhận {label} = {float(value):.1f} {unit}. "
            f"Giá trị này vượt ngưỡng {threshold} {unit}. "
            f"Thời gian: {timestamp}."
        )

        create_alert(
            device=device,
            alert_type=key,
            level=level,
            title=title,
            message=message,
            value=float(value),
            threshold=threshold
        )


#------------------------------------------------------------------
# CHƯƠNG 6. XỬ LÝ EXCEL VÀ FILE XUẤT DỮ LIỆU
#------------------------------------------------------------------
# Tạo flie excel để lưu trữ dữ liệu đã đo được từ cảm biến
def safe_excel_filename(device_id):
    return "".join(c if c.isalnum() or c in ("-", "_") else "_" for c in device_id)

# Hàm thêm bản ghi cảm biến vào Excel
def append_sensor_record_to_excel(record):
    try:
        filename = f"{safe_excel_filename(record.device_id)}_data.xlsx"
        filepath = os.path.join(EXPORT_DIR, filename)

        headers = [
            "ID",
            "Timestamp",
            "Device ID",
            "PM2.5",
            "PM10",
            "Temperature",
            "Humidity",
            "CO2",
            "AQI",
            "CO",
            "NO2",
            "SO2",
            "Latitude",
            "Longitude"
        ]

        if not os.path.exists(filepath):
            wb = Workbook()
            ws = wb.active
            ws.title = "Sensor Data"
            ws.append(headers)
            wb.save(filepath)

        wb = load_workbook(filepath)
        ws = wb.active

        ws.append([
            record.id,
            record.timestamp,
            record.device_id,
            record.pm25,
            record.pm10,
            record.temp,
            record.hum,
            record.co2,
            record.aqi,
            record.co,
            record.no2,
            record.so2,
            record.lat,
            record.lng
        ])

        wb.save(filepath)

    except Exception as e:
        print(f"[EXCEL] Lỗi ghi file Excel: {e}")


#------------------------------------------------------------------
# CHƯƠNG 7. MQTT - NHẬN DỮ LIỆU TỪ THIẾT BỊ
#------------------------------------------------------------------
MQTT_BROKER = "4be6f70b9838403cb310e592835d38af.s1.eu.hivemq.cloud" # Địa chỉ máy chủ MQTT (Đã được mã hóa TLS trên HiveMQ Cloud)
MQTT_PORT = 8883 # BẮT BUỘC là 8883 (Cổng mã hóa TLS)
MQTT_USERNAME = "knowyouraqi_device" # Tên đăng nhập
MQTT_PASSWORD = "Giang@d19e910"
MQTT_TOPIC = "hust/knowyouraqi/+/data" # Tên kênh liên lạc

# CHƯƠNG 3: XỬ LÝ CẢNH BÁO,NHẬN DỮ LIỆU MQTT VÀ XUẤT EXCEL

# Kết nối với HiveMQ
def on_connect(client, userdata, flags, rc):
    if rc == 0:
        print("Đã kết nối thành công với Tổng đài HiveMQ!")
        client.subscribe(MQTT_TOPIC) # Bắt đầu dỏng tai lên nghe kênh này
    else:
        print(f"Lỗi kết nối MQTT, mã lỗi: {rc}")

# Xử lý gói tin MQTT: on message
def on_message(client, userdata, msg):
    global last_alert_time
    try:
        payload = msg.payload.decode('utf-8')
        data = json.loads(payload)

        current_topic = msg.topic
        device_id_from_mqtt = current_topic.split('/')[2]

        # Nếu thiết bị đã bị người dùng xóa, bỏ qua toàn bộ gói MQTT
        #with app.app_context():
         #   if DeletedDevice.query.get(device_id_from_mqtt):
          #      print(f"[MQTT] Bỏ qua dữ liệu từ thiết bị đã xóa: {device_id_from_mqtt}")
           #     return

        timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        aqi_val = float(data.get('aqi', 0))

        # Lưu vào PostgreSQL bằng SQLAlchemy
        with app.app_context():
            # Tìm thiết bị trong DB
            device = Device.query.get(device_id_from_mqtt)
            
            # Lấy tọa độ từ gói tin MQTT (nếu có)
            new_lat = data.get('lat')
            new_lng = data.get('lng')

            try:
                new_lat = float(new_lat) if new_lat is not None else None
                new_lng = float(new_lng) if new_lng is not None else None
            except:
                new_lat = None
                new_lng = None

            if not device:
                # TRƯỜNG HỢP 1: Trạm hoàn toàn mới, lần đầu kết nối
                print(f"Thiết bị: {device_id_from_mqtt} chưa tồn tại, tự động thêm mới.")
                new_device = Device(
                    id=device_id_from_mqtt, 
                    name=f"Trạm mới {device_id_from_mqtt}", 
                    status="online",
                    lat=new_lat,
                    lng=new_lng,
                    user_id=None 
                )
                db.session.add(new_device)
            else:
                # TRƯỜNG HỢP 2: Trạm đã có trong DB rồi, giờ cập nhật trạng thái và vị trí mới
                device.status = "online"
                device.last_active = datetime.now()
                
                # Cập nhật tọa độ di động liên tục nếu gói tin MQTT có gửi lên
                if new_lat is not None and new_lng is not None:
                    device.lat = new_lat
                    device.lng = new_lng
            # Lưu dữ liệu từ cảm biên
            new_record = SensorData(
                device_id=device_id_from_mqtt,
                timestamp=timestamp,
                pm25=data.get('pm25'), 
                pm10=data.get('pm10'),
                temp=data.get('temp'),
                hum=data.get('hum'),
                co2=data.get('co2'),
                aqi=data.get('aqi'),
                co=data.get('co'),
                no2=data.get('no2'),
                so2=data.get('so2'),
                lat=new_lat,
                lng=new_lng
            )
            db.session.add(new_record)
            # Kiểm tra và tạo cảnh báo web nếu dữ liệu vượt ngưỡng
            device_for_alert = Device.query.get(device_id_from_mqtt)
            if device_for_alert:
                evaluate_measurement_alerts(device_for_alert, data, timestamp)

            db.session.commit()
            # Sau khi commit thành công, mới có giá trị được
            print(f"Đã lưu DB Postgres: {timestamp} | AQI: {aqi_val}")

    except Exception as e:
        print("Lỗi khi xử lý gói tin MQTT:", e)

# Khởi tạo MQTT
mqtt_client = mqtt.Client()
mqtt_client.username_pw_set(MQTT_USERNAME, MQTT_PASSWORD)
mqtt_client.tls_set() # Giải mã SSL
mqtt_client.on_connect = on_connect
mqtt_client.on_message = on_message
mqtt_client.connect(MQTT_BROKER, MQTT_PORT, 60)
mqtt_client.loop_start()

#Trong đó:
# mqtt.Client()	Tạo MQTT client mới.
# username_pw_set(...)	:Gắn tài khoản và mật khẩu để đăng nhập broker.
# tls_set()	:Bật kết nối TLS bảo mật, phù hợp với cổng 8883.
# on_connect = on_connect:	Gán hàm xử lý khi kết nối broker thành công hoặc thất bại.
# on_message = on_message:	Gán hàm xử lý khi nhận được dữ liệu MQTT.
# connect(MQTT_BROKER, MQTT_PORT, 60):	Kết nối đến HiveMQ Cloud, thời gian keepalive là 60 giây.
#loop_start():	Chạy MQTT client ở luồng nền, giúp Flask server vẫn phục vụ web bình thường.




#------------------------------------------------------------------
# CHƯƠNG 8. AI DỰ BÁO PM2.5 VÀ VN_AQI 
#------------------------------------------------------------------
# ===== CẤU HÌNH GOM DỮ LIỆU RAW THÀNH DỮ LIỆU GIỜ =====
RAW_RECORDS_PER_HOUR = 120   # 120 bản ghi x 30 giây = 1 giờ
N_PAST_HOURS = 24            # LSTM cần 24 mốc giờ quá khứ
AI_NUM_FEATURES = 4          # [PM25, PM10, Temp, Hum]


# LOAD AI MODEL / SCALER
#------------------------------------------------------------------
# Chức năng: Load mô hình TFLite và scaler từ file, kiểm tra sự tồn tại của file, in ra thông tin debug, xử lý lỗi nếu không load được.
# Ban đầu mô hình LSTM sử dụng venvai. Sau đó để chạy được trên web server, mô hình được chuyển sang TFLite. Nếu LiteRT mới không có, sẽ dùng tflite_runtime cũ. 
# Bước 1: Khởi tạo các biến AI ban đầu
# Trong đó: interpreter (để chạy mô hình AI), input_details (thông tin đầu vào của mô hình), output_details (đầu ra của mô hình), 
# air_scaler (chuẩn hóa dữ liệu), ai_load_error (báo thông báo lỗi). 
# Nếu không tìm thấy file model.tflite hoặc air_quality_scaler.pkl, sẽ in ra lỗi và không load được AI.
interpreter = None
input_details = None
output_details = None
air_scaler = None
ai_load_error = None

#Bước 2: Tìm đường dẫn thư mục chứa code và tạo danh sách vị trí có thể chứa model và scaler sau đó chọn đường dẫn file
try:
    BASE_DIR = os.path.abspath(os.path.dirname(__file__))
    PROJECT_ROOT = os.path.abspath(os.path.join(BASE_DIR, ".."))

    model_candidates = [
        os.path.join(BASE_DIR, "model.tflite"),
        os.path.join(PROJECT_ROOT, "model.tflite")
    ]

    scaler_candidates = [
        os.path.join(BASE_DIR, "air_quality_scaler.pkl"),
        os.path.join(PROJECT_ROOT, "air_quality_scaler.pkl")
    ]

    MODEL_PATH = next((p for p in model_candidates if os.path.exists(p)), None)
    SCALER_PATH = next((p for p in scaler_candidates if os.path.exists(p)), None)
# Bước 3: In thông tin kiểm tra ra log gồm BASE_DIR, PROJECT_ROOT, CWD, MODEL_PATH, SCALER_PATH và danh sách file trong BASE_DIR và PROJECT_ROOT.
    print("========== AI FILE CHECK ==========", flush=True)
    print("BASE_DIR:", BASE_DIR, flush=True)
    print("PROJECT_ROOT:", PROJECT_ROOT, flush=True)
    print("CWD:", os.getcwd(), flush=True)
    print("MODEL_PATH:", MODEL_PATH, flush=True)
    print("SCALER_PATH:", SCALER_PATH, flush=True)
    print("Files in BASE_DIR:", os.listdir(BASE_DIR), flush=True)
    print("Files in PROJECT_ROOT:", os.listdir(PROJECT_ROOT), flush=True)
    print("===================================", flush=True)

# Bước 4: Kiểm tra thiếu file model hoặc scaler
    if MODEL_PATH is None:
        raise FileNotFoundError("Không tìm thấy model.tflite trong BASE_DIR hoặc PROJECT_ROOT")

    if SCALER_PATH is None:
        raise FileNotFoundError("Không tìm thấy air_quality_scaler.pkl trong BASE_DIR hoặc PROJECT_ROOT")

#Bước 5: Load mô hình TFLite và scaler, in ra thông báo thành công
    interpreter = Interpreter(model_path=MODEL_PATH)
    interpreter.allocate_tensors()

    input_details = interpreter.get_input_details()
    output_details = interpreter.get_output_details()

    air_scaler = joblib.load(SCALER_PATH)

    print("=== [KnowYourAQI] Tải thành công mô hình TFLite và scaler! ===", flush=True)

except Exception as e:
    ai_load_error = repr(e)
    print(f"=== [KnowYourAQI] LỖI LOAD AI: {ai_load_error} ===", flush=True)



# Hàm tính VN_AQI

def calculate_vn_aqi_pm25(pm25_concentration):
    """
    Chuyển nồng độ PM2.5 dự báo sang chỉ số VN_AQI theo nội suy tuyến tính.
    Input: PM2.5, đơn vị µg/m³
    Output: dict gồm aqi, level, color
    """
    if pm25_concentration is None:
        return {"aqi": None, "level": "Không có dữ liệu", "color": "#808080"}

    try:
        pm25 = float(pm25_concentration)
    except (TypeError, ValueError):
        return {"aqi": None, "level": "Lỗi dữ liệu", "color": "#808080"}

    if pm25 < 0:
        pm25 = 0.0

    breakpoints = [
        (0.0, 25.0, 0, 50, "Tốt", "#00E400"),
        (25.1, 50.0, 51, 100, "Trung bình", "#FFFF00"),
        (50.1, 80.0, 101, 150, "Kém", "#FF7E00"),
        (80.1, 150.0, 151, 200, "Xấu", "#FF0000"),
        (150.1, 250.0, 201, 300, "Rất xấu", "#8F3F97"),
        (250.1, 500.0, 301, 500, "Nguy hại", "#7E0023")
    ]

    if pm25 > 500.0:
        return {"aqi": 500, "level": "Nguy hại", "color": "#7E0023"}

    for bp_low, bp_high, aqi_low, aqi_high, level, color in breakpoints:
        if bp_low <= pm25 <= bp_high:
            aqi = ((aqi_high - aqi_low) / (bp_high - bp_low)) * (pm25 - bp_low) + aqi_low
            return {
                "aqi": int(math.ceil(aqi)),
                "level": level,
                "color": color
            }

    return {"aqi": 0, "level": "Lỗi dữ liệu", "color": "#808080"}

#------------------------------------------------------------------
# Các hàm phục vụ việc dự báo chất lượng không khí trong 3 giờ tiếp theo
#------------------------------------------------------------------
def make_ai_feature_row(pm25_vals, pm10_vals, temp_vals, hum_vals):
    """
    Tạo 1 dòng dữ liệu đầu vào cho mô hình AI.

    Thứ tự feature phải khớp với lúc train scaler/model:
    [PM2.5, PM10, Temp, Hum]
    """

    pm25_mean = float(np.mean(pm25_vals)) if pm25_vals else 0.0
    pm10_mean = float(np.mean(pm10_vals)) if pm10_vals else 0.0
    temp_mean = float(np.mean(temp_vals)) if temp_vals else 0.0
    hum_mean = float(np.mean(hum_vals)) if hum_vals else 0.0

    return [pm25_mean, pm10_mean, temp_mean, hum_mean]


def build_hourly_groups_from_raw_records(device_id):
    """
    Gom dữ liệu raw thành dữ liệu giờ theo đúng mốc ban đầu. Do thời gian không kịp triển khai nên phải dùng cách này.

    Quy ước:
    - 120 bản ghi raw = 1 giờ
    - Chia nhóm từ bản ghi đầu tiên của thiết bị
    - Nhóm cuối nếu chưa đủ 120 bản ghi thì bỏ qua
    - Lấy 24 nhóm giờ hoàn chỉnh gần nhất để đưa vào LSTM
    """

    records = (
        SensorData.query
        .filter_by(device_id=device_id)
        .order_by(SensorData.id.asc())
        .all()
    )

    total_raw_records = len(records)

    if total_raw_records < RAW_RECORDS_PER_HOUR:
        return [], total_raw_records, 0, True

    full_group_count = total_raw_records // RAW_RECORDS_PER_HOUR
    usable_count = full_group_count * RAW_RECORDS_PER_HOUR

    # Chỉ dùng các bản ghi thuộc nhóm đã đủ 120
    records = records[:usable_count]

    hourly_data = []

    for group_idx in range(full_group_count):
        start = group_idx * RAW_RECORDS_PER_HOUR
        end = start + RAW_RECORDS_PER_HOUR
        group = records[start:end]

        pm25_vals = [float(r.pm25) for r in group if r.pm25 is not None]
        pm10_vals = [float(r.pm10) for r in group if r.pm10 is not None]
        temp_vals = [float(r.temp) for r in group if r.temp is not None]
        hum_vals  = [float(r.hum) for r in group if r.hum is not None]

        # Nếu nhóm không có PM2.5 thì bỏ qua
        if len(pm25_vals) == 0:
            continue

        hourly_row = make_ai_feature_row(
            pm25_vals=pm25_vals,
            pm10_vals=pm10_vals,
            temp_vals=temp_vals,
            hum_vals=hum_vals
        )

        hourly_data.append(hourly_row)

    # Lấy 24 nhóm giờ hoàn chỉnh gần nhất
    hourly_data = hourly_data[-N_PAST_HOURS:]

    is_cold_start = len(hourly_data) < N_PAST_HOURS

    # Nếu chưa đủ 24 nhóm giờ thì padding nhóm giờ cũ nhất để vẫn demo được
    if len(hourly_data) > 0 and len(hourly_data) < N_PAST_HOURS:
        missing = N_PAST_HOURS - len(hourly_data)
        first_hour = hourly_data[0]
        hourly_data = [first_hour] * missing + hourly_data

    return hourly_data, total_raw_records, full_group_count, is_cold_start

def build_hourly_groups_with_meta(device_id):
    """
    Gom toàn bộ dữ liệu raw cũ và mới trong database thành các nhóm 120 bản ghi.

    Mỗi nhóm gồm:
    - group_index: số thứ tự nhóm
    - t0_time: thời gian chốt nhóm, lấy timestamp của bản ghi cuối nhóm
    - values: dữ liệu đầu vào AI [PM2.5, PM10, Temp, Hum]
    - pm25_actual: PM2.5 trung bình thực tế của nhóm T0

    Nhóm cuối nếu chưa đủ 120 bản ghi sẽ bị bỏ qua.
    """

    records = (
        SensorData.query
        .filter_by(device_id=device_id)
        .order_by(SensorData.id.asc())
        .all()
    )

    total_raw_records = len(records)

    if total_raw_records < RAW_RECORDS_PER_HOUR:
        return [], total_raw_records, 0

    full_group_count = total_raw_records // RAW_RECORDS_PER_HOUR
    usable_count = full_group_count * RAW_RECORDS_PER_HOUR

    records = records[:usable_count]

    hourly_groups = []

    for group_idx in range(full_group_count):
        start = group_idx * RAW_RECORDS_PER_HOUR
        end = start + RAW_RECORDS_PER_HOUR
        group = records[start:end]

        pm25_vals = [float(r.pm25) for r in group if r.pm25 is not None]
        pm10_vals = [float(r.pm10) for r in group if r.pm10 is not None]
        temp_vals = [float(r.temp) for r in group if r.temp is not None]
        hum_vals = [float(r.hum) for r in group if r.hum is not None]

        # Nếu nhóm không có PM2.5 thì bỏ qua
        if len(pm25_vals) == 0:
            continue

        pm25_mean = float(np.mean(pm25_vals))

        hourly_row = make_ai_feature_row(
            pm25_vals=pm25_vals,
            pm10_vals=pm10_vals,
            temp_vals=temp_vals,
            hum_vals=hum_vals
        )

        hourly_groups.append({
            "group_index": group_idx + 1,
            "t0_time": group[-1].timestamp,
            "values": hourly_row,
            "pm25_actual": pm25_mean
        })

    return hourly_groups, total_raw_records, full_group_count

def predict_next_3_hours(past_24h_data):
    if interpreter is None or input_details is None or output_details is None or air_scaler is None:
        raise RuntimeError(
            "AI model/scaler chưa load thành công. "
            "Kiểm tra log Render phần AI FILE CHECK và LỖI LOAD AI."
        )
    # 1. Chuẩn hóa dữ liệu đầu vào về dải [0, 1] sử dụng scaler đã train
    scaled_input = air_scaler.transform(past_24h_data)
    
    # 2. Định hình lại ma trận về cấu trúc 3D để đưa vào mạng LSTM
    lstm_input = np.reshape(scaled_input, (1, N_PAST_HOURS, AI_NUM_FEATURES))    
    # 3. Chạy TFLite dự đoán
    # Ép biến lstm_input thành kiểu float32 chuẩn của TFLite
    input_data = np.array(lstm_input, dtype=np.float32)

    # Bơm dữ liệu vào mạng AI
    interpreter.set_tensor(input_details[0]['index'], input_data)

    # Bấm nút cho AI suy luận
    interpreter.invoke()

    # Lấy mảng kết quả dự đoán ra (Biến này thay thế hoàn toàn cho scaled_prediction cũ)
    prediction_array = interpreter.get_tensor(output_details[0]['index'])
    
    # 4. Giải chuẩn hóa (Inverse Transform) để đưa giá trị về đơn vị gốc (µg/m³)
    # Tạo ma trận tạm thời 5 cột phục vụ giải scale
    dummy_matrix = np.zeros((3, AI_NUM_FEATURES))
    
    # Nhét 3 giá trị dự báo từ mảng prediction_array vào cột PM25 (cột 0)
    dummy_matrix[:, 0] = prediction_array[0] 
    
    rescaled_result = air_scaler.inverse_transform(dummy_matrix)
    
    # Trả về list chứa 3 giá trị dự báo thực tế cho T+1, T+2, T+3
    return rescaled_result[:, 0].tolist()

#------------------------------------------------------------------
# CHƯƠNG 9. ROUTE GIAO DIỆN WEB
#------------------------------------------------------------------

#route '/' hiển thị trang chủ, nếu người dùng đã đăng nhập thì hiển thị danh sách thiết bị của họ, nếu chưa thì hiển thị trang trống.
@app.route('/')
def index():
    if current_user.is_authenticated:
        devices = Device.query.filter_by(user_id=current_user.id).all()
    else:
        devices = []
    return render_template('index.html', devices=devices)

#route '/quan-ly' hiển thị trang quản lý chung, nếu người dùng đã đăng nhập thì hiển thị danh sách thiết bị của họ, nếu chưa thì hiển thị trang trống.
@app.route('/quan-ly')
def quan_ly_chung():
    if current_user.is_authenticated:
        devices = Device.query.filter_by(user_id=current_user.id).all()
    else:
        devices = []
    return render_template('quan_ly_chung.html', devices=devices)

#route '/quan-ly/<device_id>' hiển thị trang quản lý chi tiết của một thiết bị cụ thể, nếu người dùng đã đăng nhập và là chủ sở hữu của thiết bị thì hiển thị thông tin chi tiết, nếu không thì trả về lỗi 403.
@app.route('/quan-ly/<device_id>')
@login_required
def quan_ly(device_id):
    device_= Device.query.get(device_id)

    if not device_ or device_.user_id != current_user.id:
        return "LỖI: Bạn không có quyền truy cập vào trạm đo này!", 403
    station_name = device_.name if device_ else "Trạm Cảm Biến"
    return render_template('quan_ly.html', device_id=device_id, station_name=station_name)


#route '/canh-bao' hiển thị trang cảnh báo, nếu người dùng đã đăng nhập thì hiển thị danh sách cảnh báo của họ, nếu chưa thì chuyển hướng đến trang đăng nhập.
@app.route('/canh-bao')
@login_required
def canh_bao():
    # Gọi giao diện trang cảnh báo
    return render_template('canh_bao.html')

#route '/du-bao' hiển thị trang dự báo, nếu người dùng đã đăng nhập thì hiển thị thông tin dự báo của họ, nếu chưa thì chuyển hướng đến trang đăng nhập.
@app.route('/du-bao')
@login_required
def du_bao():
    # Gọi giao diện trang dự báo
    return render_template('du_bao.html')

#route '/tai-khoan' hiển thị trang tài khoản, nếu người dùng đã đăng nhập thì hiển thị thông tin tài khoản của họ, nếu chưa thì chuyển hướng đến trang đăng nhập.
@app.route('/tai-khoan')
def tai_khoan():
    return render_template('tai_khoan.html')

#route '/gioi-thieu' hiển thị trang giới thiệu, không yêu cầu đăng nhập.
@app.route('/gioi-thieu')
def gioi_thieu():
    return render_template('gioi_thieu.html')

#route '/lien-he' hiển thị trang liên hệ, không yêu cầu đăng nhập.
@app.route('/login')
def login():
    return render_template('login.html')

# route '/logout' để đăng xuất, chỉ cho phép người dùng đã đăng nhập mới được đăng xuất, gọi hàm logout_user() và chuyển hướng về trang chủ.
@app.route('/logout')
@login_required # Chỉ người đã đăng nhập mới được đăng xuất
def logout():
    logout_user()
    return redirect(url_for('index'))

#route '/register' hiển thị trang đăng ký, không yêu cầu đăng nhập.
@app.route('/register')
def register():
    return render_template('register.html')

#route '/forgot_password' hiển thị trang quên mật khẩu, không yêu cầu đăng nhập.
@app.route('/forgot_password')
def forgot_password():
    return render_template('forgot_password.html')

#route '/health' để trang web có thể hiển thị dữ liệu mọi lúc mà không bị ngủ đông sau 15 phút
@app.route('/health')
def health_check():
    return jsonify({
        "status": "ok",
        "time": datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    })

# Trang HTML dự báo cho thiết bị bất kỳ
@app.route('/du-bao/<device_id>')
def forecast_detail(device_id):

    station_name = "Thiết bị 1" 
    
    return render_template('du_bao.html', device_id=device_id, station_name=station_name)


#------------------------------------------------------------------
# CHƯƠNG 10. ROUTE API 
#------------------------------------------------------------------

#-------------------------------------------------------------------
# 10.1. CÁC API TÀI KHOẢN
#-------------------------------------------------------------------

# API '/api/register' để đăng ký tài khoản mới, nhận dữ liệu JSON gồm email, username, password, kiểm tra trùng tên đăng nhập, băm mật khẩu và lưu vào cơ sở dữ liệu.
@app.route('/api/register', methods=['POST'])
def api_register():
    data = request.json
    email = data.get('email').strip()
    username = data.get('username').strip()
    password = data.get('password').strip()

    if User.query.filter_by(username=username).first():
        return jsonify({"success": False, "message": "Tên đăng nhập đã tồn tại!"})

    hashed_pw = generate_password_hash(password, method='pbkdf2:sha256')
    new_user = User(email = email, username=username, password_hash=hashed_pw)
    db.session.add(new_user)
    db.session.commit()
    
    return jsonify({"success": True, "message": "Đăng ký thành công!"})

# API '/api/login' để đăng nhập, nhận dữ liệu JSON gồm username, password, tìm người dùng trong cơ sở dữ liệu, kiểm tra mật khẩu và đăng nhập nếu đúng.
@app.route('/api/login', methods=['POST'])
def api_login():
    data = request.json
    username = data.get('username').strip()
    password = data.get('password').strip()

    # Tìm người dùng trong DB
    user = User.query.filter_by(username=username).first()

    # Kiểm tra mật khẩu (So sánh mật khẩu gõ vào với mã băm trong DB)
    if user and check_password_hash(user.password_hash, password):
        login_user(user)
        return jsonify({"success": True})
    else:
        return jsonify({"success": False, "message": "Sai tên đăng nhập hoặc mật khẩu!"})

# API '/api/change_password' để đổi mật khẩu, nhận dữ liệu JSON gồm old_password và new_password, kiểm tra mật khẩu cũ, băm mật khẩu mới và lưu vào cơ sở dữ liệu.
@app.route('/api/change_password', methods=['POST'])
@login_required
# Hàm change_password() để đổi mật khẩu người dùng hiện tại
def change_password():
    data = request.json
    old_password = data.get('old_password')
    new_password = data.get('new_password')

    # 1. Kiểm tra mật khẩu cũ xem có khớp với trong Database không
    if not check_password_hash(current_user.password_hash, old_password):
        return jsonify({"success": False, "message": "Mật khẩu hiện tại không đúng!"})

    # 2. Nếu đúng, tiến hành tạo mã băm (hash) cho mật khẩu mới
    hashed_new_pw = generate_password_hash(new_password, method='pbkdf2:sha256')
    
    # 3. Lưu đè vào người dùng hiện tại
    current_user.password_hash = hashed_new_pw
    db.session.commit()
    
    return jsonify({"success": True, "message": "Đổi mật khẩu thành công!"})

# API bước 2 của chức năng quên mật khẩu: kiểm tra OTP và đặt lại mật khẩu
@app.route('/api/request_password_reset', methods=['POST'])
def request_OTP():
    data = request.json
    email = data.get('email','').strip()
    user = User.query.filter_by(email=email).first(); # Kiểm tra Database có email này không
    if user:
        otp_code = generate_otp()
        user.OTP_code = otp_code
        user.OTP_expire_time = datetime.now() + timedelta(minutes=5)
        db.session.commit()
        
        if send_otp_email(email, otp_code=otp_code):
            return jsonify({"success": True, "message": "Mã OTP đã được gửi đến email của bạn!"})
        else:
            return jsonify({"success": False, "message": "Có lỗi xảy ra khi gửi email. Vui lòng thử lại sau!"})
    return jsonify({"success": False, "message": "Email này không tồn tại!"})

#API reset mật khẩu
@app.route ('/api/reset_password', methods=['POST'])
def reset_password():
    data = request.json
    email = data.get('email','').strip()
    otp_code = data.get('otp_code','').strip()
    new_password = data.get('new_password','').strip()
    user = User.query.filter_by(email=email).first()
    
    if user: 
        if user.OTP_code is None:
            return jsonify({"success": False, "message": "Bạn chưa yêu cầu gửi mã OTP!"})
            
        if user.OTP_code != otp_code:
            return jsonify({"success": False, "message": "Mã OTP không đúng!"})
            
        if datetime.now() > user.OTP_expire_time:
            return jsonify({"success": False, "message": "Mã OTP đã hết hạn! Vui lòng yêu cầu mã mới."})
        user.password_hash = generate_password_hash(new_password, method='pbkdf2:sha256')
        user.OTP_code = None
        user.OTP_expire_time = None
        db.session.commit()
        return jsonify({"success": True, "message": "Mật khẩu đã được reset thành công!"})
    return jsonify ({"success": False, "message": "Đã có lỗi xảy ra!"})

#------------------------------------------------------------------
# 10.2: Các API quản lý thiết bị
#------------------------------------------------------------------

# API '/api/add_device' để thêm thiết bị mới, nhận dữ liệu JSON gồm id và name, kiểm tra xem thiết bị đã tồn tại hay chưa, nếu chưa thì tạo mới và gắn chủ sở hữu là người dùng hiện tại.
@app.route('/api/add_device', methods=['POST'])
@login_required # Chỉ người đã đăng nhập mới được thêm trạm
def add_device():
    data = request.json
    new_id = data.get('id').strip() 
    new_name = data.get('name').strip()
    # Nếu thiết bị từng bị xóa/chặn, khi người dùng thêm lại thì bỏ khỏi danh sách chặn
    blocked = DeletedDevice.query.get(new_id)
    if blocked:
        db.session.delete(blocked)
        db.session.commit()

    existing_device = Device.query.get(new_id)
    if existing_device:
        # Nếu trạm đã tồn tại nhưng chưa có ai làm chủ (do MQTT tự động tạo)
        if existing_device.user_id is None:
            existing_device.name = new_name
            existing_device.user_id = current_user.id # Chính thức nhận làm chủ
            db.session.commit()
            return jsonify({"success": True})
        else:
            return jsonify({"success": False, "message": "Trạm này đã được người khác đăng ký!"})

    # Nếu trạm hoàn toàn mới, tạo mới và gắn chủ sở hữu
    new_device = Device(id=new_id, name=new_name, status="offline", user_id=current_user.id)
    db.session.add(new_device)
    db.session.commit()
    
    return jsonify({"success": True})

# API '/api/update_device_name' để đổi tên thiết bị, nhận dữ liệu JSON gồm id và new_name, tìm thiết bị trong cơ sở dữ liệu, kiểm tra quyền truy cập và cập nhật tên thiết bị.
@app.route('/api/update_device_name', methods=['POST'])
@login_required
def update_device_name():
    data = request.json
    device = Device.query.get(data['id'])
    if device.user_id != current_user.id: return jsonify({"success": False, "message": "Unauthorized"})
    if device:
        device.name = data['new_name']
        db.session.commit()
        return jsonify({"success": True})
    return jsonify({"success": False, "message": "Device not found"})

# API '/api/delete_device' để xóa thiết bị, nhận dữ liệu JSON gồm id, tìm thiết bị trong cơ sở dữ liệu, kiểm tra quyền truy cập, 
# đưa thiết bị vào danh sách chặn để MQTT không tự tạo lại, xóa dữ liệu đo của thiết bị và xóa thiết bị khỏi cơ sở dữ liệu.
@app.route('/api/delete_device', methods=['POST'])
@login_required
def delete_device():
    data = request.json
    device_id = data.get('id')

    device = Device.query.get(device_id)

    if not device:
        return jsonify({"success": False, "message": "Không tìm thấy thiết bị để xóa!"})

    if device.user_id != current_user.id:
        return jsonify({"success": False, "message": "Unauthorized"}), 403

    # 1. Đưa thiết bị vào danh sách chặn để MQTT không tự tạo lại
    if not DeletedDevice.query.get(device_id):
        blocked = DeletedDevice(
            id=device_id,
            user_id=current_user.id
        )
        db.session.add(blocked)

    # 2. Xóa dữ liệu đo của thiết bị
    SensorData.query.filter_by(device_id=device_id).delete()

    # 3. Xóa cảnh báo liên quan
    try:
        Alert.query.filter_by(device_id=device_id).delete()
    except Exception:
        pass

    # 4. Xóa thiết bị
    db.session.delete(device)
    db.session.commit()

    return jsonify({"success": True, "message": "Đã xóa thiết bị và chặn MQTT tạo lại."})

# API '/api/get_statuses' để lấy trạng thái của tất cả thiết bị của người dùng hiện tại, trả về JSON gồm id và trạng thái của từng thiết bị.
@app.route('/api/get_statuses')
def get_statuses():
    devices = Device.query.filter_by(user_id=current_user.id).all()
    status_dict = {}
    for d in devices:
        status_dict[d.id] = d.status 
    return jsonify(status_dict)

#------------------------------------------------------------------
# 10.3. Các API dữ liệu cảm biến
#------------------------------------------------------------------
# API '/api/data/<device_id>' để lấy dữ liệu đo của thiết bị, nhận device_id, tìm thiết bị trong cơ sở dữ liệu, kiểm tra 
# quyền truy cập và lấy 50 điểm dữ liệu gần nhất của thiết bị, trả về JSON gồm các danh sách thời gian và các thông số đo.
@app.route('/api/data/<device_id>')
@login_required
def get_device_data(device_id):
    device_ = Device.query.get(device_id)
    if not device_ or device_.user_id != current_user.id:
        return jsonify({"error": "Unauthorized"}), 403
    # Lấy 50 điểm dữ liệu gần nhất của trạm này (để biểu đồ trải dài, không bị trôi quá nhanh)
    data_points = SensorData.query.filter_by(device_id=device_id).order_by(SensorData.timestamp.desc()).limit(50).all()
    
    # Lật ngược mảng lại để vẽ từ cũ đến mới (từ trái qua phải)
    data_points.reverse()

    # Nhặt dữ liệu bỏ vào các danh sách (lists) riêng biệt
    times = []
    for d in data_points:
        times.append(format_vn_time(d.timestamp))  # Chuyển timestamp UTC sang giờ Việt Nam UTC+7
    
    pm25 = [d.pm25 for d in data_points]
    pm10 = [d.pm10 for d in data_points]
    co2 = [d.co2 for d in data_points]
    temp = [d.temp for d in data_points]
    hum = [d.hum for d in data_points]
    aqi = [d.aqi for d in data_points]
    co = [d.co for d in data_points]
    no2 = [d.no2 for d in data_points]
    so2 = [d.so2 for d in data_points]

    # Trả về nguyên dữ liệu JSON cho Javascript xử lý
    return jsonify({
        "labels": times,
        "pm25": pm25,
        "pm10": pm10,
        "co2": co2,
        "temp": temp,
        "hum": hum,
        "aqi": aqi,
        "co": co,
        "no2": no2,
        "so2": so2
    })

# API trả về 20 bản ghi mới nhất của một thiết bị.
# Dữ liệu được dùng cho dashboard/biểu đồ thời gian thực trên giao diện web.
@app.route('/api/get_json/<device_id>')
def get_json(device_id):
    # Lấy 20 bản ghi mới nhất và sắp xếp giảm dần
    records = SensorData.query.filter_by(device_id=device_id).order_by(SensorData.id.desc()).limit(20).all()

    if not records: 
        return jsonify({}) #Không ghi thì trả JSON về

    records.reverse()
    
    return jsonify({
        'labels': [r.timestamp.split(' ')[1] for r in records],
        'pm25_list': [r.pm25 for r in records],
        'pm10_list': [r.pm10 for r in records],
        'co2_list': [r.co2 for r in records],
        'temp_list': [r.temp for r in records],
        'hum_list': [r.hum for r in records],
        'aqi_list': [r.aqi for r in records],
        'current': {
            'pm25': records[-1].pm25,
            'pm10': records[-1].pm10,
            'co2': records[-1].co2,
            'temp': records[-1].temp,
            'hum': records[-1].hum,
            'aqi': records[-1].aqi
        }
    })

# '/api/export_excel/<device_id>' xuất ra giá trị excel
@app.route('/api/export_excel/<device_id>')
@login_required
def export_excel(device_id):
    device = Device.query.get(device_id)

    if not device or device.user_id != current_user.id:
        return jsonify({"success": False, "message": "Unauthorized"}), 403

    records = (
        SensorData.query
        .filter_by(device_id=device_id)
        .order_by(SensorData.id.asc())
        .all()
    )

    wb = Workbook()
    ws = wb.active
    ws.title = "Sensor Data"

    ws.append([
        "ID",
        "Timestamp",
        "Device ID",
        "PM2.5",
        "PM10",
        "Temperature",
        "Humidity",
        "CO2",
        "VN_AQI",
        "CO",
        "NO2",
        "SO2",
        "Latitude",
        "Longitude"
    ])

    #File Excel gồm các cột:
    # ID, Timestamp, Device ID, PM2.5, PM10, Temperature, Humidity,
    #CO2, VN_AQI, CO, NO2, SO2, Latitude, Longitude

    for r in records:
        ws.append([
            r.id,
            format_vn_datetime(r.timestamp),
            r.device_id,
            r.pm25,
            r.pm10,
            r.temp,
            r.hum,
            r.co2,
            r.aqi,
            r.co,
            r.no2,
            r.so2,
            r.lat,
            r.lng
        ])

    output = BytesIO()
    wb.save(output)
    output.seek(0)

    #gửi file excel
    return send_file(
        output,
        as_attachment=True,
        download_name=f"{device_id}_data.xlsx",
        mimetype="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    )


#------------------------------------------------------------------
# 10.4. Các API phục vụ việc cảnh báo
#------------------------------------------------------------------
# API '/api/alerts' để lấy danh sách cảnh báo, nhận các tham số device_id, status, level, lọc dữ liệu cảnh báo theo người dùng hiện tại và trả về JSON gồm danh sách cảnh báo.    
@app.route('/api/alerts')
@login_required
def get_alerts():
    device_id = request.args.get('device_id', 'all')
    status = request.args.get('status', 'all')
    level = request.args.get('level', 'all')
    # Lọc cảnh báo theo người dùng hiện tại
    query = Alert.query.filter_by(user_id=current_user.id)
    # Lọc cảnh báo theo device_id, status, level nếu không phải 'all'
    if device_id != 'all':
        query = query.filter_by(device_id=device_id)

    if status != 'all':
        query = query.filter_by(status=status)

    if level != 'all':
        query = query.filter_by(level=level)
    # Lấy 100 cảnh báo mới nhất
    alerts = query.order_by(Alert.created_at.desc()).limit(100).all()

    result = []

    # Lấy thông tin thiết bị tương ứng với mỗi cảnh báo để hiển thị tên thiết bị
    for alert in alerts:
        device = Device.query.get(alert.device_id)

        result.append({
            "id": alert.id,
            "created_at": alert.created_at.strftime("%Y-%m-%d %H:%M:%S"),
            "device_id": alert.device_id,
            "device_name": device.name if device else alert.device_id,
            "alert_type": alert.alert_type,
            "level": alert.level,
            "title": alert.title,
            "message": alert.message,
            "value": alert.value,
            "threshold": alert.threshold,
            "status": alert.status
        })

    # Trả về JSON gồm danh sách cảnh báo
    return jsonify({
        "success": True,
        "alerts": result
    })

# API '/api/alerts/summary' để lấy tổng quan cảnh báo, đếm số lượng cảnh báo theo trạng thái và mức độ, trả về JSON gồm tổng số cảnh báo, số cảnh báo mới, số cảnh báo nguy hiểm và số cảnh báo ngoại tuyến.
@app.route('/api/alerts/summary')
@login_required
def alerts_summary():
    query = Alert.query.filter_by(user_id=current_user.id)

    total = query.count()
    new_count = query.filter_by(status="new").count()
    danger_count = query.filter(Alert.level.in_(["danger", "critical"])).count()
    offline_count = query.filter_by(alert_type="offline").count()

    return jsonify({
        "success": True,
        "total": total,
        "new": new_count,
        "danger": danger_count,
        "offline": offline_count
    })


# API '/api/alerts/<int:alert_id>/ack' để xác nhận cảnh báo, nhận alert_id, tìm cảnh báo trong cơ sở dữ liệu, kiểm tra quyền truy cập và cập nhật trạng thái cảnh báo thành "acknowledged".
@app.route('/api/alerts/<int:alert_id>/ack', methods=['POST'])
@login_required
def acknowledge_alert(alert_id):
    alert = Alert.query.get(alert_id)

    if not alert or alert.user_id != current_user.id:
        return jsonify({"success": False, "message": "Không tìm thấy cảnh báo"}), 404

    alert.status = "acknowledged"
    db.session.commit()

    return jsonify({"success": True})

# API '/api/alerts/ack_all' để xác nhận tất cả cảnh báo mới, lọc các cảnh báo mới của người dùng hiện tại và cập nhật trạng thái thành "acknowledged".
@app.route('/api/alerts/ack_all', methods=['POST'])
@login_required
def acknowledge_all_alerts():
    Alert.query.filter_by(user_id=current_user.id, status="new").update({
        "status": "acknowledged"
    })

    db.session.commit()

    return jsonify({"success": True})

# API '/api/alerts/<int:alert_id>/delete' để xóa cảnh báo, nhận alert_id, tìm cảnh báo trong cơ sở dữ liệu, kiểm tra quyền truy cập và xóa cảnh báo khỏi cơ sở dữ liệu.
@app.route('/api/alerts/<int:alert_id>/delete', methods=['POST'])
@login_required
def delete_alert(alert_id):
    alert = Alert.query.get(alert_id)

    if not alert or alert.user_id != current_user.id:
        return jsonify({"success": False, "message": "Không tìm thấy cảnh báo"}), 404

    db.session.delete(alert)
    db.session.commit()

    return jsonify({"success": True})

#------------------------------------------------------------------
# 10.5. Các API bản đồ và tracking
#------------------------------------------------------------------


# API '/api/device_location/<device_id>' để lấy vị trí GPS của thiết bị, nhận device_id, tìm thiết bị trong cơ sở dữ liệu, kiểm tra quyền truy cập và lấy dữ liệu GPS mới nhất của thiết bị, trả về JSON gồm lat, lng, timestamp, aqi, pm25.
@app.route('/api/device_location/<device_id>')
@login_required
def device_location(device_id):
    device = Device.query.get(device_id)
    # Kiểm tra quyền truy cập của người dùng hiện tại với thiết bị
    if not device or device.user_id != current_user.id:
        return jsonify({"success": False, "message": "Unauthorized"}), 403
    # Lấy dữ liệu GPS mới nhất của thiết bị
    latest = (
        SensorData.query
        .filter_by(device_id=device_id)
        .filter(SensorData.lat.isnot(None), SensorData.lng.isnot(None))
        .order_by(SensorData.id.desc())
        .first()
    )
    # Nếu có dữ liệu GPS mới nhất, lấy lat, lng, timestamp, aqi, pm25 từ bản ghi đó. Nếu không có dữ liệu GPS mới nhất, lấy lat, lng từ thông tin thiết bị và timestamp từ last_active của thiết bị.
    if latest:
        lat = latest.lat
        lng = latest.lng
        timestamp = latest.timestamp
        aqi = latest.aqi
        pm25 = latest.pm25
    else:
        lat = device.lat
        lng = device.lng
        timestamp = device.last_active.strftime("%Y-%m-%d %H:%M:%S") if device.last_active else None
        aqi = None
        pm25 = None

    # Nếu không có dữ liệu GPS, trả về thông báo lỗi 404
    if lat is None or lng is None:
        return jsonify({
            "success": False,
            "message": "Thiết bị chưa có dữ liệu GPS."
        }), 404

    return jsonify({
        "success": True,
        "device_id": device.id,
        "device_name": device.name,
        "lat": lat,
        "lng": lng,
        "status": device.status,
        "last_active": device.last_active.strftime("%Y-%m-%d %H:%M:%S") if device.last_active else None,
        "timestamp": timestamp,
        "aqi": aqi,
        "pm25": pm25
    })

# API '/api/device_track/<device_id>' dùng để giám sát theo dõi thiết bị và trả về đường theo dõi
@app.route('/api/device_track/<device_id>')
@login_required
def device_track(device_id):
    device = Device.query.get(device_id)
    if not device or device.user_id != current_user.id:
        return jsonify({"success": False, "message": "Unauthorized"}), 403

    records = (
        SensorData.query
        .filter_by(device_id=device_id)
        .filter(SensorData.lat.isnot(None), SensorData.lng.isnot(None))
        .order_by(SensorData.id.asc())
        .limit(1000)
        .all()
    )

    points = []

    for r in records:
        points.append({
            "timestamp": r.timestamp,
            "lat": r.lat,
            "lng": r.lng,
            "aqi": r.aqi,
            "pm25": r.pm25
        })

    return jsonify({
        "success": True,
        "device_id": device_id,
        "points": points
    })

#'/api/map_data' trả về hiện tại của thiết bị người dùng đang đăng nhạp
@app.route('/api/map_data')
@login_required
def map_data():
    devices = Device.query.filter_by(user_id=current_user.id).all()
    result = []

    for d in devices:
        latest = (
            SensorData.query
            .filter_by(device_id=d.id)
            .order_by(SensorData.id.desc())
            .first()
        )

        if d.lat is not None and d.lng is not None:
            result.append({
                "id": d.id,
                "name": d.name,
                "lat": d.lat,
                "lng": d.lng,
                "status": d.status,
                "last_active": d.last_active.strftime("%Y-%m-%d %H:%M:%S") if d.last_active else None,
                "aqi": latest.aqi if latest else None,
                "pm25": latest.pm25 if latest else None
            })

    return jsonify(result)

# API lấy dữ liệu GPS trong 1 giờ gần nhất của thiết bị.
# Frontend dùng danh sách tọa độ này để vẽ đường di chuyển/tracking trên bản đồ.
@app.route('/api/tracking/<device_id>', methods=['GET'])
def get_device_tracking(device_id):
    # Lấy dữ liệu tọa độ trong 1 giờ qua, sắp xếp từ cũ đến mới để vẽ đường đi
    one_hour_ago = datetime.now() - timedelta(hours=1)
    
    tracking_data = SensorData.query.filter(
        SensorData.device_id == device_id,
        SensorData.timestamp >= one_hour_ago
    ).order_by(SensorData.timestamp.asc()).all()
    
    route_coords = []
    for data in tracking_data:
        # Loại bỏ các tọa độ nhiễu hoặc chưa bắt được GPS (0.0)
        if data.lat != 0.0 and data.lng != 0.0:
            route_coords.append([data.lat, data.lng])
            
    return jsonify({"route": route_coords})

#---------------------------------------------------------
# 10.6. API kiểm tra trạng thái load mô hình AI.
#----------------------------------------------------------
# Dùng để debug khi deploy lên server, đặc biệt là kiểm tra model.tflite và scaler.
@app.route('/api/ai-status')
def ai_status():
    BASE_DIR = os.path.abspath(os.path.dirname(__file__))
    PROJECT_ROOT = os.path.abspath(os.path.join(BASE_DIR, ".."))

    return jsonify({
        "base_dir": BASE_DIR,
        "project_root": PROJECT_ROOT,
        "cwd": os.getcwd(),

        "model_in_base_dir": os.path.exists(os.path.join(BASE_DIR, "model.tflite")),
        "scaler_in_base_dir": os.path.exists(os.path.join(BASE_DIR, "air_quality_scaler.pkl")),

        "model_in_project_root": os.path.exists(os.path.join(PROJECT_ROOT, "model.tflite")),
        "scaler_in_project_root": os.path.exists(os.path.join(PROJECT_ROOT, "air_quality_scaler.pkl")),

        "interpreter_loaded": interpreter is not None,
        "air_scaler_loaded": air_scaler is not None,
        "ai_load_error": ai_load_error
    })


# API Dự báo AQI trong 3 giờ tiếp theo
@app.route('/api/predict-aqi', methods=['GET'])
@login_required
def get_aqi_prediction():
    try:
        # 1. Lấy mã trạm từ URL (Ví dụ web gọi: /api/predict-aqi?device_id=FAKE_001)
        device_id = request.args.get('device_id')

        # 2. Kiểm tra có truyền device_id hay không
        if not device_id:
            return jsonify({
                "status": "error",
                "message": "Thiếu device_id"
            }), 400

        # 3. Kiểm tra thiết bị có tồn tại và có thuộc tài khoản đang đăng nhập không
        device = Device.query.get(device_id)
        if not device or device.user_id != current_user.id:
            return jsonify({
                "status": "error",
                "message": "Bạn không có quyền truy cập trạm này"
            }), 403
        
        # 4. Kiểm tra mô hình AI và scaler đã được load thành công chưa
        if interpreter is None or air_scaler is None:
            return jsonify({
                "status": "error",
                "message": f"Mô hình AI chưa được tải thành công: {ai_load_error}"
            }), 500
        
        # 5. Gom dữ liệu raw 30 giây thành dữ liệu trung bình theo giờ
        past_data, raw_records_used, full_hour_groups, is_cold_start = build_hourly_groups_from_raw_records(device_id)
        
        # 6. Nếu không có nhóm giờ nào thì không thể dự báo
        if len(past_data) == 0:
            return jsonify({
                "status": "error",
                "message": (
                    f"Trạm {device_id} chưa có đủ dữ liệu để tạo 1 nhóm giờ hoàn chỉnh. "
                    f"Cần tối thiểu {RAW_RECORDS_PER_HOUR} bản ghi raw."
                )
            }), 400

        # 7. Đảm bảo chỉ đưa đúng 24 nhóm giờ vào mô hình
        past_data = past_data[-N_PAST_HOURS:]

        # 8. Chuyển dữ liệu đầu vào sang numpy array dạng float32 cho TFLite
        past_24h_array = np.array(past_data, dtype=np.float32)

        # 9. Gọi mô hình TFLite để dự báo PM2.5 trong 3 giờ tiếp theo
        forecast_results = predict_next_3_hours(past_24h_array)

        # 10. Kiểm tra mô hình có trả đủ 3 giá trị dự báo không
        if forecast_results is None or len(forecast_results) < 3:
            return jsonify({
                "status": "error",
                "message": "Mô hình AI không trả về đủ 3 giá trị dự báo"
            }), 500
        

        # 11. Làm tròn kết quả PM2.5 dự báo
        pm25_h1 = round(float(forecast_results[0]), 2)
        pm25_h2 = round(float(forecast_results[1]), 2)
        pm25_h3 = round(float(forecast_results[2]), 2)

        # 12. Chặn giá trị âm nếu mô hình dự báo ra số âm
        pm25_h1 = max(pm25_h1, 0)
        pm25_h2 = max(pm25_h2, 0)
        pm25_h3 = max(pm25_h3, 0)

        #13. Tính VN_AQI tương ứng từ PM2.5 dự báo

        aqi_h1 = calculate_vn_aqi_pm25(pm25_h1)
        aqi_h2 = calculate_vn_aqi_pm25(pm25_h2)
        aqi_h3 = calculate_vn_aqi_pm25(pm25_h3)

        #14. trả JSON về frontend để hiển thị PM2.5, VN_AQI và trạng thái CLKK dự báo
        return jsonify({
            "status": "success",
            "parameter": "VN_AQI",
            "source_parameter": "PM2.5",
            "pm25_unit": "µg/m³",
            "aqi_unit": "index",
            "raw_records_used": raw_records_used,
            "full_hour_groups": full_hour_groups,
            "hour_groups_used_for_ai": len(past_data),
            "is_cold_start": is_cold_start,
            "grouping_note": f"120 bản ghi raw được lấy trung bình thành 1 mốc giờ. Nhóm hiện tại chưa đủ 120 bản ghi sẽ chưa được sử dụng.",
            "predictions": {
                "hour_1": {
                    "pm25": pm25_h1,
                    "aqi": aqi_h1["aqi"],
                    "level": aqi_h1["level"],
                    "color": aqi_h1["color"]
                },
                "hour_2": {
                    "pm25": pm25_h2,
                    "aqi": aqi_h2["aqi"],
                    "level": aqi_h2["level"],
                    "color": aqi_h2["color"]
                },
                "hour_3": {
                    "pm25": pm25_h3,
                    "aqi": aqi_h3["aqi"],
                    "level": aqi_h3["level"],
                    "color": aqi_h3["color"]
                }
            }
        })
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500

@app.route('/api/prediction-history/<device_id>', methods=['GET'])
@login_required
def get_prediction_history(device_id):
    try:
        # 1. Kiểm tra thiết bị và quyền truy cập
        device = Device.query.get(device_id)

        if not device or device.user_id != current_user.id:
            return jsonify({
                "status": "error",
                "message": "Bạn không có quyền truy cập trạm này"
            }), 403

        # 2. Kiểm tra mô hình AI
        if interpreter is None or air_scaler is None:
            return jsonify({
                "status": "error",
                "message": f"Mô hình AI chưa được tải thành công: {ai_load_error}"
            }), 500

        # 3. Lấy limit, mặc định 24 dòng
        try:
            limit = int(request.args.get("limit", 24))
        except ValueError:
            limit = 24

        limit = max(1, min(limit, 24))

        # 4. Gom lại toàn bộ dữ liệu raw cũ và mới
        hourly_groups, total_raw_records, full_group_count = build_hourly_groups_with_meta(device_id)

        if len(hourly_groups) == 0:
            return jsonify({
                "status": "error",
                "message": (
                    f"Trạm {device_id} chưa có đủ dữ liệu để tạo nhóm giờ hoàn chỉnh. "
                    f"Cần tối thiểu {RAW_RECORDS_PER_HOUR} bản ghi raw."
                ),
                "raw_records_used": total_raw_records,
                "full_hour_groups": full_group_count,
                "history": []
            }), 400

        history_rows = []

        # 5. Lấy tối đa 24 mốc T0 gần nhất
        start_index = max(0, len(hourly_groups) - limit)

        for i in range(start_index, len(hourly_groups)):
            # Cửa sổ dữ liệu kết thúc tại T0
            window_groups = hourly_groups[max(0, i - N_PAST_HOURS + 1): i + 1]

            # Nếu chưa đủ 24 nhóm thì padding nhóm cũ nhất
            is_cold_start = False
            if len(window_groups) < N_PAST_HOURS:
                missing = N_PAST_HOURS - len(window_groups)
                first_group = window_groups[0]
                window_groups = [first_group] * missing + window_groups
                is_cold_start = True

            past_24h_data = np.array(
                [g["values"] for g in window_groups],
                dtype=np.float32
            )

            forecast_results = predict_next_3_hours(past_24h_data)

            if forecast_results is None or len(forecast_results) < 3:
                continue

            pm25_t1 = max(round(float(forecast_results[0]), 2), 0)
            pm25_t2 = max(round(float(forecast_results[1]), 2), 0)
            pm25_t3 = max(round(float(forecast_results[2]), 2), 0)

            t0_group = hourly_groups[i]

            history_rows.append({
                "group_index": t0_group["group_index"],
                "t0_time": format_vn_datetime(t0_group["t0_time"]),
                "t0_pm25_actual": round(float(t0_group["pm25_actual"]), 2),
                "t1_pm25_pred": pm25_t1,
                "t2_pm25_pred": pm25_t2,
                "t3_pm25_pred": pm25_t3,
                "is_cold_start": is_cold_start
            })

        return jsonify({
            "status": "success",
            "device_id": device_id,
            "device_name": device.name,
            "raw_records_used": total_raw_records,
            "full_hour_groups": full_group_count,
            "history_limit": limit,
            "history_count": len(history_rows),
            "note": (
                "Các dòng lịch sử được tính lại từ dữ liệu raw đã có trong database "
                "bằng mô hình AI hiện tại."
            ),
            "history": history_rows
        })

    except Exception as e:
        return jsonify({
            "status": "error",
            "message": str(e)
        }), 500

@app.route('/api/export_prediction_history/<device_id>')
@login_required
def export_prediction_history(device_id):
    try:
        # 1. Kiểm tra thiết bị và quyền truy cập
        device = Device.query.get(device_id)

        if not device or device.user_id != current_user.id:
            return jsonify({
                "success": False,
                "message": "Unauthorized"
            }), 403

        # 2. Kiểm tra mô hình AI
        if interpreter is None or air_scaler is None:
            return jsonify({
                "success": False,
                "message": f"Mô hình AI chưa được tải thành công: {ai_load_error}"
            }), 500

        # 3. Lấy dữ liệu nhóm giờ từ toàn bộ database
        hourly_groups, total_raw_records, full_group_count = build_hourly_groups_with_meta(device_id)

        if len(hourly_groups) == 0:
            return jsonify({
                "success": False,
                "message": "Chưa có đủ dữ liệu để xuất lịch sử dự báo."
            }), 400

        # 4. Tạo workbook Excel
        wb = Workbook()
        ws = wb.active
        ws.title = "Prediction History"

        ws.append([
            "STT",
            "Thời gian chốt dữ liệu T0",
            "PM2.5 T0 thực tế (µg/m³)",
            "PM2.5 dự báo T1 (µg/m³)",
            "PM2.5 dự báo T2 (µg/m³)",
            "PM2.5 dự báo T3 (µg/m³)",
            "Ghi chú"
        ])

        # 5. Lấy tối đa 24 mốc T0 gần nhất để giống bảng trên web
        limit = 24
        start_index = max(0, len(hourly_groups) - limit)

        stt = 1

        for i in range(start_index, len(hourly_groups)):
            # Cửa sổ dữ liệu kết thúc tại T0
            window_groups = hourly_groups[max(0, i - N_PAST_HOURS + 1): i + 1]

            is_cold_start = False

            # Nếu chưa đủ 24 nhóm thì padding nhóm cũ nhất
            if len(window_groups) < N_PAST_HOURS:
                missing = N_PAST_HOURS - len(window_groups)
                first_group = window_groups[0]
                window_groups = [first_group] * missing + window_groups
                is_cold_start = True

            past_24h_data = np.array(
                [g["values"] for g in window_groups],
                dtype=np.float32
            )

            forecast_results = predict_next_3_hours(past_24h_data)

            if forecast_results is None or len(forecast_results) < 3:
                continue

            pm25_t1 = max(round(float(forecast_results[0]), 2), 0)
            pm25_t2 = max(round(float(forecast_results[1]), 2), 0)
            pm25_t3 = max(round(float(forecast_results[2]), 2), 0)

            t0_group = hourly_groups[i]

            note = "Bù dữ liệu do chưa đủ 24 nhóm" if is_cold_start else ""

            ws.append([
                stt,
                format_vn_datetime(t0_group["t0_time"]),
                round(float(t0_group["pm25_actual"]), 2),
                pm25_t1,
                pm25_t2,
                pm25_t3,
                note
            ])

            stt += 1

        # 6. Tự chỉnh độ rộng cột cho dễ đọc
        for column_cells in ws.columns:
            max_length = 0
            column_letter = column_cells[0].column_letter

            for cell in column_cells:
                try:
                    cell_length = len(str(cell.value))
                    if cell_length > max_length:
                        max_length = cell_length
                except:
                    pass

            ws.column_dimensions[column_letter].width = max_length + 3

        # 7. Xuất file Excel
        output = BytesIO()
        wb.save(output)
        output.seek(0)

        return send_file(
            output,
            as_attachment=True,
            download_name=f"{device_id}_prediction_history.xlsx",
            mimetype="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        )

    except Exception as e:
        return jsonify({
            "success": False,
            "message": str(e)
        }), 500


#API gọi thời tiết trên weather forecast để hiển thị dự báo giờ tiếp theo
@app.route('/api/weather-forecast', methods=['GET'])
def get_weather_forecast():
    try:
        API_KEY = "e6a83812c0fc5544a6f250b64dd37441"
        
        # Tọa độ mặc định (Hà Nội)
        lat = 21.0285
        lon = 105.8542
        
        # Gọi API dự báo thời tiết (units=metric để lấy độ C, lang=vi để lấy tiếng Việt)
        url = f"https://api.openweathermap.org/data/2.5/forecast?lat={lat}&lon={lon}&appid={API_KEY}&units=metric&lang=vi"
        
        response = requests.get(url)
        data = response.json()
        
        if response.status_code != 200:
            return jsonify({"status": "error", "message": "Không thể lấy dữ liệu thời tiết"}), 500

        # OpenWeatherMap trả về dự báo mỗi 3 giờ một lần. 
        # Ta lấy luôn phần tử đầu tiên (gần nhất) làm đại diện cho 3 giờ tới
        next_forecast = data['list'][0]
        
        return jsonify({
            "status": "success",
            "temperature": round(next_forecast['main']['temp'], 1),
            "humidity": next_forecast['main']['humidity'],
            "description": next_forecast['weather'][0]['description']
        })
        
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500

#-------------------------------------------------------------------
# CHƯƠNG 11. SCHEDULER VÀ KHỞI ĐỘNG SERVER
#-------------------------------------------------------------------

# Hàm kiểm tra trạng thái online/offline của các trạm đo.
# Nếu trạm online nhưng quá 30 giây không gửi dữ liệu mới,
# hệ thống chuyển sang offline và tạo cảnh báo mất kết nối.
def check_offline_devices():
    with app.app_context():
        now = datetime.now()
        devices = Device.query.all()
        
        status_changed = False # Biến cờ hiệu xem có trạm nào rớt mạng không
        
        for device in devices:
            if device.status == 'online' and device.last_active:
                if now - device.last_active > timedelta(seconds=30):
                    device.status = 'offline'
                    print(f"[CẢNH BÁO] Trạm {device.id} đã mất kết nối!")
                    status_changed = True

                    if should_create_alert(device.id, "offline", "danger"):
                        create_alert(
                            device=device,
                            alert_type="offline",
                            level="danger",
                            title="Trạm đo mất kết nối",
                            message=f"Trạm {device.name} đã mất kết nối quá 30 giây. Vui lòng kiểm tra nguồn, WiFi/4G/MQTT hoặc phần cứng.",
                            value=None,
                            threshold=30
                        )

        # Chỉ tốn công lưu DB nếu thực sự có trạm thay đổi trạng thái
        if status_changed:
            db.session.commit()

scheduler.add_job(id='Monitor_Offline_Devices', func=check_offline_devices, trigger='interval', seconds=10)
scheduler.start()

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True, use_reloader=False)