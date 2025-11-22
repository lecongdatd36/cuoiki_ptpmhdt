const pool = require('../db/pool');

class FacilityRepo {
    // Lấy tất cả facilities
    async getAll(options = {}) {
        const { status = null, type = null } = options;
        
        let query = `
            SELECT * FROM facilities 
            WHERE 1=1
        `;
        
        const params = [];
        let paramIndex = 1;

        if (status) {
            query += ` AND status = $${paramIndex}`;
            params.push(status);
            paramIndex++;
        }

        if (type) {
            query += ` AND facility_type = $${paramIndex}`;
            params.push(type);
            paramIndex++;
        }

        query += ` ORDER BY name ASC`;
        
        const result = await pool.query(query, params);
        return result.rows;
    }

    // Lấy facility theo ID
    async getById(id) {
        const result = await pool.query(
            'SELECT * FROM facilities WHERE id = $1',
            [id]
        );
        
        return result.rows[0];
    }

    // Tạo facility mới
    async create(facilityData) {
        const {
            name,
            description = null,
            location = null,
            capacity = 1,
            facility_type,
            status = 'active'
        } = facilityData;

        const result = await pool.query(
            `INSERT INTO facilities (name, description, location, capacity, facility_type, status)
             VALUES ($1, $2, $3, $4, $5, $6)
             RETURNING *`,
            [name, description, location, capacity, facility_type, status]
        );

        return result.rows[0];
    }

    // Cập nhật facility
    async update(id, updateData) {
        const fields = [];
        const values = [];
        let paramIndex = 1;

        Object.keys(updateData).forEach(key => {
            if (updateData[key] !== undefined) {
                fields.push(`${key} = $${paramIndex}`);
                values.push(updateData[key]);
                paramIndex++;
            }
        });

        if (fields.length === 0) {
            throw new Error('Không có trường nào để cập nhật');
        }

        values.push(id);
        const query = `
            UPDATE facilities 
            SET ${fields.join(', ')}, updated_at = CURRENT_TIMESTAMP
            WHERE id = $${paramIndex}
            RETURNING *
        `;

        const result = await pool.query(query, values);
        return result.rows[0];
    }

    // Xóa facility (soft delete)
    async delete(id) {
        const result = await pool.query(
            'UPDATE facilities SET status = $1 WHERE id = $2 RETURNING *',
            ['inactive', id]
        );
        
        return result.rows[0];
    }

    // Kiểm tra facility có conflict không
    async checkConflict(facilityId, date, startTime, endTime, excludeId = null) {
        const result = await pool.query(
            `SELECT COUNT(*) as count
             FROM workout_schedules
             WHERE facility_id = $1
             AND workout_date = $2
             AND status = 'scheduled'
             AND (
                 (start_time < $4 AND end_time > $3) OR
                 (start_time >= $3 AND start_time < $4)
             )
             AND ($5 IS NULL OR id != $5)`,
            [facilityId, date, startTime, endTime, excludeId]
        );
        
        return parseInt(result.rows[0].count) === 0;
    }

    // Lấy lịch sử sử dụng facility
    async getUsageHistory(facilityId, dateFrom, dateTo) {
        const result = await pool.query(`
            SELECT 
                ws.*,
                u1.full_name as member_name,
                u2.full_name as trainer_name
            FROM workout_schedules ws
            JOIN users u1 ON ws.member_id = u1.id
            LEFT JOIN users u2 ON ws.trainer_id = u2.id
            WHERE ws.facility_id = $1
            AND ws.workout_date >= $2
            AND ws.workout_date <= $3
            AND ws.status = 'scheduled'
            ORDER BY ws.workout_date ASC, ws.start_time ASC
        `, [facilityId, dateFrom, dateTo]);
        
        return result.rows;
    }

    // Thống kê sử dụng facility
    async getUsageStats(facilityId, dateFrom, dateTo) {
        const result = await pool.query(`
            SELECT 
                ws.workout_date,
                COUNT(*) as booking_count,
                SUM(EXTRACT(EPOCH FROM (ws.end_time - ws.start_time))/3600) as total_hours
            FROM workout_schedules ws
            WHERE ws.facility_id = $1
            AND ws.workout_date >= $2
            AND ws.workout_date <= $3
            AND ws.status = 'scheduled'
            GROUP BY ws.workout_date
            ORDER BY ws.workout_date ASC
        `, [facilityId, dateFrom, dateTo]);
        
        return result.rows;
    }

    // Lấy facilities còn trống trong khoảng thời gian
    async getAvailableFacilities(date, startTime, endTime, excludeId = null) {
        const result = await pool.query(`
            SELECT f.*, 
                   CASE 
                       WHEN ws.id IS NULL THEN true
                       ELSE false
                   END as is_available
            FROM facilities f
            LEFT JOIN workout_schedules ws ON (
                f.id = ws.facility_id 
                AND ws.workout_date = $1
                AND ws.status = 'scheduled'
                AND (
                    (ws.start_time < $3 AND ws.end_time > $2) OR
                    (ws.start_time >= $2 AND ws.start_time < $3)
                )
                AND ($4 IS NULL OR ws.id != $4)
            )
            WHERE f.status = 'active'
            GROUP BY f.id, ws.id
            ORDER BY f.name ASC
        `, [date, startTime, endTime, excludeId]);
        
        return result.rows;
    }
}

module.exports = new FacilityRepo();