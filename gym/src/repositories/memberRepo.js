const pool = require("../db/pool");

exports.getAll = async () => {
    const q = 'SELECT id, full_name, email, phone, role, status FROM users WHERE role = $1 ORDER BY id DESC';
    return (await pool.query(q, ['MEMBER'])).rows;
};

exports.getByQR = async (qr_code) => {
    // For now, we'll use a simple approach - QR code contains member ID
    // In production, you might want to use a proper QR code with encryption
    try {
        // QR code format: MEMBER_{member_id}_{timestamp}
        const parts = qr_code.split('_');
        if (parts.length >= 2 && parts[0] === 'MEMBER') {
            const memberId = parseInt(parts[1]);
            if (!isNaN(memberId)) {
                return await exports.getById(memberId);
            }
        }
        return null;
    } catch (error) {
        console.error('Error parsing QR code:', error);
        return null;
    }
};

exports.generateQRCode = async (member_id) => {
    // Generate a simple QR code containing member ID and timestamp
    // Format: MEMBER_{member_id}_{timestamp}
    const timestamp = Date.now();
    return `MEMBER_${member_id}_${timestamp}`;
};

exports.getMembersWithValidMembership = async (date) => {
    const q = `
        SELECT DISTINCT u.id, u.full_name, u.email, u.phone, u.status,
               m.plan_name, m.end_date, m.remaining_sessions
        FROM users u
        INNER JOIN (
            SELECT m.member_id, p.name as plan_name, m.end_date, m.remaining_sessions,
                   ROW_NUMBER() OVER (PARTITION BY m.member_id ORDER BY m.end_date DESC) as rn
            FROM memberships m
            JOIN membership_plans p ON p.id = m.plan_id
            WHERE m.start_date <= $1 AND m.end_date >= $1
            AND (p.sessions_limit = -1 OR m.remaining_sessions > 0)
        ) m ON m.member_id = u.id
        WHERE u.role = 'MEMBER' AND m.rn = 1
        ORDER BY u.full_name
    `;
    return (await pool.query(q, [date])).rows;
};

exports.getById = async (id) => {
    const q = `
        SELECT id, full_name, email, phone, role, status
        FROM users 
        WHERE id = $1 AND role = 'MEMBER'
    `;
    return (await pool.query(q, [id])).rows[0];
};

exports.findByEmail = async (email) => {
    const q = `SELECT * FROM users WHERE email=$1`;
    const result = await pool.query(q, [email]);
    return result.rows[0];
};

exports.create = async (full_name, email, password, phone) => {
    const q = `
        INSERT INTO users (full_name, email, password, phone, role)
        VALUES ($1, $2, $3, $4, 'MEMBER')
    `;
    return pool.query(q, [full_name, email, password, phone]);
};

exports.update = async (id, full_name, phone, password) => {
    if (password) {
        const q = `
            UPDATE users SET full_name=$1, phone=$2, password=$3
            WHERE id=$4 AND role='MEMBER'
        `;
        return pool.query(q, [full_name, phone, password, id]);
    } else {
        const q = `
            UPDATE users SET full_name=$1, phone=$2
            WHERE id=$3 AND role='MEMBER'
        `;
        return pool.query(q, [full_name, phone, id]);
    }
};

exports.remove = async (id) => {
    // Ép xoá tất cả dữ liệu liên quan trước khi xoá user
    const queries = [
        // Xoá từ bảng con trước
        'DELETE FROM membership_history WHERE membership_id IN (SELECT id FROM memberships WHERE member_id=$1)',
        'DELETE FROM memberships WHERE member_id=$1',
        'DELETE FROM sessions WHERE member_id=$1',
        'DELETE FROM workout_schedules WHERE member_id=$1',
        'DELETE FROM check_ins WHERE member_id=$1',
        'DELETE FROM transactions WHERE member_id=$1',
        'DELETE FROM orders WHERE member_id=$1',
        // Cuối cùng xoá user
        'DELETE FROM users WHERE id=$1 AND role=\'MEMBER\''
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