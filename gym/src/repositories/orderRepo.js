const pool = require("../db/pool");

class OrderRepo {
    async createOrder(orderData) {
        const {
            order_number, member_id, staff_id, subtotal, 
            discount_amount, tax_amount, total_amount, 
            payment_method, payment_status, status, notes,
            promotion_id = null
        } = orderData;

        const client = await pool.connect();
        try {
            await client.query('BEGIN');

            // Tính toán các giá trị thiếu nếu không được cung cấp
            let calculatedSubtotal = subtotal;
            let calculatedTaxAmount = tax_amount;
            let calculatedTotalAmount = total_amount;
            
            if (!calculatedSubtotal && orderData.items && orderData.items.length > 0) {
                calculatedSubtotal = orderData.items.reduce((sum, item) => {
                    const itemTotal = (item.unit_price * item.quantity) - (item.discount_amount || 0);
                    return sum + itemTotal;
                }, 0);
            }
            
            if (!calculatedTaxAmount) {
                calculatedTaxAmount = 0; // Có thể thêm thuế VAT nếu cần
            }
            
            if (!calculatedTotalAmount) {
                calculatedTotalAmount = calculatedSubtotal - (discount_amount || 0) + calculatedTaxAmount;
            }

            // Create order
            const orderResult = await client.query(`
                INSERT INTO orders (order_number, member_id, staff_id, subtotal, 
                discount_amount, tax_amount, total_amount, payment_method, 
                payment_status, status, notes, promotion_id) 
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) 
                RETURNING *
            `, [order_number, member_id, staff_id, calculatedSubtotal, 
                discount_amount || 0, calculatedTaxAmount, calculatedTotalAmount, 
                payment_method, payment_status, status, notes, promotion_id]);

            const order = orderResult.rows[0];

            // Add order items if provided
            if (orderData.items && orderData.items.length > 0) {
                for (const item of orderData.items) {
                    await client.query(`
                        INSERT INTO order_items (order_id, product_id, quantity, 
                        unit_price, total_price, discount_amount) 
                        VALUES ($1, $2, $3, $4, $5, $6)
                    `, [order.id, item.product_id, item.quantity, 
                        item.unit_price, item.total_price, item.discount_amount || 0]);
                }
            }

            await client.query('COMMIT');
            return order;
        } catch (error) {
            await client.query('ROLLBACK');
            throw error;
        } finally {
            client.release();
        }
    }

    async getAllOrders(filters = {}) {
        let query = `
            SELECT o.*, 
                   m.full_name as member_name, 
                   s.full_name as staff_name,
                   p.code as promotion_code,
                   COUNT(oi.id) as item_count
            FROM orders o
            LEFT JOIN users m ON o.member_id = m.id
            LEFT JOIN users s ON o.staff_id = s.id
            LEFT JOIN promotions p ON o.promotion_id = p.id
            LEFT JOIN order_items oi ON o.id = oi.order_id
            WHERE 1=1
        `;
        let params = [];
        let paramIndex = 1;

        if (filters.member_id) {
            query += ` AND o.member_id = $${paramIndex}`;
            params.push(filters.member_id);
            paramIndex++;
        }

        if (filters.staff_id) {
            query += ` AND o.staff_id = $${paramIndex}`;
            params.push(filters.staff_id);
            paramIndex++;
        }

        if (filters.status) {
            query += ` AND o.status = $${paramIndex}`;
            params.push(filters.status);
            paramIndex++;
        }

        if (filters.payment_status) {
            query += ` AND o.payment_status = $${paramIndex}`;
            params.push(filters.payment_status);
            paramIndex++;
        }

        if (filters.promotion_id) {
            query += ` AND o.promotion_id = $${paramIndex}`;
            params.push(filters.promotion_id);
            paramIndex++;
        }

        if (filters.start_date) {
            query += ` AND DATE(o.order_date) >= $${paramIndex}`;
            params.push(filters.start_date);
            paramIndex++;
        }

        if (filters.end_date) {
            query += ` AND DATE(o.order_date) <= $${paramIndex}`;
            params.push(filters.end_date);
            paramIndex++;
        }

        query += ` GROUP BY o.id, m.full_name, s.full_name, p.code ORDER BY o.order_date DESC`;

        console.log('SQL Query:', query);
        console.log('Query params:', params);

        try {
            const result = await pool.query(query, params);
            console.log('Query result count:', result.rows.length);
            return result.rows;
        } catch (error) {
            console.error('SQL Error in getAllOrders:', error);
            console.error('Query:', query);
            console.error('Params:', params);
            throw error;
        }
    }

