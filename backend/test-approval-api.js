const { PrismaClient } = require('@prisma/client');

async function testApprovalAPI() {
  const prisma = new PrismaClient({
    datasources: {
      db: {
        url: process.env.DATABASE_URL
      }
    }
  });

  try {
    console.log('🔍 Testing approval API response...');

    // 1. Find the manager employee by code
    const managerEmployee = await prisma.employee.findUnique({
      where: { employeeCode: 'emp-001' }
    });

    if (!managerEmployee) {
      console.log('❌ Manager employee not found with code emp-001');
      return;
    }

    console.log('✅ Manager employee found:', {
      id: managerEmployee.id,
      employeeCode: managerEmployee.employeeCode,
      name: `${managerEmployee.firstName} ${managerEmployee.lastName}`,
      userId: managerEmployee.userId
    });

    // 2. Test the exact query that the repository uses
    const pendingApprovals = await prisma.leaveApproval.findMany({
      where: { 
        tenantId: '8549', 
        approverId: managerEmployee.id, 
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

    console.log(`📋 Found ${pendingApprovals.length} pending approvals:`);
    
    if (pendingApprovals.length === 0) {
      console.log('❌ No pending approvals found');
      
      // Check if there are any approvals at all for this manager
      const allApprovals = await prisma.leaveApproval.findMany({
        where: { approverId: managerEmployee.id },
        include: { leaveRequest: true }
      });
      
      console.log(`📋 Total approvals for this manager: ${allApprovals.length}`);
      allApprovals.forEach(approval => {
        console.log(`  - ${approval.status}: ${approval.leaveRequest.id} (${approval.leaveRequest.status})`);
      });
      
    } else {
      pendingApprovals.forEach((approval, index) => {
        console.log(`  ${index + 1}. Leave Request:`);
        console.log(`     - ID: ${approval.leaveRequest.id}`);
        console.log(`     - Employee: ${approval.leaveRequest.employee.firstName} ${approval.leaveRequest.employee.lastName}`);
        console.log(`     - Leave Type: ${approval.leaveRequest.leaveType.name}`);
        console.log(`     - Dates: ${approval.leaveRequest.startDate} to ${approval.leaveRequest.endDate}`);
        console.log(`     - Status: ${approval.status}`);
        console.log(`     - Approval Level: ${approval.approvalLevel}`);
        console.log('');
      });
    }

    // 3. Check the raw JSON response that would be sent to frontend
    console.log('🌐 API Response (JSON):');
    console.log(JSON.stringify(pendingApprovals, null, 2));

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

testApprovalAPI();
