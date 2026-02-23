# Quick Fix: Add Volume Column to Products Table

## The Problem
The `products.volume` column doesn't exist in your Railway database, causing a 500 error when creating products.

## Quick Solution (Choose ONE)

### Option 1: Run SQL Script via Railway Web Interface (Fastest)

1. **Go to Railway Dashboard** → Your Postgres service
2. **Click "Query" or "Data" tab**
3. **Paste this SQL and run it:**

```sql
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'products' 
        AND column_name = 'volume'
    ) THEN
        ALTER TABLE "products" ADD COLUMN "volume" DOUBLE PRECISION NOT NULL DEFAULT 1.0;
        RAISE NOTICE '✅ Volume column added successfully';
    ELSE
        RAISE NOTICE 'ℹ️ Volume column already exists';
    END IF;
END $$;
```

4. **Click "Run" or "Execute"**
5. **Done!** Try creating a product again.

---

### Option 2: Use Node.js Script (If you have Railway CLI)

1. **Get your database connection string:**
   ```powershell
   railway variables --service Postgres
   ```
   Look for `DATABASE_URL` or `DATABASE_PUBLIC_URL`

2. **Set the environment variable:**
   ```powershell
   $env:DATABASE_URL="your-connection-string-here"
   ```
   ⚠️ **Important:** Use the TENANT database URL (not the master database)

3. **Run the script:**
   ```powershell
   cd backend
   node scripts/add-volume-to-products.js
   ```

4. **You should see:**
   ```
   ✅ Connected to database
   📝 Adding volume column to products table...
   ✅ Volume column added successfully!
   ```

---

### Option 3: Wait for Automatic Migration (Slower)

The migration file has been created and pushed. Railway should run it automatically on the next deployment, but this might take a few minutes.

---

## Verify It Worked

After running the fix, try creating a product again. The error should be gone!

If you still see the error:
1. Make sure you ran the SQL on the **tenant database** (not the master database)
2. Check Railway logs to see if there are any other errors
3. Verify the column exists:
   ```sql
   SELECT column_name, data_type 
   FROM information_schema.columns 
   WHERE table_name = 'products' 
   AND column_name = 'volume';
   ```

