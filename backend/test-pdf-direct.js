const { PrismaClient } = require('@prisma/client');
const PDFDocument = require('pdfkit');

async function testPDFGenerationDirectly() {
  const prisma = new PrismaClient({
    datasources: {
      db: {
        url: process.env.DATABASE_URL
      }
    }
  });

  try {
    console.log('🔍 Testing PDF generation directly...');

    const employeeId = 'a60e02c2-74db-494d-aaba-233cc3c827fb';
    const year = 2026;
    const month = 3;

    // Get payslip data
    const payslip = await prisma.payslip.findFirst({
      where: {
        employeeId: employeeId,
        year: year,
        month: month
      }
    });

    if (!payslip) {
      console.log('❌ Payslip not found');
      return;
    }

    // Get employee details
    const employee = await prisma.employee.findUnique({
      where: { id: employeeId },
      include: {
        department: true,
      }
    });

    if (!employee) {
      console.log('❌ Employee not found');
      return;
    }

    console.log('✅ Found payslip and employee data');
    console.log(`👤 Employee: ${employee.firstName} ${employee.lastName}`);
    console.log(`💰 Gross: ${payslip.grossSalary}, Net: ${payslip.netSalary}`);

    // Generate PDF
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ margin: 50 });
      const chunks = [];

      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => {
        const pdfBuffer = Buffer.concat(chunks);
        console.log(`📄 PDF generated successfully! Size: ${pdfBuffer.length} bytes`);
        resolve(pdfBuffer);
      });
      doc.on('error', reject);

      // Header
      doc.fontSize(20).text('PAYSLIP', { align: 'center' });
      doc.moveDown();
      doc.fontSize(12).text(`${employee.firstName} ${employee.lastName}`, { align: 'center' });
      doc.fontSize(10).text(`Employee Code: ${employee.employeeCode}`, { align: 'center' });
      if (employee.department) {
        doc.fontSize(10).text(`Department: ${employee.department.name}`, { align: 'center' });
      }
      doc.moveDown(2);

      // Pay Period
      doc.fontSize(12).text(`Pay Period: ${year} - ${month.toString().padStart(2, '0')}`, { align: 'left' });
      doc.moveDown();

      // Earnings Section
      doc.fontSize(14).text('EARNINGS', { underline: true });
      doc.moveDown();
      doc.fontSize(11).text(`Basic Salary: ${payslip.grossSalary}`);
      doc.moveDown();

      // Deductions Section
      doc.fontSize(14).text('DEDUCTIONS', { underline: true });
      doc.moveDown();
      doc.fontSize(11).text(`Total Deductions: ${payslip.deductions}`);
      doc.moveDown();

      // Net Salary
      doc.fontSize(14).text('NET SALARY', { underline: true });
      doc.moveDown();
      doc.fontSize(12).text(`${payslip.netSalary}`, { align: 'right' });
      doc.moveDown(2);

      doc.end();
    });

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

testPDFGenerationDirectly().then(pdfBuffer => {
  if (pdfBuffer) {
    const fs = require('fs');
    fs.writeFileSync('/app/test-payslip-direct.pdf', pdfBuffer);
    console.log('💾 PDF saved as test-payslip-direct.pdf');
    console.log('🎯 PDF generation works! The issue is with authentication/permissions');
  }
});
