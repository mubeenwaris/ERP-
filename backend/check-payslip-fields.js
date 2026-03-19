const { PrismaClient } = require('@prisma/client');

async function checkPayslipFields() {
  const prisma = new PrismaClient({
    datasources: {
      db: {
        url: process.env.DATABASE_URL
      }
    }
  });

  try {
    console.log('🔍 Checking payslip fields...');

    const payslips = await prisma.payslip.findMany({
      take: 2,
      include: {
        employee: {
          select: { employeeCode: true, firstName: true, lastName: true }
        }
      }
    });

    console.log('📋 Current payslip fields:');
    if (payslips.length > 0) {
      const payslip = payslips[0];
      Object.keys(payslip).forEach(key => {
        console.log(`  - ${key}: ${payslip[key]}`);
      });
    }

    console.log('🎯 The payslip service is looking for payPeriod field but payslips use month/year fields');
    console.log('🔧 Need to fix the payslip service to use month/year instead of payPeriod');

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkPayslipFields();
