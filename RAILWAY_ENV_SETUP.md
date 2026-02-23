# Railway Environment Variables Setup Guide

## Issue
The application is failing to start because required environment variables are missing in Railway.

## Required Environment Variables

You need to set the following environment variables in Railway:

### 1. **JWT_SECRET** (Required)
- **Purpose**: Secret key for signing JWT tokens
- **How to generate**: Run this command locally:
  ```bash
  node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
  ```
- **Example value**: `a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0u1v2w3x4y5z6`

### 2. **ENCRYPTION_KEY** (Required)
- **Purpose**: Key for encrypting tenant database connection strings
- **How to generate**: Run this command locally:
  ```bash
  node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
  ```
- **Example value**: `f6e5d4c3b2a1z9y8x7w6v5u4t3s2r1q0p9o8n7m6l5k4j3i2h1g0`

### 3. **MASTER_DATABASE_URL** (Required)
- **Purpose**: Connection string for the master database
- **How to get**: 
  - In Railway, go to your **Postgres** service
  - Click on the **Variables** tab
  - Copy the `DATABASE_URL` value
  - Use this as your `MASTER_DATABASE_URL`
- **Format**: `postgresql://postgres:PASSWORD@HOST:PORT/railway?sslmode=require`

## How to Set Environment Variables in Railway

### Option 1: Via Railway Dashboard (Recommended)

1. Go to your Railway project: https://railway.app/project/[your-project-id]
2. Click on the **factory_distribution_system** service
3. Go to the **Variables** tab
4. Click **+ New Variable** for each required variable:

   **Variable 1:**
   - **Name**: `JWT_SECRET`
   - **Value**: [Generated hex string from command above]

   **Variable 2:**
   - **Name**: `
   `
   - **Value**: [Generated hex string from command above]

   **Variable 3:**
   - **Name**: `MASTER_DATABASE_URL`
   - **Value**: [Copy from Postgres service DATABASE_URL]

5. After adding all variables, Railway will automatically redeploy

### Option 2: Link Postgres Service (For MASTER_DATABASE_URL)

1. In your **factory_distribution_system** service
2. Go to **Settings** → **Service Settings**
3. Under **Service Connections**, click **+ Add Service**
4. Select your **Postgres** service
5. Railway will automatically create a `DATABASE_URL` variable
6. The app will use this as `MASTER_DATABASE_URL` if not explicitly set (see main.ts lines 17-19)

## Required Environment Variables (Critical)

- **PRISMA_CLIENT_ENGINE_TYPE**: `binary` ⚠️ **REQUIRED** - Forces Prisma to use binary engine instead of client engine on Railway

## Optional Environment Variables

These are optional but recommended for production:

- **JWT_EXPIRES_IN**: `365d` (default: 1 year)
- **JWT_REFRESH_SECRET**: Generate using same method as JWT_SECRET
- **JWT_REFRESH_EXPIRES_IN**: `365d`
- **PORT**: `5000` (default)
- **NODE_ENV**: `production`
- **CORS_ORIGIN**: Your frontend URL (e.g., `https://your-app.vercel.app`)

## Verification

After setting the variables:

1. Railway will automatically trigger a new deployment
2. Check the **Deploy Logs** tab
3. You should see: `🚀 [System] Starting backend initialization...` without errors
4. The service status should change from "Failed" to "Online"

## Quick Command Reference

Generate secrets locally:
```bash
# Generate JWT_SECRET
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# Generate ENCRYPTION_KEY (use a different value!)
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## Important Notes

⚠️ **Security**: 
- Never commit these values to git
- Use different values for JWT_SECRET and ENCRYPTION_KEY
- Keep these secrets secure and don't share them

✅ **After Setup**:
- The application will automatically restart
- Check logs to verify successful startup
- Test the `/api/health` endpoint to confirm it's running

