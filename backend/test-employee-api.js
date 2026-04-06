const axios = require('axios');

async function testEmployeeAPI() {
  console.log('🌐 Testing Employee API');
  console.log('======================');

  const baseURL = 'http://localhost:8080'; // Change to your backend URL
  const tenantId = '8549'; // Use your tenant ID

  // Test login first to get token
  console.log('🔐 Testing login...');
  try {
    const loginResponse = await axios.post(`${baseURL}/api/auth/login`, {
      email: 'admin@inventory.com', // Use your login credentials
      password: 'admin123',
      tenantId: tenantId
    });

    const token = loginResponse.data.access_token;
    console.log('✅ Login successful');

    // Test employee creation
    console.log('\n👥 Testing employee creation API...');
    
    const employeeData = {
      employeeCode: 'API-TEST-001',
      firstName: 'API',
      lastName: 'Test',
      email: 'apitest@example.com',
      phone: '9876543210',
      dateOfJoining: '2024-01-15T00:00:00.000Z',
      status: 'ACTIVE'
    };

    console.log('📝 Employee data:', employeeData);

    const createResponse = await axios.post(
      `${baseURL}/api/hr/core/employees`,
      employeeData,
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      }
    );

    console.log('✅ Employee created via API:');
    console.log('   ID:', createResponse.data.id);
    console.log('   Code:', createResponse.data.employeeCode);
    console.log('   Name:', `${createResponse.data.firstName} ${createResponse.data.lastName}`);

  } catch (error) {
    console.error('❌ API Test failed:');
    
    if (error.response) {
      console.error('   Status:', error.response.status);
      console.error('   Data:', error.response.data);
    } else {
      console.error('   Message:', error.message);
    }

    if (error.message.includes('ECONNREFUSED')) {
      console.log('\n💡 Backend server is not running');
      console.log('Start the backend: npm run start:dev');
    }

    if (error.response?.status === 401) {
      console.log('\n💡 Authentication failed');
      console.log('Check login credentials or tenant ID');
    }

    if (error.response?.status === 403) {
      console.log('\n💡 Permission denied');
      console.log('User does not have "hr.manage_employees" permission');
    }

    if (error.response?.status === 400) {
      console.log('\n💡 Validation error');
      console.log('Check employee data format');
    }
  }
}

// Test with production URL if local fails
async function testProductionAPI() {
  console.log('\n🚀 Testing Production API');
  console.log('==========================');

  const baseURL = 'https://factorydistributionsystem-production.up.railway.app';
  
  try {
    // Test health endpoint
    const healthResponse = await axios.get(`${baseURL}/api/health`);
    console.log('✅ Production server is running');

    // You'll need to login with actual credentials
    console.log('\n💡 To test production:');
    console.log('1. Login with your actual credentials');
    console.log('2. Use the returned token for employee creation');
    console.log('3. Check Railway logs for any errors');

  } catch (error) {
    console.error('❌ Production health check failed:', error.message);
  }
}

// Run tests
testEmployeeAPI().then(() => {
  testProductionAPI();
}).catch(console.error);
