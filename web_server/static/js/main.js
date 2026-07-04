// 1. TỪ ĐIỂN SONG NGỮ (Có thể thêm bao nhiêu từ tùy thích vào đây, gồm tiếng Việt, Anh, Pháp)
const i18n_dict = {
    "vi": {
        // Cụm từ trên Navbar
        "nav_home": "Trang chủ",
        "nav_manage": "Quản lý thiết bị",
        "nav_alert": "Cảnh báo",
        "nav_account": "Tài khoản",
        "nav_about": "Giới thiệu",
        "nav_login": "Đăng nhập",
        "nav_register": "Đăng ký",
        "nav_logout": "Đăng xuất",
        "nav_forecast": "Dự báo",
        "search_box": "Nhập từ khóa...",
        "slogan": "Hiểu Rõ Không Khí Bạn Đang Thở",
        "search_box": "Nhập từ khóa...",
        "hello_text": "Xin Chào",
        "student_id": "Mã Số Sinh Viên: 20216414",
        "student_name": "Sinh Viên Thực Hiện: Ngô Hữu Trường Giang",
        "login_required": "Bạn chưa đăng nhập",
        "login_required_desc": "Vui lòng đăng nhập để xem danh sách trạm.",
        "my_devices": "Trạm Đo Của Tôi",
        "see_more": "Xem", 

        // Cụm từ trong trang Dashboard 
        "aqi_title": "CHỈ SỐ VN_AQI",
        "temp": "Nhiệt độ (°C)",
        "hum": "Độ ẩm (%)",
        "co2": "CO2 (ppm)",
        "co": "CO (µg/m³)",
        "no2": "NO2 (ppm)",
        "so2": "SO2 (ppm)",
        "updating": "Đang cập nhật...",
        "device": "Trạm",
        "graphic": "Biểu đồ diễn biến môi trường",

        // 
        "no_account": "Chưa có tài khoản?", 
        "login_username": "Tên đăng nhập",
        "login_password": "Mật khẩu",
        "forgot_password": "Quên mật khẩu" ,
        "restore_password": "Khôi phục mật khẩu",
        "return_login": "Quay lại trang đăng nhập",

        // Cụm từ trong quản lý tài khoản
        "account_management": "Quản lý tài khoản",
        "change_password": "Đổi mật khẩu",
        "change_new_password": "Đổi mật khẩu bảo mật",
        "delete_account": "Xóa tài khoản",
        "system_settings": "Cài đặt hệ thống",
        "current_password": "Mật khẩu hiện tại",
        "new_password": "Mật khẩu mới",
        "confirm_password": "Xác nhận mật khẩu mới",
        "update_password": "Cập nhật mật khẩu",
        "save_changes": "Lưu Cài Đặt",
        "alert_threshold": "Ngưỡng báo động VN_AQI",
        "send_notifications": "Nhận thông báo khi AQI vượt ngưỡng nguy hiểm",
        "custom_alert": "Tùy chỉnh cảnh báo (Pushbullet)",

        // Cụm từ trong trang chủ
        "welcome_title": "Chào mừng các bạn đến với KnowYourAQI",
        "introduction": "Hệ thống Quản lý và Giám sát Chất lượng Không khí theo thời gian thực",
        "how_it_works": "Các Chức Năng Chính",
        "check_1": "Giám sát thời gian thực các chỉ số không khí",
        "check_2": "Cảnh báo sớm khi chất lượng không khí xấu",
        "check_3": "Xem lịch sử dữ liệu và xu hướng ô nhiễm không khí",
        "check_4": "Quản lý trạm đo và thiết bị cá nhân",

        // Trang quản lý chi tiết trạm
        "station_label": "Trạm",
        "download_excel": "Tải dữ liệu Excel",
        "forecast_next_3_hours": "Dự báo 3 giờ tới",
        "view_forecast_details": "Xem chi tiết",
        "forecast_hour_1": "Giờ tới",
        "forecast_hour_2": "+2 Giờ",
        "forecast_hour_3": "+3 Giờ",
        "forecast_insufficient_data": "Chưa đủ dữ liệu",

        "aqi_good": "Tốt",
        "aqi_moderate": "Trung bình",
        "aqi_poor": "Kém",
        "aqi_bad": "Xấu",
        "aqi_very_bad": "Rất xấu",
        "aqi_hazardous": "Nguy hại",

        // Cụm từ trong mục Cảnh báo
        "alert_page_title": "Quản lý cảnh báo",
        "alert_page_desc": "Theo dõi các cảnh báo chất lượng không khí, trạng thái trạm đo và các sự kiện vượt ngưỡng trong hệ thống KnowYourAQI.",
        "alert_overview": "Tổng quan cảnh báo",
        "total_alerts": "Tổng cảnh báo",
        "new_alerts": "Chưa xử lý",
        "dangerous_alerts": "Mức xấu / nguy hiểm",
        "offline_alerts": "Trạm mất kết nối",

        "alert_filter": "Bộ lọc cảnh báo",
        "filter_by_station": "Lọc theo trạm đo",
        "filter_by_status": "Lọc theo trạng thái",
        "filter_by_level": "Lọc theo mức độ",
        "filter_all": "Tất cả",
        "filter_all_stations": "Tất cả trạm đo",

        "alert_history": "Lịch sử cảnh báo",
        "mark_all_read": "Đánh dấu tất cả đã xử lý",
        "refresh_alerts": "Làm mới",
        "no_alerts": "Chưa có cảnh báo nào",
        "loading_alerts": "Đang tải dữ liệu cảnh báo...",

        "alert_time": "Thời gian",
        "alert_station": "Trạm đo",
        "alert_type": "Loại cảnh báo",
        "alert_level": "Mức độ",
        "alert_content": "Nội dung",
        "alert_status": "Trạng thái",
        "alert_action": "Thao tác",

        "status_new": "Chưa xử lý",
        "status_acknowledged": "Đã xử lý",

        "level_warning": "Cần chú ý",
        "level_danger": "Xấu",
        "level_critical": "Nguy hiểm",

        "alert_type_aqi": "VN_AQI",
        "alert_type_pm25": "PM2.5",
        "alert_type_pm10": "PM10",
        "alert_type_co2": "CO2",
        "alert_type_co": "CO",
        "alert_type_offline": "Mất kết nối",

        "acknowledge_alert": "Đã xử lý",
        "delete_alert": "Xóa",
        "confirm_delete_alert": "Bạn có chắc chắn muốn xóa cảnh báo này không?",

        "email_alert_setting": "Cảnh báo qua Email",
        "email_alert_desc": "Hệ thống gửi email khi VN_AQI vượt ngưỡng xấu và nhắc lại sau mỗi 3 giờ nếu tình trạng ô nhiễm vẫn tiếp diễn.",
        "aqi_bad_threshold": "Ngưỡng cảnh báo VN_AQI xấu",
        "repeat_after_3h": "Nhắc lại sau mỗi 3 giờ nếu AQI vẫn trên ngưỡng",
        "immediate_alert_desc": "Nếu chất lượng không khí chuyển từ mức bình thường sang mức xấu, hệ thống sẽ gửi email cảnh báo ngay lập tức.",
        "auto_update_10s": "Tự cập nhật mỗi 10 giây",
        "no_matching_alerts": "Không có cảnh báo phù hợp với bộ lọc hiện tại.",

        "station_location_map": "Bản đồ vị trí trạm đo",
        "realtime_location_tracking": "Theo dõi vị trí realtime",
        "gps_marker_auto_update": "Marker sẽ tự cập nhật theo tọa độ GPS mới nhất của thiết bị.",
        "focus_current_location": "Đưa về vị trí hiện tại",

        // Trang dự báo chi tiết
        "forecast_back": "Quay lại",
        "forecast_analysis_title": "Phân tích dự báo AI",
        "forecast_vnaqi_from_pm25": "Dự báo VN_AQI từ nồng độ PM2.5",

        "forecast_time_point": "Mốc thời gian",
        "forecast_pm25_value": "PM2.5 dự báo (µg/m³)",
        "forecast_vnaqi_value": "VN_AQI dự báo",
        "forecast_air_status": "Trạng thái chất lượng không khí",
        "forecast_ai_calculating": "Đang dùng AI tính toán...",

        "forecast_history_title": "Lịch sử dự báo 24 mốc gần nhất",
        "forecast_history_note": "Tính lại từ dữ liệu raw đã lưu trong cơ sở dữ liệu",
        "forecast_export_excel": "Xuất Excel",
        "forecast_history_index": "STT",
        "forecast_history_t0_time": "Thời gian chốt dữ liệu T0",
        "forecast_history_t0_actual": "PM2.5 T0 thực tế (µg/m³)",
        "forecast_history_t1": "PM2.5 dự báo T1",
        "forecast_history_t2": "PM2.5 dự báo T2",
        "forecast_history_t3": "PM2.5 dự báo T3",
        "forecast_history_loading": "Đang tải lịch sử dự báo...",

        "forecast_pm25_chart_title": "Biểu đồ dự báo nồng độ PM2.5",
        "forecast_aqi_chart_title": "Biểu đồ dự báo chỉ số VN_AQI",

        "forecast_hour_1": "Giờ thứ 1",
        "forecast_hour_2": "Giờ thứ 2",
        "forecast_hour_3": "Giờ thứ 3",
        "forecast_axis_time": "Mốc dự báo",
        "forecast_pm25_dataset": "PM2.5 dự báo (µg/m³)",
        "forecast_aqi_dataset": "VN_AQI dự báo",

        "forecast_history_error": "Không tải được lịch sử dự báo",
        "forecast_history_empty": "Chưa có lịch sử dự báo đủ điều kiện hiển thị.",
        "forecast_history_connection_error": "Lỗi kết nối tới API lịch sử dự báo.",
        "forecast_error": "Không dự báo được",
        "forecast_unknown_error": "Lỗi không xác định",
        "forecast_connection_error": "Lỗi kết nối tới API dự báo.",
        "forecast_cold_start": "Bù dữ liệu do chưa đủ 24 nhóm",


        //Cụm từ trong Quản lý thiết bị
        "view_data": "Xem Dữ Liệu",
        "add_new_device": "Thêm Trạm Mới",
        "add_new_device_here": "Tạo Trạm Đo Tại Đây",
        "device_name": "Tên Thiết Bị Hiển Thị",
        "device_ID": "Mã Thiết Bị",
        "cancel": "Hủy",
        "add_device": "Thêm Thiết Bị", 
        "login_now": "Đăng Nhập Ngay",
        "register": "Đăng Ký",
        "device_map": "Bản Đồ Trạm Đo",
        "lost_connection": "Thiết bị đã mất kết nối. Vui lòng kiểm tra lại.",
        "about_content": `
            <p><strong>KnowYourAQI</strong> là hệ thống thu thập và cảnh báo sớm các chỉ số môi trường như nồng độ bụi mịn PM2.5, PM10, Nhiệt độ và Độ ẩm và một số chất ô nhiễm khác.</p>
            <p>Dữ liệu từ các thiết bị đo sẽ được đồng bộ liên tục qua MQTT và phân tích thành các biểu đồ trực quan.</p> 
            <p>Sinh viên thực hiện: <strong>Ngô Hữu Trường Giang (MSSV: 20216414)</strong>.</p>
            <p>Đây là đồ án tốt nghiệp thuộc ngành PFIEV Tin học Công nghiệp và Tự động hóa - Đại học Bách Khoa Hà Nội - HUST.</p>
            `
        ,
        "about_content_2": `
            <h2 class="fw-bold text-dark mb-3">Bạn chưa đăng nhập!</h2>
            <p class="text-muted mb-4 fs-5">Vui lòng đăng nhập tài khoản hệ thống <strong>KnowYourAQI</strong> để sử dụng các tính năng thêm trạm, giám sát cảm biến và xem biểu đồ phân tích chi tiết.</p>
        `

    },
    "en": {
        // Cụm từ trên Navbar
        "nav_home": "Home",
        "nav_manage": "Devices",
        "nav_alert": "Alerts",
        "nav_account": "Account",
        "nav_about": "About",
        "nav_login": "Login",
        "nav_register": "Register",
        "nav_logout": "Logout",
        "nav_forecast": "Forecast",
        "search": "Search...",
        "slogan": "Understand the Air You Breathe",
        "search_box": "Search...",
        "hello_text": "Hello",
        "student_id": "Student ID: 20216414",
        "student_name": "Student Name: Ngo Huu Truong Giang",
        "login_required": "You are not logged in!",
        "login_required_desc": "Please log in to view the device list.",
        "my_devices": "My Devices",
        "see_more": "More", 
        // Cụm từ trong trang Dashboard
        "aqi_title": "VN_AQI INDEX",
        "temp": "Temperature (°C)",
        "hum": "Humidity (%)",
        "co2": "CO2 (ppm)",
        "co": "CO (µg/m³)",
        "no2": "NO2 (ppm)",
        "so2": "SO2 (ppm)",
        "updating": "Updating...",
        "device": "Device",
        "graphic": "Environmental Trends Chart",

        "account_management": "Account Management",
        "change_password": "Change Password",
        "change_new_password": "Change New Password",
        "delete_account": "Delete Account",
        "system_settings": "System Settings",
        "current_password": "Current Password",
        "new_password": "New Password",
        "confirm_password": "Confirm New Password",
        "update_password": "Update Password",
        "save_changes": "Save Changes",
        "alert_threshold": "VN_AQI Alert Threshold",
        "send_notifications": "Send Notifications When AQI Exceeds Threshold",
        "custom_alert": "Custom Alert (Pushbullet)",
        
        "welcome_title": "Welcome to KnowYourAQI",
        "introduction": "Real-time Air Quality Management and Monitoring System",
        "how_it_works": "How It Works",
        "check_1": "Real-time monitoring of air quality indicators",
        "check_2": "Early warnings when air quality deteriorates",
        "check_3": "View historical data and air pollution trends",
        "check_4": "Manage stations and personal devices",
        
        "no_account": "Don't have an account?",
        "login_username": "Username",
        "login_password": "Password",
        "forgot_password": "Forgot Password" ,
        "restore_password": "Restore Password",
        "return_login": "Return Login Page",

        // Station detail page
        "station_label": "Station",
        "download_excel": "Download Excel Data",
        "forecast_next_3_hours": "3-Hour Forecast",
        "view_forecast_details": "View Details",
        "forecast_hour_1": "Next Hour",
        "forecast_hour_2": "+2 Hours",
        "forecast_hour_3": "+3 Hours",
        "forecast_insufficient_data": "Insufficient data",

        "aqi_good": "Good",
        "aqi_moderate": "Moderate",
        "aqi_poor": "Poor",
        "aqi_bad": "Unhealthy",
        "aqi_very_bad": "Very Unhealthy",
        "aqi_hazardous": "Hazardous",

        // Alert page phrases
        "alert_page_title": "Alert Management",
        "alert_page_desc": "Monitor air quality alerts, station status, and threshold-exceeding events in the KnowYourAQI system.",
        "alert_overview": "Alert Overview",
        "total_alerts": "Total Alerts",
        "new_alerts": "Unresolved",
        "dangerous_alerts": "Poor / Dangerous Level",
        "offline_alerts": "Offline Stations",

        "alert_filter": "Alert Filter",
        "filter_by_station": "Filter by Station",
        "filter_by_status": "Filter by Status",
        "filter_by_level": "Filter by Level",
        "filter_all": "All",
        "filter_all_stations": "All Stations",

        "alert_history": "Alert History",
        "mark_all_read": "Mark All as Resolved",
        "refresh_alerts": "Refresh",
        "no_alerts": "No alerts available",
        "loading_alerts": "Loading alert data...",

        "alert_time": "Time",
        "alert_station": "Station",
        "alert_type": "Alert Type",
        "alert_level": "Level",
        "alert_content": "Content",
        "alert_status": "Status",
        "alert_action": "Action",

        "status_new": "Unresolved",
        "status_acknowledged": "Resolved",

        "level_warning": "Warning",
        "level_danger": "Poor",
        "level_critical": "Dangerous",

        "alert_type_aqi": "VN_AQI",
        "alert_type_pm25": "PM2.5",
        "alert_type_pm10": "PM10",
        "alert_type_co2": "CO2",
        "alert_type_co": "CO",
        "alert_type_offline": "Offline",

        "acknowledge_alert": "Resolve",
        "delete_alert": "Delete",
        "confirm_delete_alert": "Are you sure you want to delete this alert?",

        "email_alert_setting": "Email Alert",
        "email_alert_desc": "The system sends an email when VN_AQI exceeds the poor air quality threshold and repeats the warning every 3 hours if pollution continues.",
        "aqi_bad_threshold": "Poor VN_AQI Alert Threshold",
        "repeat_after_3h": "Repeat every 3 hours if AQI remains above the threshold",
        "immediate_alert_desc": "If air quality changes from normal to poor, the system will send an alert email immediately.",
        "auto_update_10s": "Update every 10 seconds",
        "no_matching_alerts": "No alerts match the current filter.",

        "station_location_map": "Station Location Map",
        "realtime_location_tracking": "Real-time Location Tracking",
        "gps_marker_auto_update": "The marker is automatically updated using the device's latest GPS coordinates.",
        "focus_current_location": "Go to Current Location",

        // Detailed forecast page
        "forecast_back": "Back",
        "forecast_analysis_title": "AI Forecast Analysis",
        "forecast_vnaqi_from_pm25": "VN_AQI Forecast from PM2.5 Concentration",

        "forecast_time_point": "Forecast Horizon",
        "forecast_pm25_value": "Forecast PM2.5 (µg/m³)",
        "forecast_vnaqi_value": "Forecast VN_AQI",
        "forecast_air_status": "Air Quality Status",
        "forecast_ai_calculating": "AI is calculating the forecast...",

        "forecast_history_title": "Forecast History — Latest 24 Points",
        "forecast_history_note": "Recalculated from raw data stored in the database",
        "forecast_export_excel": "Export Excel",
        "forecast_history_index": "No.",
        "forecast_history_t0_time": "T0 Closing Time",
        "forecast_history_t0_actual": "Actual PM2.5 at T0 (µg/m³)",
        "forecast_history_t1": "Forecast PM2.5 at T1",
        "forecast_history_t2": "Forecast PM2.5 at T2",
        "forecast_history_t3": "Forecast PM2.5 at T3",
        "forecast_history_loading": "Loading forecast history...",

        "forecast_pm25_chart_title": "PM2.5 Forecast Chart",
        "forecast_aqi_chart_title": "VN_AQI Forecast Chart",

        "forecast_hour_1": "Hour 1",
        "forecast_hour_2": "Hour 2",
        "forecast_hour_3": "Hour 3",
        "forecast_axis_time": "Forecast Horizon",
        "forecast_pm25_dataset": "Forecast PM2.5 (µg/m³)",
        "forecast_aqi_dataset": "Forecast VN_AQI",

        "forecast_history_error": "Unable to load forecast history",
        "forecast_history_empty": "No eligible forecast history is available.",
        "forecast_history_connection_error": "Unable to connect to the forecast history API.",
        "forecast_error": "Unable to generate forecast",
        "forecast_unknown_error": "Unknown error",
        "forecast_connection_error": "Unable to connect to the forecast API.",
        "forecast_cold_start": "Data padded because fewer than 24 groups are available",



        "view_data": "View Data",
        "add_new_device": "Add New Device",
        "add_new_device_here": "Add New Device Here",
        "add_device": "Add Device",
        "device_name": "Display Device Name",
        "device_ID": "Device ID", 
        "cancel": "Cancel",
        "login_now": "Login Now",
        "register": "Register",
        "device_map": "Device Map",
        "lost_connection": "The device has lost connection. Please check again.",
        "about_content": `
            <p><strong>KnowYourAQI</strong> is a system for collecting and providing early warnings about environmental indicators such as PM2.5, PM10, temperature, and humidity levels, along with other pollutants.</p>
            <p>Data from monitoring devices will be continuously synchronized via MQTT and analyzed into visual charts.</p>
            <p>Student: <strong>Ngo Huu Truong Giang (Student ID: 20216414)</strong>.</p>
            <p>This is a final year project for the PFIEV Information System at Hanoi University of Science and Technology - HUST.</p>
        `,
        "about_content_2": `
            <h2 class="fw-bold text-dark mb-3">You are not logged in!</h2>
            <p class="text-muted mb-4 fs-5">Please log in to your <strong>KnowYourAQI</strong> account to use features like adding stations, monitoring sensors, and viewing detailed analysis charts.</p>
        `

    },
    "fr": {
        // Cụm từ trên Navbar
        "nav_home": "Accueil",
        "nav_manage": "Gestion des appareils",
        "nav_alert": "Alertes",
        "nav_account": "Compte",
        "nav_about": "À propos",
        "nav_login": "Se connecter",
        "nav_register": "S'inscrire",
        "nav_logout": "Se déconnecter",
        "nav_forecast": "Prévisions",
        "search_box": "Rechercher...",
        "search": "Rechercher...",
        "slogan": "Comprenez l'air que vous respirez",
        "hello_text": "Bonjour",
        "student_id": "Matricule : 20216414",
        "student_name": "Étudiant réalisateur : Ngo Huu Truong Giang",
        "login_required": "Vous n'êtes pas connecté",
        "login_required_desc": "Veuillez vous connecter pour voir la liste des stations.",
        "my_devices": "Mes Stations",
        "see_more": "Voir", 

        // Cụm từ trong trang Dashboard
        "aqi_title": "INDICE VN_AQI",
        "temp": "Température (°C)",
        "hum": "Humidité (%)",
        "co2": "CO2 (ppm)",
        "co": "CO (µg/m³)",
        "no2": "NO2 (ppm)",
        "so2": "SO2 (ppm)",
        "updating": "Mise à jour en cours...",
        "device": "Appareil",
        "graphic": "Graphique des tendances environnementales",

        // Đăng nhập / Đăng ký
        "no_account": "Pas encore de compte ?", 
        "login_username": "Nom d'utilisateur",
        "login_password": "Mot de passe",
        "forgot_password": "Oublier le mot de passe" ,
        "restore_password": "Récupérer de mot de passe",
        "return_login": "Retourner le site pour se connecter",

        // Cụm từ trong quản lý tài khoản
        "account_management": "Gestion du compte",
        "change_password": "Changer le mot de passe",
        "change_new_password": "Changer le mot de passe de sécurité",
        "delete_account": "Supprimer le compte",
        "system_settings": "Paramètres du système",
        "current_password": "Mot de passe actuel",
        "new_password": "Nouveau mot de passe",
        "confirm_password": "Confirmer le nouveau mot de passe",
        "update_password": "Mettre à jour le mot de passe",
        "save_changes": "Enregistrer les paramètres",
        "alert_threshold": "Seuil d'alerte VN_AQI",
        "send_notifications": "Recevoir des alertes lorsque l'AQI dépasse le seuil critique",
        "custom_alert": "Personnaliser les alertes (Pushbullet)",

        // Cụm từ trong trang chủ
        "welcome_title": "Bienvenue sur KnowYourAQI",
        "introduction": "Système de gestion et de surveillance de la qualité de l'air en temps réel",
        "how_it_works": "Fonctionnalités principales",
        "check_1": "Surveillance en temps réel des indicateurs de l'air",
        "check_2": "Alertes précoces en cas de mauvaise qualité de l'air",
        "check_3": "Consultation de l'historique des données et des tendances de pollution",
        "check_4": "Gestion des stations de mesure et des appareils personnels",

        // Page de détail de la station
        "station_label": "Station",
        "download_excel": "Télécharger les données Excel",
        "forecast_next_3_hours": "Prévisions pour les 3 prochaines heures",
        "view_forecast_details": "Voir les détails",
        "forecast_hour_1": "Prochaine heure",
        "forecast_hour_2": "+2 heures",
        "forecast_hour_3": "+3 heures",
        "forecast_insufficient_data": "Données insuffisantes",

        "aqi_good": "Bon",
        "aqi_moderate": "Moyen",
        "aqi_poor": "Mauvais",
        "aqi_bad": "Très mauvais",
        "aqi_very_bad": "Extrêmement mauvais",
        "aqi_hazardous": "Dangereux",

        // Expressions de la page Alertes
        "alert_page_title": "Gestion des alertes",
        "alert_page_desc": "Suivez les alertes de qualité de l'air, l'état des stations et les événements dépassant les seuils dans le système KnowYourAQI.",
        "alert_overview": "Vue d'ensemble des alertes",
        "total_alerts": "Total des alertes",
        "new_alerts": "Non traitées",
        "dangerous_alerts": "Niveau mauvais / dangereux",
        "offline_alerts": "Stations déconnectées",

        "alert_filter": "Filtre des alertes",
        "filter_by_station": "Filtrer par station",
        "filter_by_status": "Filtrer par état",
        "filter_by_level": "Filtrer par niveau",
        "filter_all": "Tous",
        "filter_all_stations": "Toutes les stations",

        "alert_history": "Historique des alertes",
        "mark_all_read": "Marquer tout comme traité",
        "refresh_alerts": "Actualiser",
        "no_alerts": "Aucune alerte disponible",
        "loading_alerts": "Chargement des alertes...",

        "alert_time": "Heure",
        "alert_station": "Station",
        "alert_type": "Type d'alerte",
        "alert_level": "Niveau",
        "alert_content": "Contenu",
        "alert_status": "État",
        "alert_action": "Action",

        "status_new": "Non traitée",
        "status_acknowledged": "Traitée",

        "level_warning": "Attention",
        "level_danger": "Mauvais",
        "level_critical": "Dangereux",

        "alert_type_aqi": "VN_AQI",
        "alert_type_pm25": "PM2.5",
        "alert_type_pm10": "PM10",
        "alert_type_co2": "CO2",
        "alert_type_co": "CO",
        "alert_type_offline": "Déconnectée",

        "acknowledge_alert": "Traiter",
        "delete_alert": "Supprimer",
        "confirm_delete_alert": "Voulez-vous vraiment supprimer cette alerte ?",

        "email_alert_setting": "Alerte par e-mail",
        "email_alert_desc": "Le système envoie un e-mail lorsque le VN_AQI dépasse le seuil de mauvaise qualité de l'air et répète l'alerte toutes les 3 heures si la pollution persiste.",
        "aqi_bad_threshold": "Seuil d'alerte VN_AQI mauvais",
        "repeat_after_3h": "Répéter toutes les 3 heures si l'AQI reste au-dessus du seuil",
        "immediate_alert_desc": "Si la qualité de l'air passe d'un niveau normal à un niveau mauvais, le système enverra immédiatement un e-mail d'alerte.",
        "auto_update_10s": "Mise à jour toutes les 10 secondes",
        "no_matching_alerts": "Aucune alerte ne correspond au filtre actuel.",

        "station_location_map": "Carte de localisation de la station",
        "realtime_location_tracking": "Suivi de la position en temps réel",
        "gps_marker_auto_update": "Le marqueur est mis à jour automatiquement selon les dernières coordonnées GPS de l'appareil.",
        "focus_current_location": "Recentrer sur la position actuelle",

        // Page détaillée des prévisions
        "forecast_back": "Retour",
        "forecast_analysis_title": "Analyse des prévisions par IA",
        "forecast_vnaqi_from_pm25": "Prévision du VN_AQI à partir de la concentration de PM2.5",

        "forecast_time_point": "Horizon de prévision",
        "forecast_pm25_value": "PM2.5 prévu (µg/m³)",
        "forecast_vnaqi_value": "VN_AQI prévu",
        "forecast_air_status": "État de la qualité de l'air",
        "forecast_ai_calculating": "L'IA calcule les prévisions...",

        "forecast_history_title": "Historique des 24 dernières prévisions",
        "forecast_history_note": "Recalculé à partir des données brutes enregistrées dans la base de données",
        "forecast_export_excel": "Exporter vers Excel",
        "forecast_history_index": "N°",
        "forecast_history_t0_time": "Heure de clôture des données T0",
        "forecast_history_t0_actual": "PM2.5 réel à T0 (µg/m³)",
        "forecast_history_t1": "PM2.5 prévu à T1",
        "forecast_history_t2": "PM2.5 prévu à T2",
        "forecast_history_t3": "PM2.5 prévu à T3",
        "forecast_history_loading": "Chargement de l'historique des prévisions...",

        "forecast_pm25_chart_title": "Graphique des prévisions de PM2.5",
        "forecast_aqi_chart_title": "Graphique des prévisions du VN_AQI",

        "forecast_hour_1": "Heure 1",
        "forecast_hour_2": "Heure 2",
        "forecast_hour_3": "Heure 3",
        "forecast_axis_time": "Horizon de prévision",
        "forecast_pm25_dataset": "PM2.5 prévu (µg/m³)",
        "forecast_aqi_dataset": "VN_AQI prévu",

        "forecast_history_error": "Impossible de charger l'historique des prévisions",
        "forecast_history_empty": "Aucun historique de prévision admissible n'est disponible.",
        "forecast_history_connection_error": "Impossible de se connecter à l'API de l'historique des prévisions.",
        "forecast_error": "Impossible de générer les prévisions",
        "forecast_unknown_error": "Erreur inconnue",
        "forecast_connection_error": "Impossible de se connecter à l'API de prévision.",
        "forecast_cold_start": "Données complétées car moins de 24 groupes sont disponibles",


        // Cụm từ trong Quản lý thiết bị
        "view_data": "Voir les données",
        "add_new_device": "Ajouter une nouvelle station",
        "add_new_device_here": "Créer une station de mesure ici",
        "device_name": "Nom d'affichage de l'appareil",
        "device_ID": "ID de l'appareil",
        "cancel": "Annuler",
        "add_device": "Ajouter un appareil",
        "login_now": "Se connecter maintenant",
        "register": "S'inscrire",
        "device_map": "Carte Des Appareils",
        "lost_connection": "L'appareil a perdu la connexion. Veuillez réessayer.",
        

        // Nội dung trang Giới thiệu
        "about_content": `
            <p><strong>KnowYourAQI</strong> est un système de collecte et d'alerte précoce des indicateurs environnementaux tels que la concentration de particules fines PM2.5, PM10, la température, l'humidité et d'autres polluants.</p>
            <p>Les données des appareils de mesure seront synchronisées en continu via MQTT et analysées sous forme de graphiques visuels.</p> 
            <p>Réalisé par l'étudiant : <strong>Ngo Huu Truong Giang (Matricule : 20216414)</strong>.</p>
            <p>Il s'agit d'un projet de fin d'études du programme PFIEV Informatique Industrielle et Automatique - Institut Polytechnique de Hanoï - HUST.</p>
        `,
        "about_content_2": `
            <h2 class="fw-bold text-dark mb-3">Vous n'êtes pas connecté !</h2>
            <p class="text-muted mb-4 fs-5">Veuillez vous connecter à votre compte <strong>KnowYourAQI</strong> pour utiliser les fonctionnalités d'ajout de stations, de surveillance des capteurs et de consultation des graphiques d'analyse détaillés.</p>
        `
    }
};

