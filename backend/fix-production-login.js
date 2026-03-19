const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

async function createMissingTenant() {
  const masterPrisma = new PrismaClient({
    datasources: {
      db: {
        url: process.env.MASTER_DATABASE_URL || process.env.DATABASE_URL
      }
    }
  });

  try {
    console.log('🔧 Fixing production tenant issues...');

    // Step 1: Check if tenant 8549 exists
    const existingTenant = await masterPrisma.tenant.findUnique({
      where: { id: '8549' }
    });

    if (existingTenant) {
      console.log('✅ Tenant 8549 already exists:', existingTenant.name);
      return;
    }

    console.log('❌ Tenant 8549 not found. Creating it...');

    // Step 2: Create tenant 8549 with proper configuration
    const tenantData = {
      id: '8549',
      name: 'Production Tenant',
      email: 'production@factorydist.com',
      phone: '+1234567890',
      subdomain: 'production',
      shortTenantId: '8549',
      databaseName: 'tenant_8549',
      databaseUrl: process.env.DATABASE_URL, // Using same DB for simplicity
      subscriptionType: 'PERMANENT',
      subscriptionStartDate: new Date(),
      isActive: true,
      isSuspended: false
    };

    const newTenant = await masterPrisma.tenant.create({
      data: tenantData
    });

    console.log('✅ Tenant 8549 created successfully:', {
      id: newTenant.id,
      name: newTenant.name,
      shortTenantId: newTenant.shortTenantId,
      isActive: newTenant.isActive
    });

    // Step 3: Test tenant resolution
    console.log('\n🧪 Testing tenant resolution...');
    const resolvedTenant = await masterPrisma.tenant.findUnique({
      where: { id: '8549' },
      select: { id: true, name: true, shortTenantId: true }
    });

    if (resolvedTenant) {
      console.log('✅ Tenant resolution working:', resolvedTenant);
    } else {
      console.log('❌ Tenant resolution failed');
    }

  } catch (error) {
    console.error('❌ Error creating tenant:', error.message);
    
    if (error.message.includes('Unique constraint')) {
      console.log('\n💡 Tenant already exists with conflicting unique field.');
      console.log('Try checking existing tenants first.');
    }
    
    if (error.message.includes('database')) {
      console.log('\n💡 Database connection error. Check:');
      console.log('1. MASTER_DATABASE_URL environment variable');
      console.log('2. Master database exists and is accessible');
      console.log('3. Database permissions');
    }
  } finally {
    await masterPrisma.$disconnect();
  }
}

async function checkAndFixHrTaxRules() {
  const prisma = new PrismaClient({
    datasources: {
      db: {
        url: process.env.DATABASE_URL
      }
    }
  });

  try {
    console.log('\n🔧 Checking HR tax rules table...');

    // Check if hr_tax_rules table exists
    const tableCheck = await prisma.$queryRaw`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'hr_tax_rules'
      ) as exists;
    `;

    if (!tableCheck[0].exists) {
      console.log('❌ hr_tax_rules table does not exist. Creating it...');
      
      // Create the table
      await prisma.$executeRaw`
        CREATE TABLE IF NOT EXISTS "hr_tax_rules" (
          "id" TEXT NOT NULL,
          "tenant_id" TEXT NOT NULL,
          "name" TEXT NOT NULL,
          "description" TEXT,
          "min_income" DECIMAL(12,2) NOT NULL DEFAULT 0.00,
          "max_income" DECIMAL(12,2),
          "tax_rate" DECIMAL(5,4) NOT NULL DEFAULT 0.0000,
          "fixed_amount" DECIMAL(12,2) NOT NULL DEFAULT 0.00,
          "is_active" BOOLEAN NOT NULL DEFAULT true,
          "effective_from" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "effective_to" TIMESTAMP(3),
          "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updated_at" TIMESTAMP(3) NOT NULL,
          "created_by" TEXT,
          "updated_by" TEXT,

          CONSTRAINT "hr_tax_rules_pkey" PRIMARY KEY ("id")
        );
      `;

      // Create indexes
      await prisma.$executeRaw`
        CREATE INDEX IF NOT EXISTS "hr_tax_rules_tenant_id_idx" ON "hr_tax_rules"("tenant_id");
      `;

      await prisma.$executeRaw`
        CREATE INDEX IF NOT EXISTS "hr_tax_rules_active_idx" ON "hr_tax_rules"("is_active");
      `;

      console.log('✅ hr_tax_rules table created successfully');
    } else {
      console.log('✅ hr_tax_rules table already exists');
    }

  } catch (error) {
    console.error('❌ Error fixing hr_tax_rules:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

async function main() {
  console.log('🚀 Starting production fix process...\n');
  
  await createMissingTenant();
  await checkAndFixHrTaxRules();
  
  console.log('\n🎉 Production fix completed!');
  console.log('\n📋 Next steps:');
  console.log('1. Test login with tenantId: 8549');
  console.log('2. Verify user credentials are correct');
  console.log('3. Check if user exists in tenant database');
  console.log('4. Monitor logs for any remaining issues');
}

main().catch(console.error);
