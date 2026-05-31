function checkLoginEnter(event) {
    if (event.key === "Enter") loginUser();
}

function loginUser() {
    const user = document.getElementById('loginUsername').value.trim();
    const pass = document.getElementById('loginPassword').value.trim();
    const errorDiv = document.getElementById('loginError');

    if (!user || !pass) {
        errorDiv.innerText = "Vui lòng nhập tên đăng nhập và mật khẩu!";
        errorDiv.classList.remove('d-none');
        return;
    }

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
            errorDiv.classList.remove('d-none');
        }
    });
}

function checkRegEnter(event) {
    if (event.key === "Enter") registerUser();
}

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