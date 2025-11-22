const pool = require("../db/pool");

// Loại bỏ tạo bảng runtime - bảng đã được tạo qua migration

exports.create = async (membership_id, type, amount, payment_method, meta = null, status = 'PENDING') => {
    const result = await pool.query(
        `INSERT INTO transactions (membership_id, type, amount, payment_method, meta, status)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *`,
        [membership_id, type, amount, payment_method, meta, status]
    );
    return result.rows[0];
};

exports.listByMembership = async (membership_id) => {
    const result = await pool.query(
        `SELECT * FROM transactions WHERE membership_id=$1 ORDER BY id DESC`,
        [membership_id]
    );
    return result.rows;
};

exports.updateStatus = async (id, status) => {
    const result = await pool.query(
        `UPDATE transactions SET status=$2 WHERE id=$1 RETURNING *`,
        [id, status]
    );
    return result.rows[0];
};

exports.createTransaction = async (transactionData) => {
    const result = await pool.query(
        `INSERT INTO transactions (membership_id, member_id, amount, payment_method, transaction_id, status, description, type, meta)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING *`,
        [
            transactionData.membership_id || null,
            transactionData.member_id || null,
            transactionData.amount,
            transactionData.payment_method,
            transactionData.transaction_id,
            transactionData.status,
            transactionData.description,
            transactionData.type || 'PAYMENT',
            transactionData.meta || null
        ]
    );
    return result.rows[0];
};

exports.getTransactionByOrderId = async (orderId) => {
    const result = await pool.query(
        `SELECT * FROM transactions WHERE meta->>'order_id' = $1 ORDER BY id DESC LIMIT 1`,
        [orderId]
    );
    return result.rows[0];
};