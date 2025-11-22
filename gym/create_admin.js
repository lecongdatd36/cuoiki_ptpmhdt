const bcrypt = require("bcryptjs");
const pool = require("./src/db/pool");

async function createAdmin() {
    try {
        const email = "admin@admin.com";
        const password = "admin123";
        const full_name = "System Admin";
        const phone = "0123456789";

        // Check if admin already exists
        const existing = await pool.query("SELECT * FROM users WHERE email = $1", [email]);
        if (existing.rows.length > 0) {
            console.log("Admin user already exists!");
            return;
        }

        // Hash password
        const hash = await bcrypt.hash(password, 10);

        // Create admin user
        const result = await pool.query(
            "INSERT INTO users (full_name, email, password, phone, role) VALUES ($1, $2, $3, $4, 'ADMIN') RETURNING *",
            [full_name, email, hash, phone]
        );

        console.log("Admin user created successfully!");
        console.log("Email:", email);
        console.log("Password:", password);
        console.log("Role: ADMIN");

    } catch (error) {
        console.error("Error creating admin:", error);
    } finally {
        pool.end();
    }
}

createAdmin();