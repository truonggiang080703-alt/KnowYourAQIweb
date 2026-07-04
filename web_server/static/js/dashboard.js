// ==========================================================
// File: dashboard.js
// Chức năng:
// - Lấy mã thiết bị hiện tại từ URL
// - Khởi tạo các biểu đồ môi trường bằng Chart.js
// - Gọi API server để lấy dữ liệu cảm biến theo thời gian thực
// - Cập nhật thẻ thông số hiện tại: VN_AQI, PM2.5, PM10, nhiệt độ, độ ẩm, CO2, CO, NO2, SO2
// - Ẩn/hiện các thẻ và biểu đồ tùy theo thiết bị có gửi dữ liệu hay không
// - Gọi API dự báo để hiển thị tóm tắt dự báo 3 giờ tiếp theo
//
// File này thường được dùng trong trang quan_ly.html.
// Các API Flask liên quan:
// - /api/data/<device_id>
// - /api/predict-aqi?device_id=<device_id>
// - /api/weather-forecast
// ==========================================================


// 1. TỰ ĐỘNG LẤY ID TRẠM TỪ ĐƯỜNG LINK (URL)
const pathArray = window.location.pathname.split('/');
const currentDeviceId = pathArray[pathArray.length - 1]; 

// Khai báo các biến lưu trữ biểu đồ để cập nhật sau này
let pm25Chart, pm10Chart, co2Chart, tempHumChart, coChart, no2Chart, so2Chart;

// Hàm phụ trợ: Kiểm tra xem thiết bị có gửi dữ liệu chất này lên không
function hasData(array) {
    return array && array.some(val => val !== null && val !== undefined);
}

/*
 * Hàm hasData(array)
 * Chức năng:
 * - Kiểm tra một mảng dữ liệu có tồn tại và có ít nhất một giá trị hợp lệ hay không.
 * - Dùng để quyết định có hiển thị thẻ thông số/biểu đồ tương ứng hay không.
 *
 * Input:
 * - array: mảng dữ liệu do server trả về, ví dụ data.pm25, data.pm10, data.temp.
 *
 * Output:
 * - true: có dữ liệu hợp lệ.
 * - false: không có dữ liệu hoặc toàn null/undefined.
 */


