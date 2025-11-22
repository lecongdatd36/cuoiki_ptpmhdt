// Test booking functionality
const jwt = require('jsonwebtoken');

// Create a test token for user 31 (member)
const memberToken = jwt.sign(
  { id: 31, email: 'member1@example.com', role: 'MEMBER' },
  'supersecret',
  { expiresIn: '24h' }
);

console.log('Member token:', memberToken);

// Test creating a booking
const bookingData = {
  workout_date: '2025-11-22',
  start_time: '14:00',
  end_time: '15:00',
  workout_type: 'Cardio',
  trainer_id: 36, // Nguyễn Văn A
  notes: 'Test booking'
};

console.log('Creating booking with data:', bookingData);

fetch('http://localhost:3000/api/workout-schedules', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${memberToken}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify(bookingData)
})
  .then(response => response.json())
  .then(data => {
    console.log('Booking response:', JSON.stringify(data, null, 2));

    // If booking successful, test getting schedules
    if (data.success) {
      console.log('\nTesting get schedules...');
      return fetch('http://localhost:3000/api/workout-schedules?date_from=2025-11-22&date_to=2025-11-22', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${memberToken}`,
          'Content-Type': 'application/json'
        }
      });
    }
  })
  .then(response => response ? response.json() : null)
  .then(data => {
    if (data) {
      console.log('Get schedules response:', JSON.stringify(data, null, 2));
    }
  })
  .catch(error => {
    console.error('Error:', error);
  });