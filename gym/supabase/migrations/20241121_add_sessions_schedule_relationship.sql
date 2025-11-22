-- Migration: Add sessions to workout_schedules relationship
-- Description: Tạo mối quan hệ giữa sessions và workout_schedules

-- 1. Thêm cột schedule_id vào sessions
ALTER TABLE sessions 
ADD COLUMN IF NOT EXISTS schedule_id INTEGER;

-- 2. Thêm FK constraint
ALTER TABLE sessions 
ADD CONSTRAINT fk_sessions_schedule 
FOREIGN KEY (schedule_id) REFERENCES workout_schedules(id) 
ON DELETE SET NULL;

-- 3. Thêm indexes cho performance
CREATE INDEX IF NOT EXISTS idx_sessions_schedule ON sessions(schedule_id);
CREATE INDEX IF NOT EXISTS idx_sessions_member_date ON sessions(member_id, date);
CREATE INDEX IF NOT EXISTS idx_sessions_trainer_date ON sessions(trainer_id, date);

-- 4. Thêm unique constraint để tránh duplicate session cho cùng một schedule
CREATE UNIQUE INDEX IF NOT EXISTS uniq_sessions_schedule ON sessions(schedule_id) 
WHERE schedule_id IS NOT NULL;

-- 5. Thêm function để tự động tạo session từ workout_schedule
CREATE OR REPLACE FUNCTION create_session_from_schedule(
    p_schedule_id INTEGER,
    p_member_id INTEGER,
    p_trainer_id INTEGER,
    p_date DATE,
    p_start_time TIME,
    p_end_time TIME
) RETURNS INTEGER AS $$
DECLARE
    v_session_id INTEGER;
BEGIN
    -- Kiểm tra schedule có tồn tại không
    IF NOT EXISTS (
        SELECT 1 FROM workout_schedules 
        WHERE id = p_schedule_id 
        AND status = 'scheduled'
    ) THEN
        RAISE EXCEPTION 'Workout schedule không tồn tại hoặc không ở trạng thái scheduled';
    END IF;
    
    -- Kiểm tra đã có session cho schedule này chưa
    IF EXISTS (
        SELECT 1 FROM sessions 
        WHERE schedule_id = p_schedule_id
    ) THEN
        RAISE EXCEPTION 'Đã tồn tại session cho schedule này';
    END IF;
    
    -- Tạo session mới
    INSERT INTO sessions (member_id, trainer_id, date, start_time, end_time, schedule_id, status)
    VALUES (p_member_id, p_trainer_id, p_date, p_start_time, p_end_time, p_schedule_id, 'scheduled')
    RETURNING id INTO v_session_id;
    
    RETURN v_session_id;
END;
$$ LANGUAGE plpgsql;

-- 6. Thêm trigger để tự động cập nhật status workout_schedule khi session bắt đầu/kết thúc
CREATE OR REPLACE FUNCTION update_schedule_from_session()
RETURNS TRIGGER AS $$
BEGIN
    -- Khi session bắt đầu (status thay đổi sang 'in_progress')
    IF NEW.status = 'in_progress' AND OLD.status != 'in_progress' THEN
        UPDATE workout_schedules 
        SET status = 'in_progress', updated_at = CURRENT_TIMESTAMP
        WHERE id = NEW.schedule_id;
    END IF;
    
    -- Khi session kết thúc (status thay đổi sang 'completed' hoặc 'cancelled')
    IF (NEW.status = 'completed' OR NEW.status = 'cancelled') 
       AND OLD.status NOT IN ('completed', 'cancelled') THEN
        UPDATE workout_schedules 
        SET status = CASE 
                        WHEN NEW.status = 'completed' THEN 'completed'
                        ELSE 'cancelled'
                     END,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = NEW.schedule_id;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 7. Thêm trigger cho sessions
DROP TRIGGER IF EXISTS trg_update_schedule_from_session ON sessions;
CREATE TRIGGER trg_update_schedule_from_session
    AFTER UPDATE OF status ON sessions
    FOR EACH ROW
    WHEN (OLD.status IS DISTINCT FROM NEW.status)
    EXECUTE FUNCTION update_schedule_from_session();