-- Add short_tenant_id column to tenants table if it doesn't exist
-- This fixes the "column does not exist" error

DO $$
BEGIN
    -- Check if column exists
    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_name = 'tenants'
        AND column_name = 'short_tenant_id'
    ) THEN
        -- Add the column
        ALTER TABLE "tenants" 
        ADD COLUMN "short_tenant_id" TEXT;
        
        -- Add unique constraint
        ALTER TABLE "tenants" 
        ADD CONSTRAINT "tenants_short_tenant_id_key" UNIQUE ("short_tenant_id");
        
        -- Create index
        CREATE INDEX IF NOT EXISTS "tenants_short_tenant_id_idx" ON "tenants"("short_tenant_id");
        
        RAISE NOTICE 'Column short_tenant_id added successfully';
    ELSE
        RAISE NOTICE 'Column short_tenant_id already exists';
    END IF;
END $$;
