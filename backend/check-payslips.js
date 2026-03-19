const { PrismaClient } = require('@prisma/client');

async function checkPayslips() {
  const prisma = new PrismaClient({
    datasources: {
      db: {
        url: process.env.DATABASE_URL
      }
    }
  });

  try {
    console.log('🔍 Checking payslips in database...');

    // Check if payslip table exists and has data
    try {
      const payslips = await prisma.payslip.findMany({
        take: 5,
        orderBy: [{ year: "desc" }, { month: "desc" }]
      });

      console.log(`📋 Found ${payslips.length} payslips:`);
      
      if (payslips.length === 0) {
        console.log('❌ No payslips found in database');
        console.log('🎯 This is the issue - payslips need to be generated first');
        
        // Check if there are employees
        const employees = await prisma.employee.findMany({
          select: { id: true, employeeCode: true, firstName: true, lastName: true },
          take: 3
        });
        
        console.log(`👥 Found ${employees.length} employees:`);
        employees.forEach(emp => {
          console.log(`  - ${emp.employeeCode}: ${emp.firstName} ${emp.lastName}`);
        });
        
        console.log('🔧 Solution: Need to run payroll process to generate payslips');
        return;
      }

      payslips.forEach(p => {
        console.log(`  - ${p.employeeId}: ${p.month}/${p.year} - Gross: ${p.grossSalary}, Net: ${p.netSalary}`);
      });

    } catch (error) {
      console.log('❌ Payslip table might not exist:', error.message);
      
      // Check schema for payslip table
      console.log('🔍 Checking database schema...');
      const tables = await prisma.$queryRaw`SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'`;
      const payslipTable = tables.find(t => t.table_name === 'payslip');
      
      if (!payslipTable) {
        console.log('❌ payslip table does not exist in database');
        console.log('🔧 Solution: Need to run database migration to create payslip table');
      } else {
        console.log('✅ payslip table exists but no data found');
      }
    }

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkPayslips();
