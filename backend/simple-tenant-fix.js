const { PrismaClient } = require('./prisma/generated/master-client');

async function fixTenant() {
  console.log('🔧 Fixing tenant 8549...');
  
  const dbUrl = process.env.MASTER_DATABASE_URL || process.env.DATABASE_URL;
  console.log('📊 Database URL:', dbUrl ? 'Found' : 'Not found');
  
  if (!dbUrl) {
    console.error('❌ No database URL found');
    return;
  }

  const prisma = new PrismaClient({
    datasources: { db: { url: dbUrl } }
  });

  try {
    // Check if tenant exists
    const existing = await prisma.tenant.findUnique({
      where: { id: '8549' }
    });

    if (existing) {
      console.log('✅ Tenant 8549 already exists:', existing.name);
      return;
    }

    // Create tenant
    const tenant = await prisma.tenant.create({
      data: {
        id: '8549',
        name: 'Production Tenant',
        email: 'production@factorydist.com',
        shortTenantId: '8549',
        databaseName: 'tenant_8549',
        databaseUrl: process.env.DATABASE_URL,
        subscriptionType: 'PERMANENT',
        subscriptionStartDate: new Date(),
        isActive: true,
        isSuspended: false
      }
    });

    console.log('✅ Tenant 8549 created successfully!');
    console.log('   ID:', tenant.id);
    console.log('   Name:', tenant.name);
    console.log('   Active:', tenant.isActive);

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

fixTenant();
