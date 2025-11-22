const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT
});

async function createAdmin() {
    try {
        // Check if admin already exists
        const checkQuery = 'SELECT * FROM users WHERE email = $1';
        const checkResult = await pool.query(checkQuery, ['superadmin@example.com']);
        
        if (checkResult.rows.length > 0) {
            console.log('Admin user already exists');
            return;
        }
        
        // Create admin user
        const bcrypt = require('bcryptjs');
        const hash = await bcrypt.hash('admin123', 10);
        
        const insertQuery = `
            INSERT INTO users (full_name, email, password, phone, role) 
            VALUES ($1, $2, $3, $4, 'ADMIN')
        `;
        
        await pool.query(insertQuery, ['Super Admin', 'superadmin@example.com', hash, '0123456789']);
        
        console.log('Admin user created successfully!');
        console.log('Email: superadmin@example.com');
        console.log('Password: admin123');
        console.log('Role: ADMIN');
        
    } catch (error) {
        console.error('Error creating admin:', error);
    } finally {
        await pool.end();
    }
}

createAdmin();