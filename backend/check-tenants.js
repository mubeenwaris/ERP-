// Check existing tenants
const { Client } = require('pg');

async function checkTenants() {
  console.log('🔍 Checking All Tenants');
  console.log('======================');

  const dbUrl = "postgresql://postgres:jHknaGsvnBnUbWHrMSHCAhgELtYGNdGB@metro.proxy.rlwy.net:36056/railway";
  const client = new Client({ connectionString: dbUrl });

  try {
    await client.connect();
    console.log('✅ Connected to database');

    // List all tenants
    const result = await client.query(`
      SELECT id, name, email, short_tenant_id, is_active, is_suspended, created_at
      FROM tenants 
      ORDER BY created_at DESC
    `);

    console.log(`\n📊 Found ${result.rows.length} tenants:`);
    result.rows.forEach((tenant, index) => {
      console.log(`${index + 1}. ID: ${tenant.id}`);
      console.log(`   Name: ${tenant.name}`);
      console.log(`   Short ID: ${tenant.short_tenant_id}`);
      console.log(`   Active: ${tenant.is_active}`);
      console.log(`   Suspended: ${tenant.is_suspended}`);
      console.log(`   Created: ${tenant.created_at}`);
      console.log('');
    });

    // Check specifically for ID 8549
    const specificCheck = await client.query('SELECT * FROM tenants WHERE id = $1 OR short_tenant_id = $1', ['8549']);
    
    if (specificCheck.rows.length > 0) {
      console.log('🎯 Found tenant(s) with ID 8549:');
      specificCheck.rows.forEach(tenant => {
        console.log(`   Found: ${tenant.id} (${tenant.name}) - Short ID: ${tenant.short_tenant_id}`);
      });
    } else {
      console.log('❌ No tenant found with ID 8549');
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await client.end();
  }
}

checkTenants();
