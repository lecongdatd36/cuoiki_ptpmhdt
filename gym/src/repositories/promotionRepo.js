const pool = require("../db/pool");

async function ensureTables() {
    await pool.query(
        `CREATE TABLE IF NOT EXISTS promotions (
            id SERIAL PRIMARY KEY,
            code VARCHAR(50) UNIQUE NOT NULL,
            type VARCHAR(10) NOT NULL,
            value NUMERIC(12,2) NOT NULL,
            start_date TIMESTAMP,
            end_date TIMESTAMP,
            usage_limit INTEGER,
            used_count INTEGER NOT NULL DEFAULT 0,
            min_price NUMERIC(12,2) NOT NULL DEFAULT 0,
            applicable_type VARCHAR(10) NOT NULL DEFAULT 'ALL',
            active BOOLEAN NOT NULL DEFAULT TRUE
        )`
    );
}

ensureTables().catch(() => {});

exports.findByCode = async (code) => {
    const result = await pool.query(
        `SELECT * FROM promotions WHERE code=$1`,
        [code]
    );
    return result.rows[0];
};

exports.incrementUse = async (id) => {
    const result = await pool.query(
        `UPDATE promotions SET used_count=used_count+1 WHERE id=$1 RETURNING *`,
        [id]
    );
    return result.rows[0];
};

exports.create = async (p) => {
    const result = await pool.query(
        `INSERT INTO promotions(code,type,value,start_date,end_date,usage_limit,min_price,applicable_type,active)
         VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
        [p.code, p.type, p.value, p.start_date, p.end_date, p.usage_limit, p.min_price, p.applicable_type, p.active]
    );
    return result.rows[0];
};

exports.update = async (id, p) => {
    const result = await pool.query(
        `UPDATE promotions SET code=$2,type=$3,value=$4,start_date=$5,end_date=$6,usage_limit=$7,min_price=$8,applicable_type=$9,active=$10
         WHERE id=$1 RETURNING *`,
        [id, p.code, p.type, p.value, p.start_date, p.end_date, p.usage_limit, p.min_price, p.applicable_type, p.active]
    );
    return result.rows[0];
};

exports.list = async () => {
    const result = await pool.query(`SELECT * FROM promotions ORDER BY id DESC`);
    return result.rows;
};

exports.remove = async (id) => {
    const result = await pool.query(`DELETE FROM promotions WHERE id=$1 RETURNING *`, [id]);
    return result.rows[0];
};