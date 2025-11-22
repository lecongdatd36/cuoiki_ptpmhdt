-- Migration: Create facilities and link to workout_schedules
-- Description: Tạo bảng facilities và nối với workout_schedules

-- 1. Tạo bảng facilities
CREATE TABLE IF NOT EXISTS facilities (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    location VARCHAR(200),
    capacity INTEGER DEFAULT 1,
    facility_type VARCHAR(50) NOT NULL,
    status VARCHAR(20) DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Thêm cột facility_id vào workout_schedules
ALTER TABLE workout_schedules 
ADD COLUMN IF NOT EXISTS facility_id INTEGER;

-- 3. Thêm FK constraint
ALTER TABLE workout_schedules 
ADD CONSTRAINT fk_workout_schedules_facility 
FOREIGN KEY (facility_id) REFERENCES facilities(id) 
ON DELETE SET NULL;

-- 4. Thêm indexes cho performance
CREATE INDEX IF NOT EXISTS idx_workout_schedules_facility ON workout_schedules(facility_id);
CREATE INDEX IF NOT EXISTS idx_workout_schedules_date_facility ON workout_schedules(workout_date, facility_id);

-- 5. Thêm function để tự động cập nhật updated_at
CREATE OR REPLACE FUNCTION update_facility_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 6. Thêm trigger cho facilities
DROP TRIGGER IF EXISTS trg_update_facility_updated_at ON facilities;
CREATE TRIGGER trg_update_facility_updated_at
    BEFORE UPDATE ON facilities
    FOR EACH ROW
    EXECUTE FUNCTION update_facility_updated_at();

-- 7. Thêm dữ liệu mẫu cho facilities (nếu cần)
INSERT INTO facilities (name, description, location, capacity, facility_type, status) VALUES
('Phòng tập chính', 'Phòng tập chính với đầy đủ thiết bị', 'Tầng 1', 20, 'gym_main', 'active'),
('Phòng yoga', 'Phòng yoga yên tĩnh', 'Tầng 2', 15, 'yoga_room', 'active'),
('Phòng cardio', 'Phòng chuyên cardio', 'Tầng 1', 10, 'cardio_room', 'active'),
('Phòng thể dục nhóm', 'Phòng cho các lớp nhóm', 'Tầng 2', 25, 'group_class', 'active'),
('Khu vực tự do', 'Khu vực tập tự do', 'Tầng 1', 30, 'free_area', 'active')
ON CONFLICT DO NOTHING;

-- 8. Thêm function kiểm tra conflict facility booking
CREATE OR REPLACE FUNCTION check_facility_conflict(
    p_facility_id INTEGER,
    p_workout_date DATE,
    p_start_time TIME,
    p_end_time TIME,
    p_exclude_id INTEGER DEFAULT NULL
) RETURNS BOOLEAN AS $$
DECLARE
    v_conflict_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO v_conflict_count
    FROM workout_schedules
    WHERE facility_id = p_facility_id
    AND workout_date = p_workout_date
    AND status = 'scheduled'
    AND (
        (start_time < p_end_time AND end_time > p_start_time) OR
        (start_time >= p_start_time AND start_time < p_end_time)
    )
    AND (p_exclude_id IS NULL OR id != p_exclude_id);
    
    RETURN v_conflict_count = 0;
END;
$$ LANGUAGE plpgsql;

-- 9. Thêm RLS (Row Level Security) nếu cần
ALTER TABLE facilities ENABLE ROW LEVEL SECURITY;

-- Policy cho staff/admin có thể xem tất cả facilities
DROP POLICY IF EXISTS staff_view_all_facilities ON facilities;
CREATE POLICY staff_view_all_facilities ON facilities
    FOR SELECT
    USING (true); -- Cho phép tất cả user xem facilities