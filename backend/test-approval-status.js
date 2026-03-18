const { PrismaClient } = require('@prisma/client');

async function testApprovalStatus() {
  const prisma = new PrismaClient({
    datasources: {
      db: {
        url: process.env.DATABASE_URL
      }
    }
  });

  try {
    console.log('🔍 Testing approval status...');

    // Get the actual approval record
    const approval = await prisma.leaveApproval.findFirst({
      where: { status: 'PENDING' },
      include: {
        leaveRequest: {
          include: { 
            leaveType: true, 
            employee: { 
              select: { firstName: true, lastName: true, employeeCode: true } 
            }
          }
        }
      }
    });

    if (!approval) {
      console.log('❌ No pending approvals found');
      
      // Check all approvals
      const allApprovals = await prisma.leaveApproval.findMany({
        include: {
          leaveRequest: {
            select: { status: true }
          }
        }
      });
      
      console.log('📋 All approvals:');
      allApprovals.forEach(a => {
        console.log(`  - ${a.id}: ${a.status} (Request: ${a.leaveRequest.status})`);
      });
      
      return;
    }

    console.log('✅ Found pending approval:');
    console.log(`  - Approval ID: ${approval.id}`);
    console.log(`  - Status: ${approval.status}`);
    console.log(`  - Request Status: ${approval.leaveRequest.status}`);
    console.log(`  - Employee: ${approval.leaveRequest.employee.firstName} ${approval.leaveRequest.employee.lastName}`);
    console.log(`  - Leave Type: ${approval.leaveRequest.leaveType.name}`);

    // Test what the API would return
    const managerEmployee = await prisma.employee.findFirst({
      where: { userId: 'test-001' }
    });

    if (managerEmployee) {
      const pendingApprovals = await prisma.leaveApproval.findMany({
        where: { 
          tenantId: '8549', 
          approverId: managerEmployee.id, 
          status: "PENDING" 
        },
        include: {
          leaveRequest: {
            include: { 
              leaveType: true, 
              employee: { 
                select: { firstName: true, lastName: true, employeeCode: true } 
              }
            }
          }
        }
      });

      console.log(`📋 API would return ${pendingApprovals.length} approvals for current user`);

      if (pendingApprovals.length > 0) {
        // Transform to frontend format
        const transformed = pendingApprovals.map(approval => ({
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
          status: approval.leaveRequest.status, // This should be PENDING
          createdAt: approval.createdAt,
          approvalLevel: approval.approvalLevel,
        }));

        console.log('🌐 Frontend would receive:');
        console.log(JSON.stringify(transformed, null, 2));
      }
    }

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

testApprovalStatus();
