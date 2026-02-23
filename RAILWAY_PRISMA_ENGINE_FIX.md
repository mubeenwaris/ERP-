# Railway Prisma Engine Type Fix

## Problem
Railway is forcing Prisma to use the "client" engine type, which requires Prisma Accelerate or an adapter. This causes the app to crash on startup.

## Solution: Set Environment Variable in Railway (REQUIRED)

**You MUST set `PRISMA_CLIENT_ENGINE_TYPE=binary` as an environment variable in Railway.** Even though it's in the code and Dockerfile, Railway's environment detection can override it.

### Steps:

1. **Go to Railway Dashboard** → Your `factory_distribution_system` service
2. **Click on "Variables" tab**
3. **Click "+ New Variable"**
4. **Add this variable:**
   - **Name**: `PRISMA_CLIENT_ENGINE_TYPE`
   - **Value**: `binary`
5. **Click "Add"**

### Why This Works

- The code in `main.ts` sets this variable, but Railway's environment detection might override it
- Setting it explicitly in Railway ensures Prisma uses the binary engine
- The binary engine works perfectly in Railway containers without needing Accelerate

### After Setting

Railway will automatically redeploy. Check the logs - you should see:
```
🚀 [System] Starting backend initialization...
✅ Successfully connected to master database
```

Instead of the Prisma engine type error.

## Alternative: Check if Already Set

If the variable is already set but the error persists, check:
1. The value is exactly `binary` (lowercase, no quotes)
2. The variable is set in the correct service (`factory_distribution_system`, not Postgres)
3. Railway has redeployed after setting the variable

