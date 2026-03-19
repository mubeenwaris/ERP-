const { PrismaClient } = require('@prisma/client');

async function analyzePayslipIssue() {
  const prisma = new PrismaClient({
    datasources: {
      db: {
        url: process.env.DATABASE_URL
      }
    }
  });

  try {
    console.log('🔍 Analyzing payslip issue...');

    // Check what employee is being requested
    const employeeId = '728dd0b1-e11f-45fc-9ee9-9be7a61fa474';
    const requestedYear = 2026;
    const requestedMonth = 4;

    console.log(`📋 Requested payslip for employee: ${employeeId}`);
    console.log(`📋 Requested period: ${requestedYear}-${requestedMonth}`);

    // Get employee details
    const employee = await prisma.employee.findUnique({
      where: { id: employeeId },
      select: { 
        employeeCode: true, 
        firstName: true, 
        lastName: true 
      }
    });

    if (employee) {
      console.log(`👤 Employee: ${employee.firstName} ${employee.lastName} (${employee.employeeCode})`);
    } else {
      console.log('❌ Employee not found');
      return;
    }

    // Check if payslip exists for requested period
    const requestedPayslip = await prisma.payslip.findFirst({
      where: {
        employeeId: employeeId,
        year: requestedYear,
        month: requestedMonth
      }
    });

    if (requestedPayslip) {
      console.log('✅ Payslip exists for requested period');
    } else {
      console.log('❌ Payslip NOT found for requested period');
    }

    // Check what payslips exist for this employee
    const existingPayslips = await prisma.payslip.findMany({
      where: { employeeId: employeeId },
      select: { year: true, month: true, grossSalary: true, netSalary: true },
      orderBy: [{ year: 'desc' }, { month: 'desc' }]
    });

    console.log(`📋 Existing payslips for ${employee.employeeCode}:`);
    existingPayslips.forEach(p => {
      console.log(`  - ${p.year}-${p.month}: Gross=${p.grossSalary}, Net=${p.netSalary}`);
    });

    // Check what payslips exist for the requested period
    const periodPayslips = await prisma.payslip.findMany({
      where: {
        year: requestedYear,
        month: requestedMonth
      },
      select: { 
        employeeId: true,
        employee: { select: { employeeCode: true, firstName: true, lastName: true } },
        grossSalary: true,
        netSalary: true
      }
    });

    console.log(`📋 All payslips for ${requestedYear}-${requestedMonth}:`);
    if (periodPayslips.length === 0) {
      console.log('  ❌ No payslips found for this period');
    } else {
      periodPayslips.forEach(p => {
        console.log(`  - ${p.employee.employeeCode}: Gross=${p.grossSalary}, Net=${p.netSalary}`);
      });
    }

    console.log('\n🎯 ROOT CAUSE:');
    console.log('❌ Frontend is requesting payslip for April 2026 (month=4)');
    console.log('❌ But payslips only exist for March 2026 (month=3)');
    console.log('🔧 SOLUTION: Create payslips for April 2026 or update frontend to show available periods');

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

analyzePayslipIssue();