// 2. LẤY NGÔN NGỮ HIỆN TẠI TỪ BỘ NHỚ (Mặc định là 'vi')
let currentLang = localStorage.getItem('site_language') || 'vi';

// 3. HÀM CẬP NHẬT NÚT BẤM (Cờ và chữ VI/EN)
function updateLangButton() {
    const langIcon = document.getElementById('lang-icon');
    const langText = document.getElementById('lang-text');
    
    if (langIcon && langText) {
        if (currentLang === 'vi') {
            langIcon.src = 'https://flagcdn.com/w20/vn.png';
            langText.innerText = 'VI';
        } else if (currentLang === 'en') {
            langIcon.src = 'https://flagcdn.com/w20/us.png';
            langText.innerText = 'EN';
        } else {
            langIcon.src = 'https://flagcdn.com/w20/fr.png'; 
            langText.innerText = 'FR';
        }
    }
}

// 4. HÀM DỊCH TOÀN TRANG
function translatePage() {
    // Quét toàn bộ trang web tìm các thẻ có data-i18n
    const elements = document.querySelectorAll('[data-i18n]');
    
    elements.forEach(el => {
        const key = el.getAttribute('data-i18n');
        
        // Kiểm tra xem từ điển có từ khóa đó không
        if (i18n_dict[currentLang] && i18n_dict[currentLang][key]) {
            // Nếu là thẻ input (ô tìm kiếm), thì dịch phần placeholder
            if (el.tagName === 'INPUT' && el.hasAttribute('placeholder')) {
                el.placeholder = i18n_dict[currentLang][key];
            } else {
                // Các thẻ bình thường (h1, p, span, a) thì dịch chữ bên trong
                el.innerHTML = i18n_dict[currentLang][key];
            }
        }
    });

    updateLangButton();
}

