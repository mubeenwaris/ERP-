-- AlterTable: Add volume column to products table
-- This migration adds the volume column that exists in the Prisma schema but was missing from the database

DO $$ 
BEGIN
    -- Check if the volume column already exists before adding it
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'products' 
        AND column_name = 'volume'
    ) THEN
        ALTER TABLE "products" ADD COLUMN "volume" DOUBLE PRECISION NOT NULL DEFAULT 1.0;
        
        -- Add a comment to document the column
        COMMENT ON COLUMN "products"."volume" IS 'Product volume/quantity multiplier (default: 1.0)';
    END IF;
END $$;

