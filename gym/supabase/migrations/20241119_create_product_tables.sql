-- Tạo bảng danh mục sản phẩm
CREATE TABLE product_categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tạo bảng sản phẩm
CREATE TABLE products (
    id SERIAL PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    category_id INTEGER REFERENCES product_categories(id),
    description TEXT,
    price DECIMAL(10,2) NOT NULL,
    cost_price DECIMAL(10,2) DEFAULT 0,
    stock_quantity INTEGER DEFAULT 0,
    unit VARCHAR(50) DEFAULT 'cái',
    barcode VARCHAR(100) UNIQUE,
    image_url VARCHAR(500),
    status VARCHAR(20) DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'INACTIVE', 'OUT_OF_STOCK')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tạo bảng đơn hàng
CREATE TABLE orders (
    id SERIAL PRIMARY KEY,
    order_number VARCHAR(50) UNIQUE NOT NULL,
    member_id INTEGER REFERENCES users(id),
    staff_id INTEGER REFERENCES users(id),
    order_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    subtotal DECIMAL(10,2) DEFAULT 0,
    discount_amount DECIMAL(10,2) DEFAULT 0,
    tax_amount DECIMAL(10,2) DEFAULT 0,
    total_amount DECIMAL(10,2) DEFAULT 0,
    payment_method VARCHAR(50) DEFAULT 'CASH',
    payment_status VARCHAR(20) DEFAULT 'PENDING' CHECK (payment_status IN ('PENDING', 'PAID', 'CANCELLED', 'REFUNDED')),
    status VARCHAR(20) DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED')),
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tạo bảng chi tiết đơn hàng
CREATE TABLE order_items (
    id SERIAL PRIMARY KEY,
    order_id INTEGER REFERENCES orders(id) ON DELETE CASCADE,
    product_id INTEGER REFERENCES products(id),
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    unit_price DECIMAL(10,2) NOT NULL,
    total_price DECIMAL(10,2) NOT NULL,
    discount_amount DECIMAL(10,2) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tạo bảng lịch sử tồn kho
CREATE TABLE inventory_transactions (
    id SERIAL PRIMARY KEY,
    product_id INTEGER REFERENCES products(id),
    transaction_type VARCHAR(20) NOT NULL CHECK (transaction_type IN ('IN', 'OUT', 'ADJUSTMENT', 'SALE', 'RETURN')),
    quantity INTEGER NOT NULL,
    reference_id INTEGER,
    reference_type VARCHAR(50),
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_by INTEGER REFERENCES users(id)
);

-- Tạo index cho performance
CREATE INDEX idx_products_category ON products(category_id);
CREATE INDEX idx_products_status ON products(status);
CREATE INDEX idx_products_barcode ON products(barcode);
CREATE INDEX idx_orders_member ON orders(member_id);
CREATE INDEX idx_orders_staff ON orders(staff_id);
CREATE INDEX idx_orders_date ON orders(order_date);
CREATE INDEX idx_order_items_order ON order_items(order_id);
CREATE INDEX idx_order_items_product ON order_items(product_id);
CREATE INDEX idx_inventory_product ON inventory_transactions(product_id);
CREATE INDEX idx_inventory_date ON inventory_transactions(created_at);

-- Tạo function để cập nhật tồn kho
CREATE OR REPLACE FUNCTION update_product_stock()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE products SET stock_quantity = stock_quantity - NEW.quantity WHERE id = NEW.product_id;
        RETURN NEW;
    ELSIF TG_OP = 'UPDATE' THEN
        UPDATE products SET stock_quantity = stock_quantity + OLD.quantity - NEW.quantity WHERE id = NEW.product_id;
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE products SET stock_quantity = stock_quantity + OLD.quantity WHERE id = OLD.product_id;
        RETURN OLD;
    END IF;
END;
$$ LANGUAGE plpgsql;

-- Tạo trigger để tự động cập nhật tồn kho khi có đơn hàng
CREATE TRIGGER trigger_update_stock
    AFTER INSERT OR UPDATE OR DELETE ON order_items
    FOR EACH ROW
    EXECUTE FUNCTION update_product_stock();

-- Insert dữ liệu mẫu cho danh mục
INSERT INTO product_categories (name, description) VALUES
    ('Thực phẩm bổ sung', 'Whey protein, BCAA, pre-workout, v.v.'),
    ('Phụ kiện tập luyện', 'Găng tay, dây đai, băng đô, v.v.'),
    ('Thiết bị gym', 'Tạ tay, đòn tạ, đĩa tạ, v.v.'),
    ('Quần áo thể thao', 'Áo, quần, giày tập gym'),
    ('Nước uống thể thao', 'Nước tăng lực, nước khoáng, nước trái cây');

-- Insert dữ liệu mẫu cho sản phẩm
INSERT INTO products (name, category_id, description, price, cost_price, stock_quantity, unit, barcode) VALUES
    ('Whey Protein 5lbs', 1, 'Whey protein chất lượng cao, 5 pounds', 1200000, 800000, 50, 'hộp', 'WHEY001'),
    ('BCAA 300g', 1, 'BCAA dạng bột, 300g', 450000, 300000, 30, 'hộp', 'BCAA001'),
    ('Pre-workout 300g', 1, 'Pre-workout tăng năng lượng', 350000, 200000, 25, 'hộp', 'PRE001'),
    ('Găng tay tập gym', 2, 'Găng tay da cao cấp, chống trượt', 150000, 80000, 100, 'đôi', 'GLOVE001'),
    ('Dây đai lưng', 2, 'Dây đai bảo vệ cột sống khi tập nặng', 200000, 120000, 40, 'cái', 'BELT001'),
    ('Tạ tay 5kg', 3, 'Tạ tay bọc cao su, 5kg', 300000, 180000, 20, 'đôi', 'DUMB005'),
    ('Tạ tay 10kg', 3, 'Tạ tay bọc cao su, 10kg', 500000, 300000, 15, 'đôi', 'DUMB010'),
    ('Áo thun gym', 4, 'Áo thun thấm mồi hôi, co giãn', 180000, 90000, 80, 'cái', 'SHIRT001'),
    ('Quần short gym', 4, 'Quần short thể thao nam/nữ', 220000, 110000, 60, 'cái', 'SHORT001'),
    ('Nước tăng lực', 5, 'Nước tăng lực RedBull, 250ml', 15000, 8000, 200, 'lon', 'ENERGY001');

-- Grant permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON product_categories TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON products TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON orders TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON order_items TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON inventory_transactions TO authenticated;

GRANT SELECT ON product_categories TO anon;
GRANT SELECT ON products TO anon;