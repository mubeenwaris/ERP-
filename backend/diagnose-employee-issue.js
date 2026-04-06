const { Client } = require('pg');

async function diagnoseEmployeeIssue() {
  console.log('🔍 Diagnosing Employee Save Issue');
  console.log('===================================');

  const dbUrl = process.env.DATABASE_URL || "postgresql://postgres:jHknaGsvnBnUbWHrMSHCAhgELtYGNdGB@metro.proxy.rlwy.net:36056/railway";
  const client = new Client({ connectionString: dbUrl });

  try {
    await client.connect();
    console.log('✅ Database connected');

    // 1. Check if users table exists and has data
    console.log('\n🔍 Checking users table...');
    const usersTableCheck = await client.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'users'
      ) as exists;
    `);

    if (!usersTableCheck.rows[0].exists) {
      console.log('❌ Users table does not exist');
      console.log('💡 This is a major issue - run migrations first');
      return;
    }

    console.log('✅ Users table exists');

    // 2. Check if users table has required columns
    console.log('\n🔍 Checking users table structure...');
    const userColumnsResult = await client.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = 'users'
      ORDER BY ordinal_position
    `);

    console.log('📋 Users table columns:');
    userColumnsResult.rows.forEach(col => {
      console.log(`   - ${col.column_name}: ${col.data_type}`);
    });

    // 3. Check existing users
    const usersResult = await client.query(`
      SELECT id, email, role, status FROM users 
      WHERE status = 'ACTIVE' OR status IS NULL
      LIMIT 5
    `);

    console.log('\n👥 Active users:');
    if (usersResult.rows.length === 0) {
      console.log('   ❌ No active users found');
      console.log('   💡 Create users first or check user status');
    } else {
      usersResult.rows.forEach(user => {
        console.log(`   - ${user.email} (${user.role})`);
      });
    }

    // 4. Test manual employee creation with all required fields
    console.log('\n🔧 Testing manual employee creation...');
    try {
      // Get a valid user ID for created_by
      const validUser = await client.query(`
        SELECT id FROM users WHERE email LIKE '%admin%' LIMIT 1
      `);

      if (validUser.rows.length === 0) {
        console.log('❌ No admin user found for created_by field');
        return;
      }

      const createdBy = validUser.rows[0].id;
      console.log(`✅ Using user ID: ${createdBy} for created_by`);

      const insertResult = await client.query(`
        INSERT INTO hr_employees (
          id, employee_code, first_name, last_name, email, phone, 
          date_of_joining, status, created_by, created_at, updated_at
        ) VALUES (
          gen_random_uuid(), 'DIAG-001', 'Diagnosis', 'Test', 
          'diag@test.com', '1234567890', NOW(), 'ACTIVE', 
          $1, NOW(), NOW()
        )
        RETURNING id, employee_code, first_name, last_name, created_by
      `, [createdBy]);

      console.log('✅ Manual employee creation successful:');
      console.log('   ID:', insertResult.rows[0].id);
      console.log('   Code:', insertResult.rows[0].employee_code);
      console.log('   Created by:', insertResult.rows[0].created_by);

    } catch (insertError) {
      console.error('❌ Manual insert failed:', insertError.message);
      
      if (insertError.message.includes('created_by')) {
        console.log('💡 Issue with created_by field - user ID might be invalid');
      }
    }

    // 5. Check if there are any constraints causing issues
    console.log('\n🔍 Checking employee table constraints...');
    const constraintsResult = await client.query(`
      SELECT constraint_name, constraint_type 
      FROM information_schema.table_constraints 
      WHERE table_schema = 'public' 
      AND table_name = 'hr_employees'
    `);

    console.log('📋 Table constraints:');
    constraintsResult.rows.forEach(constraint => {
      console.log(`   - ${constraint.constraint_name}: ${constraint.constraint_type}`);
    });

  } catch (error) {
    console.error('❌ Diagnosis error:', error.message);
  } finally {
    await client.end();
  }
}

diagnoseEmployeeIssue();
