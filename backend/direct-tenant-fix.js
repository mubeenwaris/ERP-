// Direct PostgreSQL connection to Railway
const { Client } = require('pg');

async function fixTenantDirect() {
  console.log('🔧 Direct PostgreSQL Tenant Fix');
  console.log('===============================');

  // Railway database URL from your terminal output
  const dbUrl = "postgresql://postgres:jHknaGsvnBnUbWHrMSHCAhgELtYGNdGB@metro.proxy.rlwy.net:36056/railway";
  
  const client = new Client({ connectionString: dbUrl });

  try {
    console.log('🔌 Connecting to Railway database...');
    await client.connect();
    console.log('✅ Connected successfully');

    // Check if tenants table exists
    console.log('\n🔍 Checking tenants table...');
    const tableCheck = await client.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'tenants'
      ) as exists;
    `);

    if (!tableCheck.rows[0].exists) {
      console.log('❌ Tenants table does not exist. Creating it...');
      
      await client.query(`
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
      `);

      await client.query(`
        CREATE UNIQUE INDEX IF NOT EXISTS "tenants_email_idx" ON "tenants"("email");
        CREATE UNIQUE INDEX IF NOT EXISTS "tenants_subdomain_idx" ON "tenants"("subdomain");
        CREATE UNIQUE INDEX IF NOT EXISTS "tenants_short_tenant_id_idx" ON "tenants"("short_tenant_id");
      `);

      console.log('✅ Tenants table created');
    } else {
      console.log('✅ Tenants table exists');
    }

    // Check if tenant 8549 exists
    console.log('\n🔍 Checking tenant 8549...');
    const existingCheck = await client.query('SELECT * FROM tenants WHERE id = $1', ['8549']);

    if (existingCheck.rows.length > 0) {
      console.log('✅ Tenant 8549 already exists:', existingCheck.rows[0].name);
      console.log('   Active:', existingCheck.rows[0].is_active);
      console.log('   Suspended:', existingCheck.rows[0].is_suspended);
      
      // Activate if needed
      if (!existingCheck.rows[0].is_active) {
        console.log('🔧 Activating tenant...');
        await client.query('UPDATE tenants SET is_active = true WHERE id = $1', ['8549']);
        console.log('✅ Tenant activated');
      }
      
      if (existingCheck.rows[0].is_suspended) {
        console.log('🔧 Unsuspending tenant...');
        await client.query('UPDATE tenants SET is_suspended = false WHERE id = $1', ['8549']);
        console.log('✅ Tenant unsuspended');
      }
      
      return;
    }

    // Create tenant 8549
    console.log('\n🔧 Creating tenant 8549...');
    const insertResult = await client.query(`
      INSERT INTO tenants (
        id, name, email, short_tenant_id, database_name, database_url,
        subscription_type, subscription_start_date, is_active, is_suspended,
        created_at, updated_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW(), NOW()
      )
      RETURNING id, name, is_active, created_at;
    `, [
      '8549',
      'Production Tenant',
      'production@factorydist.com',
      '8549',
      'tenant_8549',
      dbUrl, // Use same database URL for simplicity
      'PERMANENT',
      new Date(),
      true,
      false
    ]);

    console.log('✅ Tenant 8549 created successfully!');
    console.log('   ID:', insertResult.rows[0].id);
    console.log('   Name:', insertResult.rows[0].name);
    console.log('   Active:', insertResult.rows[0].is_active);

    // Verify creation
    console.log('\n🧪 Verifying tenant creation...');
    const verifyCheck = await client.query('SELECT * FROM tenants WHERE id = $1', ['8549']);
    
    if (verifyCheck.rows.length > 0) {
      console.log('✅ Verification successful - tenant exists!');
      console.log('\n🎯 Login should now work with:');
      console.log('   Tenant ID: 8549');
      console.log('   Status: Active and ready');
    } else {
      console.log('❌ Verification failed');
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await client.end();
    console.log('\n🔌 Database connection closed');
  }
}

fixTenantDirect();
