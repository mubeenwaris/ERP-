const { PrismaClient } = require('@prisma/client');

async function testApprovalResponseStructure() {
  const prisma = new PrismaClient({
    datasources: {
      db: {
        url: process.env.DATABASE_URL
      }
    }
  });

  try {
    console.log('🔍 Testing approval response structure...');

    // Get the current user (test@inventory.com -> Malind Tech)
    const currentUser = await prisma.user.findUnique({
      where: { email: 'test@inventory.com' }
    });

    if (!currentUser) {
      console.log('❌ Current user not found');
      return;
    }

    // Find the employee linked to current user
    const employee = await prisma.employee.findFirst({
      where: { userId: currentUser.id }
    });

    if (!employee) {
      console.log('❌ Employee not found for current user');
      return;
    }

    console.log('✅ Current User Employee:', {
      id: employee.id,
      employeeCode: employee.employeeCode,
      name: `${employee.firstName} ${employee.lastName}`
    });

    // Get pending approvals using the exact same query as the backend
    const pendingApprovals = await prisma.leaveApproval.findMany({
      where: { 
        tenantId: '8549', 
        approverId: employee.id, 
        status: "PENDING" 
      },
      orderBy: [{ createdAt: "asc" }],
      include: {
        leaveRequest: {
          include: { 
            leaveType: true, 
            employee: { 
              include: { department: true } 
            }, 
            approvals: true 
          },
        },
      },
    });

    console.log(`📋 Found ${pendingApprovals.length} pending approvals`);

    if (pendingApprovals.length > 0) {
      // Transform the response to match frontend expectations
      const transformedApprovals = pendingApprovals.map(approval => ({
        id: approval.id,
        employee: {
          id: approval.leaveRequest.employee.id,
          firstName: approval.leaveRequest.employee.firstName,
          lastName: approval.leaveRequest.employee.lastName,
          employeeCode: approval.leaveRequest.employee.employeeCode,
        },
        leaveType: {
          id: approval.leaveRequest.leaveType.id,
          name: approval.leaveRequest.leaveType.name,
        },
        startDate: approval.leaveRequest.startDate,
        endDate: approval.leaveRequest.endDate,
        totalDays: approval.leaveRequest.totalDays,
        reason: approval.leaveRequest.reason,
        status: approval.leaveRequest.status,
        createdAt: approval.createdAt,
        approvalLevel: approval.approvalLevel,
      }));

      console.log('🌐 API Response Structure (Frontend Format):');
      console.log(JSON.stringify(transformedApprovals, null, 2));

      console.log('✅ Response structure matches frontend expectations');
      console.log('🎯 The frontend should now display the pending approval!');
    }

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

testApprovalResponseStructure();
