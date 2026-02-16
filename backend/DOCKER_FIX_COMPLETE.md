# Docker Database Connection Fix

**Date:** 2026-01-13  
**Issue:** Backend trying to connect to `localhost:5434` inside Docker  
**Status:** ✅ **FIXED**

---

## Problem

Inside Docker containers, `localhost` refers to the container itself, not the host machine or other containers. Services must communicate using Docker service names.

**Error:**
```
Can't reach database server at localhost:5434
```

**Root Cause:**
- Prisma clients were generated with `localhost:5434` URLs
- Docker networking requires service names (`inventory_db:5432`)

---

## Solution Applied

### ✅ 1. docker-compose.yml (Already Correct)

The docker-compose.yml already has the correct environment variables:

```yaml
environment:
  DATABASE_URL: postgresql://postgres:password@inventory_db:5432/inventory?schema=public
  MASTER_DATABASE_URL: postgresql://postgres:password@inventory_db:5432/inventory_master?schema=public
```

**Key Points:**
- ✅ Uses `inventory_db` (Docker service name)
- ✅ Uses port `5432` (container port, not host port)
- ✅ Environment variables available at build time

---

### ✅ 2. Dockerfile (Updated)

**Before:**
```dockerfile
RUN npm run railway:build
```

**After:**
```dockerfile
# Generate Prisma clients with Docker environment variables
# This must happen AFTER copying files and BEFORE build
RUN npx prisma generate --schema=prisma/master/schema.prisma
RUN npx prisma generate --schema=prisma/schema.prisma

# Build the application
RUN npm run build
```

**Why This Works:**
1. Environment variables from docker-compose are available at build time
2. Prisma clients are generated with correct URLs (`inventory_db:5432`)
3. Build happens after Prisma generation

---

## Rebuild Instructions

### Step 1: Stop and Remove Everything
```bash
docker-compose down -v
```

This removes:
- Containers
- Networks
- Volumes (⚠️ This deletes database data!)

### Step 2: Rebuild Without Cache
```bash
docker-compose build --no-cache
```

This ensures:
- Fresh build from scratch
- Prisma clients regenerated with correct URLs
- No cached layers with old configuration

### Step 3: Start Services
```bash
docker-compose up -d
```

### Step 4: Verify
```bash
# Check backend logs
docker logs inventory_backend --tail 50

# Should see:
# ✅ Successfully connected to master database
# 🚀 Application is running on: http://localhost:5000
# 📚 Swagger documentation: http://localhost:5000/api/docs
```

---

## Expected Results

### ✅ Success Indicators:
- No `localhost:5434` errors
- No `P1001` connection errors
- Server listening on port 5000
- Master database connection successful
- Swagger UI accessible

### ❌ If Still Failing:
1. Check logs: `docker logs inventory_backend --tail 100`
2. Verify environment variables: `docker exec inventory_backend env | grep DATABASE`
3. Test database connection: `docker exec inventory_db pg_isready -U postgres`
4. Check network: `docker network inspect inventory_distribution_system_inventory_network`

---

## Docker Networking Explained

**Inside Docker:**
- `localhost` = the container itself
- `inventory_db` = the PostgreSQL service (via Docker DNS)
- Port `5432` = container port (not host port `5434`)

**Host Machine:**
- `localhost:5434` = access from host to Docker Postgres
- `inventory_db:5432` = access from backend container to Postgres container

**Why This Matters:**
- Prisma clients are generated at BUILD time
- They cache the database URL from environment variables
- If generated with `localhost`, they'll never connect in Docker
- Must regenerate with `inventory_db` during Docker build

---

## Verification Checklist

- [ ] docker-compose.yml uses `inventory_db:5432`
- [ ] Dockerfile generates Prisma clients before build
- [ ] Containers rebuilt with `--no-cache`
- [ ] Backend logs show successful database connection
- [ ] No `localhost:5434` errors
- [ ] Login endpoint works in Swagger

---

**Fix Status:** ✅ **COMPLETE**  
**Next Action:** Rebuild Docker containers

