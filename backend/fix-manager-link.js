const { PrismaClient } = require('@prisma/client');

async function fixManagerLink() {
  const prisma = new PrismaClient({
    datasources: {
      db: {
        url: process.env.DATABASE_URL
      }
    }
  });

  try {
    console.log('🔧 Fixing manager employee linkage...');

    // Link manager employee to admin user (test@inventory.com seems appropriate for manager role)
    const adminUser = await prisma.user.findUnique({
      where: { email: 'test@inventory.com' }
    });

    if (!adminUser) {
      console.log('❌ Admin user not found');
      return;
    }

    console.log('✅ Found admin user:', { id: adminUser.id, email: adminUser.email, role: adminUser.role });

    // Update employee to link to admin user
    const updatedEmployee = await prisma.employee.update({
      where: { id: '728dd0b1-e11f-45fc-9ee9-9be7a61fa474' },
      data: { userId: adminUser.id }
    });

    console.log('✅ Employee linked to admin user:', {
      employeeId: updatedEmployee.id,
      employeeName: `${updatedEmployee.firstName} ${updatedEmployee.lastName}`,
      userId: adminUser.id,
      userEmail: adminUser.email
    });

    // Verify the link works by checking pending approvals
    const pendingApprovals = await prisma.leaveApproval.findMany({
      where: {
        approverId: updatedEmployee.id,
        status: 'PENDING'
      },
      include: {
        leaveRequest: {
          include: {
            employee: {
              select: { firstName: true, lastName: true }
            }
          }
        }
      }
    });

    console.log(`✅ Manager can now see ${pendingApprovals.length} pending approvals:`);
    pendingApprovals.forEach(approval => {
      console.log(`  - Leave from ${approval.leaveRequest.employee.firstName} ${approval.leaveRequest.employee.lastName}`);
    });

    console.log('🎯 To test: Login as test@inventory.com and check leave approvals dashboard');

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

fixManagerLink();
