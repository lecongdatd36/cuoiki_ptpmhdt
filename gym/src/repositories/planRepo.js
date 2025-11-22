const pool = require("../db/pool");

module.exports = {
    async getAll() {
        const result = await pool.query("SELECT * FROM membership_plans ORDER BY id DESC");
        return result.rows;
    },

    async getById(id) {
        const result = await pool.query(
            "SELECT * FROM membership_plans WHERE id=$1",
            [id]
        );
        return result.rows[0];
    },

    async create(name, price, duration_days, sessions_limit, description) {
        const result = await pool.query(
            `INSERT INTO membership_plans (name, price, duration_days, sessions_limit, description)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING *`,
            [name, price, duration_days, sessions_limit, description]
        );
        return result.rows[0];
    },

    async update(id, name, price, duration_days, sessions_limit, description) {
        const result = await pool.query(
            `UPDATE membership_plans
             SET name=$2, price=$3, duration_days=$4, sessions_limit=$5, description=$6
             WHERE id=$1
             RETURNING *`,
            [id, name, price, duration_days, sessions_limit, description]
        );
        return result.rows[0];
    },

    async remove(id) {
        const result = await pool.query("DELETE FROM membership_plans WHERE id=$1", [id]);
        return result.rowCount;
    }
};
