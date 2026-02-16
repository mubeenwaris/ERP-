# Quick Fix: Database Connection Issue

## The Problem
Backend can't connect to master database - authentication fails.

## Quick Solution

The issue is likely that your `.env` file needs to use `127.0.0.1` instead of `localhost`, or there's a password mismatch.

### Option 1: Update .env file

Edit `backend/.env` and change:

```env
MASTER_DATABASE_URL="postgresql://postgres:password@127.0.0.1:5434/inventory_master?schema=public"
```

Use `127.0.0.1` instead of `localhost`.

### Option 2: Reset Database Password

If that doesn't work, reset the database password:

```powershell
# Stop backend if running
docker stop inventory_backend

# Reset password in database
docker exec inventory_db psql -U postgres -c "ALTER USER postgres WITH PASSWORD 'password';"

# Try connection again
cd backend
npm run master:migrate
```

### Option 3: Check .env File Format

Make sure your `.env` file has NO extra spaces or quotes issues:

**WRONG:**
```env
MASTER_DATABASE_URL = "postgresql://..."
MASTER_DATABASE_URL="postgresql://..." 
```

**CORRECT:**
```env
MASTER_DATABASE_URL="postgresql://postgres:password@127.0.0.1:5434/inventory_master?schema=public"
```

### Option 4: Use Docker Network (If running in Docker)

If you're running backend in Docker, use the service name instead:

```env
MASTER_DATABASE_URL="postgresql://postgres:password@db:5432/inventory_master?schema=public"
```

## After Fixing

1. Run migrations:
   ```powershell
   cd backend
   npm run master:migrate
   ```

2. Start backend:
   ```powershell
   npm run start:dev
   ```

## Still Not Working?

Check if database is accessible:
```powershell
docker exec inventory_db psql -U postgres -d inventory_master -c "SELECT 1;"
```

If this works, the database is fine - the issue is in the connection string format in `.env`.
