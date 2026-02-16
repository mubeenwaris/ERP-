# 🔧 SOLUTION: Recreate Database Container with Correct Password

## The Problem
The database password might have been set to a different value when the container was first created. Changing it now doesn't always work because the password hash was already created.

## Solution: Recreate Database Container

### Option 1: Quick Fix - Use Trust Authentication (Development Only)

**⚠️ WARNING: This is for DEVELOPMENT ONLY. Never use in production!**

```powershell
# Update pg_hba.conf to use 'trust' for localhost (no password required)
docker exec inventory_db bash -c "echo 'host    all             all             127.0.0.1/32            trust' > /var/lib/postgresql/data/pg_hba.conf && echo 'host    all             all             ::1/128                 trust' >> /var/lib/postgresql/data/pg_hba.conf && echo 'host    all             all             0.0.0.0/0               trust' >> /var/lib/postgresql/data/pg_hba.conf"

# Reload config
docker exec inventory_db psql -U postgres -c "SELECT pg_reload_conf();"
```

Then update `.env` to remove password:
```env
MASTER_DATABASE_URL="postgresql://postgres@127.0.0.1:5434/inventory_master?schema=public"
```

### Option 2: Recreate Container (Recommended)

1. **Stop and remove the database container:**
   ```powershell
   docker stop inventory_db
   docker rm inventory_db
   ```

2. **Remove the volume (WARNING: This deletes all data!):**
   ```powershell
   docker volume rm factory_distribution_system_postgres_data
   ```

3. **Start fresh with docker-compose:**
   ```powershell
   docker-compose up -d db
   ```

4. **Wait for database to be ready, then run migrations:**
   ```powershell
   Start-Sleep -Seconds 5
   cd backend
   npm run master:migrate
   ```

### Option 3: Find the Actual Password

Check what password was actually set:

```powershell
# Check Docker environment
docker inspect inventory_db | Select-String "POSTGRES_PASSWORD"

# Or check docker-compose.yml
Get-Content docker-compose.yml | Select-String "POSTGRES_PASSWORD"
```

Then update your `.env` file with the correct password.

## Recommended: Use Trust for Development

For local development, the easiest solution is to use trust authentication:

```powershell
# Run this command:
docker exec inventory_db bash -c "cat > /var/lib/postgresql/data/pg_hba.conf << 'EOF'
# TYPE  DATABASE        USER            ADDRESS                 METHOD
local   all             all                                     trust
host    all             all             127.0.0.1/32            trust
host    all             all             ::1/128                 trust
host    all             all             0.0.0.0/0               trust
EOF"

docker exec inventory_db psql -U postgres -c "SELECT pg_reload_conf();"
```

Then update `.env`:
```env
MASTER_DATABASE_URL="postgresql://postgres@127.0.0.1:5434/inventory_master?schema=public"
DATABASE_URL="postgresql://postgres@127.0.0.1:5434/inventory?schema=public"
```

(Remove `:password` from the connection strings)

## After Fixing

```powershell
cd C:\Users\Mubeen\factory_distribution_system\backend
npm run master:migrate
npm run start:dev
```

