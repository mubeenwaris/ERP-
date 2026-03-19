const { PrismaClient } = require('@prisma/client');

async function checkUserPermissions() {
  const prisma = new PrismaClient({
    datasources: {
      db: {
        url: process.env.DATABASE_URL
      }
    }
  });

  try {
    console.log('🔍 Checking user permissions...');

    // Get current user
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
      console.log(`📋 Current permissions (${user.userPermissions.length}):`);
      user.userPermissions.forEach(up => {
        console.log(`  - ${up.permission.name} (${up.permission.module})`);
      });
    }

    // Check if hr.manage_payroll permission exists
    const payrollPermission = await prisma.permission.findUnique({
      where: { name: 'hr.manage_payroll' }
    });

    if (!payrollPermission) {
      console.log('❌ hr.manage_payroll permission does not exist');
      console.log('🔧 Creating hr.manage_payroll permission...');
      
      await prisma.permission.create({
        data: {
          name: 'hr.manage_payroll',
          description: 'Manage Payroll',
          module: 'HR',
          action: 'manage',
          createdAt: new Date(),
        }
      });
      
      console.log('✅ hr.manage_payroll permission created');
    }

    // Get the permission
    const permission = await prisma.permission.findUnique({
      where: { name: 'hr.manage_payroll' }
    });

    if (user && permission) {
      // Check if user already has this permission
      const existingPermission = await prisma.userPermission.findFirst({
        where: {
          userId: user.id,
          permissionId: permission.id
        }
      });

      if (!existingPermission) {
        console.log('🔧 Adding hr.manage_payroll permission to user...');
        await prisma.userPermission.create({
          data: {
            userId: user.id,
            permissionId: permission.id,
            createdAt: new Date(),
          }
        });
        console.log('✅ Permission added to user');
      } else {
        console.log('✅ User already has hr.manage_payroll permission');
      }
    }

    console.log('🎯 User should now have access to payslip PDF generation');

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkUserPermissions();
