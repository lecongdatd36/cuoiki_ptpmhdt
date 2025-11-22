-- Thêm dữ liệu gói tập mẫu nếu chưa có
INSERT INTO membership_plans (name, price, duration_days, sessions_limit, description) VALUES
('Gói Cơ Bản', 500000, 30, 10, 'Gói tập cơ bản trong 30 ngày với 10 buổi tập'),
('Gói Nâng Cao', 1200000, 60, 25, 'Gói tập nâng cao trong 60 ngày với 25 buổi tập'),
('Gói VIP', 2000000, 90, 50, 'Gói tập VIP trong 90 ngày với 50 buổi tập, bao gồm PT'),
('Gói Tháng Không Giới Hạn', 800000, 30, NULL, 'Gói tập tháng không giới hạn số buổi'),
('Gói Quý Không Giới Hạn', 2200000, 90, NULL, 'Gói tập quý không giới hạn số buổi')
ON CONFLICT DO NOTHING;

-- Kiểm tra dữ liệu
SELECT * FROM membership_plans ORDER BY id;