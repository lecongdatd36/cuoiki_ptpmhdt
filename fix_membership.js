const { Pool } = require('pg');

const pool = new Pool({
    host: 'localhost',
    user: 'postgres',
    password: '10022004',
    database: 'gym_db',
    port: 5432
});

async function updateMembershipEndDate() {
    try {
        // Update membership with extended end date (next year)
        const result = await pool.query(
            `UPDATE memberships 
             SET end_date = $1 
             WHERE member_id = $2 
             RETURNING *`,
            ['2025-12-31', 39]
        );
        
        if (result.rows.length > 0) {
            console.log('✅ Updated membership:', result.rows[0]);
        } else {
            console.log('❌ No membership found for user 39');
        }

    } catch (error) {
        console.error('❌ Error updating membership:', error.message);
    } finally {
        await pool.end();
    }
}

updateMembershipEndDate();