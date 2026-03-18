const { PrismaClient } = require('@prisma/client');

async function testUsersMeEndpoint() {
  const prisma = new PrismaClient({
    datasources: {
      db: {
        url: process.env.DATABASE_URL
      }
    }
  });

  try {
    console.log('🔍 Testing /users/me endpoint logic...');

    // Simulate the current user (test@inventory.com)
    const currentUser = await prisma.user.findUnique({
      where: { email: 'test@inventory.com' }
    });

    if (!currentUser) {
      console.log('❌ Current user not found');
      return;
    }

    console.log('✅ Current User:', { id: currentUser.id, email: currentUser.email, role: currentUser.role });

    // Find the employee linked to this user
    const employee = await prisma.employee.findFirst({
      where: { userId: currentUser.id },
      select: {
        id: true,
        employeeCode: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        status: true,
        departmentId: true,
        positionId: true,
        gradeId: true,
        orgUnitId: true,
        managerId: true,
        createdAt: true,
        updatedAt: true,
        department: {
          select: { id: true, name: true }
        },
        position: {
          select: { id: true, name: true }
        },
        grade: {
          select: { id: true, name: true }
        },
        orgUnit: {
          select: { id: true, name: true }
        },
        manager: {
          select: { id: true, firstName: true, lastName: true, employeeCode: true }
        }
      }
    });

    if (!employee) {
      console.log('❌ No employee linked to current user');
      console.log('🎯 This is the issue! The frontend calls /users/me but finds no employee');
      return;
    }

    console.log('✅ Employee linked to user:', {
      id: employee.id,
      employeeCode: employee.employeeCode,
      name: `${employee.firstName} ${employee.lastName}`,
      status: employee.status
    });

    // Create the response that /users/me should return
    const userMeResponse = {
      id: currentUser.id,
      name: currentUser.name,
      email: currentUser.email,
      role: currentUser.role,
      status: currentUser.status,
      phone: currentUser.phone,
      avatar: currentUser.avatar,
      lastLoginAt: currentUser.lastLoginAt,
      lastActivityAt: currentUser.lastActivityAt,
      emailVerified: currentUser.emailVerified,
      createdAt: currentUser.createdAt,
      updatedAt: currentUser.updatedAt,
      employee: employee
    };

    console.log('🌐 /users/me Response Structure:');
    console.log(JSON.stringify(userMeResponse, null, 2));

    console.log('✅ /users/me endpoint should work correctly');
    console.log('🎯 The frontend should get the employee data and call approvals API');

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

testUsersMeEndpoint();
