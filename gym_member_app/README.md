# Gym Member App - Flutter Mobile Application

## Tổng quan
Ứng dụng mobile Flutter cho hội viên phòng gym, được xây dựng dựa trên backend Node.js có sẵn. App cung cấp đầy đủ các chức năng cần thiết cho hội viên để quản lý tài khoản, gói tập, lịch tập và check-in/out.

## Các chức năng chính đã hoàn thiện

### 1. Quản lý tài khoản
- ✅ Đăng nhập/Đăng ký tài khoản hội viên
- ✅ Xem và cập nhật thông tin cá nhân
- ✅ Quản lý trạng thái tài khoản

### 2. Mã QR Check-in/Check-out
- ✅ Tạo mã QR động cho từng lần check-in
- ✅ Hiển thị mã QR với thời gian thực
- ✅ Làm mới mã QR khi cần

### 3. Quản lý gói tập (Membership)
- ✅ Xem thông tin gói tập hiện tại
- ✅ Kiểm tra trạng thái gói tập (còn hạn/hết hạn)
- ✅ Xem số buổi còn lại (đối với gói buổi)
- ✅ Gia hạn gói tập
- ✅ Mua thêm các gói tập mới
- ✅ Xem danh sách các gói tập có sẵn

### 4. Lịch tập (Workout Schedule)
- ✅ Xem lịch tập theo ngày
- ✅ Xem chi tiết từng buổi tập (thời gian, loại tập, huấn luyện viên)
- ✅ Chọn ngày để xem lịch tập
- ✅ Đặt lịch tập mới (mockup)

### 5. Lịch sử hoạt động
- ✅ Lịch sử check-in/out đầy đủ
- ✅ Xem thời gian vào/ra chi tiết
- ✅ Tính toán thời gian tập luyện
- ✅ Trạng thái từng lần check-in

### 6. Lịch sử giao dịch
- ✅ Danh sách đầy đủ các giao dịch
- ✅ Chi tiết từng giao dịch (mã, loại, số tiền, phương thức thanh toán)
- ✅ Tổng chi tiêu thống kê
- ✅ Trạng thái giao dịch (đã thanh toán/đang chờ/thất bại)

### 7. Giao diện người dùng
- ✅ Thiết kế hiện đại, responsive
- ✅ Màu sắc chủ đạo xanh dương (phù hợp với phòng gym)
- ✅ Navigation bar dễ sử dụng
- ✅ Card-based UI thân thiện
- ✅ Gradient backgrounds
- ✅ Icons và typography rõ ràng

## Cấu trúc project

```
gym_member_app/
├── lib/
│   ├── models/
│   │   ├── user.dart
│   │   ├── membership.dart
│   │   └── check_in.dart
│   ├── screens/
│   │   ├── login_screen.dart
│   │   ├── register_screen.dart
│   │   ├── home_screen.dart
│   │   ├── profile_screen.dart
│   │   ├── membership_screen.dart
│   │   ├── workout_schedule_screen.dart
│   │   ├── check_in_history_screen.dart
│   │   └── transaction_history_screen.dart
│   ├── services/
│   │   └── auth_service.dart
│   └── main.dart
├── pubspec.yaml
└── README.md
```

## Công nghệ sử dụng

- **Flutter**: Framework cross-platform
- **Dart**: Ngôn ngữ lập trình
- **HTTP**: Gọi API từ backend
- **QR Flutter**: Tạo mã QR động
- **Material Design**: UI/UX thân thiện

## Cài đặt và chạy

### Yêu cầu
- Flutter SDK >= 3.0.0
- Dart SDK >= 3.0.0
- Android Studio / Xcode (tùy nền tảng)

### Cài đặt
```bash
# Clone project
cd gym_member_app

# Cài đặt dependencies
flutter pub get

# Chạy app
flutter run
```

### Build release
```bash
# Android
flutter build apk

# iOS (cần macOS)
flutter build ios
```

## Tích hợp Backend

App được thiết kế để tích hợp với backend Node.js có sẵn. Các endpoint API cần thiết:

- `POST /api/auth/login` - Đăng nhập
- `POST /api/auth/register` - Đăng ký
- `GET /api/members/:id` - Thông tin hội viên
- `GET /api/memberships/member/:id` - Gói tập của hội viên
- `GET /api/check-ins/member/:member_id` - Lịch sử check-in
- `GET /api/workout-schedules` - Lịch tập
- `GET /api/transactions/membership/:id` - Lịch sử giao dịch

## Tính năng sắp tới (có thể phát triển thêm)

- [ ] Push notifications cho lịch tập
- [ ] Chat với huấn luyện viên
- [ ] Theo dõi tiến độ tập luyện
- [ ] Bài tập và video hướng dẫn
- [ ] Tích hợp thanh toán online
- [ ] Đánh giá huấn luyện viên
- [ ] Thống kê chi tiết về quá trình tập luyện

## Hỗ trợ

App đã hoàn thiện với đầy đủ các chức năng cơ bản cho hội viên phòng gym. Có thể mở rộng thêm nhiều tính năng nâng cao tùy theo nhu cầu.
