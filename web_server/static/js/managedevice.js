// ==========================================================
// File: managedevice.js
// Chức năng:
// - Xử lý thêm trạm đo mới
// - Xử lý đổi tên trạm đo
// - Xử lý xóa trạm đo
// - Cập nhật trạng thái online/offline của các trạm
// - Hiển thị vị trí các trạm trên bản đồ Leaflet
// - Hiển thị đường di chuyển/tracking của từng thiết bị
//
// File này giao tiếp với các API Flask trong app.py:
// - /api/add_device
// - /api/update_device_name
// - /api/delete_device
// - /api/get_statuses
// - /api/map_data
// - /api/device_track/<device_id>
// - /api/export_excel/<device_id>
// ==========================================================

//Hàm checkeEnter dùng để Bắt sự kiện người dùng nhấn Enter trong ô đổi tên thiết bị.
 //* - Nếu nhấn Enter, gọi hàm saveDeviceName(id) để lưu tên mới.
function checkEnter(event, id) {
    if (event.key === "Enter") {
        event.preventDefault();
        saveDeviceName(id);   
    }
}

// Hàm bắt sự kiện Enter cho form Thêm Mới
function checkAddEnter(event) {
    if (event.key === "Enter") {
        event.preventDefault();
        addNewDevice();
    }
}

// Hàm tự động xóa thông báo đỏ khi người dùng bắt đầu nhập lại
function clearError(inputId, errorId) {
    document.getElementById(inputId).classList.remove('is-invalid');
    document.getElementById(errorId).classList.add('d-none');
}

// Hàm lưu tên thiết bị mới cho hệ thống
function saveDeviceName(id) {
    const newNameInput = document.getElementById('newName-' + id);
    const errornewName = document.getElementById('errorName-' + id);
    
    const newName = newNameInput.value.trim();
    
    let isValid = true;
     // Kiểm tra người dùng đã nhập tên thiết bị hay chưa
    if (!newName) {
        newNameInput.classList.add('is-invalid');
        errornewName.innerText = "Vui lòng nhập tên thiết bị!";
        errornewName.classList.remove('d-none');
        isValid = false;
    }

    if (!isValid) {
        return;
    }

    fetch('/api/update_device_name', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: id, new_name: newName })
    })
    .then(response => response.json())
    .then(data => {
        if(data.success) {
            location.reload(); // Đổi thành công thì tải lại trang để thấy tên mới
        } else {
            newNameInput.classList.add('is-invalid');
            errornewName.innerText = "Lỗi hệ thống, không thể lưu";
            errornewName.classList.remove('d-none');
        }
    });
}

/*
 * Hàm addNewDevice()
 * Chức năng:
 * - Lấy mã thiết bị và tên thiết bị từ form thêm trạm mới.
 * - Kiểm tra người dùng đã nhập đủ ID và tên thiết bị hay chưa.
 * - Gửi dữ liệu lên API /api/add_device.
 * - Nếu thêm thành công, tải lại trang để hiển thị thẻ thiết bị mới.
 * - Nếu trùng mã thiết bị hoặc lỗi, hiển thị thông báo lỗi trên giao diện.
 */
function addNewDevice() {
     // Lấy các input trong form thêm thiết bị
    const idInput = document.getElementById('newDeviceId');
    const nameInput = document.getElementById('newDeviceName');

    // Lấy các vùng hiển thị lỗi tương ứng
    const errorId = document.getElementById('errorDeviceId');
    const errorName = document.getElementById('errorDeviceName');

        // Lấy giá trị người dùng nhập
    const idVal = idInput.value.trim();
    const nameVal = nameInput.value.trim();

    let isValid = true;

    // Kiểm tra ô ID
    if (!idVal) {
        idInput.classList.add('is-invalid'); // Đổi viền ô thành màu đỏ
        errorId.innerText = "Vui lòng nhập mã thiết bị!";
        errorId.classList.remove('d-none');  // Hiện dòng chữ đỏ
        isValid = false;
    }

    // Kiểm tra ô Tên
    if (!nameVal) {
        nameInput.classList.add('is-invalid'); 
        errorName.innerText = "Vui lòng nhập tên thiết bị!";
        errorName.classList.remove('d-none');  
        isValid = false;
    }

    // Nếu có lỗi thì dừng lại, không gửi lên server nữa
    if (!isValid) return;

    fetch('/api/add_device', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: idVal, name: nameVal })
    })
    .then(response => response.json())
    .then(data => {
        if(data.success) {
            location.reload();
        } else {
            // Nếu trùng ID, tận dụng luôn cái ô báo lỗi màu đỏ của ID để hiển thị
            idInput.classList.add('is-invalid');
            errorId.innerText = data.message; // Báo dòng "Mã ID này đã tồn tại..."
            errorId.classList.remove('d-none');
        }
    });
}

function confirmDeleteDevice(id) {
    fetch('/api/delete_device', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: id })
    })
    .then(response => response.json())
    .then(data => {
        if(data.success) {
            location.reload(); // Xóa thành công thì tải lại trang để mất cái thẻ đó đi
        } else {
            alert(data.message);
        }
    });
}

