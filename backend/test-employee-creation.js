const { PrismaClient } = require('@prisma/client');

async function testEmployeeCreation() {
  console.log('🧪 Testing Employee Creation');
  console.log('=============================');

  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) {
    console.error('❌ DATABASE_URL not found');
    return;
  }

  const prisma = new PrismaClient({
    datasources: { db: { url: dbUrl } }
  });

  try {
    await prisma.$connect();
    console.log('✅ Database connected');

    // Check if employee table exists
    console.log('\n🔍 Checking employee table...');
    const tableCheck = await prisma.$queryRaw`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'hr_employees'
      ) as exists;
    `;

    if (!tableCheck.rows[0].exists) {
      console.log('❌ Employee table (hr_employees) does not exist');
      console.log('💡 Run migrations: npx prisma db push');
      return;
    }

    console.log('✅ Employee table exists');

    // Check existing employees
    const existingCount = await prisma.$queryRaw`SELECT COUNT(*) as count FROM hr_employees`;
    console.log(`📊 Current employee count: ${existingCount[0].count}`);

    // Test creating a simple employee
    console.log('\n🔧 Testing employee creation...');
    
    const testEmployee = {
      employeeCode: 'TEST-001',
      firstName: 'Test',
      lastName: 'Employee',
      email: 'test@example.com',
      phone: '1234567890',
      dateOfJoining: new Date().toISOString(),
      status: 'ACTIVE'
    };

    console.log('📝 Test data:', testEmployee);

    // Try to create employee using raw SQL to bypass any service issues
    const result = await prisma.$queryRaw`
      INSERT INTO "hr_employees" (
        "id", "employee_code", "first_name", "last_name", 
        "email", "phone", "date_of_joining", "status", 
        "created_at", "updated_at"
      ) VALUES (
        gen_random_uuid(), ${testEmployee.employeeCode}, ${testEmployee.firstName}, 
        ${testEmployee.lastName}, ${testEmployee.email}, ${testEmployee.phone}, 
        ${testEmployee.dateOfJoining}, ${testEmployee.status}, 
        NOW(), NOW()
      )
      RETURNING "id", "employee_code", "first_name", "last_name"
    `;

    console.log('✅ Employee created successfully:', result[0]);

    // Verify the employee was created
    const verifyEmployee = await prisma.$queryRaw`
      SELECT * FROM hr_employees WHERE employee_code = ${testEmployee.employeeCode}
    `;

    console.log('🧪 Verification:', verifyEmployee[0]);

  } catch (error) {
    console.error('❌ Error:', error.message);
    
    if (error.message.includes('relation "hr_employees" does not exist')) {
      console.log('\n💡 Solution: Run database migrations');
      console.log('npx prisma db push');
    }
    
    if (error.message.includes('duplicate key')) {
      console.log('\n💡 Employee with this code already exists');
      console.log('Try using a different employee code');
    }
    
    if (error.message.includes('permission')) {
      console.log('\n💡 Database permission issue');
      console.log('Check DATABASE_URL and database permissions');
    }
  } finally {
    await prisma.$disconnect();
  }
}

testEmployeeCreation();
