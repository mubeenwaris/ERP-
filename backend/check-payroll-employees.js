const { PrismaClient } = require('@prisma/client');

async function checkPayrollEmployees() {
  const prisma = new PrismaClient({
    datasources: {
      db: {
        url: process.env.DATABASE_URL
      }
    }
  });

  try {
    console.log('🔍 Checking payroll employees...');

    // Check payroll employees
    const payrollEmployees = await prisma.payrollEmployee.findMany({
      take: 5,
      include: {
        employee: {
          select: { employeeCode: true, firstName: true, lastName: true }
        }
      }
    });

    console.log(`📋 Found ${payrollEmployees.length} payroll employees:`);
    
    if (payrollEmployees.length === 0) {
      console.log('❌ No payroll employees found');
      console.log('🎯 Need to create payroll employees first');
      
      // Check regular employees
      const employees = await prisma.employee.findMany({
        select: { id: true, employeeCode: true, firstName: true, lastName: true },
        take: 3
      });
      
      console.log(`👥 Found ${employees.length} regular employees:`);
      employees.forEach(emp => {
        console.log(`  - ${emp.employeeCode}: ${emp.firstName} ${emp.lastName}`);
      });
      
      // Create payroll employees
      console.log('🔧 Creating payroll employees...');
      const payrollEmployeeData = employees.map(emp => ({
        tenantId: '8549',
        employeeId: emp.id,
        basicSalary: 40000.00,
        status: 'ACTIVE',
        createdAt: new Date(),
        updatedAt: new Date(),
      }));

      await prisma.payrollEmployee.createMany({
        data: payrollEmployeeData,
        skipDuplicates: true
      });

      console.log('✅ Payroll employees created successfully!');
      
      // Get the created payroll employees
      const createdPayrollEmployees = await prisma.payrollEmployee.findMany({
        include: {
          employee: {
            select: { employeeCode: true, firstName: true, lastName: true }
          }
        }
      });

      console.log(`📋 Created ${createdPayrollEmployees.length} payroll employees:`);
      createdPayrollEmployees.forEach(pe => {
        console.log(`  - ${pe.employee.employeeCode}: ${pe.employee.firstName} ${pe.employee.lastName} (ID: ${pe.id})`);
      });

      return createdPayrollEmployees;
    }

    payrollEmployees.forEach(pe => {
      console.log(`  - ${pe.employee.employeeCode}: ${pe.employee.firstName} ${pe.employee.lastName} (ID: ${pe.id})`);
    });

    return payrollEmployees;

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkPayrollEmployees();
