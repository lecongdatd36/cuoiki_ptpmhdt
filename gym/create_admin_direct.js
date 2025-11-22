const bcrypt = require("bcryptjs");
const userRepo = require("./src/repositories/userRepo");
require("dotenv").config();

async function createAdmin() {
    try {
        const full_name = "Super Admin";
        const email = "superadmin@example.com";
        const password = "admin123";
        const phone = "0123456789";

        // Check if user already exists
        const existingUser = await userRepo.findByEmail(email);
        if (existingUser) {
            console.log("Admin user already exists");
            return;
        }

        // Hash password
        const hash = await bcrypt.hash(password, 10);

        // Create ADMIN user
        await userRepo.createUser(full_name, email, hash, phone, 'ADMIN');

        console.log("Admin user created successfully!");
        console.log("Email:", email);
        console.log("Password:", password);
        console.log("Role: ADMIN");

    } catch (error) {
        console.error("Error creating admin:", error);
    }
}

createAdmin();