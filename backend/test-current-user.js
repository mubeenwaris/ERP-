const { PrismaClient } = require('@prisma/client');

async function testCurrentUserApprovals() {
  const prisma = new PrismaClient({
    datasources: {
      db: {
        url: process.env.DATABASE_URL
      }
    }
  });

  try {
    console.log('🔍 Testing current user approvals (no approverId parameter)...');

    // Simulate the current user (test@inventory.com -> test-001 -> Malind Tech)
    const currentUser = await prisma.user.findUnique({
      where: { email: 'test@inventory.com' }
    });

    if (!currentUser) {
      console.log('❌ Current user not found');
      return;
    }

    console.log('✅ Current User:', { id: currentUser.id, email: currentUser.email, role: currentUser.role });

    // Find employee linked to this user
    const employee = await prisma.employee.findFirst({
      where: { userId: currentUser.id }
    });

    if (!employee) {
      console.log('❌ No employee linked to current user');
      return;
    }

    console.log('✅ Current User Employee:', {
      id: employee.id,
      employeeCode: employee.employeeCode,
      name: `${employee.firstName} ${employee.lastName}`
    });

    // Find pending approvals for this employee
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

    console.log(`📋 Pending Approvals for Current User: ${pendingApprovals.length}`);
    
    if (pendingApprovals.length > 0) {
      pendingApprovals.forEach((approval, index) => {
        console.log(`  ${index + 1}. Leave Request:`);
        console.log(`     - From: ${approval.leaveRequest.employee.firstName} ${approval.leaveRequest.employee.lastName}`);
        console.log(`     - Type: ${approval.leaveRequest.leaveType.name}`);
        console.log(`     - Dates: ${approval.leaveRequest.startDate} to ${approval.leaveRequest.endDate}`);
        console.log('');
      });
    }

    console.log('🎯 SOLUTION: Frontend should call /api/hr/leave/approvals/pending (without approverId parameter)');
    console.log('🎯 This will use the current logged-in user (test@inventory.com) who is linked to Malind Tech (emp-002)');

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

testCurrentUserApprovals();
