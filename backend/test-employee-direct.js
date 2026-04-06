const { Client } = require('pg');

async function testEmployeeDirect() {
  console.log('🔍 Direct Employee Table Check');
  console.log('==============================');

  const dbUrl = process.env.DATABASE_URL || "postgresql://postgres:jHknaGsvnBnUbWHrMSHCAhgELtYGNdGB@metro.proxy.rlwy.net:36056/railway";
  const client = new Client({ connectionString: dbUrl });

  try {
    await client.connect();
    console.log('✅ Database connected');

    // Check all HR tables
    console.log('\n🔍 Checking HR tables...');
    const tablesResult = await client.query(`
      SELECT table_name FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name LIKE 'hr_%'
      ORDER BY table_name
    `);

    console.log(`📊 Found ${tablesResult.rows.length} HR tables:`);
    tablesResult.rows.forEach(row => {
      console.log(`   - ${row.table_name}`);
    });

    // Check if hr_employees exists
    const employeeTableExists = tablesResult.rows.some(row => row.table_name === 'hr_employees');
    
    if (!employeeTableExists) {
      console.log('\n❌ hr_employees table does not exist');
      console.log('💡 This is why employee creation is failing');
      console.log('\n🔧 Solution: Run migrations to create HR tables');
      console.log('npx prisma db push');
      return;
    }

    console.log('\n✅ hr_employees table exists');

    // Check table structure
    console.log('\n🔍 Checking employee table structure...');
    const structureResult = await client.query(`
      SELECT column_name, data_type, is_nullable 
      FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = 'hr_employees'
      ORDER BY ordinal_position
    `);

    console.log('📋 Table structure:');
    structureResult.rows.forEach(col => {
      console.log(`   - ${col.column_name}: ${col.data_type} (${col.is_nullable})`);
    });

    // Check existing employees
    const countResult = await client.query('SELECT COUNT(*) as count FROM hr_employees');
    console.log(`\n📊 Current employee count: ${countResult.rows[0].count}`);

    // Test creating an employee
    console.log('\n🔧 Testing employee creation...');
    try {
      const insertResult = await client.query(`
        INSERT INTO hr_employees (
          employee_code, first_name, last_name, email, phone, 
          date_of_joining, status, created_at, updated_at
        ) VALUES (
          'TEST-002', 'John', 'Doe', 'john@test.com', '1234567890',
          NOW(), 'ACTIVE', NOW(), NOW()
        )
        RETURNING id, employee_code, first_name, last_name
      `);

      console.log('✅ Employee created successfully:');
      console.log('   ID:', insertResult.rows[0].id);
      console.log('   Code:', insertResult.rows[0].employee_code);
      console.log('   Name:', `${insertResult.rows[0].first_name} ${insertResult.rows[0].last_name}`);

    } catch (insertError) {
      console.error('❌ Insert failed:', insertError.message);
      
      if (insertError.message.includes('duplicate key')) {
        console.log('💡 Employee with this code already exists');
      }
      
      if (insertError.message.includes('null value')) {
        console.log('💡 Required field is missing');
      }
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await client.end();
  }
}

testEmployeeDirect();
