const { PrismaClient } = require('@prisma/client');

async function checkAndFixManagerLink() {
  const prisma = new PrismaClient({
    datasources: {
      db: {
        url: process.env.DATABASE_URL
      }
    }
  });

  try {
    console.log('🔍 Checking manager employee and user linkage...');

    // 1. Find the manager employee
    const managerEmployee = await prisma.employee.findUnique({
      where: { id: '728dd0b1-e11f-45fc-9ee9-9be7a61fa474' },
      include: {
        user: true,
        directReports: true
      }
    });

    if (!managerEmployee) {
      console.log('❌ Manager employee not found');
      return;
    }

    console.log('✅ Manager employee found:', {
      id: managerEmployee.id,
      name: `${managerEmployee.firstName} ${managerEmployee.lastName}`,
      email: managerEmployee.email,
      userId: managerEmployee.userId,
      userLinked: !!managerEmployee.user
    });

    // 2. If no userId, try to find user by email
    if (!managerEmployee.userId && managerEmployee.email) {
      console.log('🔍 Looking for user by email:', managerEmployee.email);
      
      const user = await prisma.user.findUnique({
        where: { email: managerEmployee.email }
      });

      if (user) {
        console.log('✅ Found user by email, linking to employee...');
        
        await prisma.employee.update({
          where: { id: managerEmployee.id },
          data: { userId: user.id }
        });

        console.log('✅ Employee linked to user:', { employeeId: managerEmployee.id, userId: user.id });
      } else {
        console.log('❌ No user found with email:', managerEmployee.email);
        
        // List all users to help identify the correct one
        const allUsers = await prisma.user.findMany({
          select: { id: true, email: true, name: true, role: true }
        });
        
        console.log('📋 Available users:');
        allUsers.forEach(user => {
          console.log(`  - ${user.name} (${user.email}) - ${user.role} - ${user.id}`);
        });
      }
    }

    // 3. Check for pending leave approvals for this manager
    const pendingApprovals = await prisma.leaveApproval.findMany({
      where: {
        approverId: managerEmployee.id,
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

    console.log(`📋 Pending approvals for manager: ${pendingApprovals.length}`);
    pendingApprovals.forEach(approval => {
      console.log(`  - Leave request from ${approval.leaveRequest.employee.firstName} ${approval.leaveRequest.employee.lastName} (${approval.leaveRequest.id})`);
    });

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkAndFixManagerLink();
