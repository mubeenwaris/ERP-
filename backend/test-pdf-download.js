const axios = require('axios');

async function testPDFDownload() {
  try {
    console.log('🔍 Testing PDF download...');
    
    const employeeId = 'a60e02c2-74db-494d-aaba-233cc3c827fb'; // Abdul Waris
    const year = 2026;
    const month = 3;

    console.log(`📤 Requesting PDF for employee ${employeeId}, ${month}/${year}`);

    const response = await axios.get(`http://localhost:5000/api/hr/payroll/payslips-pdf/${employeeId}`, {
      params: { year, month },
      responseType: 'blob',
      headers: {
        'Authorization': 'Bearer test-token',
        'X-Tenant-Id': '8549'
      }
    });

    console.log('✅ PDF download successful!');
    console.log(`📄 Content-Type: ${response.headers['content-type']}`);
    console.log(`📄 Content-Length: ${response.headers['content-length']} bytes`);
    
    // Save the PDF to test it
    const fs = require('fs');
    fs.writeFileSync('/app/test-payslip.pdf', response.data);
    console.log('💾 PDF saved as test-payslip.pdf');

  } catch (error) {
    console.error('❌ PDF download failed:', error.message);
    if (error.response) {
      console.error('Response:', error.response.status, error.response.data);
    }
  }
}

testPDFDownload();
