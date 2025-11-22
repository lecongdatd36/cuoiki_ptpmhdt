const pool = require("../db/pool");

class ProductRepo {
    // Categories
    async getAllCategories() {
        const result = await pool.query("SELECT * FROM product_categories ORDER BY name");
        return result.rows;
    }

    async getCategoryById(id) {
        const result = await pool.query("SELECT * FROM product_categories WHERE id = $1", [id]);
        return result.rows[0];
    }

    async createCategory(name, description) {
        const result = await pool.query(
            "INSERT INTO product_categories (name, description) VALUES ($1, $2) RETURNING *",
            [name, description]
        );
        return result.rows[0];
    }

    async updateCategory(id, name, description) {
        const result = await pool.query(
            "UPDATE product_categories SET name = $1, description = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $3 RETURNING *",
            [name, description, id]
        );
        return result.rows[0];
    }

    async deleteCategory(id) {
        const result = await pool.query("DELETE FROM product_categories WHERE id = $1 RETURNING *", [id]);
        return result.rows[0];
    }

    // Products
    async getAllProducts(filters = {}) {
        let query = `
            SELECT p.*, pc.name as category_name 
            FROM products p 
            LEFT JOIN product_categories pc ON p.category_id = pc.id 
            WHERE 1=1
        `;
        let params = [];
        let paramIndex = 1;

        if (filters.category_id) {
            query += ` AND p.category_id = $${paramIndex}`;
            params.push(filters.category_id);
            paramIndex++;
        }

        if (filters.status) {
            query += ` AND p.status = $${paramIndex}`;
            params.push(filters.status);
            paramIndex++;
        }

        if (filters.search) {
            query += ` AND (p.name ILIKE $${paramIndex} OR p.description ILIKE $${paramIndex})`;
            params.push(`%${filters.search}%`);
            paramIndex++;
        }

        if (filters.low_stock) {
            query += ` AND p.stock_quantity <= 10`;
        }

        query += ` ORDER BY p.created_at DESC`;

        const result = await pool.query(query, params);
        return result.rows;
    }

    async getProductById(id) {
        const result = await pool.query(`
            SELECT p.*, pc.name as category_name 
            FROM products p 
            LEFT JOIN product_categories pc ON p.category_id = pc.id 
            WHERE p.id = $1
        `, [id]);
        return result.rows[0];
    }

    async getProductByBarcode(barcode) {
        const result = await pool.query(`
            SELECT p.*, pc.name as category_name 
            FROM products p 
            LEFT JOIN product_categories pc ON p.category_id = pc.id 
            WHERE p.barcode = $1 AND p.status = 'ACTIVE'
        `, [barcode]);
        return result.rows[0];
    }

    async createProduct(productData) {
        const {
            name, category_id, description, price, cost_price, 
            stock_quantity, unit, barcode, image_url, status
        } = productData;

        const result = await pool.query(`
            INSERT INTO products (name, category_id, description, price, cost_price, 
            stock_quantity, unit, barcode, image_url, status) 
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) 
            RETURNING *
        `, [name, category_id, description, price, cost_price, 
            stock_quantity, unit, barcode, image_url, status]);

        return result.rows[0];
    }

    async updateProduct(id, productData) {
        const {
            name, category_id, description, price, cost_price, 
            stock_quantity, unit, barcode, image_url, status
        } = productData;

        const result = await pool.query(`
            UPDATE products 
            SET name = $1, category_id = $2, description = $3, 
                price = $4, cost_price = $5, stock_quantity = $6, 
                unit = $7, barcode = $8, image_url = $9, status = $10,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $11 
            RETURNING *
        `, [name, category_id, description, price, cost_price, 
            stock_quantity, unit, barcode, image_url, status, id]);

        return result.rows[0];
    }

    async updateStock(id, quantity, transaction_type = 'ADJUSTMENT', notes = null, user_id = null) {
        const client = await pool.connect();
        try {
            await client.query('BEGIN');

            // Update product stock
            const result = await client.query(
                "UPDATE products SET stock_quantity = stock_quantity + $1 WHERE id = $2 RETURNING *",
                [quantity, id]
            );

            // Record inventory transaction
            await client.query(
                `INSERT INTO inventory_transactions (product_id, transaction_type, quantity, 
                 reference_type, notes, created_by) VALUES ($1, $2, $3, $4, $5, $6)`,
                [id, transaction_type, quantity, 'MANUAL_ADJUSTMENT', notes, user_id]
            );

            await client.query('COMMIT');
            return result.rows[0];
        } catch (error) {
            await client.query('ROLLBACK');
            throw error;
        } finally {
            client.release();
        }
    }

    async deleteProduct(id) {
        const result = await pool.query("DELETE FROM products WHERE id = $1 RETURNING *", [id]);
        return result.rows[0];
    }

    // Inventory reports
    async getLowStockProducts(limit = 10) {
        const result = await pool.query(`
            SELECT p.*, pc.name as category_name 
            FROM products p 
            LEFT JOIN product_categories pc ON p.category_id = pc.id 
            WHERE p.stock_quantity <= 10 AND p.status = 'ACTIVE'
            ORDER BY p.stock_quantity ASC
            LIMIT $1
        `, [limit]);
        return result.rows;
    }

    async getInventoryValue() {
        const result = await pool.query(`
            SELECT 
                SUM(stock_quantity * cost_price) as total_cost_value,
                SUM(stock_quantity * price) as total_retail_value,
                COUNT(*) as total_products
            FROM products 
            WHERE status = 'ACTIVE'
        `);
        return result.rows[0];
    }

    async getProductSalesReport(start_date, end_date) {
        console.log('getProductSalesReport repository called with:', { start_date, end_date });
        
        const query = `
            SELECT 
                p.id,
                p.name,
                p.price,
                SUM(oi.quantity) as total_sold,
                SUM(oi.total_price) as total_revenue,
                AVG(oi.quantity) as avg_per_order
            FROM products p
            JOIN order_items oi ON p.id = oi.product_id
            JOIN orders o ON oi.order_id = o.id
            WHERE o.order_date >= $1 AND o.order_date <= $2
            GROUP BY p.id, p.name, p.price
            ORDER BY total_revenue DESC
        `;
        
        console.log('Query:', query);
        console.log('Parameters:', [start_date, end_date]);
        
        const result = await pool.query(query, [start_date, end_date]);
        console.log('Query result:', result.rows);
        return result.rows;
    }
}

module.exports = new ProductRepo();