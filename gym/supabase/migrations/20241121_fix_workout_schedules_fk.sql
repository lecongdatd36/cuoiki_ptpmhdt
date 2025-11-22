-- Migration: Fix workout_schedules FK to users
-- Description: Sửa FK từ members(id) sang users(id) - chỉ thay đổi nếu cần thiết
-- Không ảnh hưởng dữ liệu hiện tại

-- 1. Kiểm tra xem FK hiện tại có đang trỏ tới members không
DO $$
DECLARE
    fk_constraint RECORD;
BEGIN
    -- Tìm FK constraint hiện tại
    SELECT conname, pg_get_constraintdef(oid) as condef
    INTO fk_constraint
    FROM pg_constraint
    WHERE contype = 'f' 
    AND conrelid = 'workout_schedules'::regclass
    AND conname LIKE '%member%';

    -- Nếu đang trỏ tới members, thì drop và tạo lại trỏ tới users
    IF FOUND AND fk_constraint.condef LIKE '%members%' THEN
        EXECUTE 'ALTER TABLE workout_schedules DROP CONSTRAINT ' || fk_constraint.conname;
        
        -- Thêm FK mới trỏ tới users
        ALTER TABLE workout_schedules 
        ADD CONSTRAINT fk_workout_schedules_member 
        FOREIGN KEY (member_id) REFERENCES users(id) ON DELETE CASCADE;
    END IF;
END $$;

-- 2. Kiểm tra và sửa FK trainer_id nếu cần
DO $$
DECLARE
    trainer_fk RECORD;
BEGIN
    -- Tìm FK trainer constraint
    SELECT conname, pg_get_constraintdef(oid) as condef
    INTO trainer_fk
    FROM pg_constraint
    WHERE contype = 'f' 
    AND conrelid = 'workout_schedules'::regclass
    AND conname LIKE '%trainer%';

    -- Nếu đang trỏ tới members hoặc staff, sửa lại trỏ tới users
    IF FOUND AND (trainer_fk.condef LIKE '%members%' OR trainer_fk.condef LIKE '%staff%') THEN
        EXECUTE 'ALTER TABLE workout_schedules DROP CONSTRAINT ' || trainer_fk.conname;
        
        -- Thêm FK mới trỏ tới users
        ALTER TABLE workout_schedules 
        ADD CONSTRAINT fk_workout_schedules_trainer 
        FOREIGN KEY (trainer_id) REFERENCES users(id) ON DELETE SET NULL;
    ELSIF NOT FOUND THEN
        -- Nếu chưa có FK trainer, thêm mới
        ALTER TABLE workout_schedules 
        ADD CONSTRAINT fk_workout_schedules_trainer 
        FOREIGN KEY (trainer_id) REFERENCES users(id) ON DELETE SET NULL;
    END IF;
END $$;

-- 3. Thêm index nếu chưa có
CREATE INDEX IF NOT EXISTS idx_workout_schedules_member ON workout_schedules(member_id);
CREATE INDEX IF NOT EXISTS idx_workout_schedules_trainer ON workout_schedules(trainer_id);
CREATE INDEX IF NOT EXISTS idx_workout_schedules_date ON workout_schedules(workout_date);

-- 4. Thêm CHECK constraint cho thời gian
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'check_workout_time' 
        AND table_name = 'workout_schedules'
    ) THEN
        ALTER TABLE workout_schedules 
        ADD CONSTRAINT check_workout_time 
        CHECK (end_time > start_time);
    END IF;
END $$;