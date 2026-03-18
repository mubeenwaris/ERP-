const { PrismaClient } = require('@prisma/client');

async function createTestPayslips() {
  const prisma = new PrismaClient({
    datasources: {
      db: {
        url: process.env.DATABASE_URL
      }
    }
  });

  try {
    console.log('🔍 Creating test payslips...');

    // Get employees
    const employees = await prisma.employee.findMany({
      select: { id: true, employeeCode: true, firstName: true, lastName: true }
    });

    if (employees.length === 0) {
      console.log('❌ No employees found');
      return;
    }

    console.log(`👥 Found ${employees.length} employees`);

    // Create test payslips for current month
    const currentYear = new Date().getFullYear();
    const currentMonth = new Date().getMonth() + 1;

    const payslipData = employees.map(emp => ({
      tenantId: '8549',
      employeeId: emp.id,
      year: currentYear,
      month: currentMonth,
      payPeriod: `${currentYear}-${currentMonth.toString().padStart(2, '0')}-01`,
      grossSalary: '50000.00',
      basicSalary: '40000.00',
      allowances: '10000.00',
      deductions: '5000.00',
      overtime: '0.00',
      bonuses: '0.00',
      netSalary: '45000.00',
      status: 'POSTED',
      createdAt: new Date(),
      updatedAt: new Date(),
    }));

    console.log(`📋 Creating ${payslipData.length} payslips for ${currentMonth}/${currentYear}`);

    // Insert payslips
    await prisma.payslip.createMany({
      data: payslipData,
      skipDuplicates: true
    });

    console.log('✅ Payslips created successfully!');

    // Verify payslips were created
    const createdPayslips = await prisma.payslip.findMany({
      take: 5,
      orderBy: [{ year: "desc" }, { month: "desc" }]
    });

    console.log(`📋 Verification - Found ${createdPayslips.length} payslips:`);
    createdPayslips.forEach(p => {
      console.log(`  - Employee: ${p.employeeId} | ${p.month}/${p.year} | Gross: ${p.grossSalary} | Net: ${p.netSalary}`);
    });

    console.log('🎯 Payslips are now available in the frontend!');
    console.log('📱 Navigate to HR > Payroll > Payslips to view them');

  } catch (error) {
    console.error('❌ Error creating payslips:', error);
  } finally {
    await prisma.$disconnect();
  }
}

createTestPayslips();
