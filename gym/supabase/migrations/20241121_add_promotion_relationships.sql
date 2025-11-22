-- Migration: Add promotion relationships
-- Description: Tạo mối quan hệ giữa promotions và orders

-- 1. Thêm cột promotion_id vào orders
ALTER TABLE orders 
ADD COLUMN IF NOT EXISTS promotion_id INTEGER;

-- 2. Thêm FK constraint
ALTER TABLE orders 
ADD CONSTRAINT fk_orders_promotion 
FOREIGN KEY (promotion_id) REFERENCES promotions(id) 
ON DELETE SET NULL;

-- 3. Thêm index cho performance
CREATE INDEX IF NOT EXISTS idx_orders_promotion ON orders(promotion_id);
CREATE INDEX IF NOT EXISTS idx_orders_promotion_date ON orders(promotion_id, order_date);

-- 4. Cập nhật các bảng liên quan nếu cần
-- Thêm promotion_id vào transactions nếu cần tracking riêng
ALTER TABLE transactions 
ADD COLUMN IF NOT EXISTS promotion_id INTEGER;

ALTER TABLE transactions 
ADD CONSTRAINT fk_transactions_promotion 
FOREIGN KEY (promotion_id) REFERENCES promotions(id) 
ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_transactions_promotion ON transactions(promotion_id);

-- 5. Thêm constraints cho valid promotion usage
-- Kiểm tra promotion còn active và trong thời gian hợp lệ
CREATE OR REPLACE FUNCTION check_valid_promotion() RETURNS TRIGGER AS $$
BEGIN
    IF NEW.promotion_id IS NOT NULL THEN
        -- Kiểm tra promotion có tồn tại và active
        IF NOT EXISTS (
            SELECT 1 FROM promotions 
            WHERE id = NEW.promotion_id 
            AND active = true
            AND start_date <= CURRENT_DATE 
            AND end_date >= CURRENT_DATE
        ) THEN
            RAISE EXCEPTION 'Promotion không hợp lệ hoặc đã hết hạn';
        END IF;
        
        -- Kiểm tra usage limit nếu có
        IF EXISTS (
            SELECT 1 FROM promotions 
            WHERE id = NEW.promotion_id 
            AND max_uses IS NOT NULL 
            AND (
                SELECT COUNT(*) FROM orders 
                WHERE promotion_id = NEW.promotion_id 
            ) >= promotions.max_uses
        ) THEN
            RAISE EXCEPTION 'Promotion đã đạt giới hạn sử dụng';
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger cho orders
DROP TRIGGER IF EXISTS trg_check_valid_promotion ON orders;
CREATE TRIGGER trg_check_valid_promotion
    BEFORE INSERT OR UPDATE OF promotion_id ON orders
    FOR EACH ROW
    EXECUTE FUNCTION check_valid_promotion();