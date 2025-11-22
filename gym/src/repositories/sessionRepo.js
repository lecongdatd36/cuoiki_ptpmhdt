const pool = require("../db/pool");

// Loại bỏ tạo bảng runtime - bảng đã được tạo qua migration

exports.list = async () => {
    const q = `
        SELECT s.*, m.full_name AS member_name, t.full_name AS trainer_name,
               ws.workout_date, ws.workout_type, ws.facility_id
        FROM sessions s
        JOIN users m ON m.id = s.member_id
        LEFT JOIN users t ON t.id = s.trainer_id
        LEFT JOIN workout_schedules ws ON s.schedule_id = ws.id
        ORDER BY s.date DESC, s.start_time
    `;
    return (await pool.query(q)).rows;
};

exports.create = async (member_id, date, start_time, end_time, trainer_id, status, notes, schedule_id = null) => {
    const q = `
        INSERT INTO sessions(member_id, date, start_time, end_time, trainer_id, status, notes, schedule_id)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING *
    `;
    return (await pool.query(q, [member_id, date, start_time, end_time, trainer_id, status || 'scheduled', notes, schedule_id])).rows[0];
};

exports.update = async (id, member_id, date, start_time, end_time, trainer_id, status, notes, schedule_id = null) => {
    const q = `
        UPDATE sessions
        SET member_id = $2, date = $3, start_time = $4, end_time = $5, trainer_id = $6, status = $7, notes = $8, schedule_id = $9
        WHERE id = $1
        RETURNING *
    `;
    return (await pool.query(q, [id, member_id, date, start_time, end_time, trainer_id, status, notes, schedule_id])).rows[0];
};

exports.remove = async (id) => {
    const q = `DELETE FROM sessions WHERE id = $1 RETURNING *`;
    return (await pool.query(q, [id])).rows[0];
};

exports.getByMember = async (member_id) => {
    const q = `
        SELECT s.*, m.full_name AS member_name, t.full_name AS trainer_name,
               ws.workout_date, ws.workout_type, ws.facility_id
        FROM sessions s
        JOIN users m ON m.id = s.member_id
        LEFT JOIN users t ON t.id = s.trainer_id
        LEFT JOIN workout_schedules ws ON s.schedule_id = ws.id
        WHERE s.member_id = $1
        ORDER BY s.date DESC, s.start_time
    `;
    return (await pool.query(q, [member_id])).rows;
};

exports.getByDate = async (date) => {
    const q = `
        SELECT s.*, m.full_name AS member_name, t.full_name AS trainer_name,
               ws.workout_date, ws.workout_type, ws.facility_id
        FROM sessions s
        JOIN users m ON m.id = s.member_id
        LEFT JOIN users t ON t.id = s.trainer_id
        LEFT JOIN workout_schedules ws ON s.schedule_id = ws.id
        WHERE s.date = $1
        ORDER BY s.start_time
    `;
    return (await pool.query(q, [date])).rows;
};