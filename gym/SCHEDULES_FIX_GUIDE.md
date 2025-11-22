# 🔧 LỊCH TẬP - HƯỚNG DẪN KHẮC PHỤC LỖI DROPDOWN MEMBERS

## 📋 TÓM TẮT VẤN ĐỀ

**Vấn đề:** Dropdown "Chọn hội viên" trong trang lịch tập admin không có dữ liệu, hiển thị "Chọn hội viên" mà không có danh sách thành viên để chọn.

**Nguyên nhân:** Token xác thực trong localStorage bị hết hạn hoặc không hợp lệ, khiến API call đến `/api/members` bị từ chối với lỗi 401.

**Kết quả kiểm tra:**
- ✅ Database có 9 hội viên hoạt động
- ✅ API `/api/members` hoạt động bình thường với token hợp lệ
- ❌ Token hiện tại trong localStorage bị hết hạn/không hợp lệ

## 🔍 CÁC FILE ĐÃ KIỂM TRA VÀ SỬA ĐỔI

### 1. `schedules-simple.js` - Đã cải thiện:
- ✅ Thêm kiểm tra lỗi chi tiết khi gọi API members
- ✅ Thêm xử lý token hết hạn với thông báo rõ ràng
- ✅ Cải thiện hiển thị lỗi và cung cấp tùy chọn làm mới
- ✅ Thêm kiểm tra phone null để tránh lỗi hiển thị

### 2. Các file hỗ trợ mới tạo:
- **`quick-login.html`** - Trang login nhanh để làm mới token
- **`token-test.html`** - Kiểm tra trạng thái token hiện tại
- **`schedules-debug.html`** - Phiên bản debug với thông tin chi tiết

## 🚀 HƯỚNG DẪN KHẮC PHỤC

### Cách 1: Làm mới token nhanh (Khuyến nghị)
1. Truy cập: `http://localhost:3000/quick-login.html`
2. Nhấn nút **"Login & Refresh Token"** (đã điền sẵn thông tin admin)
3. Sau khi login thành công, nhấn **"Đi đến Lịch Tập"**

### Cách 2: Kiểm tra token hiện tại
1. Truy cập: `http://localhost:3000/token-test.html`
2. Xem trạng thái token hiện tại
3. Nhấn **"Test Members API"** để kiểm tra API
4. Nếu token hết hạn, nhấn **"Refresh Token"**

### Cách 3: Debug chi tiết
1. Truy cập: `http://localhost:3000/schedules-debug.html`
2. Xem thông tin debug trong panel màu xám
3. Theo dõi số lượng members/trainers đã load
4. Nhấn **"Force Reload Data"** để tải lại dữ liệu

## 📊 THÔNG TIN TOKEN HIỆN TẠI

**Admin Account:**
- Email: `superadmin@example.com`
- Password: `123456`
- Role: ADMIN

**Token mới nhất:**
```
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MjEsInJvbGUiOiJBRE1JTiIsImlhdCI6MTc2MzczMTc3NCwiZXhwIjoxNzY0MzM2NTc0fQ.WyBjWE-7AyKgHsDV0noFzcfMqChU7Hr6xmZo3af3TtQ
```

**Danh sách Members có trong hệ thống:**
1. Nguyễn Văn A (0909111222) - ID: 4
2. dat le (0776253142) - ID: 12
3. dat le2222 (0776253142) - ID: 13
4. việt (0776253177) - ID: 14
5. Test Member (No phone) - ID: 18
6. Real Admin (No phone) - ID: 19
7. dat le (0776253142) - ID: 22
8. a (0123456789) - ID: 25
9. ch (09856785269) - ID: 31

## 🔧 CÁC CẢI THIỆN ĐÃ THỰC HIỆN

1. **Xử lý lỗi chi tiết:** Hiển thị thông báo lỗi rõ ràng thay vì silent fail
2. **Token validation:** Kiểm tra token hết hạn và đề xuất login lại
3. **Manual refresh:** Cung cấp nút làm mới dữ liệu khi API thất bại
4. **Debug panel:** Hiển thị trạng thái loading và số lượng dữ liệu đã tải
5. **Phone validation:** Xử lý trường hợp member không có số điện thoại

## 🎯 KẾT QUẢ MONG ĐỢI

Sau khi áp dụng các bước khắc phục:
- ✅ Dropdown "Chọn hội viên" sẽ hiển thị đầy đủ 9 hội viên
- ✅ Dropdown "Chọn huấn luyện viên" sẽ hiển thị danh sách trainers
- ✅ Có thể tạo lịch tập mới với đầy đủ thông tin
- ✅ Hiển thị lỗi rõ ràng nếu có vấn đề với token hoặc API

## 📞 HỖ TRỢ THÊM

Nếu vẫn gặp lỗi sau khi làm theo hướng dẫn:
1. Kiểm tra console log trong browser (F12 → Console)
2. Sử dụng `schedules-debug.html` để xem thông tin chi tiết
3. Kiểm tra `token-test.html` để xác nhận token hợp lệ
4. Liên hệ nếu cần hỗ trợ thêm