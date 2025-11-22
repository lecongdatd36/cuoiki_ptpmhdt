// Test script to verify new check-in/check-out logic
const axios = require('axios');

const API_BASE = 'http://localhost:3000/api';

// Test user credentials - using test user with active membership
const testUsers = [
    { email: 'testcheckout@gmail.com', password: 'test123' } // Test user with 30 sessions
];

async function login(email, password) {
    try {
        const response = await axios.post(`${API_BASE}/auth/login`, { email, password });
        return response.data.token;
    } catch (error) {
        console.error(`Login failed for ${email}:`, error.response?.data || error.message);
        return null;
    }
}

async function generateQR(token) {
    try {
        const response = await axios.post(`${API_BASE}/check-ins/generate-qr`, {}, {
            headers: { Authorization: `Bearer ${token}` }
        });
        return response.data.qr_code;
    } catch (error) {
        console.error('Generate QR failed:', error.response?.data || error.message);
        return null;
    }
}

async function memberScanQR(token, qrCode) {
    try {
        const response = await axios.post(`${API_BASE}/check-ins/member-scan`,
            { qr_code: qrCode },
            { headers: { Authorization: `Bearer ${token}` } }
        );
        return response.data;
    } catch (error) {
        console.error('Member scan QR failed:', error.response?.data || error.message);
        return null;
    }
}

async function manualCheckout(token, memberId) {
    try {
        const response = await axios.post(`${API_BASE}/check-ins/checkout`,
            { member_id: memberId },
            { headers: { Authorization: `Bearer ${token}` } }
        );
        return response.data;
    } catch (error) {
        console.error('Manual checkout failed:', error.response?.data || error.message);
        return null;
    }
}

async function getMembershipInfo(token) {
    try {
        const response = await axios.get(`${API_BASE}/memberships/my-membership`, {
            headers: { Authorization: `Bearer ${token}` }
        });
        return response.data;
    } catch (error) {
        console.error('Get membership info failed:', error.response?.data || error.message);
        return null;
    }
}

async function testCheckinCheckout() {
    console.log('🧪 Testing new check-in/check-out logic...\n');

    for (const testUser of testUsers) {
        console.log(`\n👤 Testing with user: ${testUser.email}`);

        // Login
        console.log('🔑 Logging in...');
        const token = await login(testUser.email, testUser.password);
        if (!token) continue;

        // Get membership info before check-in
        console.log('📋 Getting membership info before check-in...');
        const membershipBefore = await getMembershipInfo(token);
        if (membershipBefore) {
            console.log(`   Plan: ${membershipBefore.plan_name}`);
            console.log(`   Remaining sessions: ${membershipBefore.remaining_sessions || 'N/A (monthly)'}`);
            console.log(`   End date: ${membershipBefore.end_date}`);
        }

        // Generate QR code
        console.log('📱 Generating QR code...');
        const qrCode = await generateQR(token);
        if (!qrCode) continue;
        console.log(`   QR Code: ${qrCode}`);

        // Check-in
        console.log('📍 Performing check-in...');
        const checkinResult = await memberScanQR(token, qrCode);
        if (checkinResult) {
            console.log(`   ✅ ${checkinResult.message}`);
            console.log(`   Remaining sessions after check-in: ${checkinResult.remaining_sessions || 'N/A'}`);
        } else {
            console.log('   ❌ Check-in failed - skipping checkout test');
            continue; // Skip to next user if check-in failed
        }

        // Wait a moment to simulate time passing
        console.log('⏳ Simulating time passing...');
        await new Promise(resolve => setTimeout(resolve, 2000));

        // Check-out using the same QR code (memberScanQR handles both in/out)
        console.log('📤 Performing check-out...');
        const checkoutResult = await memberScanQR(token, qrCode);
        if (checkoutResult) {
            console.log(`   ✅ ${checkoutResult.message}`);
            console.log(`   Remaining sessions after check-out: ${checkoutResult.remaining_sessions || 'N/A'}`);
        } else {
            console.log('   ❌ Check-out failed');
        }

        // Get membership info after check-out
        console.log('📋 Getting membership info after check-out...');
        const membershipAfter = await getMembershipInfo(token);
        if (membershipAfter) {
            console.log(`   Final remaining sessions: ${membershipAfter.remaining_sessions || 'N/A (monthly)'}`);
        }

        console.log('\n' + '='.repeat(50));
    }

    console.log('\n✅ Test completed!');
}

// Run the test
testCheckinCheckout().catch(console.error);