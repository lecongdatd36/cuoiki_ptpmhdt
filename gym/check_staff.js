const jwt = require('jsonwebtoken');

// Create admin token
const adminToken = jwt.sign(
  { id: 1, email: 'admin@admin.com', role: 'ADMIN' },
  'supersecret',
  { expiresIn: '24h' }
);

console.log('Checking staff counts...');

// Test the /api/staff endpoint (what web admin uses)
fetch('http://localhost:3000/api/staff', {
  method: 'GET',
  headers: {
    'Authorization': `Bearer ${adminToken}`,
    'Content-Type': 'application/json'
  }
})
  .then(response => response.json())
  .then(data => {
    console.log('\n=== /api/staff (Web Admin) ===');
    console.log('Total staff:', data.length);
    const staffByRole = {};
    data.forEach(staff => {
      if (!staffByRole[staff.role]) staffByRole[staff.role] = 0;
      staffByRole[staff.role]++;
    });
    console.log('By role:', staffByRole);
    console.log('All staff:', data.map(s => `${s.full_name} (${s.role})`));
  })
  .catch(error => {
    console.error('Error calling /api/staff:', error);
  });

// Test the /api/staff/trainers/public endpoint (what mobile uses)
fetch('http://localhost:3000/api/staff/trainers/public', {
  method: 'GET',
  headers: {
    'Authorization': `Bearer ${adminToken}`,
    'Content-Type': 'application/json'
  }
})
  .then(response => response.json())
  .then(data => {
    console.log('\n=== /api/staff/trainers/public (Mobile App) ===');
    console.log('Total trainers:', data.length);
    console.log('All trainers:', data.map(s => `${s.full_name} (${s.role})`));
  })
  .catch(error => {
    console.error('Error calling /api/staff/trainers/public:', error);
  });