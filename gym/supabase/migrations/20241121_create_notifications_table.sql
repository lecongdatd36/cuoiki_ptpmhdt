-- Migration: Create notifications table
-- Description: Tạo bảng notifications với mối quan hệ tới users

-- 1. Tạo bảng notifications
CREATE TABLE IF NOT EXISTS notifications (
    id SERIAL PRIMARY KEY,
    recipient_id INTEGER NOT NULL,
    type VARCHAR(50) NOT NULL,
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    entity_type VARCHAR(50),
    entity_id INTEGER,
    is_read BOOLEAN DEFAULT false,
    read_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Thêm FK constraint
ALTER TABLE notifications 
ADD CONSTRAINT fk_notifications_recipient 
FOREIGN KEY (recipient_id) REFERENCES users(id) 
ON DELETE CASCADE;

-- 3. Thêm indexes cho performance
CREATE INDEX IF NOT EXISTS idx_notifications_recipient ON notifications(recipient_id);
CREATE INDEX IF NOT EXISTS idx_notifications_recipient_read ON notifications(recipient_id, is_read);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON notifications(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_type ON notifications(type);
CREATE INDEX IF NOT EXISTS idx_notifications_entity ON notifications(entity_type, entity_id);

-- 4. Thêm function để tự động cập nhật updated_at
CREATE OR REPLACE FUNCTION update_notification_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 5. Thêm trigger cho updated_at
DROP TRIGGER IF EXISTS trg_update_notification_updated_at ON notifications;
CREATE TRIGGER trg_update_notification_updated_at
    BEFORE UPDATE ON notifications
    FOR EACH ROW
    EXECUTE FUNCTION update_notification_updated_at();

-- 6. Thêm function helper để tạo notification
CREATE OR REPLACE FUNCTION create_notification(
    p_recipient_id INTEGER,
    p_type VARCHAR(50),
    p_title VARCHAR(200),
    p_message TEXT,
    p_entity_type VARCHAR(50) DEFAULT NULL,
    p_entity_id INTEGER DEFAULT NULL
) RETURNS INTEGER AS $$
DECLARE
    v_notification_id INTEGER;
BEGIN
    INSERT INTO notifications (recipient_id, type, title, message, entity_type, entity_id)
    VALUES (p_recipient_id, p_type, p_title, p_message, p_entity_type, p_entity_id)
    RETURNING id INTO v_notification_id;
    
    RETURN v_notification_id;
END;
$$ LANGUAGE plpgsql;

-- 7. Thêm RLS (Row Level Security) nếu cần
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Policy cho user chỉ đọc notification của họ
DROP POLICY IF EXISTS users_read_own_notifications ON notifications;
CREATE POLICY users_read_own_notifications ON notifications
    FOR SELECT
    USING (recipient_id = auth.uid());

-- Policy cho user update notification của họ (đánh dấu đã đọc)
DROP POLICY IF EXISTS users_update_own_notifications ON notifications;
CREATE POLICY users_update_own_notifications ON notifications
    FOR UPDATE
    USING (recipient_id = auth.uid());