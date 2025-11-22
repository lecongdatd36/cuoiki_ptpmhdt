const { Pool } = require('pg');
const bcrypt = require('bcryptjs');

const pool = new Pool({
    host: 'localhost',
    user: 'postgres',
    password: '10022004',
    database: 'gym_db',
    port: 5432
});

async function createTestUser() {
    try {
        // Create user
        const hashedPassword = await bcrypt.hash('test123', 10);
        const userResult = await pool.query(
            'INSERT INTO users (email, password, full_name, phone, role, created_at) VALUES ($1, $2, $3, $4, $5, NOW()) RETURNING id',
            ['testcheckout@gmail.com', hashedPassword, 'Test Checkout User', '0900000000', 'MEMBER']
        );

        const userId = userResult.rows[0].id;
        console.log(`✅ Created user with ID: ${userId}`);

        // Create membership with plan 2 (30 sessions) - active
        const membershipResult = await pool.query(
            `INSERT INTO memberships (member_id, plan_id, start_date, end_date, remaining_sessions, status, created_at) 
             VALUES ($1, $2, $3, $4, $5, 'active', NOW()) RETURNING id`,
            [userId, 2, '2024-11-01', '2024-12-31', 30]
        );

        const membershipId = membershipResult.rows[0].id;
        console.log(`✅ Created membership with ID: ${membershipId}`);

        console.log('✅ Test user created successfully!');
        console.log('📧 Email: testcheckout@gmail.com');
        console.log('🔑 Password: test123');
        console.log('📅 Membership: 30 sessions, expires 2024-12-31');

    } catch (error) {
        console.error('❌ Error creating test user:', error.message);
    } finally {
        await pool.end();
    }
}

createTestUser();