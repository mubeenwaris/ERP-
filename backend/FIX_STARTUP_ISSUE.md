# Fix: Backend Startup Database Error

## Problem
Backend fails to start with:
```
Authentication failed against database server at `127.0.0.1`, 
the provided database credentials for `postgres` are not valid.
```

## ✅ Verified
- ✅ Docker container is running
- ✅ Database `inventory_master` exists
- ✅ Connection works via Docker
- ✅ Port 5434 is accessible

## Solution

### Step 1: Verify .env File

Your `.env` file should have:
```env
MASTER_DATABASE_URL="postgresql://postgres:password@127.0.0.1:5434/inventory_master?schema=public"
DATABASE_URL="postgresql://postgres:password@127.0.0.1:5434/inventory?schema=public"
```

**Important:** Make sure there are no extra spaces or quotes issues.

### Step 2: Regenerate Prisma Clients

```powershell
cd backend
npm run master:generate
npm run prisma:generate
```

### Step 3: Run Migrations

```powershell
# For master database
npm run master:migrate

# For tenant database (if needed)
npm run prisma:migrate
```

### Step 4: Try Starting Again

```powershell
npm run start:dev
```

## Alternative: Use Docker Connection String

If connecting from outside Docker fails, you can try using the Docker network:

```env
MASTER_DATABASE_URL="postgresql://postgres:password@db:5432/inventory_master?schema=public"
```

But this only works if backend is also in Docker.

## Quick Test

Test the connection manually:
```powershell
docker exec inventory_db psql -U postgres -d inventory_master -c "SELECT 1;"
```

If this works, the issue is with Prisma client or connection string format.

## Still Not Working?

1. **Check .env file encoding** - Make sure it's UTF-8
2. **Remove BOM** - Some editors add BOM which breaks .env parsing
3. **Check for hidden characters** - Copy connection string fresh
4. **Restart Docker container:**
   ```powershell
   docker restart inventory_db
   ```

## Most Likely Fix

The Prisma client needs to be regenerated. Run:
```powershell
cd backend
npm run generate:all
npm run start:dev
```

