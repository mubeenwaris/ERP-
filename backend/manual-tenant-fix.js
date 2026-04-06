const { PrismaClient } = require('@prisma/client');

async function manualTenantFix() {
  console.log('🔧 Manual Tenant Fix for Railway');
  console.log('==================================');

  const dbUrl = process.env.MASTER_DATABASE_URL || process.env.DATABASE_URL;
  console.log(`📊 Database URL: ${dbUrl ? 'Found' : 'NOT FOUND'}`);

  if (!dbUrl) {
    console.error('❌ No database URL found in environment variables');
    console.log('Required: MASTER_DATABASE_URL or DATABASE_URL');
    return;
  }

  const masterPrisma = new PrismaClient({
    datasources: {
      db: {
        url: dbUrl
      }
    }
  });

  try {
    console.log('\n🔍 Testing master database connection...');
    await masterPrisma.$queryRaw`SELECT 1 as test`;
    console.log('✅ Master database connected');

    console.log('\n🔍 Checking for tenant 8549...');
    const tenant = await masterPrisma.tenant.findUnique({
      where: { id: '8549' }
    });

    if (tenant) {
      console.log('✅ Tenant 8549 found:', {
        id: tenant.id,
        name: tenant.name,
        active: tenant.isActive,
        suspended: tenant.isSuspended
      });
    } else {
      console.log('❌ Tenant 8549 not found');
      
      console.log('\n🔧 Creating tenant 8549...');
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
    const testResolve = await masterPrisma.tenant.findUnique({
      where: { id: '8549' },
      select: { id: true, name: true }
    });

    if (testResolve) {
      console.log('✅ Tenant resolution successful:', testResolve);
      console.log('\n🎯 Login should now work with:');
      console.log('   Tenant ID: 8549');
      console.log('   Database: Connected and ready');
    } else {
      console.log('❌ Tenant resolution failed');
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
    
    if (error.message.includes('relation "tenants" does not exist')) {
      console.log('\n💡 Tenants table missing. Run this SQL in pgAdmin:');
      console.log(`
-- Create tenants table
CREATE TABLE IF NOT EXISTS "tenants" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "address" TEXT,
    "subdomain" TEXT,
    "short_tenant_id" TEXT,
    "database_name" TEXT NOT NULL,
    "database_url" TEXT NOT NULL,
    "branding_name" TEXT,
    "branding_logo_url" TEXT,
    "branding_logo_id" TEXT,
    "branding_updated_at" TIMESTAMP(3),
    "is_active" BOOLEAN DEFAULT true,
    "is_suspended" BOOLEAN DEFAULT false,
    "suspension_reason" TEXT,
    "subscription_type" TEXT NOT NULL,
    "subscription_start_date" TIMESTAMP(3) NOT NULL,
    "subscription_end_date" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "tenants_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "tenants_email_idx" ON "tenants"("email");
CREATE UNIQUE INDEX IF NOT EXISTS "tenants_subdomain_idx" ON "tenants"("subdomain");
CREATE UNIQUE INDEX IF NOT EXISTS "tenants_short_tenant_id_idx" ON "tenants"("short_tenant_id");
      `);
    }
  } finally {
    await masterPrisma.$disconnect();
  }
}

if (require.main === module) {
  manualTenantFix().catch(console.error);
}

module.exports = manualTenantFix;
