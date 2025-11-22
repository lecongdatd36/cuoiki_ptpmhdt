const pool = require("../db/pool");

// Loại bỏ tạo bảng runtime - bảng đã được tạo qua migration

exports.log = async (membership_id, action, old_values, new_values, actor_id = null) => {
    const result = await pool.query(
        `INSERT INTO membership_history (membership_id, action, old_values, new_values, actor_id)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [membership_id, action, old_values, new_values, actor_id]
    );
    return result.rows[0];
};

exports.listByMembership = async (membership_id) => {
    const result = await pool.query(
        `SELECT * FROM membership_history WHERE membership_id=$1 ORDER BY id DESC`,
        [membership_id]
    );
    return result.rows;
};