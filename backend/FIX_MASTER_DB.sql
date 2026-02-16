-- ============================================
-- CRITICAL FIX: Add short_tenant_id column
-- ============================================
-- Run this SQL script on your MASTER database
-- to fix the "column does not exist" error

-- Step 1: Add the column if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
        AND table_name = 'tenants'
        AND column_name = 'short_tenant_id'
    ) THEN
        RAISE NOTICE 'Adding short_tenant_id column...';
        ALTER TABLE "tenants" ADD COLUMN "short_tenant_id" TEXT;
    ELSE
        RAISE NOTICE 'Column short_tenant_id already exists';
    END IF;
END $$;

-- Step 2: Add unique constraint if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'tenants_short_tenant_id_key'
    ) THEN
        RAISE NOTICE 'Adding unique constraint...';
        ALTER TABLE "tenants" ADD CONSTRAINT "tenants_short_tenant_id_key" UNIQUE ("short_tenant_id");
    ELSE
        RAISE NOTICE 'Unique constraint already exists';
    END IF;
END $$;

-- Step 3: Create index if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_indexes
        WHERE indexname = 'tenants_short_tenant_id_idx'
    ) THEN
        RAISE NOTICE 'Creating index...';
        CREATE INDEX "tenants_short_tenant_id_idx" ON "tenants"("short_tenant_id");
    ELSE
        RAISE NOTICE 'Index already exists';
    END IF;
END $$;

-- Step 4: Verify the column was added
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_name = 'tenants'
AND column_name = 'short_tenant_id';

-- Expected output:
-- column_name      | data_type | is_nullable | column_default
-- short_tenant_id  | text      | YES         | NULL

RAISE NOTICE '✓ Fix completed successfully!';
