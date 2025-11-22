const pool = require("../db/pool");

class StatisticsRepo {
    // Doanh thu theo tháng
    async getRevenueByMonth(year, month) {
        const startDate = `${year}-${month.toString().padStart(2, '0')}-01`;
        const endDate = new Date(year, month, 0).toISOString().split('T')[0]; // Last day of month

        const result = await pool.query(`
            SELECT 
                DATE_TRUNC('month', t.created_at) as month,
                SUM(t.amount) as total_revenue,
                COUNT(*) as total_transactions,
                AVG(t.amount) as avg_transaction,
                SUM(CASE WHEN t.status = 'PAID' THEN t.amount ELSE 0 END) as paid_revenue,
                SUM(CASE WHEN t.status = 'PENDING' THEN t.amount ELSE 0 END) as pending_revenue
            FROM transactions t
            WHERE DATE(t.created_at) >= $1 AND DATE(t.created_at) <= $2
            GROUP BY DATE_TRUNC('month', t.created_at)
            ORDER BY month
        `, [startDate, endDate]);

        return result.rows[0] || {
            month: startDate,
            total_revenue: 0,
            total_transactions: 0,
            avg_transaction: 0,
            paid_revenue: 0,
            pending_revenue: 0
        };
    }

    // Doanh thu theo khoảng thời gian
    async getRevenueByDateRange(startDate, endDate) {
        const result = await pool.query(`
            SELECT 
                DATE(t.created_at) as date,
                SUM(t.amount) as daily_revenue,
                COUNT(*) as daily_transactions,
                SUM(CASE WHEN t.status = 'PAID' THEN t.amount ELSE 0 END) as paid_revenue
            FROM transactions t
            WHERE DATE(t.created_at) >= $1 AND DATE(t.created_at) <= $2
            GROUP BY DATE(t.created_at)
            ORDER BY date
        `, [startDate, endDate]);

        return result.rows;
    }

    // Doanh thu theo loại gói tập
    async getRevenueByPlan(startDate, endDate) {
        try {
            const result = await pool.query(`
                SELECT 
                    COALESCE(p.name, 'Không xác định') as plan_name,
                    COUNT(t.id) as transaction_count,
                    SUM(t.amount) as total_revenue,
                    AVG(t.amount) as avg_amount
                FROM transactions t
                LEFT JOIN memberships m ON t.membership_id = m.id
                LEFT JOIN membership_plans p ON m.plan_id = p.id
                WHERE DATE(t.created_at) >= $1 AND DATE(t.created_at) <= $2
                GROUP BY p.id, p.name
                ORDER BY total_revenue DESC
            `, [startDate, endDate]);
            
            return result.rows;
        } catch (error) {
            console.error("Error in getRevenueByPlan:", error);
            // Return empty array if error
            return [];
        }
    }

    // Doanh thu theo nhân viên (nếu có staff_id trong transactions)
    async getRevenueByStaff(startDate, endDate) {
        const result = await pool.query(`
            SELECT 
                u.full_name as staff_name,
                COUNT(t.id) as transaction_count,
                SUM(t.amount) as total_revenue,
                AVG(t.amount) as avg_amount
            FROM transactions t
            JOIN users u ON t.staff_id = u.id
            WHERE DATE(t.created_at) >= $1 AND DATE(t.created_at) <= $2
            GROUP BY u.id, u.full_name
            ORDER BY total_revenue DESC
        `, [startDate, endDate]);

        return result.rows;
    }

    // Thống kê tổng quát
    async getDashboardStats() {
        const today = new Date().toISOString().split('T')[0];
        const thisMonth = today.substring(0, 7); // YYYY-MM format

        const result = await pool.query(`
            SELECT 
                -- Tổng doanh thu hôm nay
                (SELECT COALESCE(SUM(amount), 0) 
                 FROM transactions 
                 WHERE DATE(created_at) = $1 AND status = 'PAID') as today_revenue,
                
                -- Tổng doanh thu tháng này
                (SELECT COALESCE(SUM(amount), 0) 
                 FROM transactions 
                 WHERE DATE(created_at) >= DATE_TRUNC('month', $1::date) 
                 AND status = 'PAID') as month_revenue,
                
                -- Tổng giao dịch hôm nay
                (SELECT COUNT(*) 
                 FROM transactions 
                 WHERE DATE(created_at) = $1) as today_transactions,
                
                -- Tổng giao dịch tháng này
                (SELECT COUNT(*) 
                 FROM transactions 
                 WHERE DATE(created_at) >= DATE_TRUNC('month', $1::date)) as month_transactions,
                
                -- Tổng giao dịch chờ xử lý
                (SELECT COUNT(*) 
                 FROM transactions 
                 WHERE status = 'PENDING') as pending_transactions,
                
                -- Tổng số hội viên mới trong tháng
                (SELECT COUNT(*) 
                 FROM users 
                 WHERE role = 'MEMBER' 
                 AND DATE(created_at) >= DATE_TRUNC('month', $1::date)) as new_members_this_month
        `, [today]);

        return result.rows[0];
    }

    // Top gói tập bán chạy
    async getTopSellingPlans(limit = 5, startDate, endDate) {
        const result = await pool.query(`
            SELECT 
                p.name as plan_name,
                p.price as plan_price,
                COUNT(m.id) as sales_count,
                SUM(t.amount) as total_revenue
            FROM membership_plans p
            JOIN memberships m ON p.id = m.plan_id
            JOIN transactions t ON m.id = t.membership_id
            WHERE DATE(t.created_at) >= $1 AND DATE(t.created_at) <= $2
            GROUP BY p.id, p.name, p.price
            ORDER BY sales_count DESC
            LIMIT $3
        `, [startDate, endDate, limit]);

        return result.rows;
    }

    // Xu hướng doanh thu (7 ngày gần đây)
    async getRevenueTrend(days = 7) {
        const result = await pool.query(`
            SELECT 
                DATE(created_at) as date,
                SUM(CASE WHEN status = 'PAID' THEN amount ELSE 0 END) as revenue,
                COUNT(*) as transactions
            FROM transactions
            WHERE DATE(created_at) >= CURRENT_DATE - INTERVAL '${days} days'
            GROUP BY DATE(created_at)
            ORDER BY date
        `);

        return result.rows;
    }
}

module.exports = new StatisticsRepo();