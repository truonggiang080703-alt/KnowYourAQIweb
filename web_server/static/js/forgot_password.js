// ==========================================================
// File: forgot_password.js
// Chức năng:
// - Xử lý quy trình khôi phục mật khẩu bằng OTP qua email
// - Bước 1: Người dùng nhập email và yêu cầu gửi mã OTP
// - Bước 2: Người dùng nhập mã OTP để chuyển sang bước đặt mật khẩu mới
// - Bước 3: Người dùng nhập mật khẩu mới và gửi yêu cầu đổi mật khẩu
//
// File này giao tiếp với các API Flask trong app.py:
// - /api/request_password_reset
// - /api/reset_password
// ==========================================================

function showMsg(msg, color = 'red'){
    alert(msg);
}
// Chức năng hàm show Msg: Hiển thị thông báo người dùng.


//BƯỚC 1: GỬI YÊU CẦU OTP
/*
 * Hàm requestOTP()
 * Chức năng:
 * - Lấy email người dùng nhập ở giao diện forgot_password.html.
 * - Kiểm tra người dùng đã nhập email hay chưa.
 * - Gửi email lên API /api/request_password_reset.
 * - Nếu email tồn tại, server sẽ tạo mã OTP và gửi về email người dùng.
 * - Nếu gửi OTP thành công, giao diện chuyển từ bước 1 sang bước 2.
 */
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
/*
 * Hàm verifyOTP()
 * Chức năng:
 * - Lấy mã OTP người dùng nhập.
 * - Kiểm tra mã OTP có đủ 6 chữ số hay chưa.
 * - Nếu đủ định dạng, chuyển giao diện sang bước đặt mật khẩu mới.
 *
 * Lưu ý:
 * - Hàm này chỉ kiểm tra định dạng OTP ở phía frontend.
 * - Việc kiểm tra OTP đúng/sai và còn hạn/hết hạn được thực hiện ở server
 *   trong API /api/reset_password.
 */
function verifyOTP() {
    const email = document.getElementById('email').value;
    const otp = document.getElementById('otp').value;

    if(otp.length < 6) return showMsg("Mã OTP phải có 6 chữ số!");

    document.getElementById('step-2').classList.add('d-none');
    document.getElementById('step-3').classList.remove('d-none');
}

//BƯỚC 3: ĐỔI MẬT KHẨU
/*
 * Hàm resetPassword()
 * Chức năng:
 * - Lấy email, OTP, mật khẩu mới và xác nhận mật khẩu từ giao diện.
 * - Kiểm tra mật khẩu mới có đủ độ dài tối thiểu hay không.
 * - Kiểm tra mật khẩu xác nhận có khớp mật khẩu mới hay không.
 * - Gửi dữ liệu đến API /api/reset_password.
 * - Server sẽ kiểm tra OTP đúng/sai, hết hạn/chưa hết hạn và cập nhật mật khẩu mới.
 * - Nếu đổi mật khẩu thành công, chuyển người dùng về trang đăng nhập.
 */
function resetPassword() {
    const email = document.getElementById('email').value;
    const otp = document.getElementById('otp').value;
    const newPass = document.getElementById('newPassword').value;
    const confirmPass = document.getElementById('confirmPassword').value;


    // Kiểm tra độ dài mật khẩu mới
    if(newPass.length < 6) return showMsg("Mật khẩu mới phải có ít nhất 6 ký tự!");
    // Kiểm tra mật khẩu xác nhận có trùng với mật khẩu mới không
    if(newPass !== confirmPass) return showMsg("Mật khẩu xác nhận không khớp!");


    // Gửi email, OTP và mật khẩu mới lên server để xác thực và cập nhật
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
            // Nếu đổi mật khẩu thành công, chuyển về trang đăng nhập
            alert("Mật khẩu của bạn đã được cập nhật");
            window.location.href = '/login';
        } else {
            alert(data.message);
             /*
             * Nếu OTP sai hoặc hết hạn, đưa người dùng quay lại bước 1
             * để yêu cầu gửi mã OTP mới.
             */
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