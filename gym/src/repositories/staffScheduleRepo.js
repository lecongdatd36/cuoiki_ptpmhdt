const pool = require("../db/pool");

// Loại bỏ tạo bảng runtime - bảng đã được tạo qua migration

async function getDateColumns() {
    const sql = `SELECT column_name FROM information_schema.columns WHERE table_schema='public' AND table_name='staff_schedules' AND column_name IN ('date','shift_date') ORDER BY CASE WHEN column_name='date' THEN 0 ELSE 1 END`;
    const rows = (await pool.query(sql)).rows;
    const cols = rows.map(r => r.column_name);
    return cols.length ? cols : ['date'];
}

exports.list = async () => {
    const q = `SELECT s.id, s.staff_id, COALESCE(s.date, s.shift_date) AS date, COALESCE(s.shift, s.shift_type) AS shift, s.start_time, s.end_time, s.status, u.full_name AS staff_name FROM staff_schedules s JOIN users u ON u.id=s.staff_id ORDER BY COALESCE(s.date, s.shift_date) DESC, s.start_time`;
    return (await pool.query(q)).rows;
};

exports.create = async (staff_id, date, shift, start_time, end_time, status) => {
    const dateCols = await getDateColumns();
    const cols = ['staff_id', ...dateCols, 'shift', 'start_time', 'end_time', 'status'];
    const placeholders = ['$1', ...dateCols.map(() => '$2'), '$3', '$4', '$5', '$6'];
    const q = `INSERT INTO staff_schedules(${cols.join(',')}) VALUES(${placeholders.join(',')}) RETURNING *`;
    return (await pool.query(q, [staff_id, date, shift, start_time, end_time, status || 'scheduled'])).rows[0];
};

exports.update = async (id, staff_id, date, shift, start_time, end_time, status) => {
    const dateCols = await getDateColumns();
    const sets = [`staff_id=$2`, ...dateCols.map(col => `${col}=$3`), `shift=$4`, `start_time=$5`, `end_time=$6`, `status=$7`];
    const q = `UPDATE staff_schedules SET ${sets.join(',')} WHERE id=$1 RETURNING *`;
    return (await pool.query(q, [id, staff_id, date, shift, start_time, end_time, status])).rows[0];
};

exports.remove = async (id) => {
    const q = `DELETE FROM staff_schedules WHERE id=$1 RETURNING *`;
    return (await pool.query(q, [id])).rows[0];
};