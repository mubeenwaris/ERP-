-- Fix Database Schema to match Prisma
-- 1. Convert ID to Text
ALTER TABLE tenants ALTER COLUMN id TYPE TEXT USING id::text;

-- 2. Rename columns to match @map annotations
DO $$
BEGIN
    IF EXISTS(SELECT * FROM information_schema.columns WHERE table_name='tenants' AND column_name='status') THEN
        ALTER TABLE tenants RENAME COLUMN "status" TO "is_active";
    END IF;
    IF EXISTS(SELECT * FROM information_schema.columns WHERE table_name='tenants' AND column_name='brandingLogoUrl') THEN
        ALTER TABLE tenants RENAME COLUMN "brandingLogoUrl" TO "branding_logo_url";
    END IF;
    IF EXISTS(SELECT * FROM information_schema.columns WHERE table_name='tenants' AND column_name='brandingName') THEN
        ALTER TABLE tenants RENAME COLUMN "brandingName" TO "branding_name";
    END IF;
    IF EXISTS(SELECT * FROM information_schema.columns WHERE table_name='tenants' AND column_name='databaseName') THEN
        ALTER TABLE tenants RENAME COLUMN "databaseName" TO "database_name";
    END IF;
    IF EXISTS(SELECT * FROM information_schema.columns WHERE table_name='tenants' AND column_name='subscriptionType') THEN
        ALTER TABLE tenants RENAME COLUMN "subscriptionType" TO "subscription_type";
    END IF;
    -- Also check for created_at vs createdAt if needed? 
    -- Prisma: created_at. DB: created_at. Matches.
END $$;

-- 3. Add missing columns required by schema selection
ALTER TABLE tenants ADD COLUMN IF NOT EXISTS "database_url" TEXT;
ALTER TABLE tenants ADD COLUMN IF NOT EXISTS "is_suspended" BOOLEAN DEFAULT false;
ALTER TABLE tenants ADD COLUMN IF NOT EXISTS "branding_logo_id" TEXT;
ALTER TABLE tenants ADD COLUMN IF NOT EXISTS "branding_updated_at" TIMESTAMP;
ALTER TABLE tenants ADD COLUMN IF NOT EXISTS "suspension_reason" TEXT;
ALTER TABLE tenants ADD COLUMN IF NOT EXISTS "subscription_start_date" TIMESTAMP DEFAULT now();
ALTER TABLE tenants ADD COLUMN IF NOT EXISTS "subscription_end_date" TIMESTAMP;
ALTER TABLE tenants ADD COLUMN IF NOT EXISTS "deleted_at" TIMESTAMP;
ALTER TABLE tenants ADD COLUMN IF NOT EXISTS "phone" TEXT;

-- 4. Populate database_url
-- Assuming database_name holds the DB name like "inventory_8549" or similar
UPDATE tenants 
SET "database_url" = 'postgresql://postgres:password@inventory_db:5432/' || "database_name" || '?schema=public' 
WHERE "database_url" IS NULL AND "database_name" IS NOT NULL;
