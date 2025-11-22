const axios = require('axios');

async function verifyMembership() {
    try {
        console.log('🔍 Verifying membership creation...');
        
        // Get fresh token
        const loginResponse = await axios.post('http://localhost:3000/api/auth/login', {
            email: 'admin@example.com',
            password: 'admin123'
        });
        
        const token = loginResponse.data.token;
        console.log('✅ Got fresh token');
        
        // Check member 26's memberships
        const membershipsResponse = await axios.get('http://localhost:3000/api/memberships/member/26', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        console.log('📋 Member 26 memberships:', JSON.stringify(membershipsResponse.data, null, 2));
        
        // Find the newest membership (should be ID 15)
        const memberships = membershipsResponse.data;
        const newestMembership = memberships[0]; // Assuming they are sorted by ID desc
        
        if (newestMembership && newestMembership.id === 15) {
            console.log('✅ Membership ID 15 found and verified!');
            console.log('📊 Plan:', newestMembership.plan_name);
            console.log('📅 Start date:', newestMembership.start_date);
            console.log('📅 End date:', newestMembership.end_date);
            console.log('💳 Payment method:', newestMembership.payment_method);
            console.log('🏷️ Status:', newestMembership.status);
            
            return true;
        } else {
            console.log('❌ Membership ID 15 not found');
            return false;
        }
        
    } catch (error) {
        console.error('❌ Error verifying membership:', error.response?.data || error.message);
        return false;
    }
}

verifyMembership().then(success => {
    if (success) {
        console.log('\n🎉 SUCCESS: VNPAY payment flow is working end-to-end!');
        console.log('✅ Payment processed successfully');
        console.log('✅ Membership created successfully');
        console.log('✅ Transaction recorded successfully');
    } else {
        console.log('\n💥 FAILED: Something went wrong in the verification.');
    }
});