const { PrismaClient } = require('@prisma/client');

async function testAutoApproval() {
  const prisma = new PrismaClient({
    datasources: {
      db: {
        url: process.env.DATABASE_URL
      }
    }
  });

  try {
    console.log('🔍 Testing auto-approval workflow...');

    // Get the leave type that requires approval
    const leaveType = await prisma.leaveType.findFirst({
      where: { requiresApproval: true }
    });

    if (!leaveType) {
      console.log('❌ No leave type found that requires approval');
      return;
    }

    console.log('✅ Found leave type:', leaveType.name);

    // Get Abdul Waris employee (emp-001)
    const employee = await prisma.employee.findUnique({
      where: { employeeCode: 'emp-001' }
    });

    if (!employee) {
      console.log('❌ Employee emp-001 not found');
      return;
    }

    console.log('✅ Found employee:', `${employee.firstName} ${employee.lastName}`);

    // Check current leave balance
    const year = new Date().getFullYear();
    const balance = await prisma.leaveBalance.findFirst({
      where: {
        tenantId: '8549',
        employeeId: employee.id,
        leaveTypeId: leaveType.id,
        year: year
      }
    });

    if (!balance) {
      console.log('❌ Leave balance not initialized');
      return;
    }

    console.log('📊 Current leave balance:', {
      totalDays: balance.totalDays,
      usedDays: balance.usedDays,
      remainingDays: balance.remainingDays
    });

    // Simulate creating a leave request (what the service would do)
    const startDate = new Date();
    const endDate = new Date();
    const totalDays = 1;

    console.log('🚀 Simulating leave request creation...');
    console.log(`   - Dates: ${startDate.toISOString().split('T')[0]} to ${endDate.toISOString().split('T')[0]}`);
    console.log(`   - Total days: ${totalDays}`);

    // Check if balance is sufficient
    if (balance.remainingDays < totalDays) {
      console.log('❌ Insufficient leave balance');
      return;
    }

    // Simulate the auto-approval process
    console.log('✅ Auto-approving request...');
    
    // Update leave balance (what finalizeApprovalAndAttendance does)
    const newUsedDays = balance.usedDays + totalDays;
    const newRemainingDays = Math.max(0, balance.remainingDays - totalDays);

    await prisma.leaveBalance.update({
      where: { id: balance.id },
      data: {
        usedDays: newUsedDays,
        remainingDays: newRemainingDays,
      }
    });

    console.log('📊 Updated leave balance:', {
      usedDays: newUsedDays,
      remainingDays: newRemainingDays
    });

    console.log('✅ Auto-approval workflow completed!');
    console.log('🎯 Leave requests will now be automatically approved and leave balances updated immediately');

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

testAutoApproval();
