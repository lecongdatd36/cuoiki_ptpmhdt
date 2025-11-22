// Simple script to create trainers using the running API server
// This will work because the server already has the database connection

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

// Create a simple HTTP server to insert trainers
const http = require('http');
const jwt = require('jsonwebtoken');

// Create a test token for admin user
const adminToken = jwt.sign(
  { id: 1, email: 'admin@admin.com', role: 'ADMIN' },
  'supersecret',
  { expiresIn: '24h' }
);

console.log('Admin token:', adminToken);

// Test the trainers API again
try {
  fetch('http://localhost:3000/api/staff/trainers/public', {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${adminToken}`,
      'Content-Type': 'application/json'
    }
  })
  .then(response => response.json())
  .then(data => {
    console.log('Current trainers:', data);
    console.log('Number of trainers:', data.length);
  })
  .catch(error => {
    console.error('Error:', error);
  });
} catch (error) {
  console.error('Fetch error:', error);
}