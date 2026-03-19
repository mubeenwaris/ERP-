const { PrismaClient } = require('@prisma/client');

async function createCompletePayrollWorkflow() {
  const prisma = new PrismaClient({
    datasources: {
      db: {
        url: process.env.DATABASE_URL
      }
    }
  });

  try {
    console.log('🔍 Creating complete payroll workflow...');

    const currentYear = new Date().getFullYear();
    const currentMonth = new Date().getMonth() + 1;

    // Step 1: Create Payroll Run
    console.log('📋 Step 1: Creating Payroll Run...');
    const payrollRun = await prisma.payrollRun.create({
      data: {
        tenantId: '8549',
        month: currentMonth,
        year: currentYear,
        status: 'POSTED',
        createdBy: 'test-001',
        createdAt: new Date(),
        updatedAt: new Date(),
      }
    });

    console.log(`✅ Payroll Run created: ${payrollRun.id}`);

    // Step 2: Get employees
    const employees = await prisma.employee.findMany({
      select: { id: true, employeeCode: true, firstName: true, lastName: true }
    });

    console.log(`👥 Found ${employees.length} employees`);

    // Step 3: Create Payroll Employees
    console.log('📋 Step 2: Creating Payroll Employees...');
    const payrollEmployees = await prisma.payrollEmployee.createMany({
      data: employees.map(emp => ({
        tenantId: '8549',
        payrollRunId: payrollRun.id,
        employeeId: emp.id,
        grossSalary: 50000.00,
        deductions: 5000.00,
        netSalary: 45000.00,
        status: 'PAID',
        createdBy: 'test-001',
        createdAt: new Date(),
        updatedAt: new Date(),
      }))
    });

    console.log(`✅ Created ${payrollEmployees.count} payroll employees`);

    // Step 4: Get created payroll employees for payslip creation
    const createdPayrollEmployees = await prisma.payrollEmployee.findMany({
      where: { payrollRunId: payrollRun.id },
      include: {
        employee: {
          select: { employeeCode: true, firstName: true, lastName: true }
        }
      }
    });

    // Step 5: Create Payslips
    console.log('📋 Step 3: Creating Payslips...');
    const payslips = await prisma.payslip.createMany({
      data: createdPayrollEmployees.map(pe => ({
        tenantId: '8549',
        payrollEmployeeId: pe.id,
        employeeId: pe.employeeId,
        month: currentMonth,
        year: currentYear,
        grossSalary: 50000.00,
        deductions: 5000.00,
        netSalary: 45000.00,
        createdBy: 'test-001',
        createdAt: new Date(),
        updatedAt: new Date(),
      }))
    });

    console.log(`✅ Created ${payslips.count} payslips`);

    // Step 6: Verify everything was created
    console.log('📋 Verification:');
    
    const finalPayslips = await prisma.payslip.findMany({
      take: 5,
      include: {
        employee: {
          select: { employeeCode: true, firstName: true, lastName: true }
        }
      },
      orderBy: [{ year: "desc" }, { month: "desc" }]
    });

    console.log(`📋 Final payslips count: ${finalPayslips.length}`);
    finalPayslips.forEach(p => {
      console.log(`  - ${p.employee.employeeCode}: ${p.employee.firstName} ${p.employee.lastName} | ${p.month}/${p.year} | Gross: ${p.grossSalary} | Net: ${p.netSalary}`);
    });

    console.log('🎯 SUCCESS! Payslips are now available in the frontend!');
    console.log('📱 Navigate to HR > Payroll > Payslips to view them');

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

createCompletePayrollWorkflow();
