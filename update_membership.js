const { Pool } = require('pg');

const pool = new Pool({
    host: 'localhost',
    user: 'postgres',
    password: '10022004',
    database: 'gym_db',
    port: 5432
});

async function updateMembership() {
    try {
        // Update membership with current date range
        const result = await pool.query(
            `UPDATE memberships 
             SET start_date = $1, end_date = $2 
             WHERE member_id = $3 
             RETURNING *`,
            ['2024-11-22', '2024-12-31', 39]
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

updateMembership();