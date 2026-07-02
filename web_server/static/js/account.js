// ==========================================================
// File: account.js
// Chức năng:
// - Xử lý đăng nhập tài khoản người dùng
// - Xử lý đăng ký tài khoản mới
// - Xử lý đổi mật khẩu cho người dùng đã đăng nhập
// - Bắt sự kiện nhấn phím Enter trong form đăng nhập/đăng ký
//
// File này giao tiếp với các API Flask trong app.py:
// - /api/login
// - /api/register
// - /api/change_password
// ==========================================================


function checkLoginEnter(event) {
    if (event.key === "Enter") loginUser();
}

/*
 * Chức năng:
 * - Bắt sự kiện người dùng nhấn phím Enter trong form đăng nhập.
 * - Nếu người dùng nhấn Enter, gọi hàm loginUser() để gửi thông tin đăng nhập.
 */
//============================================================

function loginUser() {
    // Lấy dữ liệu từ các ô nhập trên giao diện
    const user = document.getElementById('loginUsername').value.trim();
    const pass = document.getElementById('loginPassword').value.trim();
    const errorDiv = document.getElementById('loginError');
    // Kiểm tra nếu người dùng chưa nhập đủ thông tin
    if (!user || !pass) {
        errorDiv.innerText = "Vui lòng nhập tên đăng nhập và mật khẩu!";
        errorDiv.classList.remove('d-none');
        return;
    }
    // Gửi username và password lên server Flask để kiểm tra
    fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: user, password: pass })
    })
    .then(res => res.json())
    .then(data => {
        if(data.success) {
            window.location.href = '/quan-ly'; // Thành công thì đẩy vào trang quản lý
        } else {
            errorDiv.innerText = data.message;
            errorDiv.classList.remove('d-none'); // Thất bại thì hiển thị lỗi server trả về
        }
    });
}

/*
 * Hàm loginUser():
 * - Lấy tên đăng nhập và mật khẩu từ giao diện login.html.
 * - Kiểm tra người dùng đã nhập đủ thông tin hay chưa.
 * - Gửi dữ liệu đăng nhập đến API /api/login bằng phương thức POST.
 * - Nếu đăng nhập thành công, chuyển người dùng sang trang quản lý thiết bị.
 * - Nếu đăng nhập thất bại, hiển thị thông báo lỗi trên giao diện.
 */
//=====================================================================

function checkRegEnter(event) {
    if (event.key === "Enter") registerUser();
}
/*
 * Hàm checkRegEnter(event):
 * - Bắt sự kiện người dùng nhấn phím Enter trong form đăng ký.
 * - Nếu người dùng nhấn Enter, gọi hàm registerUser().
 */
//================================================================

function registerUser() {
    const email = document.getElementById('regEmail').value.trim();
    const user = document.getElementById('regUsername').value.trim();
    const pass = document.getElementById('regPassword').value.trim();
    const confirm = document.getElementById('regConfirm').value.trim();
    const errorDiv = document.getElementById('registerError');

    if (!email || !user || !pass || !confirm) {
        errorDiv.innerText = "Vui lòng điền đầy đủ thông tin!";
        errorDiv.classList.remove('d-none');
        return;
    }

    if (pass !== confirm) {
        errorDiv.innerText = "Mật khẩu xác nhận không khớp!";
        errorDiv.classList.remove('d-none');
        return;
    }

    fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email, username: user, password: pass })
    })
    .then(res => res.json())
    .then(data => {
        if(data.success) {
            alert("Đăng ký thành công! Hãy đăng nhập nhé.");
            window.location.href = '/login'; // Tự động chuyển sang trang đăng nhập
        } else {
            errorDiv.innerText = data.message;
            errorDiv.classList.remove('d-none');
        }
    });
}

/*
 * Hàm registerUser():
 * - Lấy email, username, password và xác nhận mật khẩu từ register.html.
 * - Kiểm tra dữ liệu nhập có bị thiếu hay không.
 * - Kiểm tra mật khẩu và xác nhận mật khẩu có trùng nhau hay không.
 * - Gửi dữ liệu đăng ký đến API /api/register.
 * - Nếu đăng ký thành công, chuyển người dùng sang trang đăng nhập.
 * - Nếu đăng ký lỗi, hiển thị thông báo lỗi.
 */
//=====================================================================
function changePassword() {
    const oldPass = document.getElementById('oldPassword').value;
    const newPass = document.getElementById('newPassword').value;
    const confirmPass = document.getElementById('confirmPassword').value;
    const errorDiv = document.getElementById('changePassError');
    const successDiv = document.getElementById('changePassSuccess');

    // Ẩn các thông báo cũ đi trước khi kiểm tra
    errorDiv.classList.add('d-none');
    successDiv.classList.add('d-none');

    // 1. Kiểm tra xem có nhập thiếu ô nào không
    if (!oldPass || !newPass || !confirmPass) {
        errorDiv.innerText = "Vui lòng điền đầy đủ các ô mật khẩu!";
        errorDiv.classList.remove('d-none');
        return;
    }

    // 2. Kiểm tra mật khẩu mới và xác nhận có khớp nhau không
    if (newPass !== confirmPass) {
        errorDiv.innerText = "Mật khẩu xác nhận không khớp với mật khẩu mới!";
        errorDiv.classList.remove('d-none');
        return;
    }

    // 3. Gửi lên API Python
    fetch('/api/change_password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ old_password: oldPass, new_password: newPass })
    })
    .then(res => res.json())
    .then(data => {
        if(data.success) {
            // Hiện màu xanh báo thành công
            successDiv.innerText = data.message;
            successDiv.classList.remove('d-none');
            
            // Xóa trắng các ô nhập liệu
            document.getElementById('oldPassword').value = '';
            document.getElementById('newPassword').value = '';
            document.getElementById('confirmPassword').value = '';
        } else {
            // Báo lỗi sai mật khẩu cũ màu đỏ
            errorDiv.innerText = data.message;
            errorDiv.classList.remove('d-none');
        }
    })
    .catch(error => {
        errorDiv.innerText = "Có lỗi xảy ra, vui lòng thử lại!";
        errorDiv.classList.remove('d-none');
    });
}

/*
 * Hàm changePassword():
 * - Lấy mật khẩu hiện tại, mật khẩu mới và xác nhận mật khẩu mới từ tai_khoan.html.
 * - Kiểm tra người dùng đã nhập đầy đủ thông tin chưa.
 * - Kiểm tra mật khẩu mới và xác nhận mật khẩu mới có khớp nhau không.
 * - Gửi yêu cầu đổi mật khẩu đến API /api/change_password.
 * - Nếu đổi thành công, hiển thị thông báo màu xanh và xóa trắng các ô nhập.
 * - Nếu lỗi, hiển thị thông báo màu đỏ.
 */