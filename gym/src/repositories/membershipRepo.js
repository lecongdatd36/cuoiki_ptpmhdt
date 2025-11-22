const pool = require("../db/pool");

class MembershipRepository {
    async create(member_id, plan_id, start_date, end_date, remaining, payment_method) {
        const result = await pool.query(
            `INSERT INTO memberships (member_id, plan_id, start_date, end_date, remaining_sessions, payment_method)
             VALUES ($1, $2, $3, $4, $5, $6)
             RETURNING *`,
            [member_id, plan_id, start_date, end_date, remaining, payment_method]
        );
        return result.rows[0];
    }

    async getByMember(member_id) {
        const result = await pool.query(
            `SELECT m.*, p.name AS plan_name
             FROM memberships m
             JOIN membership_plans p ON p.id = m.plan_id
             WHERE member_id=$1
             ORDER BY m.id DESC`,
            [member_id]
        );
        return result.rows;
    }

    async getAll() {
        const result = await pool.query(
            `SELECT m.*, u.full_name AS member_name, p.name AS plan_name
             FROM memberships m
             JOIN users u ON u.id = m.member_id
             JOIN membership_plans p ON p.id = m.plan_id
             ORDER BY m.id DESC`
        );
        return result.rows;
    }

    async getById(id) {
        const result = await pool.query(
            `SELECT m.*, u.full_name AS member_name, p.name AS plan_name, p.duration_days, p.sessions_limit, p.price AS plan_price
             FROM memberships m
             JOIN users u ON u.id = m.member_id
             JOIN membership_plans p ON p.id = m.plan_id
             WHERE m.id=$1`,
            [id]
        );
        return result.rows[0];
    }

    async renew(id, end_date, remaining_sessions) {
        const result = await pool.query(
            `UPDATE memberships SET end_date=$2, remaining_sessions=$3 WHERE id=$1 RETURNING *`,
            [id, end_date, remaining_sessions]
        );
        return result.rows[0];
    }

    async upgrade(id, plan_id, start_date, end_date, remaining_sessions, payment_method) {
        const result = await pool.query(
            `UPDATE memberships 
             SET plan_id=$2, start_date=$3, end_date=$4, remaining_sessions=$5, payment_method=$6
             WHERE id=$1 RETURNING *`,
            [id, plan_id, start_date, end_date, remaining_sessions, payment_method]
        );
        return result.rows[0];
    }

    async transfer(id, new_member_id) {
        const result = await pool.query(
            `UPDATE memberships SET member_id=$2 WHERE id=$1 RETURNING *`,
            [id, new_member_id]
        );
        return result.rows[0];
    }

    async remove(id) {
        const result = await pool.query(
            `DELETE FROM memberships WHERE id=$1 RETURNING *`,
            [id]
        );
        return result.rows[0];
    }

    async getValidMembership(member_id, date) {
        console.log('DEBUG getValidMembership: member_id:', member_id, 'date:', date);

        // Fix timezone issue - use current timestamp instead of date comparison
        const now = new Date();
        
        // Fix: Use correct table name membership_plans instead of plans
        const result = await pool.query(
            `SELECT m.*, p.name AS plan_name, p.sessions_limit
             FROM memberships m
             JOIN membership_plans p ON p.id = m.plan_id
             WHERE m.member_id = $1 
             AND m.start_date <= NOW()
             AND m.end_date >= NOW()
             AND m.status = 'ACTIVE'
             AND (
                 -- Unlimited sessions (sessions_limit is null or -1)
                 p.sessions_limit IS NULL OR p.sessions_limit = -1 OR
                 -- Limited sessions but still has remaining sessions
                 (p.sessions_limit > 0 AND (m.remaining_sessions > 0 OR m.remaining_sessions IS NULL))
             )
             ORDER BY m.end_date DESC
             LIMIT 1`,
            [member_id]
        );

        console.log('DEBUG getValidMembership: Query result:', result.rows[0]);
        console.log('DEBUG getValidMembership: Current time:', now.toISOString());
        return result.rows[0];
    }

    // Decrement remaining sessions for session-based memberships
    async decrementRemainingSessions(membershipId) {
        const result = await pool.query(
            `UPDATE memberships 
             SET remaining_sessions = remaining_sessions - 1 
             WHERE id = $1 
             RETURNING *`,
            [membershipId]
        );
        return result.rows[0];
    }
}

module.exports = new MembershipRepository();