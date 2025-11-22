const pool = require("../db/pool");

// Tạo bảng nếu chưa tồn tại
async function ensureTable() {
    // Tạo bảng với cấu trúc mới
    await pool.query(`
        CREATE TABLE IF NOT EXISTS check_ins (
            id SERIAL PRIMARY KEY,
            member_id INTEGER NOT NULL REFERENCES users(id),
            check_in_date DATE NOT NULL,
            check_in_time TIME NOT NULL,
            check_out_time TIME,
            qr_code VARCHAR(100),
            status VARCHAR(20) DEFAULT 'checked_in',
            notes TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    `);

    // Thêm cột check_out_time nếu chưa có
    try {
        await pool.query(`ALTER TABLE check_ins ADD COLUMN IF NOT EXISTS check_out_time TIME`);
    } catch (e) {
        // Column might already exist
    }

    // Tạo index cho hiệu suất
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_check_ins_member_date ON check_ins(member_id, check_in_date)`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_check_ins_qr ON check_ins(qr_code)`);
}
ensureTable().catch(console.error);

exports.create = async (member_id, check_in_date, check_in_time, qr_code, notes = null) => {
    const result = await pool.query(
        `INSERT INTO check_ins (member_id, check_in_date, check_in_time, qr_code, notes, check_out_time) 
         VALUES ($1, $2, $3, $4, $5, NULL) RETURNING *`,
        [member_id, check_in_date, check_in_time, qr_code, notes]
    );
    return result.rows[0];
};

exports.findByQR = async (qr_code) => {
    const result = await pool.query(
        `SELECT * FROM check_ins WHERE qr_code = $1`,
        [qr_code]
    );
    return result.rows[0];
};

exports.findByMemberAndDate = async (member_id, check_in_date) => {
    const result = await pool.query(
        `SELECT * FROM check_ins WHERE member_id = $1 AND check_in_date = $2 ORDER BY check_in_time DESC LIMIT 1`,
        [member_id, check_in_date]
    );
    return result.rows[0];
};

exports.findUncheckedCheckin = async (member_id) => {
    const result = await pool.query(
        `SELECT * FROM check_ins 
         WHERE member_id = $1 
         AND status = 'checked_in'
         AND check_in_date < CURRENT_DATE
         ORDER BY check_in_date DESC 
         LIMIT 1`,
        [member_id]
    );
    return result.rows[0];
};

exports.listByDate = async (check_in_date) => {
    const result = await pool.query(
        `SELECT c.*, u.full_name, u.email 
         FROM check_ins c
         JOIN users u ON u.id = c.member_id
         WHERE c.check_in_date = $1
         ORDER BY c.check_in_time DESC`,
        [check_in_date]
    );
    return result.rows;
};

exports.listByMember = async (member_id) => {
    const result = await pool.query(
        `SELECT c.*, u.full_name, u.email 
         FROM check_ins c
         JOIN users u ON u.id = c.member_id
         WHERE c.member_id = $1
         ORDER BY c.check_in_date DESC, c.check_in_time DESC`,
        [member_id]
    );
    return result.rows;
};

exports.getTodayStats = async () => {
    const today = new Date().toISOString().split('T')[0];
    const result = await pool.query(
        `SELECT 
            COUNT(*) as total_checkins,
            COUNT(DISTINCT member_id) as unique_members,
            COUNT(CASE WHEN check_out_time IS NOT NULL THEN 1 END) as total_checkouts
         FROM check_ins 
         WHERE check_in_date = $1`,
        [today]
    );
    return result.rows[0];
};

exports.updateStatus = async (id, status) => {
    const result = await pool.query(
        `UPDATE check_ins SET status = $2 WHERE id = $1 RETURNING *`,
        [id, status]
    );
    return result.rows[0];
};

exports.checkout = async (id) => {
    const currentTime = new Date().toTimeString().split(' ')[0];
    const result = await pool.query(
        `UPDATE check_ins 
         SET status = 'checked_out', 
             check_out_time = $2 
         WHERE id = $1 
         RETURNING *`,
        [id, currentTime]
    );
    return result.rows[0];
};

exports.findCheckedInToday = async (member_id) => {
    const today = new Date().toISOString().split('T')[0];
    const result = await pool.query(
        `SELECT * FROM check_ins 
         WHERE member_id = $1 
         AND check_in_date = $2 
         AND check_out_time IS NULL
         ORDER BY check_in_time DESC`,
        [member_id, today]
    );
    return result.rows[0]; // Return the most recent one
};