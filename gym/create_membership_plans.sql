-- Tạo bảng membership_plans nếu chưa tồn tại
CREATE TABLE IF NOT EXISTS membership_plans (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    duration_days INTEGER NOT NULL,
    sessions_limit INTEGER,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Thêm một số gói tập mẫu
INSERT INTO membership_plans (name, price, duration_days, sessions_limit, description) VALUES
('Gói Cơ Bản', 500000, 30, 10, 'Gói tập cơ bản trong 30 ngày với 10 buổi tập'),
('Gói Nâng Cao', 1200000, 60, 25, 'Gói tập nâng cao trong 60 ngày với 25 buổi tập'),
('Gói VIP', 2000000, 90, 50, 'Gói tập VIP trong 90 ngày với 50 buổi tập, bao gồm PT'),
('Gói Tháng Không Giới Hạn', 800000, 30, NULL, 'Gói tập tháng không giới hạn số buổi'),
('Gói Quý Không Giới Hạn', 2200000, 90, NULL, 'Gói tập quý không giới hạn số buổi');

-- Kiểm tra dữ liệu
SELECT * FROM membership_plans ORDER BY id;