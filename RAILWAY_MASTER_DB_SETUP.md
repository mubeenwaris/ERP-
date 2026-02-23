# Railway Master Database Setup Guide

## Problem
The `tenants` table doesn't exist in your Railway Postgres database. This needs to be created before the app can work.

## Solution: Run Migrations on Railway

You have two options:

### Option 1: Use Railway CLI (Recommended)

1. **Install Railway CLI** (if not already installed):
   ```bash
   npm i -g @railway/cli
   ```

2. **Login to Railway**:
   ```bash
   railway login
   ```

3. **Link to your project**:
   ```bash
   railway link
   ```

4. **Run the master database migration**:
   ```bash
   railway run npm run master:deploy
   ```

   This will apply all pending migrations to create the `tenants` table and other master database tables.

### Option 2: Use Railway's Deploy Logs (One-time setup)

1. **Go to Railway Dashboard** → Your `factory_distribution_system` service
2. **Click on "Deployments"** tab
3. **Click on the latest deployment**
4. **Click "View Logs"** or use the terminal
5. **Run this command**:
   ```bash
   npx prisma migrate deploy --schema=prisma/master/schema.prisma
   ```

### Option 3: Use Prisma DB Push (Quick fix, but not recommended for production)

If migrations don't work, you can use `db push` which will create the schema directly:

1. **In Railway Dashboard** → Your service → **Variables** tab
2. **Ensure `MASTER_DATABASE_URL` is set** (should reference your Postgres service)
3. **In Railway CLI or Deploy Logs**, run:
   ```bash
   npx prisma db push --schema=prisma/master/schema.prisma --skip-generate
   ```

⚠️ **Note**: `db push` doesn't track migrations, so use `migrate deploy` for production.

## Verify Migration Worked

After running the migration, check the logs. You should see:
```
✅ Successfully connected to master database
```

And when you try to login, you should NOT see the "table does not exist" error.

## Automatic Migration (Future Deployments)

The `railway.toml` file has been updated to run migrations automatically:
```toml
preDeploy = "npm run master:deploy && npm run prisma:deploy"
```

This will run migrations before each deployment, but you need to run the initial migration manually first.

## Troubleshooting

If you get connection errors:
1. Verify `MASTER_DATABASE_URL` is set in Railway variables
2. Ensure it references your Postgres service's `DATABASE_URL`
3. Check that the Postgres service is online

If migrations fail:
1. Check Railway logs for specific error messages
2. Verify the migration file exists: `backend/prisma/master/migrations/20260223000000_init_master_schema/migration.sql`
3. Try using `db push` as a temporary workaround

