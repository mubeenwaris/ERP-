# 🚨 IMMEDIATE ACTION REQUIRED

## The Problem
Your backend cannot start because the **master database is missing a column**.

Error: `The column 'tenants.short_tenant_id' does not exist`

## The Solution (3 Simple Steps)

### Step 1: Fix the Database ⚡

You need to add the missing column to your master database. Choose the EASIEST method for you:

#### Option A: Using pgAdmin (EASIEST) ✅

1. **Open pgAdmin** (or your PostgreSQL client)

2. **Connect to your database:**
   - Host: `localhost` (or your database host)
   - Port: `5432`
   - Database: `factory_distribution_master` (or `inventory_master`)
   - Username: `postgres` (or your username)
   - Password: (your password)

3. **Open Query Tool:**
   - Right-click on your database
   - Select "Query Tool"

4. **Copy and paste this SQL:**

```sql
ALTER TABLE "tenants" ADD COLUMN IF NOT EXISTS "short_tenant_id" TEXT;
ALTER TABLE "tenants" ADD CONSTRAINT "tenants_short_tenant_id_key" UNIQUE ("short_tenant_id");
CREATE INDEX IF NOT EXISTS "tenants_short_tenant_id_idx" ON "tenants"("short_tenant_id");
```

5. **Click Execute (F5)**

6. **Verify it worked:**

```sql
SELECT column_name FROM information_schema.columns 
WHERE table_name = 'tenants' AND column_name = 'short_tenant_id';
```

You should see: `short_tenant_id`

---

#### Option B: Using Command Line

```powershell
# Connect to your database (replace with your credentials)
psql -h localhost -U postgres -d factory_distribution_master

# Then paste this SQL:
ALTER TABLE "tenants" ADD COLUMN IF NOT EXISTS "short_tenant_id" TEXT;
ALTER TABLE "tenants" ADD CONSTRAINT "tenants_short_tenant_id_key" UNIQUE ("short_tenant_id");
CREATE INDEX IF NOT EXISTS "tenants_short_tenant_id_idx" ON "tenants"("short_tenant_id");

# Exit
\q
```

---

### Step 2: Regenerate Prisma Client

```powershell
cd c:\Users\Mubeen\factory_distribution_system\backend
npx prisma generate --schema=prisma/master/schema.prisma
```

---

### Step 3: Start Backend

```powershell
npm run start:dev
```

You should see:
```
🚀 Application is running on: http://localhost:5000
📚 Swagger documentation: http://localhost:5000/api/docs
```

---

## Test Login

Once backend is running:

1. Go to: http://localhost:5000/api/docs
2. Find: `POST /api/auth/login`
3. Try it out with:

```json
{
  "email": "john@example.com",
  "password": "password123",
  "tenantId": "8549"
}
```

**Expected:** 200 OK ✅  
**Not:** 500 Error ❌

---

## Still Having Issues?

### Check Your Database Connection

Your `.env` file should have:

```env
MASTER_DATABASE_URL="postgresql://postgres:password@localhost:5432/factory_distribution_master?schema=public"
```

Make sure:
- ✅ Database server is running
- ✅ Credentials are correct
- ✅ Database exists
- ✅ Port is correct

### Verify Database is Running

```powershell
# Check if PostgreSQL is running
Get-Service -Name postgresql*

# Or check if port 5432 is listening
Test-NetConnection -ComputerName localhost -Port 5432
```

---

## Why Did This Happen?

The Prisma schema file has the `short_tenant_id` column defined, but it was never applied to the actual database. This happens when:

1. Schema was updated but migrations weren't run
2. Database was created before the column was added
3. `prisma db push` was never executed

---

## Summary

1. ✅ Add column to database (using pgAdmin or psql)
2. ✅ Regenerate Prisma client
3. ✅ Start backend
4. ✅ Test in Swagger

**Time Required:** 5 minutes  
**Difficulty:** Easy  
**Risk:** None - Just adding a column

---

## Need the SQL Again?

```sql
ALTER TABLE "tenants" ADD COLUMN IF NOT EXISTS "short_tenant_id" TEXT;
ALTER TABLE "tenants" ADD CONSTRAINT "tenants_short_tenant_id_key" UNIQUE ("short_tenant_id");
CREATE INDEX IF NOT EXISTS "tenants_short_tenant_id_idx" ON "tenants"("short_tenant_id");
```

Copy this, paste in pgAdmin Query Tool, and execute!