// 5. HÀM XỬ LÝ KHI NGƯỜI DÙNG BẤM NÚT CỜ
function changeLanguage(langCode) {
    currentLang = langCode;
    localStorage.setItem('site_language', currentLang); // Lưu ngôn ngữ đã chọn vào bộ nhớ
    translatePage(); // Dịch lại trang với ngôn ngữ mới
}

// Tự động chạy hàm dịch khi trang vừa tải xong 
document.addEventListener("DOMContentLoaded", translatePage);

function updateAQIColor(aqi) {
    const container = document.getElementById("aqi-container");
    const textElement = document.getElementById("aqi-text");

    if (!container || !textElement) return;

    let color = "#6c757d";
    let levelKey = "updating";

    if (aqi <= 50) {
        color = "#00E400";
        levelKey = "aqi_good";
    } else if (aqi <= 100) {
        color = "#FFFF00";
        levelKey = "aqi_moderate";
    } else if (aqi <= 150) {
        color = "#FF7E00";
        levelKey = "aqi_poor";
    } else if (aqi <= 200) {
        color = "#FF0000";
        levelKey = "aqi_bad";
    } else if (aqi <= 300) {
        color = "#8F3F97";
        levelKey = "aqi_very_bad";
    } else {
        color = "#7E0023";
        levelKey = "aqi_hazardous";
    }

    container.style.backgroundColor = color;
    textElement.innerText = getI18nText(levelKey, "--");

    if (color === "#FFFF00" || color === "#00E400") {
        container.style.color = "#000000";
    } else {
        container.style.color = "#ffffff";
    }
}
