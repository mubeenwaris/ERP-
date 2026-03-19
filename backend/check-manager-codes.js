const { PrismaClient } = require('@prisma/client');

async function checkManagerCodes() {
  const prisma = new PrismaClient({
    datasources: {
      db: {
        url: process.env.DATABASE_URL
      }
    }
  });

  try {
    console.log('🔍 Checking manager employee codes...');

    // Find Malind Tech (the actual approver)
    const malindTech = await prisma.employee.findUnique({
      where: { id: '728dd0b1-e11f-45fc-9ee9-9be7a61fa474' }
    });

    if (malindTech) {
      console.log('✅ Malind Tech (Actual Approver):');
      console.log(`   - ID: ${malindTech.id}`);
      console.log(`   - Employee Code: ${malindTech.employeeCode}`);
      console.log(`   - Name: ${malindTech.firstName} ${malindTech.lastName}`);
      console.log(`   - User ID: ${malindTech.userId}`);
    }

    // Find all employees who are managers (have direct reports)
    const managers = await prisma.employee.findMany({
      where: {
        directReports: {
          some: {}
        }
      },
      select: {
        id: true,
        employeeCode: true,
        firstName: true,
        lastName: true,
        userId: true,
        _count: {
          select: { directReports: true }
        }
      }
    });

    console.log(`\n📋 All Managers (${managers.length}):`);
    managers.forEach(manager => {
      console.log(`   - ${manager.employeeCode}: ${manager.firstName} ${manager.lastName} (${manager._count.directReports} direct reports)`);
    });

    // Check the actual pending approval
    const pendingApproval = await prisma.leaveApproval.findFirst({
      where: { status: 'PENDING' },
      include: {
        leaveRequest: {
          include: { employee: { select: { firstName: true, lastName: true } } }
        }
      }
    });

    if (pendingApproval) {
      console.log(`\n📋 Pending Approval Found:`);
      console.log(`   - Approver ID: ${pendingApproval.approverId}`);
      console.log(`   - Leave Request: ${pendingApproval.leaveRequest.employee.firstName} ${pendingApproval.leaveRequest.employee.lastName}`);
      
      // Find who this approver is
      const approver = await prisma.employee.findUnique({
        where: { id: pendingApproval.approverId },
        select: { employeeCode: true, firstName: true, lastName: true }
      });
      
      if (approver) {
        console.log(`   - Approver Info: ${approver.employeeCode} - ${approver.firstName} ${approver.lastName}`);
      }
    }

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkManagerCodes();