    async getOrderById(id) {
        const client = await pool.connect();
        try {
            // Get order with member and staff info
            const orderResult = await client.query(`
                SELECT o.*, 
                       m.full_name as member_name, m.phone as member_phone,
                       s.full_name as staff_name,
                       p.code as promotion_code, p.name as promotion_name, 
                       p.discount_amount as promotion_discount,
                       p.discount_type as promotion_discount_type
                FROM orders o
                LEFT JOIN users m ON o.member_id = m.id
                LEFT JOIN users s ON o.staff_id = s.id
                LEFT JOIN promotions p ON o.promotion_id = p.id
                WHERE o.id = $1
            `, [id]);

            if (orderResult.rows.length === 0) {
                return null;
            }

            const order = orderResult.rows[0];

            // Get order items with product info
            const itemsResult = await client.query(`
                SELECT oi.*, p.name as product_name, p.unit, p.barcode
                FROM order_items oi
                JOIN products p ON oi.product_id = p.id
                WHERE oi.order_id = $1
                ORDER BY oi.id
            `, [id]);

            order.items = itemsResult.rows;
            return order;
        } finally {
            client.release();
        }
    }

    async updateOrderStatus(id, status, payment_status = null) {
        console.log('=== ORDER REPO - UPDATE STATUS ===');
        console.log('ID:', id);
        console.log('Status:', status);
        console.log('Payment Status:', payment_status);
        
        // Validate input
        if (!id || isNaN(id)) {
            throw new Error('ID đơn hàng không hợp lệ: ' + id);
        }
        
        if (!status) {
            throw new Error('Trạng thái đơn hàng không được để trống');
        }
        
        let query = "UPDATE orders SET status = $1, updated_at = CURRENT_TIMESTAMP";
        let params = [status];

        if (payment_status !== null && payment_status !== undefined && payment_status !== '') {
            query += ", payment_status = $2";
            params.push(payment_status);
        }

        query += " WHERE id = $" + (params.length + 1) + " RETURNING *";
        params.push(id);

        console.log('Query:', query);
        console.log('Params:', params);

        try {
            const result = await pool.query(query, params);
            console.log('Update result:', result.rows[0]);
            
            if (!result.rows[0]) {
                throw new Error('Không tìm thấy đơn hàng với ID: ' + id);
            }
            
            return result.rows[0];
        } catch (error) {
            console.error('SQL Error in updateOrderStatus:');
            console.error('Query:', query);
            console.error('Params:', params);
            console.error('Error code:', error.code);
            console.error('Error detail:', error.detail);
            console.error('Error hint:', error.hint);
            console.error('Error message:', error.message);
            throw error;
        }
    }

    async getOrderItems(order_id) {
        const result = await pool.query(`
            SELECT oi.*, p.name as product_name, p.unit, p.barcode
            FROM order_items oi
            JOIN products p ON oi.product_id = p.id
            WHERE oi.order_id = $1
            ORDER BY oi.id
        `, [order_id]);
        return result.rows;
    }

    async getSalesReport(start_date, end_date) {
        const result = await pool.query(`
            SELECT 
                DATE(o.order_date) as sale_date,
                COUNT(*) as total_orders,
                SUM(o.total_amount) as total_revenue,
                SUM(o.subtotal) as total_subtotal,
                SUM(o.discount_amount) as total_discount,
                AVG(o.total_amount) as avg_order_value,
                COUNT(DISTINCT o.member_id) as unique_customers
            FROM orders o
            WHERE DATE(o.order_date) >= $1 AND DATE(o.order_date) <= $2
                AND o.status = 'COMPLETED'
            GROUP BY DATE(o.order_date)
            ORDER BY sale_date
        `, [start_date, end_date]);
        return result.rows;
    }

    async getTopSellingProducts(start_date, end_date, limit = 10) {
        const result = await pool.query(`
            SELECT 
                p.id,
                p.name,
                p.category_id,
                pc.name as category_name,
                SUM(oi.quantity) as total_sold,
                SUM(oi.total_price) as total_revenue,
                AVG(oi.unit_price) as avg_price
            FROM products p
            JOIN order_items oi ON p.id = oi.product_id
            JOIN orders o ON oi.order_id = o.id
            LEFT JOIN product_categories pc ON p.category_id = pc.id
            WHERE DATE(o.order_date) >= $1 AND DATE(o.order_date) <= $2
                AND o.status = 'COMPLETED'
            GROUP BY p.id, p.name, p.category_id, pc.name
            ORDER BY total_sold DESC
            LIMIT $3
        `, [start_date, end_date, limit]);
        return result.rows;
    }

    async generateOrderNumber() {
        const prefix = 'ORD';
        const today = new Date().toISOString().split('T')[0].replace(/-/g, '');
        
        const result = await pool.query(`
            SELECT COUNT(*) as count 
            FROM orders 
            WHERE order_number LIKE $1
        `, [`${prefix}${today}%`]);

        const count = result.rows[0].count;
        const sequence = String(count + 1).padStart(4, '0');
        return `${prefix}${today}${sequence}`;
    }

    async getMemberOrderHistory(member_id) {
        const result = await pool.query(`
            SELECT o.*, COUNT(oi.id) as item_count
            FROM orders o
            LEFT JOIN order_items oi ON o.id = oi.order_id
            WHERE o.member_id = $1
            GROUP BY o.id
            ORDER BY o.order_date DESC
            LIMIT 10
        `, [member_id]);
        return result.rows;
    }
}

module.exports = new OrderRepo();