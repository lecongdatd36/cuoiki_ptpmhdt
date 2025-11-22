const pool = require('../db/pool');

class NotificationRepo {
    // Tạo notification mới
    async create(notificationData) {
        const {
            recipient_id,
            type,
            title,
            message,
            entity_type = null,
            entity_id = null
        } = notificationData;

        const result = await pool.query(
            `INSERT INTO notifications (recipient_id, type, title, message, entity_type, entity_id)
             VALUES ($1, $2, $3, $4, $5, $6)
             RETURNING *`,
            [recipient_id, type, title, message, entity_type, entity_id]
        );

        return result.rows[0];
    }

    // Lấy notifications cho user
    async getByUserId(userId, options = {}) {
        const { limit = 20, offset = 0, is_read = null, type = null } = options;
        
        let query = `
            SELECT n.*, u.full_name as recipient_name
            FROM notifications n
            JOIN users u ON n.recipient_id = u.id
            WHERE n.recipient_id = $1
        `;
        
        const params = [userId];
        let paramIndex = 2;

        if (is_read !== null) {
            query += ` AND n.is_read = $${paramIndex}`;
            params.push(is_read);
            paramIndex++;
        }

        if (type) {
            query += ` AND n.type = $${paramIndex}`;
            params.push(type);
            paramIndex++;
        }

        query += ` ORDER BY n.created_at DESC`;
        
        if (limit) {
            query += ` LIMIT $${paramIndex}`;
            params.push(limit);
            paramIndex++;
            
            if (offset) {
                query += ` OFFSET $${paramIndex}`;
                params.push(offset);
            }
        }

        const result = await pool.query(query, params);
        return result.rows;
    }

    // Đếm số notification chưa đọc
    async countUnread(userId) {
        const result = await pool.query(
            `SELECT COUNT(*) as count 
             FROM notifications 
             WHERE recipient_id = $1 AND is_read = false`,
            [userId]
        );
        
        return parseInt(result.rows[0].count);
    }

    // Đánh dấu đã đọc
    async markAsRead(notificationId, userId) {
        const result = await pool.query(
            `UPDATE notifications 
             SET is_read = true, read_at = CURRENT_TIMESTAMP 
             WHERE id = $1 AND recipient_id = $2
             RETURNING *`,
            [notificationId, userId]
        );
        
        return result.rows[0];
    }

    // Đánh dấu đọc tất cả
    async markAllAsRead(userId) {
        const result = await pool.query(
            `UPDATE notifications 
             SET is_read = true, read_at = CURRENT_TIMESTAMP 
             WHERE recipient_id = $1 AND is_read = false
             RETURNING COUNT(*) as count`,
            [userId]
        );
        
        return { count: parseInt(result.rows[0]?.count || 0) };
    }

    // Xóa notification
    async delete(notificationId, userId) {
        const result = await pool.query(
            `DELETE FROM notifications 
             WHERE id = $1 AND recipient_id = $2
             RETURNING *`,
            [notificationId, userId]
        );
        
        return result.rows[0];
    }

    // Lấy notification theo entity (để tránh duplicate)
    async getByEntity(userId, entityType, entityId) {
        const result = await pool.query(
            `SELECT * FROM notifications 
             WHERE recipient_id = $1 
             AND entity_type = $2 
             AND entity_id = $3
             ORDER BY created_at DESC
             LIMIT 1`,
            [userId, entityType, entityId]
        );
        
        return result.rows[0];
    }

    // Tạo notification cho nhiều users
    async createBulk(notifications) {
        const values = notifications.map(n => 
            `(${n.recipient_id}, '${n.type}', '${n.title}', '${n.message}', ${n.entity_type ? `'${n.entity_type}'` : 'NULL'}, ${n.entity_id || 'NULL'})`
        ).join(',');

        const result = await pool.query(
            `INSERT INTO notifications (recipient_id, type, title, message, entity_type, entity_id)
             VALUES ${values}
             RETURNING *`
        );

        return result.rows;
    }

    // Xóa notification cũ (older than X days)
    async cleanup(olderThanDays = 30) {
        const result = await pool.query(
            `DELETE FROM notifications 
             WHERE created_at < CURRENT_DATE - INTERVAL '${olderThanDays} days'
             RETURNING COUNT(*) as count`
        );
        
        return { count: parseInt(result.rows[0]?.count || 0) };
    }
}

module.exports = new NotificationRepo();