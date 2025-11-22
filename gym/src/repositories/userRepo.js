const pool = require("../db/pool");

exports.findByEmail = async (email) => {
    const q = "SELECT * FROM users WHERE email=$1";
    const result = await pool.query(q, [email]);
    return result.rows[0];
};

exports.findById = async (id) => {
    const q = "SELECT * FROM users WHERE id=$1";
    const result = await pool.query(q, [id]);
    return result.rows[0];
};

exports.createMember = async (full_name, email, password, phone) => {
    const q = `
        INSERT INTO users (full_name, email, password, phone, role)
        VALUES ($1, $2, $3, $4, 'MEMBER')
    `;
    return pool.query(q, [full_name, email, password, phone]);
};

exports.createUser = async (full_name, email, password, phone, role) => {
    const q = `
        INSERT INTO users (full_name, email, password, phone, role)
        VALUES ($1, $2, $3, $4, $5)
    `;
    return pool.query(q, [full_name, email, password, phone, role]);
};

exports.updatePassword = async (id, password) => {
    const q = `UPDATE users SET password=$1 WHERE id=$2`;
    return pool.query(q, [password, id]);
};

exports.updateProfile = async (id, full_name, phone) => {
    const q = `UPDATE users SET full_name=$1, phone=$2 WHERE id=$3`;
    return pool.query(q, [full_name, phone, id]);
};