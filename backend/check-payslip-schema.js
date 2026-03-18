const { PrismaClient } = require('@prisma/client');

async function checkPayslipSchema() {
  const prisma = new PrismaClient({
    datasources: {
      db: {
        url: process.env.DATABASE_URL
      }
    }
  });

  try {
    console.log('🔍 Checking payslip schema and data...');

    // Get a sample payslip
    const payslip = await prisma.payslip.findFirst({
      include: {
        employee: {
          select: { 
            employeeCode: true, 
            firstName: true, 
            lastName: true,
            department: { select: { name: true } },
            position: { select: { title: true } }
          }
        }
      }
    });

    if (!payslip) {
      console.log('❌ No payslips found');
      return;
    }

    console.log('📋 Payslip fields:');
    Object.keys(payslip).forEach(key => {
      if (key !== 'employee') {
        console.log(`  - ${key}: ${payslip[key]}`);
      }
    });

    console.log('\n👤 Employee info:');
    console.log(`  - Name: ${payslip.employee.firstName} ${payslip.employee.lastName}`);
    console.log(`  - Code: ${payslip.employee.employeeCode}`);
    console.log(`  - Department: ${payslip.employee.department?.name || 'N/A'}`);
    console.log(`  - Position: ${payslip.employee.position?.title || 'N/A'}`);

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkPayslipSchema();
