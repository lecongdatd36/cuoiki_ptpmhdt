const bcrypt = require("bcryptjs");
const pool = require("./src/db/pool");

async function createTrainers() {
    try {
        const trainers = [
            {
                full_name: "Nguyễn Văn A",
                email: "trainer1@example.com",
                password: "trainer123",
                phone: "0901111111",
                role: "STAFF",
                status: "active"
            },
            {
                full_name: "Trần Thị B",
                email: "trainer2@example.com",
                password: "trainer123",
                phone: "0902222222",
                role: "STAFF",
                status: "active"
            },
            {
                full_name: "Lê Văn C",
                email: "trainer3@example.com",
                password: "trainer123",
                phone: "0903333333",
                role: "STAFF",
                status: "active"
            }
        ];

        for (const trainer of trainers) {
            // Check if trainer already exists
            const existing = await pool.query("SELECT * FROM users WHERE email = $1", [trainer.email]);
            if (existing.rows.length > 0) {
                console.log(`Trainer ${trainer.email} already exists!`);
                continue;
            }

            // Hash password
            const hash = await bcrypt.hash(trainer.password, 10);

            // Create trainer
            await pool.query(
                "INSERT INTO users (full_name, email, password, phone, role, status) VALUES ($1, $2, $3, $4, $5, $6)",
                [trainer.full_name, trainer.email, hash, trainer.phone, trainer.role, trainer.status]
            );

            console.log(`Created trainer: ${trainer.full_name} (${trainer.email})`);
        }

        console.log("All trainers created successfully!");

    } catch (error) {
        console.error("Error creating trainers:", error);
    } finally {
        pool.end();
    }
}

createTrainers();