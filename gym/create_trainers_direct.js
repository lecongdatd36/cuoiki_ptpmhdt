// Create trainers directly using admin API
const jwt = require('jsonwebtoken');

// Create admin token
const adminToken = jwt.sign(
  { id: 1, email: 'admin@admin.com', role: 'ADMIN' },
  'supersecret',
  { expiresIn: '24h' }
);

console.log('Using admin token:', adminToken);

// Function to create trainer
async function createTrainer(trainerData) {
  try {
    const response = await fetch('http://localhost:3000/api/staff', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${adminToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(trainerData)
    });
    
    const result = await response.json();
    console.log(`Created ${trainerData.full_name}:`, result);
    return result;
  } catch (error) {
    console.error(`Error creating ${trainerData.full_name}:`, error);
    return null;
  }
}

// Create trainers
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

// Create all trainers
async function createAllTrainers() {
  console.log('Creating trainers...');
  
  for (const trainer of trainers) {
    await createTrainer(trainer);
    // Add small delay between requests
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  
  console.log('All trainers creation completed!');
}

createAllTrainers();