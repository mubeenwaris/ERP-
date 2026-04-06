const { Client } = require('pg');

async function fixEmployeeManagerIssue() {
  console.log('🔧 Fixing Employee Manager Foreign Key Issue');
  console.log('==========================================');

  const dbUrl = process.env.DATABASE_URL || "postgresql://postgres:gUFfPoPqUXpNhfJqFeurfCsvgfcQMpnM@postgres.railway.internal:5432/railway";
  const client = new Client({ connectionString: dbUrl });

  try {
    await client.connect();
    console.log('✅ Database connected');

    // 1. Check current employees
    console.log('\n🔍 Checking current employees...');
    const employeesResult = await client.query(`
      SELECT id, employee_code, first_name, last_name, manager_id 
      FROM hr_employees 
      ORDER BY created_at DESC
      LIMIT 10
    `);

    console.log(`📊 Found ${employeesResult.rows.length} employees:`);
    employeesResult.rows.forEach(emp => {
      console.log(`   - ${emp.first_name} ${emp.last_name} (${emp.employee_code}) - Manager: ${emp.manager_id || 'None'}`);
    });

    // 2. Check if there are any employees with invalid manager IDs
    console.log('\n🔍 Checking for invalid manager references...');
    const invalidManagerResult = await client.query(`
      SELECT e.id, e.employee_code, e.first_name, e.last_name, e.manager_id
      FROM hr_employees e
      LEFT JOIN hr_employees m ON e.manager_id = m.id
      WHERE e.manager_id IS NOT NULL 
        AND m.id IS NULL
    `);

    if (invalidManagerResult.rows.length > 0) {
      console.log(`❌ Found ${invalidManagerResult.rows.length} employees with invalid manager IDs:`);
      invalidManagerResult.rows.forEach(emp => {
        console.log(`   - ${emp.first_name} ${emp.last_name} (${emp.employee_code}) - Invalid Manager ID: ${emp.manager_id}`);
      });

      // Fix by setting manager_id to NULL
      console.log('\n🔧 Fixing invalid manager references...');
      for (const emp of invalidManagerResult.rows) {
        await client.query(`
          UPDATE hr_employees 
          SET manager_id = NULL 
          WHERE id = $1
        `, [emp.id]);
        console.log(`   ✅ Fixed: ${emp.first_name} ${emp.last_name}`);
      }
    } else {
      console.log('✅ No invalid manager references found');
    }

    // 3. Create a test employee without manager to verify fix
    console.log('\n🧪 Testing employee creation without manager...');
    try {
      const testResult = await client.query(`
        INSERT INTO hr_employees (
          id, employee_code, first_name, last_name, email, phone, 
          date_of_joining, status, created_by, created_at, updated_at
        ) VALUES (
          gen_random_uuid(), 'TEST-FIX-001', 'Test', 'Fix', 
          'testfix@example.com', '1234567890', NOW(), 'ACTIVE', 
          (SELECT id FROM users WHERE email LIKE '%admin%' LIMIT 1), 
          NOW(), NOW()
        )
        RETURNING id, employee_code, first_name, last_name
      `);

      console.log('✅ Test employee created successfully:');
      console.log(`   ID: ${testResult.rows[0].id}`);
      console.log(`   Code: ${testResult.rows[0].employee_code}`);
      console.log(`   Name: ${testResult.rows[0].first_name} ${testResult.rows[0].last_name}`);

    } catch (testError) {
      console.error('❌ Test creation failed:', testError.message);
    }

    // 4. Get list of valid managers for frontend
    console.log('\n👥 Getting valid managers for frontend...');
    const managersResult = await client.query(`
      SELECT id, employee_code, first_name, last_name 
      FROM hr_employees 
      WHERE status = 'ACTIVE'
      ORDER BY first_name, last_name
    `);

    console.log(`✅ Found ${managersResult.rows.length} valid managers:`);
    managersResult.rows.slice(0, 5).forEach(manager => {
      console.log(`   - ${manager.first_name} ${manager.last_name} (${manager.employee_code}) - ID: ${manager.id}`);
    });

    console.log('\n💡 Solution:');
    console.log('1. Manager dropdown should show these valid manager IDs');
    console.log('2. Frontend should send empty string or null for no manager');
    console.log('3. Backend should handle empty managerId properly');

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await client.end();
  }
}

fixEmployeeManagerIssue();
