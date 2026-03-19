const { PrismaClient } = require('@prisma/client');

async function checkTenant() {
  const prisma = new PrismaClient({
    datasources: {
      db: {
        url: process.env.DATABASE_URL
      }
    }
  });

  try {
    console.log('🔍 Checking tenant...');

    // Check if tenant 8549 exists
    const tenant = await prisma.tenant.findUnique({
      where: { id: '8549' }
    });

    if (tenant) {
      console.log('✅ Tenant found:', { id: tenant.id, name: tenant.name, status: tenant.status });
    } else {
      console.log('❌ Tenant 8549 not found');
      
      // List all tenants
      const tenants = await prisma.tenant.findMany({
        select: { id: true, name: true, status: true }
      });
      
      console.log('📋 Available tenants:');
      tenants.forEach(t => {
        console.log(`  - ${t.id}: ${t.name} (${t.status})`);
      });
    }

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkTenant();
