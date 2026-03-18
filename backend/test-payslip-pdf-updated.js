const { PrismaClient } = require('@prisma/client');
const PDFDocument = require('pdfkit');

async function testPayslipPDFGeneration() {
  const prisma = new PrismaClient({
    datasources: {
      db: {
        url: process.env.DATABASE_URL
      }
    }
  });

  try {
    console.log('🔍 Testing payslip PDF generation...');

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
        position: true,
      }
    });

    if (!employee) {
      console.log('❌ Employee not found');
      return;
    }

    console.log('✅ Found payslip and employee data');
    console.log(`👤 Employee: ${employee.firstName} ${employee.lastName}`);
    console.log(`💰 Gross: ${payslip.grossSalary}, Net: ${payslip.netSalary}`);

    // Generate PDF using the same logic as the service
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

      // Set up page dimensions
      const pageWidth = doc.page.width;
      const margin = 50;
      const contentWidth = pageWidth - margin * 2;
      let currentY = margin;

      // Helper function to add text
      const addText = (text, fontSize, options) => {
        doc.fontSize(fontSize);
        if (options) {
          doc.text(text, margin, currentY, options);
        } else {
          doc.text(text, margin, currentY);
        }
        currentY += fontSize * 1.2;
      };

      // Helper function to add centered text
      const addCenteredText = (text, fontSize) => {
        doc.fontSize(fontSize);
        doc.text(text, margin, currentY, { width: contentWidth, align: 'center' });
        currentY += fontSize * 1.2;
      };

      // Helper function to add right-aligned text
      const addRightText = (text, fontSize) => {
        doc.fontSize(fontSize);
        doc.text(text, margin, currentY, { width: contentWidth, align: 'right' });
        currentY += fontSize * 1.2;
      };

      // Helper function to draw a line
      const drawLine = () => {
        doc.strokeColor('#000000')
           .lineWidth(0.5)
           .moveTo(margin, currentY)
           .lineTo(margin + contentWidth, currentY)
           .stroke();
        currentY += 10;
      };

      // Header Section
      addCenteredText('MALIND TECH', 16);
      addCenteredText('PAYSLIP', 14);
      currentY += 10;
      
      // Employee Information
      addCenteredText(`${employee.firstName} ${employee.lastName}`, 12);
      addCenteredText(`Employee Code: ${employee.employeeCode}`, 10);
      if (employee.department) {
        addCenteredText(`Department: ${employee.department.name}`, 10);
      }
      if (employee.position) {
        addCenteredText(`Position: ${employee.position.title}`, 10);
      }
      
      currentY += 20;
      drawLine();

      // Pay Period
      addText(`Pay Period: ${year} - ${month.toString().padStart(2, '0')}`, 12);
      currentY += 10;
      drawLine();

      // Earnings Section
      addText('EARNINGS', 14, { underline: true });
      currentY += 10;
      
      addText('Gross Salary:', 11);
      addRightText(`${payslip.grossSalary.toFixed(2)}`, 11);
      
      currentY += 15;
      
      // Add space for earnings
      currentY += 20;
      drawLine();

      // Deductions Section
      addText('DEDUCTIONS', 14, { underline: true });
      currentY += 10;
      
      addText('Total Deductions:', 11);
      addRightText(`${payslip.deductions.toFixed(2)}`, 11);
      
      currentY += 15;
      
      // Add space for deductions breakdown
      currentY += 20;
      drawLine();

      // Net Salary Section (highlighted)
      doc.fillColor('#ffffff');
      doc.rect(margin - 10, currentY - 5, contentWidth + 20, 30).fill('#2563eb');
      
      doc.fillColor('#ffffff');
      addText('NET SALARY:', 14);
      addRightText(`${payslip.netSalary.toFixed(2)}`, 14);
      
      doc.fillColor('#000000');
      currentY += 35;
      drawLine();

      // Summary Section
      addText('Summary', 12, { underline: true });
      currentY += 10;
      
      addText('Gross Earnings:', 10);
      addRightText(`${payslip.grossSalary.toFixed(2)}`, 10);
      
      addText('Total Deductions:', 10);
      addRightText(`${(payslip.deductions).toFixed(2)}`, 10);
      
      addText('Net Salary:', 10);
      addRightText(`${payslip.netSalary.toFixed(2)}`, 10);
      
      currentY += 20;
      drawLine();

      // Footer
      currentY += 20;
      addCenteredText('This is a computer-generated payslip.', 9);
      addCenteredText(`Generated on: ${new Date().toLocaleDateString()}`, 9);
      addCenteredText('Developed by Malind Tech Limited', 9);

      doc.end();
    });

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

testPayslipPDFGeneration().then(pdfBuffer => {
  if (pdfBuffer) {
    const fs = require('fs');
    fs.writeFileSync('/app/test-payslip-updated.pdf', pdfBuffer);
    console.log('💾 PDF saved as test-payslip-updated.pdf');
    console.log('🎯 PDF generation works! The issue is with API authentication');
  }
});
