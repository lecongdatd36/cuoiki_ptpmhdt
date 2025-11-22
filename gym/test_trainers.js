const jwt = require('jsonwebtoken');

// Create a test token for user 31 (member)
const testToken = jwt.sign(
  { id: 31, email: 'member1@example.com', role: 'MEMBER' },
  'supersecret',
  { expiresIn: '24h' }
);

console.log('Test token for user 31:');
console.log(testToken);

// Test the API endpoint
fetch('http://localhost:3000/api/staff/trainers/public', {
  method: 'GET',
  headers: {
    'Authorization': `Bearer ${testToken}`,
    'Content-Type': 'application/json'
  }
})
  .then(response => response.json())
  .then(data => {
    console.log('Trainers API response:');
    console.log(JSON.stringify(data, null, 2));
  })
  .catch(error => {
    console.error('Error:', error);
  });