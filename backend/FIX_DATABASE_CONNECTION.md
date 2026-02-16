# Fix Database Connection Issue

## Problem
Backend fails to start with error:
```
Authentication failed against database server at `127.0.0.1`, the provided database credentials for `postgres` are not valid.
```

## Solution

The database is running correctly, but the connection string in `.env` might have issues. Follow these steps:

### Step 1: Verify Database is Running
```powershell
docker ps | Select-String "inventory_db"
```

Should show the database container is running.

### Step 2: Update .env File

Make sure your `backend/.env` file has these exact values:

```env
DATABASE_URL="postgresql://postgres:password@localhost:5434/inventory?schema=public"
MASTER_DATABASE_URL="postgresql://postgres:password@localhost:5434/inventory_master?schema=public"

JWT_SECRET="dev-secret-key-123"
JWT_EXPIRES_IN="1d"
JWT_REFRESH_SECRET="dev-refresh-secret-123"
JWT_REFRESH_EXPIRES_IN="7d"

PORT=5000
NODE_ENV=development
CORS_ORIGIN="http://localhost:3000"

ENCRYPTION_KEY="01234567890123456789012345678901"
PASSWORD_ENCRYPTION_KEY="01234567890123456789012345678901"

CLOUDINARY_CLOUD_NAME="demo"
CLOUDINARY_API_KEY="demo"
CLOUDINARY_API_SECRET="demo"
```

**Important:**
- Use `localhost:5434` (not 127.0.0.1:5434)
- Password is `password` (lowercase)
- No extra spaces or quotes issues

### Step 3: Run Migrations

```powershell
cd backend
npm run master:migrate
```

### Step 4: Start Backend

```powershell
npm run start:dev
```

## Alternative: If Still Not Working

If the issue persists, try using `127.0.0.1` instead of `localhost`:

```env
MASTER_DATABASE_URL="postgresql://postgres:password@127.0.0.1:5434/inventory_master?schema=public"
```

Or check if there's a password mismatch by testing the connection:

```powershell
docker exec inventory_db psql -U postgres -d inventory_master -c "SELECT 1;"
```

If this works, the database is fine and the issue is in the connection string format.

