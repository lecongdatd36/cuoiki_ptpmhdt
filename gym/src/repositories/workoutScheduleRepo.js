const pool = require('../db/pool');

class WorkoutScheduleRepo {
    // Create new workout schedule
    async create(scheduleData) {
        const {
            member_id,
            workout_date,
            start_time,
            end_time,
            workout_type,
            trainer_id,
            notes,
            status = 'scheduled'
        } = scheduleData;

        const result = await pool.query(
            `INSERT INTO workout_schedules 
             (member_id, workout_date, start_time, end_time, workout_type, trainer_id, notes, status)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
             RETURNING *`,
            [member_id, workout_date, start_time, end_time, workout_type, trainer_id, notes, status]
        );

        return result.rows[0];
    }

    // Get schedule by ID with member and trainer info
    async getById(id) {
        const result = await pool.query(`
            SELECT 
                ws.*,
                u1.full_name as member_name,
                u1.phone as member_phone,
                u2.full_name as trainer_name,
                u2.phone as trainer_phone
            FROM workout_schedules ws
            LEFT JOIN users u1 ON ws.member_id = u1.id
            LEFT JOIN users u2 ON ws.trainer_id = u2.id
            WHERE ws.id = $1
        `, [id]);

        return result.rows[0];
    }

    // Get schedules by user (member or trainer)
    async getSchedulesByUser(userId, options = {}) {
        const { date_from, date_to, status } = options;
        
        let query = `
            SELECT 
                ws.*,
                u1.full_name as member_name,
                u1.phone as member_phone,
                u2.full_name as trainer_name,
                u2.phone as trainer_phone
            FROM workout_schedules ws
            LEFT JOIN users u1 ON ws.member_id = u1.id
            LEFT JOIN users u2 ON ws.trainer_id = u2.id
            WHERE (ws.member_id = $1 OR ws.trainer_id = $1)
        `;
        
        const params = [userId];
        let paramIndex = 2;

        if (date_from) {
            query += ` AND ws.workout_date >= $${paramIndex}`;
            params.push(date_from);
            paramIndex++;
        }

        if (date_to) {
            query += ` AND ws.workout_date <= $${paramIndex}`;
            params.push(date_to);
            paramIndex++;
        }

        if (status) {
            query += ` AND ws.status = $${paramIndex}`;
            params.push(status);
            paramIndex++;
        }

        query += ` ORDER BY ws.workout_date ASC, ws.start_time ASC`;

        const result = await pool.query(query, params);
        return result.rows;
    }

    // Get all schedules (for admin/staff)
    async getAllSchedules(options = {}) {
        const { date_from, date_to, status } = options;
        
        let query = `
            SELECT 
                ws.*,
                u1.full_name as member_name,
                u1.phone as member_phone,
                u2.full_name as trainer_name,
                u2.phone as trainer_phone
            FROM workout_schedules ws
            LEFT JOIN users u1 ON ws.member_id = u1.id
            LEFT JOIN users u2 ON ws.trainer_id = u2.id
            WHERE 1=1
        `;
        
        const params = [];
        let paramIndex = 1;

        if (date_from) {
            query += ` AND ws.workout_date >= $${paramIndex}`;
            params.push(date_from);
            paramIndex++;
        }

        if (date_to) {
            query += ` AND ws.workout_date <= $${paramIndex}`;
            params.push(date_to);
            paramIndex++;
        }

        if (status) {
            query += ` AND ws.status = $${paramIndex}`;
            params.push(status);
            paramIndex++;
        }

        query += ` ORDER BY ws.workout_date ASC, ws.start_time ASC`;

        const result = await pool.query(query, params);
        return result.rows;
    }

