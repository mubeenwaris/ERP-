# 🚨 CRITICAL FIX REQUIRED - Database Schema Missing Column

## ❌ Current Error
```
The column `tenants.short_tenant_id` does not exist in the current database.
```

## 🎯 Root Cause
Your **master database** is missing the `short_tenant_id` column in the `tenants` table. This column was added to the Prisma schema but never applied to the actual database.

---

## ✅ SOLUTION (Choose ONE method)

### Method 1: Automatic Fix (RECOMMENDED) ⚡

Run this PowerShell script:

```powershell
cd c:\Users\Mubeen\factory_distribution_system\backend
.\fix-master-db.ps1
```

**What it does:**
- Reads your database connection from `.env`
- Adds the missing `short_tenant_id` column
- Creates unique constraint and index
- Verifies the fix

---

### Method 2: Manual SQL Fix (If Method 1 fails) 🔧

#### Step 1: Connect to your master database

**Option A: Using pgAdmin**
1. Open pgAdmin
2. Connect to your PostgreSQL server
3. Navigate to your master database (usually `factory_distribution_master`)
4. Open Query Tool

**Option B: Using psql command line**
```powershell
# Replace with your actual credentials
psql -h localhost -p 5432 -U postgres -d factory_distribution_master
```

#### Step 2: Run the fix SQL

Copy and paste this SQL into your query tool:

```sql
-- Add short_tenant_id column
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_name = 'tenants'
        AND column_name = 'short_tenant_id'
    ) THEN
        ALTER TABLE "tenants" ADD COLUMN "short_tenant_id" TEXT;
        ALTER TABLE "tenants" ADD CONSTRAINT "tenants_short_tenant_id_key" UNIQUE ("short_tenant_id");
        CREATE INDEX "tenants_short_tenant_id_idx" ON "tenants"("short_tenant_id");
        RAISE NOTICE 'Column added successfully!';
    ELSE
        RAISE NOTICE 'Column already exists';
    END IF;
END $$;
```

#### Step 3: Verify the fix

Run this query to confirm:

```sql
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'tenants'
AND column_name = 'short_tenant_id';
```

**Expected result:**
```
column_name      | data_type | is_nullable
short_tenant_id  | text      | YES
```

---

### Method 3: Using Prisma (Alternative) 🔄

If you have direct database access configured:

```powershell
cd c:\Users\Mubeen\factory_distribution_system\backend

# This will sync the schema with the database
npx prisma db push --schema=prisma/master/schema.prisma
```

**Note:** This may fail if database connection is not properly configured.

---

## 📋 AFTER APPLYING THE FIX

### Step 1: Regenerate Prisma Client

```powershell
cd c:\Users\Mubeen\factory_distribution_system\backend
npx prisma generate --schema=prisma/master/schema.prisma
npx prisma generate --schema=prisma/schema.prisma
```

### Step 2: Start the Backend

```powershell
npm run start:dev
```

**Expected output:**
```
🚀 Application is running on: http://localhost:5000
📚 Swagger documentation: http://localhost:5000/api/docs
```

### Step 3: Test Login in Swagger

1. Open: http://localhost:5000/api/docs
2. Find: `POST /api/auth/login`
3. Click: "Try it out"
4. Enter:
```json
{
  "email": "john@example.com",
  "password": "password123",
  "tenantId": "8549"
}
```
5. Click: "Execute"

**Expected Response:** `200 OK` with access token

---

## 🔍 VERIFICATION CHECKLIST

After applying the fix:

- [ ] SQL script ran without errors
- [ ] Column exists in database (verified with SELECT query)
- [ ] Prisma clients regenerated successfully
- [ ] Backend starts without errors
- [ ] Login returns 200 OK (not 500)

---

## 🐛 TROUBLESHOOTING

### Issue: "Cannot connect to database"

**Check your .env file:**
```env
MASTER_DATABASE_URL="postgresql://postgres:password@localhost:5432/factory_distribution_master"
```

**Verify:**
- Database server is running
- Credentials are correct
- Database name exists
- Port is correct (usually 5432)

### Issue: "Permission denied"

Your database user needs permission to alter tables:

```sql
-- Run as superuser
GRANT ALL PRIVILEGES ON DATABASE factory_distribution_master TO your_user;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO your_user;
```

### Issue: "Column already exists"

If you get this error, the column exists but Prisma client is out of sync:

```powershell
# Just regenerate the client
npx prisma generate --schema=prisma/master/schema.prisma
npm run start:dev
```

---

## 📞 NEED HELP?

### Quick Diagnostics

Run these commands to diagnose the issue:

```powershell
# Check if database is accessible
npx prisma db execute --schema=prisma/master/schema.prisma --stdin <<< "SELECT 1;"

# Check current schema
npx prisma db execute --schema=prisma/master/schema.prisma --stdin <<< "SELECT column_name FROM information_schema.columns WHERE table_name = 'tenants';"
```

### Files Created for You

1. **`FIX_MASTER_DB.sql`** - Manual SQL script
2. **`fix-master-db.ps1`** - Automatic PowerShell fix
3. **`prisma/master/add_short_tenant_id.sql`** - Migration SQL

---

## ⚡ QUICK FIX (Copy-Paste)

If you just want to fix it quickly, run these commands:

```powershell
# 1. Navigate to backend
cd c:\Users\Mubeen\factory_distribution_system\backend

# 2. Apply the fix (choose one):

# Option A: Automatic
.\fix-master-db.ps1

# Option B: Using Prisma
npx prisma db push --schema=prisma/master/schema.prisma

# 3. Regenerate clients
npx prisma generate --schema=prisma/master/schema.prisma

# 4. Start backend
npm run start:dev
```

---

## ✅ SUCCESS CRITERIA

You'll know it's fixed when:

1. ✅ Backend starts without database errors
2. ✅ Login returns 200 OK (not 500)
3. ✅ No "column does not exist" errors in logs
4. ✅ Swagger UI works properly

---

**Status:** 🔴 CRITICAL - Database schema out of sync  
**Priority:** URGENT - Must fix before testing  
**Estimated Time:** 5-10 minutes  
**Difficulty:** Easy - Just run the SQL script
