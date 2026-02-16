# 🚀 SIMPLE FIX: Backend Won't Start

## Problem
Backend fails to start with database authentication error.

## ✅ Solution: Recreate Database Container

The database container might have been created with a different password or configuration. The easiest fix is to recreate it:

### Quick Fix (Run This):

```powershell
# Navigate to project root
cd C:\Users\Mubeen\factory_distribution_system

# Stop and remove database
docker stop inventory_db
docker rm inventory_db
docker volume rm factory_distribution_system_postgres_data

# Start fresh
docker-compose up -d db

# Wait for database (10 seconds)
Start-Sleep -Seconds 10

# Run migrations
cd backend
npm run master:migrate

# Start backend
npm run start:dev
```

### Or Use the Script:

```powershell
cd C:\Users\Mubeen\factory_distribution_system\backend
.\fix-db-connection.ps1
```

## Verify .env File

Make sure `backend/.env` has:

```env
MASTER_DATABASE_URL="postgresql://postgres:password@127.0.0.1:5434/inventory_master?schema=public"
DATABASE_URL="postgresql://postgres:password@127.0.0.1:5434/inventory?schema=public"
```

The password `password` is **embedded in the connection string** (format: `postgres:password@`).

## After Fixing

Your backend should start successfully! 🎉

