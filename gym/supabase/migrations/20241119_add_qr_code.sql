-- Thêm cột qr_code vào bảng users để lưu mã QR cố định của mỗi hội viên
ALTER TABLE users ADD COLUMN IF NOT EXISTS qr_code VARCHAR(100) UNIQUE;

-- Tạo index cho hiệu suất tìm kiếm
CREATE INDEX IF NOT EXISTS idx_users_qr_code ON users(qr_code);

-- Cập nhật QR code cho các user hiện có (chỉ hội viên)
UPDATE users 
SET qr_code = 'GYM' || LPAD(id::text, 6, '0') || SUBSTRING(MD5(RANDOM()::text || clock_timestamp()::text) FROM 1 FOR 8)
WHERE role = 'MEMBER' AND qr_code IS NULL;

-- Grant permissions
GRANT SELECT ON users TO anon, authenticated;
GRANT UPDATE ON users TO authenticated;