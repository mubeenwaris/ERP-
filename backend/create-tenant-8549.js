const { Client } = require('pg');

async function createTenant8549() {
  console.log('🔧 Creating tenant with exact ID 8549');
  console.log('====================================');

  const dbUrl = "postgresql://postgres:jHknaGsvnBnUbWHrMSHCAhgELtYGNdGB@metro.proxy.rlwy.net:36056/railway";
  const client = new Client({ connectionString: dbUrl });

  try {
    await client.connect();

    // Create tenant with exact ID 8549 and different short ID
    const result = await client.query(`
      INSERT INTO tenants (
        id, name, email, short_tenant_id, database_name, database_url,
        subscription_type, subscription_start_date, is_active, is_suspended,
        created_at, updated_at
      ) VALUES (
        '8549', 'Production Tenant', 'production@factorydist.com', '8549-main',
        'tenant_8549_prod', $1, 'PERMANENT', NOW(), true, false, NOW(), NOW()
      )
      RETURNING id, name, short_tenant_id, is_active;
    `, [dbUrl]);

    console.log('✅ Tenant 8549 created successfully!');
    console.log('   ID:', result.rows[0].id);
    console.log('   Short ID:', result.rows[0].short_tenant_id);
    console.log('   Active:', result.rows[0].is_active);

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await client.end();
  }
}

createTenant8549();
