const { PrismaClient } = require('@prisma/client');

async function checkProductionTenants() {
  const masterPrisma = new PrismaClient({
    datasources: {
      db: {
        url: process.env.MASTER_DATABASE_URL || process.env.DATABASE_URL
      }
    }
  });

  try {
    console.log('🔍 Checking production master database for tenants...');

    // Check if tenant 8549 exists
    const tenant8549 = await masterPrisma.tenant.findUnique({
      where: { id: '8549' },
      select: { 
        id: true, 
        name: true, 
        email: true, 
        isActive: true, 
        isSuspended: true,
        shortTenantId: true,
        databaseName: true
      }
    });

    if (tenant8549) {
      console.log('✅ Tenant 8549 found:', tenant8549);
    } else {
      console.log('❌ Tenant 8549 not found');
      
      // List all tenants
      const tenants = await masterPrisma.tenant.findMany({
        select: { 
          id: true, 
          name: true, 
          email: true, 
          isActive: true, 
          shortTenantId: true,
          databaseName: true
        },
        orderBy: { createdAt: 'desc' }
      });
      
      console.log(`\n📋 All tenants (${tenants.length}):`);
      tenants.forEach(t => {
        console.log(`  - ${t.id}: ${t.name} (${t.email}) - Active: ${t.isActive} - Short ID: ${t.shortTenantId || 'N/A'}`);
      });

      if (tenants.length === 0) {
        console.log('\n⚠️  No tenants found in master database!');
        console.log('This indicates the master database may not be properly seeded.');
      }
    }

    // Check master database connection
    console.log('\n🔍 Master database connection test...');
    const dbResult = await masterPrisma.$queryRaw`SELECT 1 as test`;
    console.log('✅ Master database connection OK');

  } catch (error) {
    console.error('❌ Error:', error.message);
    
    if (error.message.includes('database')) {
      console.log('\n💡 Possible solutions:');
      console.log('1. Check MASTER_DATABASE_URL environment variable');
      console.log('2. Verify master database exists and is accessible');
      console.log('3. Run master database migrations: npx prisma db push --schema=./prisma/master/schema.prisma');
      console.log('4. Seed master database: npm run seed:master');
    }
  } finally {
    await masterPrisma.$disconnect();
  }
}

checkProductionTenants();
