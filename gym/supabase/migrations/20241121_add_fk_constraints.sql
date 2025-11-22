-- Migration: Add Foreign Key Constraints
-- Description: Thêm FK constraints cho các bảng tạo runtime
-- Không ảnh hưởng dữ liệu hiện tại, chỉ thêm ràng buộc

-- 1. Sessions table - Thêm FK tới users
DO $$
BEGIN
    -- Kiểm tra xem FK đã tồn tại chưa
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'fk_sessions_member' 
        AND table_name = 'sessions'
    ) THEN
        ALTER TABLE sessions 
        ADD CONSTRAINT fk_sessions_member 
        FOREIGN KEY (member_id) REFERENCES users(id) ON DELETE CASCADE;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'fk_sessions_trainer' 
        AND table_name = 'sessions'
    ) THEN
        ALTER TABLE sessions 
        ADD CONSTRAINT fk_sessions_trainer 
        FOREIGN KEY (trainer_id) REFERENCES users(id) ON DELETE SET NULL;
    END IF;
END $$;

-- 2. Transactions table - Thêm FK
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'fk_transactions_membership' 
        AND table_name = 'transactions'
    ) THEN
        ALTER TABLE transactions 
        ADD CONSTRAINT fk_transactions_membership 
        FOREIGN KEY (membership_id) REFERENCES memberships(id) ON DELETE CASCADE;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'fk_transactions_member' 
        AND table_name = 'transactions'
    ) THEN
        ALTER TABLE transactions 
        ADD CONSTRAINT fk_transactions_member 
        FOREIGN KEY (member_id) REFERENCES users(id) ON DELETE CASCADE;
    END IF;
END $$;

-- 3. Staff schedules - Thêm FK và bỏ cột thừa
DO $$
BEGIN
    -- Thêm FK trước
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'fk_staff_schedules_staff' 
        AND table_name = 'staff_schedules'
    ) THEN
        ALTER TABLE staff_schedules 
        ADD CONSTRAINT fk_staff_schedules_staff 
        FOREIGN KEY (staff_id) REFERENCES users(id) ON DELETE CASCADE;
    END IF;

    -- Bỏ cột shift_date thừa (nếu tồn tại)
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'staff_schedules' 
        AND column_name = 'shift_date'
    ) THEN
        ALTER TABLE staff_schedules DROP COLUMN shift_date;
    END IF;
END $$;

-- 4. Membership history - Thêm FK
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'fk_membership_history_membership' 
        AND table_name = 'membership_history'
    ) THEN
        ALTER TABLE membership_history 
        ADD CONSTRAINT fk_membership_history_membership 
        FOREIGN KEY (membership_id) REFERENCES memberships(id) ON DELETE CASCADE;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'fk_membership_history_actor' 
        AND table_name = 'membership_history'
    ) THEN
        ALTER TABLE membership_history 
        ADD CONSTRAINT fk_membership_history_actor 
        FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE SET NULL;
    END IF;
END $$;

-- 5. Promotions - Giữ nguyên, chỉ thêm index nếu cần
CREATE INDEX IF NOT EXISTS idx_promotions_code ON promotions(code);
CREATE INDEX IF NOT EXISTS idx_promotions_active ON promotions(active) WHERE active = true;

-- 6. Thêm CHECK constraints cho logic thời gian
DO $$
BEGIN
    -- Sessions: end_time phải sau start_time
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'check_sessions_time' 
        AND table_name = 'sessions'
    ) THEN
        ALTER TABLE sessions 
        ADD CONSTRAINT check_sessions_time 
        CHECK (end_time IS NULL OR end_time >= start_time);
    END IF;

    -- Staff schedules: end_time phải sau start_time
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'check_staff_schedules_time' 
        AND table_name = 'staff_schedules'
    ) THEN
        ALTER TABLE staff_schedules 
        ADD CONSTRAINT check_staff_schedules_time 
        CHECK (end_time > start_time);
    END IF;
END $$;

-- 7. Thêm index cho performance
CREATE INDEX IF NOT EXISTS idx_sessions_member_date ON sessions(member_id, date);
CREATE INDEX IF NOT EXISTS idx_sessions_trainer_date ON sessions(trainer_id, date);
CREATE INDEX IF NOT EXISTS idx_transactions_membership ON transactions(membership_id);
CREATE INDEX IF NOT EXISTS idx_transactions_member ON transactions(member_id);
CREATE INDEX IF NOT EXISTS idx_transactions_created_at ON transactions(created_at);
CREATE INDEX IF NOT EXISTS idx_transactions_status ON transactions(status);
CREATE INDEX IF NOT EXISTS idx_membership_history_membership ON membership_history(membership_id);
CREATE INDEX IF NOT EXISTS idx_membership_history_created_at ON membership_history(created_at);