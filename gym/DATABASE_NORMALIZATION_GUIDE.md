# 📋 HƯỚNG DẪN CHUẨN HÓA DATABASE

## 🎯 Mục tiêu
Chuẩn hóa cấu trúc database mà không ảnh hưởng đến luồng hoạt động hiện tại.

## 📦 Những gì đã được thực hiện

### 1. **Tạo Migrations Chuẩn Hóa**
- `20241121_add_fk_constraints.sql` - Thêm FK constraints cho các bảng
- `20241121_fix_workout_schedules_fk.sql` - Sửa FK từ members sang users

### 2. **Cập Nhật Repositories**
- ✅ Loại bỏ tạo bảng runtime trong: sessionRepo.js, transactionRepo.js, staffScheduleRepo.js, membershipHistoryRepo.js
- ✅ Sửa JOIN từ `members` sang `users` trong workoutScheduleRepo.js
- ✅ Xóa file backup không cần thiết: membershipRepo_fixed.js, membershipRepo_backup.js

### 3. **Scripts Hỗ Trợ**
- `checkOrphanData.js` - Kiểm tra dữ liệu không hợp lệ
- `applyMigrationsSafely.js` - Apply migrations an toàn

## 🚀 Quy trình thực hiện

### Bước 1: Kiểm tra dữ liệu hiện tại
```bash
cd gym
node src/utils/checkOrphanData.js
```

### Bước 2: Apply migrations (nếu không có dữ liệu orphan)
```bash
node src/utils/applyMigrationsSafely.js
```

### Bước 3: Kiểm tra lại
```bash
# Kiểm tra lại không còn dữ liệu orphan
node src/utils/checkOrphanData.js

# Test các chức năng chính
npm test  # nếu có
```

## 📊 Những thay đổi chính

### 1. **Foreign Key Constraints**
- ✅ Sessions: FK tới users (member_id, trainer_id)
- ✅ Transactions: FK tới memberships và users
- ✅ Staff schedules: FK tới users
- ✅ Membership history: FK tới memberships và users
- ✅ Workout schedules: FK tới users (member_id, trainer_id)

### 2. **Indexes Performance**
- ✅ Index cho các trường thường query
- ✅ Composite indexes cho date ranges
- ✅ Index cho status filtering

### 3. **Data Integrity**
- ✅ CHECK constraints cho thời gian (end_time > start_time)
- ✅ CASCADE delete cho các mối quan hệ cha-con
- ✅ SET NULL cho optional relationships

## ⚠️ Lưu ý quan trọng

### Không ảnh hưởng luồng hoạt động:
- **Code vẫn hoạt động bình thường** - chỉ loại bỏ tạo bảng runtime
- **Dữ liệu không bị xóa** - chỉ thêm ràng buộc
- **API endpoints không đổi** - giữ nguyên interface

### Xử lý lỗi:
- Nếu có dữ liệu orphan, script sẽ báo lỗi và dừng lại
- Cần xử lý dữ liệu không hợp lệ trước khi apply FK
- Có thể set NULL hoặc xóa bản ghi không hợp lệ

## 🔍 Kiểm tra sau chuẩn hóa

### 1. Kiểm tra constraints
```sql
-- Kiểm tra FK constraints
SELECT table_name, constraint_name, constraint_type 
FROM information_schema.table_constraints 
WHERE constraint_type = 'FOREIGN KEY' 
AND table_name IN ('sessions', 'transactions', 'staff_schedules', 'membership_history', 'workout_schedules');
```

### 2. Kiểm tra indexes
```sql
-- Kiểm tra indexes
SELECT tablename, indexname 
FROM pg_indexes 
WHERE tablename IN ('sessions', 'transactions', 'staff_schedules', 'membership_history', 'workout_schedules');
```

### 3. Test các chức năng chính
- Tạo lịch tập mới
- Thanh toán membership
- Check-in QR code
- Xem lịch sử tập

## 📈 Lợi ích sau chuẩn hóa

1. **Toàn vẹn dữ liệu**: Không còn dữ liệu orphan
2. **Performance**: Có indexes tối ưu cho query
3. **Maintainability**: Schema rõ ràng, dễ debug
4. **Scalability**: Chuẩn bị cho growth trong tương lai
5. **Consistency**: Tất cả relationships được ràng buộc

## 🔄 Rollback (nếu cần)

Nếu gặp vấn đề, có thể rollback bằng cách:
1. Drop FK constraints
2. Khôi phục lại logic tạo bảng runtime (nếu cần)
3. Khôi phục file backup đã xóa từ git

```sql
-- Ví dụ drop FK
ALTER TABLE sessions DROP CONSTRAINT IF EXISTS fk_sessions_member;
ALTER TABLE sessions DROP CONSTRAINT IF EXISTS fk_sessions_trainer;
-- ... tương tự cho các bảng khác
```

## 📞 Hỗ trợ
Nếu gặp lỗi trong quá trình chuẩn hóa:
1. Kiểm tra log chi tiết
2. Chụp ảnh lỗi
3. Kiểm tra dữ liệu orphan
4. Liên hệ để được hỗ trợ