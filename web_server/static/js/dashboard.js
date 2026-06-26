// 1. TỰ ĐỘNG LẤY ID TRẠM TỪ ĐƯỜNG LINK (URL)
const pathArray = window.location.pathname.split('/');
const currentDeviceId = pathArray[pathArray.length - 1]; 

// Khai báo các biến lưu trữ biểu đồ để cập nhật sau này
let pm25Chart, pm10Chart, co2Chart, tempHumChart, coChart, no2Chart, so2Chart;

// Hàm phụ trợ: Kiểm tra xem thiết bị có gửi dữ liệu chất này lên không
function hasData(array) {
    return array && array.some(val => val !== null && val !== undefined);
}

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

// 3. HÀM KHỞI TẠO CÁC KHUNG BIỂU ĐỒ (Chạy 1 lần duy nhất)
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

    if (ctxPm25) pm25Chart = new Chart(ctxPm25.getContext('2d'), createChartConfig('PM2.5', '#dc3545', 'µg/m³'));
    if (ctxPm10) pm10Chart = new Chart(ctxPm10.getContext('2d'), createChartConfig('PM10', '#fd7e14', 'µg/m³'));
    if (ctxCo2) co2Chart = new Chart(ctxCo2.getContext('2d'), createChartConfig('CO2', '#198754', 'ppm'));
    if (ctxTempHum) tempHumChart = new Chart(ctxTempHum.getContext('2d'), createChartConfig('Nhiệt độ', '#0dcaf0', '°C'));
    
    if (ctxCo) coChart = new Chart(ctxCo.getContext('2d'), createChartConfig('CO', '#6c757d', 'µg/m³'));
    if (ctxNo2) no2Chart = new Chart(ctxNo2.getContext('2d'), createChartConfig('NO2', '#d63384', 'ppm'));
    if (ctxSo2) so2Chart = new Chart(ctxSo2.getContext('2d'), createChartConfig('SO2', '#ffc107', 'ppm'));
}

// 4. HÀM KÉO DỮ LIỆU TỪ SERVER VÀ CẬP NHẬT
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
            console.log("Forecast summary:", data);

            if (data.status === 'success') {
                document.getElementById('forecast-aqi-1').innerText = data.predictions.hour_1.aqi;
                document.getElementById('forecast-aqi-2').innerText = data.predictions.hour_2.aqi;
                document.getElementById('forecast-aqi-3').innerText = data.predictions.hour_3.aqi;

                // Đổi nhãn để không hiểu nhầm là 3 giờ thật
                document.getElementById('time-h1').innerText = 'Lần đo tới';
                document.getElementById('time-h2').innerText = '+2 lần đo';
                document.getElementById('time-h3').innerText = '+3 lần đo';
            } else {
                document.getElementById('forecast-aqi-1').innerText = '--';
                document.getElementById('forecast-aqi-2').innerText = '--';
                document.getElementById('forecast-aqi-3').innerText = '--';
                console.warn("Không dự báo được:", data.message);
            }
        })
        .catch(err => console.error("Lỗi gọi API dự báo:", err));

    fetch(`/api/weather-forecast?t=${Date.now()}`, { cache: "no-store" })
        .then(res => res.json())
        .then(data => {
            if (data.status === 'success') {
                let temp = data.temperature;
                document.getElementById('forecast-temp-1').innerText = temp;
                document.getElementById('forecast-temp-2').innerText = temp;
                document.getElementById('forecast-temp-3').innerText = temp;
            }
        })
        .catch(err => console.error("Lỗi gọi API thời tiết:", err));
}
document.addEventListener("DOMContentLoaded", loadForecastSummary);

// 5. KÍCH HOẠT HỆ THỐNG
initCharts();
fetchData();
setInterval(fetchData, 2000);