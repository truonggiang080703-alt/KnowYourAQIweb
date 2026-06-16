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

function saveDeviceName(id) {
    const newNameInput = document.getElementById('newName-' + id);
    const errornewName = document.getElementById('errorName-' + id);
    
    const newName = newNameInput.value.trim();
    
    let isValid = true;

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

// Hàm gửi dữ liệu (Đã nâng cấp không dùng alert)
function addNewDevice() {
    const idInput = document.getElementById('newDeviceId');
    const nameInput = document.getElementById('newDeviceName');
    const errorId = document.getElementById('errorDeviceId');
    const errorName = document.getElementById('errorDeviceName');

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
const map = L.map('stationMap').setView([21.0071, 105.8430], 14);

// 2. Nạp giao diện đường phố từ OpenStreetMap
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
}).addTo(map);

let trackingLine; // Biến toàn cục lưu đường thẳng

function updateTrackingRoute(deviceId) {
    fetch(`/api/tracking/${deviceId}`)
    .then(response => response.json())
    .then(data => {
        const route = data.route; // Mảng tọa độ [[lat1, lng1], [lat2, lng2], ...]
        
        // Nếu đã có đường vẽ cũ thì xóa đi vẽ lại đường mới
        if (trackingLine) {
            map.removeLayer(trackingLine);
        }
        
        // Vẽ đường màu xanh dương (blue), độ dày 4px
        trackingLine = L.polyline(route, {color: 'blue', weight: 4}).addTo(map);
        
        // Tùy chọn: Tự động zoom bản đồ bao quát toàn bộ đường đi
        // map.fitBounds(trackingLine.getBounds()); 
    });
}

// 3. Gọi API để lấy tọa độ các trạm và cắm cờ lên bản đồ
fetch('/api/map_data')
    .then(response => response.json())
    .then(data => {
        data.forEach(station => {
            // Cắm 1 cái cờ (marker) tại tọa độ của trạm
            const marker = L.marker([station.lat, station.lng]).addTo(map);
            
            // Nội dung hiện ra khi click vào cái cờ
            const popupContent = `
                <div class="text-center">
                    <h6 class="fw-bold mb-1 text-primary">${station.name}</h6>
                    <small class="text-muted">Mã ID: ${station.id}</small><br>
                    <span class="badge ${station.status === 'online' ? 'bg-success' : 'bg-secondary'} mt-2">
                        ${station.status === 'online' ? 'Đang hoạt động' : 'Mất kết nối'}
                    </span><br>
                    <a href="/quan-ly/${station.id}" class="btn btn-sm btn-outline-primary mt-2" style="font-size: 0.8rem;">Xem số liệu</a>
                </div>
            `;
            marker.bindPopup(popupContent);
        });
    })
    .catch(error => console.error("Lỗi khi tải bản đồ:", error));

updateDeviceStatuses(); // Gọi ngay khi trang tải xong để có trạng thái chính xác ngay từ đầu
setInterval(updateDeviceStatuses, 5000);