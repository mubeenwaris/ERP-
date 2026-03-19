const axios = require('axios');

async function testPayslipList() {
  try {
    console.log('🔍 Testing payslip list API...');
    
    // First login to get a proper token
    const loginResponse = await axios.post('http://localhost:5000/api/auth/login', {
      email: 'test@inventory.com',
      password: 'admin123',
      tenantId: '8549'
    });

    const token = loginResponse.data.access_token;
    console.log('✅ Login successful, got token');

    // Test payslip list API
    const response = await axios.get('http://localhost:5000/api/hr/payroll/payslips', {
      headers: {
        'Authorization': `Bearer ${token}`,
        'X-Tenant-Id': '8549',
        'Content-Type': 'application/json'
      }
    });

    console.log('✅ Payslip list API successful!');
    console.log(`📋 Found ${response.data.length} payslips:`);
    response.data.forEach(p => {
      console.log(`  - ${p.employeeId}: ${p.month}/${p.year} - Gross: ${p.grossSalary} - Net: ${p.netSalary}`);
    });

    return token;

  } catch (error) {
    console.error('❌ Payslip list API failed:', error.message);
    if (error.response) {
      console.error('Response:', error.response.status, error.response.data);
    }
    return null;
  }
}

testPayslipList();
