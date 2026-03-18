// Test creating a leave request via API call
const axios = require('axios');

async function testLeaveRequest() {
  try {
    console.log('🔍 Creating leave request to test auto-approval...');
    
    const leaveRequestData = {
      employeeId: 'a60e02c2-74db-494d-aaba-233cc3c827fb', // Abdul Waris
      leaveTypeId: '35530de7-00d7-452e-9f0b-06a22887dfd3', // Urdent work
      startDate: '2026-03-19',
      endDate: '2026-03-19',
      reason: 'Test auto-approval'
    };

    console.log('📤 Sending request:', leaveRequestData);

    const response = await axios.post('http://localhost:5000/api/hr/leave/requests', leaveRequestData, {
      headers: {
        'Authorization': 'Bearer test-token',
        'Content-Type': 'application/json'
      }
    });

    console.log('📥 Response:', response.status, response.data);
    console.log('✅ Leave request created!');
    
    // Check the status
    if (response.data && response.data.status) {
      console.log(`🎯 Status: ${response.data.status}`);
      if (response.data.status === 'APPROVED') {
        console.log('🎉 AUTO-APPROVAL WORKING! Request is immediately approved');
      } else {
        console.log('⚠️ Request is pending approval');
      }
    }

  } catch (error) {
    console.error('❌ Error creating leave request:', error.message);
    if (error.response) {
      console.error('Response:', error.response.status, error.response.data);
    }
  }
}

testLeaveRequest();