// 2. HÀM PHỤ TRỢ: TẠO CẤU HÌNH BIỂU ĐỒ
function createChartConfig(label, borderColor, yAxisTitle) {
    return {
        type: 'line',
        data: {
            labels: [], 
            datasets: [{
                label: label,
                data: [], 
                borderColor: borderColor,
                backgroundColor: borderColor + '33', 
                borderWidth: 2,
                tension: 0.4, 
                pointRadius: 0, 
                pointHoverRadius: 5
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: { duration: 0 },
            scales: {
                x: { grid: { display: false } },
                y: { title: { display: true, text: yAxisTitle }, beginAtZero: true }
            },
            plugins: { legend: { display: false } }
        }
    };
}

/*
 * Hàm createChartConfig(label, borderColor, yAxisTitle)
 * Chức năng:
 * - Tạo cấu hình chung cho biểu đồ đường Chart.js.
 * - Giúp các biểu đồ PM2.5, PM10, CO2, nhiệt độ, CO, NO2, SO2 dùng chung một mẫu cấu hình.
 *
 * Input:
 * - label: tên đại lượng hiển thị trên biểu đồ.
 * - borderColor: màu đường biểu đồ.
 * - yAxisTitle: tên trục Y, ví dụ µg/m³, ppm, °C.
 *
 * Output:
 * - Object cấu hình Chart.js.
 */

// 3. HÀM KHỞI TẠO CÁC KHUNG BIỂU ĐỒ (Chạy 1 lần duy nhất)
/*
 * Hàm initCharts()
 * Chức năng:
 * - Tìm các thẻ canvas trên giao diện.
 * - Nếu canvas tồn tại, khởi tạo biểu đồ tương ứng bằng Chart.js.
 * - Hàm này chỉ cần chạy một lần khi trang được tải.
 */


// Khởi tạo từng biểu đồ nếu canvas tương ứng có tồn tại trên HTML
function initCharts() {
    // Các chất cơ bản
    const ctxPm25 = document.getElementById('pm25Chart');
    const ctxPm10 = document.getElementById('pm10Chart');
    const ctxCo2 = document.getElementById('co2Chart');
    const ctxTempHum = document.getElementById('tempHumChart');
    
    // Các chất mở rộng
    const ctxCo = document.getElementById('coChart');
    const ctxNo2 = document.getElementById('no2Chart');
    const ctxSo2 = document.getElementById('so2Chart');

    // Khởi tạo từng biểu đồ nếu canvas tương ứng có tồn tại trên HTML

    if (ctxPm25) pm25Chart = new Chart(ctxPm25.getContext('2d'), createChartConfig('PM2.5', '#dc3545', 'µg/m³'));
    if (ctxPm10) pm10Chart = new Chart(ctxPm10.getContext('2d'), createChartConfig('PM10', '#fd7e14', 'µg/m³'));
    if (ctxCo2) co2Chart = new Chart(ctxCo2.getContext('2d'), createChartConfig('CO2', '#198754', 'ppm'));
    if (ctxTempHum) tempHumChart = new Chart(ctxTempHum.getContext('2d'), createChartConfig('Nhiệt độ', '#0dcaf0', '°C'));
    
    if (ctxCo) coChart = new Chart(ctxCo.getContext('2d'), createChartConfig('CO', '#6c757d', 'µg/m³'));
    if (ctxNo2) no2Chart = new Chart(ctxNo2.getContext('2d'), createChartConfig('NO2', '#d63384', 'ppm'));
    if (ctxSo2) so2Chart = new Chart(ctxSo2.getContext('2d'), createChartConfig('SO2', '#ffc107', 'ppm'));
}

// 4. HÀM KÉO DỮ LIỆU TỪ SERVER VÀ CẬP NHẬT

/*
 * Hàm fetchData()
 * Chức năng:
 * - Gọi API /api/data/<device_id> để lấy dữ liệu cảm biến mới nhất.
 * - Cập nhật giá trị hiện tại trên các card thông số.
 * - Cập nhật dữ liệu lên các biểu đồ Chart.js.
 * - Ẩn các card/biểu đồ nếu thiết bị không gửi thông số đó.
 *
 * Ghi chú:
 * - Tham số ?t=timestamp được thêm vào URL để tránh trình duyệt dùng cache cũ.
 * - Hàm này được gọi lặp lại theo chu kỳ để dashboard cập nhật gần thời gian thực.
 */

function fetchData() {
    fetch(`/api/data/${currentDeviceId}?t=${new Date().getTime()}`, { cache: "no-store" })
        .then(response => response.json())
        .then(data => {
            if (data.labels && data.labels.length > 0) {
                
                // --- XỬ LÝ AQI TỔNG ---
                if (hasData(data.aqi)) {
                    const validAqi = data.aqi.filter(v => v !== null);
                    const latestAqi = validAqi[validAqi.length - 1];
                    if (document.getElementById('current-aqi')) document.getElementById('current-aqi').innerText = latestAqi;
                    if (typeof updateAQIColor === "function") updateAQIColor(latestAqi);
                }

                // --- 1. XỬ LÝ NHIỆT ĐỘ ---
                if (hasData(data.temp)) {
                    document.getElementById('card-temp')?.classList.remove('d-none');
                    document.getElementById('chart-container-temp')?.classList.remove('d-none'); 
                    
                    const validTemps = data.temp.filter(v => v !== null);
                    if (document.getElementById('current-temp')) document.getElementById('current-temp').innerText = validTemps[validTemps.length - 1] + '°C';
                    
                    if (tempHumChart) {
                        tempHumChart.data.labels = data.labels;
                        tempHumChart.data.datasets[0].data = data.temp;
                        tempHumChart.update();
                    }
                } else {
                    document.getElementById('card-temp')?.classList.add('d-none');
                    document.getElementById('chart-container-temp')?.classList.add('d-none');
                }

                // --- 2. XỬ LÝ ĐỘ ẨM ---
                if (hasData(data.hum)) {
                    document.getElementById('card-hum')?.classList.remove('d-none');
                    const validHums = data.hum.filter(v => v !== null);
                    if (document.getElementById('current-hum')) document.getElementById('current-hum').innerText = validHums[validHums.length - 1] + '%';
                } else {
                    document.getElementById('card-hum')?.classList.add('d-none');
                }

                // --- 3. XỬ LÝ PM2.5 ---
                if (hasData(data.pm25)) {
                    document.getElementById('card-pm25')?.classList.remove('d-none');
                    document.getElementById('chart-container-pm25')?.classList.remove('d-none');
                    
                    const validPm25 = data.pm25.filter(v => v !== null);
                    if (document.getElementById('current-pm25')) document.getElementById('current-pm25').innerText = validPm25[validPm25.length - 1];
                    
                    if (pm25Chart) {
                        pm25Chart.data.labels = data.labels;
                        pm25Chart.data.datasets[0].data = data.pm25;
                        pm25Chart.update();
                    }
                } else {
                    document.getElementById('card-pm25')?.classList.add('d-none');
                    document.getElementById('chart-container-pm25')?.classList.add('d-none');
                }

                // --- 4. XỬ LÝ PM10 ---
                if (hasData(data.pm10)) {
                    document.getElementById('card-pm10')?.classList.remove('d-none');
                    document.getElementById('chart-container-pm10')?.classList.remove('d-none');
                    
                    const validPm10 = data.pm10.filter(v => v !== null);
                    if (document.getElementById('current-pm10')) document.getElementById('current-pm10').innerText = validPm10[validPm10.length - 1];
                    
                    if (pm10Chart) {
                        pm10Chart.data.labels = data.labels;
                        pm10Chart.data.datasets[0].data = data.pm10;
                        pm10Chart.update();
                    }
                } else {
                    document.getElementById('card-pm10')?.classList.add('d-none');
                    document.getElementById('chart-container-pm10')?.classList.add('d-none');
                }

                // --- 5. XỬ LÝ CO2 ---
                if (hasData(data.co2)) {
                    document.getElementById('card-co2')?.classList.remove('d-none');
                    document.getElementById('chart-container-co2')?.classList.remove('d-none');
                    
                    const validCo2 = data.co2.filter(v => v !== null);
                    if (document.getElementById('current-co2')) document.getElementById('current-co2').innerText = validCo2[validCo2.length - 1];
                    
                    if (co2Chart) {
                        co2Chart.data.labels = data.labels;
                        co2Chart.data.datasets[0].data = data.co2;
                        co2Chart.update();
                    }
                } else {
                    document.getElementById('card-co2')?.classList.add('d-none');
                    document.getElementById('chart-container-co2')?.classList.add('d-none');
                }

                // --- 6. XỬ LÝ KHÍ CO ---
                if (hasData(data.co)) {
                    document.getElementById('card-co')?.classList.remove('d-none');
                    document.getElementById('chart-container-co')?.classList.remove('d-none');
                    
                    const validCo = data.co.filter(v => v !== null);
                    if (document.getElementById('current-co')) document.getElementById('current-co').innerText = validCo[validCo.length - 1];
                    
                    if (coChart) {
                        coChart.data.labels = data.labels;
                        coChart.data.datasets[0].data = data.co;
                        coChart.update();
                    }
                } else {
                    document.getElementById('card-co')?.classList.add('d-none');
                    document.getElementById('chart-container-co')?.classList.add('d-none');
                }

                // --- 7. XỬ LÝ KHÍ NO2 ---
                if (hasData(data.no2)) {
                    document.getElementById('card-no2')?.classList.remove('d-none');
                    document.getElementById('chart-container-no2')?.classList.remove('d-none');
                    
                    const validNo2 = data.no2.filter(v => v !== null);
                    if (document.getElementById('current-no2')) document.getElementById('current-no2').innerText = validNo2[validNo2.length - 1];
                    
                    if (no2Chart) {
                        no2Chart.data.labels = data.labels;
                        no2Chart.data.datasets[0].data = data.no2;
                        no2Chart.update();
                    }
                } else {
                    document.getElementById('card-no2')?.classList.add('d-none');
                    document.getElementById('chart-container-no2')?.classList.add('d-none');
                }

                // --- 8. XỬ LÝ KHÍ SO2 ---
                if (hasData(data.so2)) {
                    document.getElementById('card-so2')?.classList.remove('d-none');
                    document.getElementById('chart-container-so2')?.classList.remove('d-none');
                    
                    const validSo2 = data.so2.filter(v => v !== null);
                    if (document.getElementById('current-so2')) document.getElementById('current-so2').innerText = validSo2[validSo2.length - 1];
                    
                    if (so2Chart) {
                        so2Chart.data.labels = data.labels;
                        so2Chart.data.datasets[0].data = data.so2;
                        so2Chart.update();
                    }
                } else {
                    document.getElementById('card-so2')?.classList.add('d-none');
                    document.getElementById('chart-container-so2')?.classList.add('d-none');
                }

            } else {
                console.log("Trạm chưa có dữ liệu đo lường nào!");
            }
        })
        .catch(error => console.error("Lỗi khi kéo dữ liệu biểu đồ:", error));
}

function loadForecastSummary() {
    fetch(`/api/predict-aqi?device_id=${currentDeviceId}&t=${Date.now()}`, { cache: "no-store" })
        .then(res => res.json())
        .then(data => {
            console.log("Forecast API response:", data);

            if (data.status === 'success') {
                const h1 = data.predictions.hour_1;
                const h2 = data.predictions.hour_2;
                const h3 = data.predictions.hour_3;

                updateForecastBox(1, h1);
                updateForecastBox(2, h2);
                updateForecastBox(3, h3);
            } else {
                console.error("Lỗi API dự báo:", data.message);
                showForecastError(data.message || "Không dự báo được");
            }
        })
        .catch(error => {
            console.error("Lỗi khi gọi API dự báo:", error);
            showForecastError("Lỗi kết nối API");
        });
}

function getI18nText(key, fallback = "") {
    const lang = localStorage.getItem("site_language") || "vi";

    if (
        typeof i18n_dict !== "undefined" &&
        i18n_dict[lang] &&
        i18n_dict[lang][key]
    ) {
        return i18n_dict[lang][key];
    }

    return fallback;
}

function translateAqiLevel(level) {
    const levelKeyMap = {
        "Tốt": "aqi_good",
        "Trung bình": "aqi_moderate",
        "Kém": "aqi_poor",
        "Xấu": "aqi_bad",
        "Rất xấu": "aqi_very_bad",
        "Nguy hại": "aqi_hazardous"
    };

    const key = levelKeyMap[level];

    return key ? getI18nText(key, level) : level;
}

function updateForecastBox(hourIndex, forecastData) {
    const aqiElement = document.getElementById(`forecast-aqi-${hourIndex}`);
    const pm25Element = document.getElementById(`forecast-pm25-${hourIndex}`);
    const levelElement = document.getElementById(`forecast-level-${hourIndex}`);

    if (!forecastData) return;

    if (aqiElement) {
        aqiElement.innerText = Math.round(forecastData.aqi);
        aqiElement.style.color = forecastData.color || "#000000";
    }

    if (pm25Element) {
        pm25Element.innerText = forecastData.pm25;
    }

    if (levelElement) {
        levelElement.innerText = forecastData.level
            ? translateAqiLevel(forecastData.level)
            : "--";
        levelElement.style.backgroundColor = forecastData.color || "#6c757d";

        // Nếu màu nền là vàng thì chữ nên để màu đen cho dễ đọc
        if (forecastData.color === "#FFFF00") {
            levelElement.style.color = "#000000";
        } else {
            levelElement.style.color = "#ffffff";
        }
    }
}

function showForecastError(message) {
    for (let i = 1; i <= 3; i++) {
        const aqiElement = document.getElementById(`forecast-aqi-${i}`);
        const pm25Element = document.getElementById(`forecast-pm25-${i}`);
        const levelElement = document.getElementById(`forecast-level-${i}`);

        if (aqiElement) aqiElement.innerText = "--";
        if (pm25Element) pm25Element.innerText = "--";
        if (levelElement) {
            levelElement.innerText = getI18nText(
                "forecast_insufficient_data",
                "Chưa đủ dữ liệu"
            );
            levelElement.style.backgroundColor = "#6c757d";
            levelElement.style.color = "#ffffff";
        }
    }
}
document.addEventListener("DOMContentLoaded", function () {
    loadForecastSummary();                 // Gọi dự báo ngay khi mở trang
    setInterval(loadForecastSummary, 300000); // Gọi lại mỗi 300000 ms = 5 phút
});


// 5. KÍCH HOẠT HỆ THỐNG
initCharts();
fetchData(); // Lấy dữ liệu cảm biến ngay khi mở trang
setInterval(fetchData, 2000); // Cập nhật dữ liệu cảm biến mỗi 2 giây để dashboard gần thời gian thực