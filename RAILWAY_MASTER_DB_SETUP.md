# Railway Master Database Setup Guide

## Problem
The `tenants` table doesn't exist in your Railway Postgres database. This needs to be created before the app can work.

**Note**: Prisma v7 has changed how migrations work. We're using `db push` as a workaround until Prisma v7 migration support is fully stable.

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
   cd backend
   railway run npm run master:deploy
   ```

   This will push the schema to create the `tenants` table and other master database tables.
   
   **Important**: Ensure `MASTER_DATABASE_URL` is set in Railway variables (should reference your Postgres service).

### Option 2: Automatic on Deployment (Easiest - Recommended)

Your `railway.toml` is configured to run migrations automatically:

```toml
preDeploy = "npm run master:deploy && npm run prisma:deploy"
```

**Just push your code and Railway will run the migration automatically:**

```bash
git push origin main
```

Railway will:
1. Build your app
2. Run `npm run master:deploy` (creates master database tables)
3. Run `npm run prisma:deploy` (runs tenant database migrations)
4. Start your app

Check the deployment logs to see the migration run.

### Option 3: Use Railway's Web Terminal (If available)

1. **Go to Railway Dashboard** → Your `factory_distribution_system` service
2. **Click on "Deployments"** tab
3. **Click on the latest deployment**
4. **Click "View Logs"** or look for a terminal/console option
5. **Run this command**:
   ```bash
   cd backend
   npm run master:deploy
   ```

   Or directly:
   ```bash
   cd backend
   npx prisma migrate deploy --schema=prisma/master/schema.prisma
   ```

### Option 3: Use Railway CLI (When network is working)

Once your network connection is stable:

```bash
cd backend
railway run npm run master:deploy
```

### Option 4: Use Prisma DB Push (Quick fix, but not recommended for production)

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

