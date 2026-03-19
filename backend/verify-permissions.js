const { PrismaClient } = require('@prisma/client');

async function verifyPermissions() {
  const prisma = new PrismaClient({
    datasources: {
      db: {
        url: process.env.DATABASE_URL
      }
    }
  });

  try {
    console.log('🔍 Verifying user permissions...');

    // Get current user with permissions
    const user = await prisma.user.findUnique({
      where: { email: 'test@inventory.com' },
      include: {
        userPermissions: {
          include: {
            permission: true
          }
        }
      }
    });

    if (!user) {
      console.log('❌ User not found');
      return;
    }

    console.log(`✅ User: ${user.email}, Role: ${user.role}`);
    
    if (user.userPermissions) {
      console.log(`📋 User permissions (${user.userPermissions.length}):`);
      user.userPermissions.forEach(up => {
        console.log(`  - ${up.permission.name} (${up.permission.module}.${up.permission.action})`);
      });
    }

    // Check if the specific permission exists
    const payrollPermission = await prisma.permission.findUnique({
      where: { name: 'hr.manage_payroll' }
    });

    if (payrollPermission) {
      console.log(`✅ Permission exists: ${payrollPermission.name} (${payrollPermission.module}.${payrollPermission.action})`);
      
      // Check if user has this permission
      const userPermission = await prisma.userPermission.findFirst({
        where: {
          userId: user.id,
          permissionId: payrollPermission.id
        },
        include: {
          permission: true
        }
      });

      if (userPermission) {
        console.log('✅ User has the hr.manage_payroll permission');
      } else {
        console.log('❌ User does not have the hr.manage_payroll permission');
      }
    } else {
      console.log('❌ hr.manage_payroll permission does not exist');
    }

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

verifyPermissions();
