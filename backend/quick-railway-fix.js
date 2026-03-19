const { PrismaClient } = require('@prisma/client');

async function quickTenantFix() {
  console.log('🚀 Quick Railway Tenant Fix');
  console.log('============================');

  // Use MASTER_DATABASE_URL first, fallback to DATABASE_URL
  const dbUrl = process.env.MASTER_DATABASE_URL || process.env.DATABASE_URL;
  
  if (!dbUrl) {
    console.error('❌ No database URL found. Please set MASTER_DATABASE_URL or DATABASE_URL');
    process.exit(1);
  }

  console.log(`📊 Using database: ${dbUrl.split('@')[1]?.split('/')[0] || 'unknown'}`);

  const masterPrisma = new PrismaClient({
    datasources: {
      db: {
        url: dbUrl
      }
    }
  });

  try {
    console.log('\n🔍 Checking tenant 8549...');
    
    const tenant = await masterPrisma.tenant.findUnique({
      where: { id: '8549' },
      select: { 
        id: true, 
        name: true, 
        isActive: true, 
        isSuspended: true,
        createdAt: true
      }
    });

    if (tenant) {
      console.log('✅ Tenant 8549 exists:', {
        id: tenant.id,
        name: tenant.name,
        active: tenant.isActive,
        suspended: tenant.isSuspended,
        created: tenant.createdAt
      });
      
      if (!tenant.isActive) {
        console.log('⚠️  Tenant is INACTIVE - activating...');
        await masterPrisma.tenant.update({
          where: { id: '8549' },
          data: { isActive: true }
        });
        console.log('✅ Tenant activated');
      }
      
      if (tenant.isSuspended) {
        console.log('⚠️  Tenant is SUSPENDED - unsuspending...');
        await masterPrisma.tenant.update({
          where: { id: '8549' },
          data: { isSuspended: false }
        });
        console.log('✅ Tenant unsuspended');
      }
      
    } else {
      console.log('❌ Tenant 8549 not found - creating...');
      
      const newTenant = await masterPrisma.tenant.create({
        data: {
          id: '8549',
          name: 'Production Tenant',
          email: 'production@factorydist.com',
          phone: '+1234567890',
          subdomain: 'production',
          shortTenantId: '8549',
          databaseName: 'tenant_8549',
          databaseUrl: process.env.DATABASE_URL,
          subscriptionType: 'PERMANENT',
          subscriptionStartDate: new Date(),
          isActive: true,
          isSuspended: false
        }
      });
      
      console.log('✅ Tenant 8549 created:', {
        id: newTenant.id,
        name: newTenant.name,
        active: newTenant.isActive
      });
    }

    console.log('\n🧪 Testing tenant resolution...');
    const testTenant = await masterPrisma.tenant.findUnique({
      where: { id: '8549' },
      select: { id: true, name: true }
    });

    if (testTenant) {
      console.log('✅ Tenant resolution successful:', testTenant);
      console.log('\n🎯 Login should now work with:');
      console.log('   Tenant ID: 8549');
      console.log('   Email: Check with verify-tenant-users.js');
      console.log('   Password: Check with verify-tenant-users.js');
    } else {
      console.log('❌ Tenant resolution failed');
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
    
    if (error.message.includes('relation "tenants" does not exist')) {
      console.log('\n💡 Master database not initialized. Run:');
      console.log('npx prisma db push --schema=./prisma/master/schema.prisma');
      console.log('npm run seed:master');
    }
    
    if (error.message.includes('connection')) {
      console.log('\n💡 Database connection error. Check:');
      console.log('1. MASTER_DATABASE_URL environment variable');
      console.log('2. Database is accessible from Railway');
      console.log('3. Database permissions');
    }
  } finally {
    await masterPrisma.$disconnect();
  }
}

// Run if called directly
if (require.main === module) {
  quickTenantFix().catch(console.error);
}

module.exports = quickTenantFix;
