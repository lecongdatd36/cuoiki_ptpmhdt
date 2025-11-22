const pool = require("../db/pool");

exports.getAll = async () => {
    const q = `
        SELECT id, full_name, email, phone, role, status
        FROM users
        WHERE role = 'STAFF' OR role = 'ADMIN'
        ORDER BY id DESC
    `;
    return (await pool.query(q)).rows;
};

exports.getTrainers = async () => {
    console.log('getTrainers query executing...');
    const q = `
        SELECT id, full_name, email, phone, role, status
        FROM users
        WHERE role = 'STAFF' AND status = 'active'
        ORDER BY full_name ASC
    `;
    const result = (await pool.query(q)).rows;
    console.log('getTrainers query result:', result);
    return result;
};

exports.getById = async (id) => {
    const q = `
        SELECT id, full_name, email, phone, role, status
        FROM users
        WHERE id = $1 AND (role='STAFF' OR role='ADMIN')
    `;
    return (await pool.query(q, [id])).rows[0];
};

exports.findByEmail = async (email) => {
    const q = `SELECT * FROM users WHERE email=$1`;
    return (await pool.query(q, [email])).rows[0];
};

exports.create = async (full_name, email, password, phone, role = 'STAFF', status = 'active') => {
    const q = `
        INSERT INTO users (full_name, email, password, phone, role, status)
        VALUES ($1, $2, $3, $4, $5, $6)
    `;
    return pool.query(q, [full_name, email, password, phone, role, status]);
};

exports.update = async (id, full_name, phone, password, role, status) => {
    if (password) {
        const q = `
            UPDATE users 
            SET full_name=$1, phone=$2, password=$3, role=$4, status=$5
            WHERE id=$6 AND (role='STAFF' OR role='ADMIN')
        `;
        return pool.query(q, [full_name, phone, password, role, status, id]);
    } else {
        const q = `
            UPDATE users 
            SET full_name=$1, phone=$2, role=$3, status=$4
            WHERE id=$5 AND (role='STAFF' OR role='ADMIN')
        `;
        return pool.query(q, [full_name, phone, role, status, id]);
    }
};

exports.remove = async (id) => {
    // Ép xoá tất cả dữ liệu liên quan của STAFF/ADMIN trước khi xoá user
    const queries = [
        // Xoá từ bảng con trước
        'DELETE FROM staff_schedules WHERE staff_id=$1',
        'DELETE FROM sessions WHERE trainer_id=$1',  // Nếu là trainer
        'DELETE FROM workout_schedules WHERE trainer_id=$1', // Nếu là trainer
        // Cuối cùng xoá user
        'DELETE FROM users WHERE id=$1 AND (role=\'STAFF\' OR role=\'ADMIN\')'
    ];
    
    // Chạy tất cả queries trong transaction
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        for (const query of queries) {
            await client.query(query, [id]);
        }
        await client.query('COMMIT');
        return { success: true };
    } catch (err) {
        await client.query('ROLLBACK');
        throw err;
    } finally {
        client.release();
    }
};