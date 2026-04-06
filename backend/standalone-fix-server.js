const { PrismaClient } = require('@prisma/client');
const express = require('express');

const app = express();
app.use(express.json());

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Manual tenant fix endpoint
app.post('/admin/fix-tenant', async (req, res) => {
  console.log('🔧 Manual tenant fix triggered via API');
  
  try {
    const dbUrl = process.env.MASTER_DATABASE_URL || process.env.DATABASE_URL;
    
    if (!dbUrl) {
      return res.status(500).json({ 
        success: false, 
        error: 'No database URL configured' 
      });
    }

    const masterPrisma = new PrismaClient({
      datasources: { db: { url: dbUrl } }
    });

    console.log('🔍 Checking for tenant 8549...');
    
    // Check if tenant exists
    const existingTenant = await masterPrisma.tenant.findUnique({
      where: { id: '8549' }
    });

    if (existingTenant) {
      console.log('✅ Tenant 8549 already exists');
      await masterPrisma.$disconnect();
      return res.json({ 
        success: true, 
        message: 'Tenant 8549 already exists',
        tenant: existingTenant
      });
    }

    console.log('❌ Tenant 8549 not found, creating...');
    
    // Create tenant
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

    console.log('✅ Tenant 8549 created successfully');
    
    await masterPrisma.$disconnect();
    
    res.json({ 
      success: true, 
      message: 'Tenant 8549 created successfully',
      tenant: newTenant
    });

  } catch (error) {
    console.error('❌ Fix failed:', error.message);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// Check tenants endpoint
app.get('/admin/check-tenants', async (req, res) => {
  try {
    const dbUrl = process.env.MASTER_DATABASE_URL || process.env.DATABASE_URL;
    const masterPrisma = new PrismaClient({
      datasources: { db: { url: dbUrl } }
    });

    const tenants = await masterPrisma.tenant.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        isActive: true,
        isSuspended: true,
        shortTenantId: true,
        createdAt: true
      },
      orderBy: { createdAt: 'desc' }
    });

    await masterPrisma.$disconnect();
    
    res.json({ 
      success: true, 
      count: tenants.length,
      tenants: tenants
    });

  } catch (error) {
    console.error('❌ Check failed:', error.message);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// Start server
const PORT = process.env.PORT || 8080;
app.listen(PORT, () => {
  console.log(`🚀 Fix server running on port ${PORT}`);
  console.log(`📯 Available endpoints:`);
  console.log(`   GET  /health - Health check`);
  console.log(`   POST /admin/fix-tenant - Create tenant 8549`);
  console.log(`   GET  /admin/check-tenants - List all tenants`);
});

// Keep existing app running if this is imported
if (require.main === module) {
  // This is running as standalone fix server
}
