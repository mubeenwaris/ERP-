/**
 * This script helps debug the tenant database connection issue
 * It verifies which database the tenant is actually connecting to
 */

import { PrismaClient } from '@prisma/client';
import { PrismaClient as MasterPrismaClient } from '../prisma/generated/master-client';
import * as crypto from 'crypto';

class SimpleEncryption {
  private readonly algorithm = 'aes-256-gcm';
  private readonly keyLength = 32;
  private readonly ivLength = 16;
  private readonly saltLength = 64;
  private readonly tagLength = 16;
  private readonly tagPosition = this.saltLength + this.ivLength;
  private readonly encryptedPosition = this.tagPosition + this.tagLength;
  private readonly encryptionKey: Buffer;

  constructor() {
    const key = process.env.ENCRYPTION_KEY;
    if (!key) throw new Error('ENCRYPTION_KEY not set');
    this.encryptionKey = crypto.pbkdf2Sync(key, 'inventory-multi-tenant-salt', 100000, this.keyLength, 'sha512');
  }

  decrypt(ciphertext: string): string {
    if (!ciphertext) return ciphertext;
    try {
      const combined = Buffer.from(ciphertext, 'base64');
      const salt = combined.slice(0, this.saltLength);
      const iv = combined.slice(this.saltLength, this.tagPosition);
      const tag = combined.slice(this.tagPosition, this.encryptedPosition);
      const encrypted = combined.slice(this.encryptedPosition);
      const decipher = crypto.createDecipheriv(this.algorithm, this.encryptionKey, iv);
      decipher.setAuthTag(tag);
      let decrypted = decipher.update(encrypted, null, 'utf8');
      decrypted += decipher.final('utf8');
      return decrypted;
    } catch (error: any) {
      return ciphertext;
    }
  }
}

async function verifyConnection() {
  const masterPrisma = new MasterPrismaClient();
  const encryption = new SimpleEncryption();

  try {
    console.log('🔍 Verifying Tenant Database Connection');
    console.log('==========================================\n');

    const tenant = await masterPrisma.$queryRawUnsafe<Array<{
      id: string;
      name: string;
      database_url: string;
      database_name: string;
    }>>(`
      SELECT t.id, t.name, t.database_url, t.database_name
      FROM tenants t
      WHERE (t.email = 'admin@malindtech.com' OR t.short_tenant_id = '1130')
        AND t.is_active = true
      LIMIT 1;
    `);

    if (!tenant || tenant.length === 0) {
      console.error('❌ Tenant not found');
      process.exit(1);
    }

    const targetTenant = tenant[0];
    console.log(`✅ Found tenant: ${targetTenant.name}`);
    console.log(`   Database Name: ${targetTenant.database_name}`);
    console.log(`   Tenant ID: ${targetTenant.id}\n`);

    const databaseUrl = encryption.decrypt(targetTenant.database_url);
    console.log(`🔐 Decrypted Database URL:`);
    console.log(`   ${databaseUrl.replace(/:[^:@]+@/, ':****@')}\n`); // Hide password

    // Extract database name from URL
    const dbNameMatch = databaseUrl.match(/\/([^?]+)/);
    const dbNameFromUrl = dbNameMatch ? dbNameMatch[1] : 'unknown';
    console.log(`📊 Database name from URL: ${dbNameFromUrl}\n`);

    const originalDatabaseUrl = process.env.DATABASE_URL;
    process.env.DATABASE_URL = databaseUrl;
    const tenantClient = new PrismaClient({
      datasources: { db: { url: databaseUrl } },
    });
    if (originalDatabaseUrl) {
      process.env.DATABASE_URL = originalDatabaseUrl;
    } else {
      delete process.env.DATABASE_URL;
    }

    try {
      await tenantClient.$connect();
      console.log('✅ Connected to tenant database\n');

      // Get current database name
      const currentDb = await tenantClient.$queryRawUnsafe<Array<{ current_database: string }>>(
        `SELECT current_database() as current_database;`
      );
      console.log(`📊 Current database: ${currentDb[0]?.current_database}\n`);

      // Check if status column exists
      const columnCheck = await tenantClient.$queryRawUnsafe<Array<{ column_name: string; data_type: string }>>(`
        SELECT column_name, data_type 
        FROM information_schema.columns 
        WHERE table_schema = 'public' 
          AND table_name = 'users' 
          AND column_name = 'status';
      `);

      if (columnCheck.length === 0) {
        console.error('❌ status column DOES NOT EXIST in this database!');
        console.error('   This is the problem - the column needs to be added.\n');
        
        // Try to add it
        console.log('🔧 Attempting to add status column...');
        try {
          // First ensure enum exists
          await tenantClient.$executeRawUnsafe(`
            DO $$
            BEGIN
              IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'UserStatus') THEN
                CREATE TYPE "UserStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'SUSPENDED', 'PENDING');
              END IF;
            END;
            $$;
          `);
          
          await tenantClient.$executeRawUnsafe(`
            ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "status" "UserStatus" DEFAULT 'ACTIVE';
          `);
          
          console.log('   ✅ status column added successfully!\n');
          
          // Update null statuses
          await tenantClient.$executeRawUnsafe(`
            UPDATE "users" SET "status" = 'ACTIVE' WHERE "status" IS NULL;
          `);
          console.log('   ✅ Updated null statuses\n');
        } catch (error: any) {
          console.error(`   ❌ Failed to add column: ${error.message}\n`);
        }
      } else {
        console.log(`✅ status column EXISTS (type: ${columnCheck[0].data_type})\n`);
      }

      // Test Prisma query
      console.log('🔍 Testing Prisma query with status field...');
      try {
        const user = await tenantClient.user.findFirst({
          select: { id: true, email: true, status: true },
        });
        if (user) {
          console.log(`   ✅ Prisma query successful: ${user.email} - status: ${user.status || 'NULL'}`);
        } else {
          console.log('   ⚠️  No users found');
        }
      } catch (error: any) {
        console.error(`   ❌ Prisma query failed: ${error.message}`);
      }

    } finally {
      await tenantClient.$disconnect();
    }
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  } finally {
    await masterPrisma.$disconnect();
  }
}

verifyConnection()
  .then(() => {
    console.log('\n==========================================');
    console.log('✅ Verification completed!');
    console.log('==========================================\n');
    console.log('💡 If the status column was missing and was just added,');
    console.log('   you need to RESTART the backend server to clear the cached Prisma client.\n');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Script failed:', error);
    process.exit(1);
  });

