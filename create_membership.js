const { Pool } = require('pg');

const pool = new Pool({
    host: 'localhost',
    user: 'postgres',
    password: '10022004',
    database: 'gym_db',
    port: 5432
});

async function createMembership() {
    try {
        // Create membership with plan 2 (30 sessions) - active
        const membershipResult = await pool.query(
            `INSERT INTO memberships (member_id, plan_id, start_date, end_date, remaining_sessions, status, created_at) 
             VALUES ($1, $2, $3, $4, $5, 'active', NOW()) RETURNING id`,
            [39, 2, '2024-11-01', '2024-12-31', 30]
        );
        
        const membershipId = membershipResult.rows[0].id;
        console.log(`✅ Created membership with ID: ${membershipId}`);
        console.log('✅ Test user now has active membership!');
        console.log('📧 Email: testcheckout@gmail.com');
        console.log('🔑 Password: test123');
        console.log('📅 Membership: 30 sessions, expires 2024-12-31');

    } catch (error) {
        console.error('❌ Error creating membership:', error.message);
    } finally {
        await pool.end();
    }
}

createMembership();