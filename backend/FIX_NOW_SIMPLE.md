# 🔧 QUICK FIX: Backend Won't Start - Database Connection

## Problem
```
Authentication failed against database server at `127.0.0.1`, the provided database credentials for `postgres` are not valid.
```

## ✅ Solution (Choose One)

### Option 1: Check Your Actual Database Password

The password might be different. Check it:

```powershell
docker exec inventory_db env | Select-String "POSTGRES_PASSWORD"
```

If it shows something other than `password`, update your `.env` file with the correct password.

### Option 2: Reset Database Password to Match .env

```powershell
# Reset password to 'password'
docker exec inventory_db psql -U postgres -c "ALTER USER postgres WITH PASSWORD 'password';"
```

### Option 3: Use Docker Service Name (If Backend Runs in Docker)

If your backend runs in Docker, use the service name:

```env
MASTER_DATABASE_URL="postgresql://postgres:password@db:5432/inventory_master?schema=public"
```

### Option 4: Check .env File Format

Make sure your `backend/.env` file has NO syntax errors:

**Correct format:**
```env
MASTER_DATABASE_URL="postgresql://postgres:password@127.0.0.1:5434/inventory_master?schema=public"
```

**Common mistakes:**
- ❌ Extra spaces: `MASTER_DATABASE_URL = "..."`
- ❌ Wrong quotes: `MASTER_DATABASE_URL='...'` (use double quotes)
- ❌ Wrong password: `password123` instead of `password`

## After Fixing

1. **Run migrations:**
   ```powershell
   cd C:\Users\Mubeen\factory_distribution_system\backend
   npm run master:migrate
   ```

2. **Start backend:**
   ```powershell
   npm run start:dev
   ```

## Verify Database is Accessible

Test if you can connect:

```powershell
docker exec inventory_db psql -U postgres -d inventory_master -c "SELECT 1;"
```

If this works, the database is fine - the issue is in the connection string.

## Most Likely Fix

Try this first - update your `.env` file to use the exact format:

```env
MASTER_DATABASE_URL="postgresql://postgres:password@127.0.0.1:5434/inventory_master?schema=public"
DATABASE_URL="postgresql://postgres:password@127.0.0.1:5434/inventory?schema=public"
```

Then restart your backend.

