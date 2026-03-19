const axios = require('axios');

async function testPDFWithAuth() {
  try {
    console.log('🔍 Testing PDF download with proper authentication...');
    
    // First login to get a proper token
    const loginResponse = await axios.post('http://localhost:5000/api/auth/login', {
      email: 'test@inventory.com',
      password: 'admin123',
      tenantId: '8549'
    });

    const token = loginResponse.data.access_token;
    console.log('✅ Login successful, got token');

    // Now test PDF download with proper token
    const employeeId = 'a60e02c2-74db-494d-aaba-233cc3c827fb';
    const year = 2026;
    const month = 3;

    console.log(`📤 Requesting PDF for employee ${employeeId}, ${month}/${year}`);

    const response = await axios.get(`http://localhost:5000/api/hr/payroll/payslips-pdf/${employeeId}`, {
      params: { year, month },
      responseType: 'blob',
      headers: {
        'Authorization': `Bearer ${token}`,
        'X-Tenant-Id': '8549',
        'Content-Type': 'application/json'
      }
    });

    console.log('✅ PDF download successful!');
    console.log(`📄 Content-Type: ${response.headers['content-type']}`);
    console.log(`📄 Content-Length: ${response.headers['content-length']} bytes`);
    
    // Save the PDF to test it
    const fs = require('fs');
    fs.writeFileSync('/app/test-payslip-auth.pdf', response.data);
    console.log('💾 PDF saved as test-payslip-auth.pdf');

  } catch (error) {
    console.error('❌ PDF download failed:', error.message);
    if (error.response) {
      console.error('Response:', error.response.status, error.response.data);
    }
  }
}

testPDFWithAuth();