    // Get schedules by date
    async getSchedulesByDate(date, facility_id = null) {
        let query = `
            SELECT 
                ws.*,
                u1.full_name as member_name,
                u1.phone as member_phone,
                u2.full_name as trainer_name,
                u2.phone as trainer_phone,
                f.name as facility_name,
                f.location as facility_location,
                f.facility_type
            FROM workout_schedules ws
            LEFT JOIN users u1 ON ws.member_id = u1.id
            LEFT JOIN users u2 ON ws.trainer_id = u2.id
            LEFT JOIN facilities f ON ws.facility_id = f.id
            WHERE ws.workout_date = $1
        `;
        
        const params = [date];
        let paramIndex = 2;

        if (facility_id) {
            query += ` AND ws.facility_id = $${paramIndex}`;
            params.push(facility_id);
            paramIndex++;
        }

        query += ` ORDER BY ws.start_time ASC`;

        const result = await pool.query(query, params);
        return result.rows;
    }

    // Get conflicting schedules
    async getConflictingSchedules(userId, workoutDate, startTime, endTime, excludeId = null) {
        let query = `
            SELECT * FROM workout_schedules
            WHERE (member_id = $1 OR trainer_id = $1)
            AND workout_date = $2
            AND status = 'scheduled'
            AND (
                (start_time < $4 AND end_time > $3) OR
                (start_time >= $3 AND start_time < $4)
            )
        `;
        
        const params = [userId, workoutDate, startTime, endTime];
        
        if (excludeId) {
            query += ` AND id != $5`;
            params.push(excludeId);
        }

        const result = await pool.query(query, params);
        return result.rows;
    }

    // Update schedule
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
            throw new Error('No fields to update');
        }

        values.push(id);
        const query = `
            UPDATE workout_schedules 
            SET ${fields.join(', ')}, updated_at = CURRENT_TIMESTAMP
            WHERE id = $${paramIndex}
            RETURNING *
        `;

        const result = await pool.query(query, values);
        return result.rows[0];
    }

    // Delete schedule (soft delete by updating status)
    async delete(id) {
        const result = await pool.query(
            'UPDATE workout_schedules SET status = $1 WHERE id = $2 RETURNING *',
            ['cancelled', id]
        );

        return result.rows[0];
    }

    // Get upcoming schedules (for notifications)
    async getUpcomingSchedules(hours = 24, facility_id = null) {
        let query = `
            SELECT 
                ws.*,
                u1.full_name as member_name,
                u1.phone as member_phone,
                u2.full_name as trainer_name,
                u2.phone as trainer_phone,
                f.name as facility_name,
                f.location as facility_location,
                f.facility_type
            FROM workout_schedules ws
            LEFT JOIN users u1 ON ws.member_id = u1.id
            LEFT JOIN users u2 ON ws.trainer_id = u2.id
            LEFT JOIN facilities f ON ws.facility_id = f.id
            WHERE ws.status = 'scheduled'
            AND ws.workout_date = CURRENT_DATE
            AND ws.start_time <= CURRENT_TIME + INTERVAL '${hours} hours'
            AND ws.start_time > CURRENT_TIME
        `;
        
        const params = [];
        let paramIndex = 1;

        if (facility_id) {
            query += ` AND ws.facility_id = $${paramIndex}`;
            params.push(facility_id);
            paramIndex++;
        }

        query += ` ORDER BY ws.start_time ASC`;

        const result = await pool.query(query, params);
        return result.rows;
    }

    // Get schedule statistics
    async getScheduleStats(memberId, dateFrom, dateTo, facility_id = null) {
        let query = `
            SELECT 
                ws.status,
                COUNT(*) as count,
                COUNT(CASE WHEN ws.facility_id IS NOT NULL THEN 1 END) as facility_schedules
            FROM workout_schedules ws
            WHERE ws.member_id = $1
            AND ws.workout_date >= $2
            AND ws.workout_date <= $3
        `;
        
        const params = [memberId, dateFrom, dateTo];
        let paramIndex = 4;

        if (facility_id) {
            query += ` AND ws.facility_id = $${paramIndex}`;
            params.push(facility_id);
            paramIndex++;
        }

        query += ` GROUP BY ws.status`;

        const result = await pool.query(query, params);
        return result.rows;
    }
}

module.exports = new WorkoutScheduleRepo();