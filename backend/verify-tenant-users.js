const { PrismaClient } = require('@prisma/client');

async function verifyTenantUsers() {
  const prisma = new PrismaClient({
    datasources: {
      db: {
        url: process.env.DATABASE_URL
      }
    }
  });

  try {
    console.log('🔍 Verifying users for tenant 8549...');

    // Check if users table exists
    const tableCheck = await prisma.$queryRaw`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'users'
      ) as exists;
    `;

    if (!tableCheck[0].exists) {
      console.log('❌ Users table does not exist. Creating it...');
      
      // Create basic users table structure
      await prisma.$executeRaw`
        CREATE TABLE IF NOT EXISTS "users" (
          "id" TEXT NOT NULL,
          "email" TEXT NOT NULL,
          "name" TEXT NOT NULL,
          "password" TEXT NOT NULL,
          "role" TEXT NOT NULL DEFAULT 'USER',
          "status" TEXT,
          "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updated_at" TIMESTAMP(3) NOT NULL,
          "last_login_at" TIMESTAMP(3),
          "last_activity_at" TIMESTAMP(3),

          CONSTRAINT "users_pkey" PRIMARY KEY ("id")
        );
      `;

      await prisma.$executeRaw`
        CREATE UNIQUE INDEX IF NOT EXISTS "users_email_idx" ON "users"("email");
      `;

      console.log('✅ Users table created');
    }

    // Check existing users
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        status: true,
        createdAt: true
      }
    });

    console.log(`\n📋 Found ${users.length} users:`);
    users.forEach(user => {
      console.log(`  - ${user.email} (${user.role}) - Status: ${user.status || 'N/A'}`);
    });

    // Check if the specific users from logs exist
    const targetEmails = ['hammecosmatic123@gmail.com', 'malind@gmail.com'];
    
    for (const email of targetEmails) {
      const user = await prisma.user.findUnique({
        where: { email }
      });

      if (user) {
        console.log(`✅ User found: ${email}`);
      } else {
        console.log(`❌ User not found: ${email}`);
        console.log(`💡 Consider creating this user or checking the email address`);
      }
    }

    // If no users exist, offer to create a test user
    if (users.length === 0) {
      console.log('\n⚠️  No users found. You may need to:');
      console.log('1. Run the tenant database seed: npm run seed');
      console.log('2. Create users manually through the admin interface');
      console.log('3. Check if you\'re connecting to the correct database');
    }

  } catch (error) {
    console.error('❌ Error verifying users:', error.message);
    
    if (error.message.includes('relation "users" does not exist')) {
      console.log('\n💡 Users table missing. Run database migrations first:');
      console.log('npx prisma db push');
    }
  } finally {
    await prisma.$disconnect();
  }
}

async function testLoginCredentials() {
  const prisma = new PrismaClient({
    datasources: {
      db: {
        url: process.env.DATABASE_URL
      }
    }
  });

  try {
    console.log('\n🧪 Testing common login credentials...');

    const testCredentials = [
      { email: 'admin@inventory.com', password: 'admin123' },
      { email: 'staff@inventory.com', password: 'staff123' },
      { email: 'admin@example.com', password: 'admin123' },
    ];

    for (const cred of testCredentials) {
      const user = await prisma.user.findUnique({
        where: { email: cred.email }
      });

      if (user) {
        console.log(`✅ Found user: ${cred.email}`);
        console.log(`   Try password: ${cred.password}`);
      }
    }

  } catch (error) {
    console.error('❌ Error testing credentials:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

async function main() {
  console.log('🔍 Tenant User Verification Tool\n');
  
  await verifyTenantUsers();
  await testLoginCredentials();
  
  console.log('\n🎯 Summary:');
  console.log('1. If users exist, try logging in with their credentials');
  console.log('2. If no users exist, run: npm run seed');
  console.log('3. Ensure tenant 8549 is created first (run fix-production-login.js)');
  console.log('4. Check environment variables for correct database URLs');
}

main().catch(console.error);