function updateDeviceStatuses() {
    fetch(`/api/get_statuses?t=${new Date().getTime()}`, { cache: "no-store" })
        .then(response => response.json())
        .then(data => {
            // In ra F12 (Console) để bạn dễ theo dõi nó có đang chạy ngầm hay không
            console.log("Đang kiểm tra trạng thái...", data); 

            for (const [id, status] of Object.entries(data)) {
                const badgeContainer = document.getElementById('status-badge-' + id);
                const warningText = document.getElementById('warning-text-' + id);

                if (badgeContainer && warningText) {
                    if (status === 'online') {
                        badgeContainer.innerHTML = '<span class="badge bg-success rounded-pill px-3 py-2">Online</span>';
                        warningText.classList.add('d-none');
                    } else {
                        badgeContainer.innerHTML = '<span class="badge bg-danger rounded-pill px-3 py-2">Offline</span>';
                        warningText.classList.remove('d-none');
                    }
                }
            }
        })
        .catch(error => console.error("Lỗi cập nhật trạng thái:", error));
}

// 1. Khởi tạo bản đồ, tâm mặc định đặt tại Đại học Bách Khoa Hà Nội
// Tọa độ HUST: Vĩ độ 21.0071, Kinh độ 105.8430. Độ zoom: 14
// ================= BẢN ĐỒ REALTIME + TRACKING =================

// Tâm mặc định: Đại học Bách Khoa Hà Nội
const map = L.map('stationMap').setView([21.0071, 105.8430], 14);

L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© OpenStreetMap contributors'
}).addTo(map);

// Lưu marker và đường đi của từng thiết bị
const stationMarkers = {};
const stationTracks = {};
let firstMapFit = true;

function getStatusBadge(status) {
    if (status === 'online') {
        return '<span class="badge bg-success mt-2">Đang hoạt động</span>';
    }
    return '<span class="badge bg-secondary mt-2">Mất kết nối</span>';
}

function getAQIText(aqi) {
    if (aqi === null || aqi === undefined) return '--';
    return Number(aqi).toFixed(1);
}

function updateStationPopup(marker, station) {
    const popupContent = `
        <div class="text-center">
            <h6 class="fw-bold mb-1 text-primary">${station.name}</h6>
            <small class="text-muted">Mã ID: ${station.id}</small><br>
            ${getStatusBadge(station.status)}<br>
            <div class="mt-2 small">
                <strong>VN_AQI:</strong> ${getAQIText(station.aqi)}<br>
                <strong>PM2.5:</strong> ${station.pm25 ?? '--'} µg/m³<br>
                <strong>Cập nhật:</strong> ${station.last_active ?? '--'}
            </div>
            <a href="/quan-ly/${station.id}" class="btn btn-sm btn-outline-primary mt-2" style="font-size: 0.8rem;">Xem số liệu</a>
            <a href="/api/export_excel/${station.id}" class="btn btn-sm btn-outline-success mt-2" style="font-size: 0.8rem;">Tải Excel</a>
        </div>
    `;

    marker.bindPopup(popupContent);
}

function loadDeviceTrack(deviceId) {
    return fetch(`/api/device_track/${deviceId}?t=${Date.now()}`, { cache: "no-store" })
        .then(res => res.json())
        .then(data => {
            if (!data.success || !data.points || data.points.length === 0) {
                return;
            }

            const latlngs = data.points
                .filter(p => p.lat !== null && p.lng !== null)
                .map(p => [p.lat, p.lng]);

            if (latlngs.length < 2) {
                return;
            }

            if (stationTracks[deviceId]) {
                stationTracks[deviceId].setLatLngs(latlngs);
            } else {
                stationTracks[deviceId] = L.polyline(latlngs, {
                    weight: 4,
                    opacity: 0.8
                }).addTo(map);
            }
        })
        .catch(err => console.error("Lỗi tải track thiết bị:", err));
}

function updateRealtimeMap() {
    fetch(`/api/map_data?t=${Date.now()}`, { cache: "no-store" })
        .then(response => response.json())
        .then(data => {
            const bounds = [];

            data.forEach(station => {
                if (station.lat === null || station.lng === null) return;

                const latlng = [station.lat, station.lng];
                bounds.push(latlng);

                if (stationMarkers[station.id]) {
                    stationMarkers[station.id].setLatLng(latlng);
                    updateStationPopup(stationMarkers[station.id], station);
                } else {
                    const marker = L.marker(latlng).addTo(map);
                    stationMarkers[station.id] = marker;
                    updateStationPopup(marker, station);
                }

                loadDeviceTrack(station.id);
            });

            if (firstMapFit && bounds.length > 0) {
                map.fitBounds(bounds, { padding: [40, 40] });
                firstMapFit = false;
            }
        })
        .catch(error => console.error("Lỗi khi cập nhật bản đồ realtime:", error));
}

updateRealtimeMap();
setInterval(updateRealtimeMap, 5000);