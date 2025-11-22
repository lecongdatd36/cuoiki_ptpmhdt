const { Pool } = require('pg');

const pool = new Pool({
    host: 'localhost',
    user: 'postgres',
    password: '10022004',
    database: 'gym_db',
    port: 5432
});

async function fixMembershipStatus() {
    try {
        // Update membership status to uppercase ACTIVE
        const result = await pool.query(
            `UPDATE memberships 
             SET status = 'ACTIVE' 
             WHERE member_id = $1 
             RETURNING *`,
            [39]
        );
        
        if (result.rows.length > 0) {
            console.log('✅ Updated membership status:', result.rows[0]);
        } else {
            console.log('❌ No membership found for user 39');
        }

    } catch (error) {
        console.error('❌ Error updating membership status:', error.message);
    } finally {
        await pool.end();
    }
}

fixMembershipStatus();