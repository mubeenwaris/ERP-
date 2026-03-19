const { PrismaClient } = require('@prisma/client');

async function testSimpleUsersMe() {
  const prisma = new PrismaClient({
    datasources: {
      db: {
        url: process.env.DATABASE_URL
      }
    }
  });

  try {
    console.log('🔍 Testing simple /users/me logic...');

    // Find the employee linked to test-001 user
    const employee = await prisma.employee.findFirst({
      where: { userId: 'test-001' },
      select: {
        id: true,
        employeeCode: true,
        firstName: true,
        lastName: true,
        status: true
      }
    });

    if (!employee) {
      console.log('❌ No employee linked to user test-001');
      console.log('🎯 This is the issue! The frontend calls /users/me but finds no employee');
      console.log('🔧 Need to check if the user linkage is correct');
      
      // Check what employee is linked to test-001
      const allEmployees = await prisma.employee.findMany({
        where: { userId: { not: null } },
        select: { id: true, employeeCode: true, firstName: true, lastName: true, userId: true }
      });
      
      console.log('📋 Employees with userId:');
      allEmployees.forEach(emp => {
        console.log(`  - ${emp.employeeCode}: ${emp.firstName} ${emp.lastName} -> userId: ${emp.userId}`);
      });
      
      return;
    }

    console.log('✅ Employee linked to user:', {
      id: employee.id,
      employeeCode: employee.employeeCode,
      name: `${employee.firstName} ${employee.lastName}`,
      status: employee.status
    });

    console.log('✅ /users/me should work and return employee data');
    console.log('🎯 The frontend should then call approvals API correctly');

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

testSimpleUsersMe();
