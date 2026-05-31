function showMsg(msg, color = 'red'){
    alert(msg);
}

//BƯỚC 1: GỬI YÊU CẦU OTP
function requestOTP() {
    const email = document.getElementById('email').value;
    if(!email) return showMsg("Vui lòng nhập email!");

    fetch('/api/request_password_reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
    })
    .then(res => res.json())
    .then(data => {
        if(data.success){
            showMsg(data.message, 'green');
            document.getElementById('step-1').classList.add('d-none');
            document.getElementById('step-2').classList.remove('d-none');
        } else{
            showMsg(data.message);
        }
    });
}

//BƯỚC 2: XÁC THỰC OTP
function verifyOTP() {
    const email = document.getElementById('email').value;
    const otp = document.getElementById('otp').value;

    if(otp.length < 6) return showMsg("Mã OTP phải có 6 chữ số!");

    document.getElementById('step-2').classList.add('d-none');
    document.getElementById('step-3').classList.remove('d-none');
}

//BƯỚC 3: ĐỔI MẬT KHẨU
function resetPassword() {
    const email = document.getElementById('email').value;
    const otp = document.getElementById('otp').value;
    const newPass = document.getElementById('newPassword').value;
    const confirmPass = document.getElementById('confirmPassword').value;

    if(newPass.length < 6) return showMsg("Mật khẩu mới phải có ít nhất 6 ký tự!");
    if(newPass !== confirmPass) return showMsg("Mật khẩu xác nhận không khớp!");

    fetch('/api/reset_password', {
        method:'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
            email: email,
            otp_code: otp,
            new_password: newPass
        })
    })
    .then(res => res.json())
    .then(data => {
        if(data.success) {
            alert("Mật khẩu của bạn đã được cập nhật");
            window.location.href = '/login';
        } else {
            alert(data.message);
            if(data.message.includes("hết hạn") || data.message.includes("sai")) {
                document.getElementById('step-3').classList.add('d-none');
                document.getElementById('step-1').classList.remove('d-none');
            }
        }
    })

    .catch(err => {
        console.error(err);
        alert("Lỗi kết nối đến máy chủ!");
    });
}