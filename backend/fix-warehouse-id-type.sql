-- Fix: Drop the incorrectly created warehouse_id column if it exists
-- Then we'll recreate it with the correct TEXT type

DO $$ 
BEGIN
    -- Drop the column if it exists (in case it was partially created)
    IF EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'production_orders' 
        AND column_name = 'warehouse_id'
    ) THEN
        -- Drop the foreign key constraint first if it exists
        IF EXISTS (
            SELECT 1 
            FROM information_schema.table_constraints 
            WHERE constraint_name = 'production_orders_warehouse_id_fkey'
            AND table_name = 'production_orders'
        ) THEN
            ALTER TABLE "production_orders" DROP CONSTRAINT "production_orders_warehouse_id_fkey";
        END IF;
        
        -- Drop the index if it exists
        DROP INDEX IF EXISTS "production_orders_warehouse_id_idx";
        
        -- Drop the column
        ALTER TABLE "production_orders" DROP COLUMN "warehouse_id";
        
        RAISE NOTICE 'Dropped existing warehouse_id column';
    END IF;
END $$;

-- Now create it with the correct type (TEXT)
DO $$ 
BEGIN
    -- Check if the warehouse_id column already exists before adding it
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'production_orders' 
        AND column_name = 'warehouse_id'
    ) THEN
        -- Add the warehouse_id column as nullable TEXT (String in Prisma maps to TEXT)
        ALTER TABLE "production_orders" ADD COLUMN "warehouse_id" TEXT;
        
        -- Add foreign key constraint to warehouses table
        ALTER TABLE "production_orders" 
        ADD CONSTRAINT "production_orders_warehouse_id_fkey" 
        FOREIGN KEY ("warehouse_id") 
        REFERENCES "warehouses"("id") 
        ON DELETE SET NULL 
        ON UPDATE CASCADE;
        
        -- Add index for better query performance
        CREATE INDEX IF NOT EXISTS "production_orders_warehouse_id_idx" 
        ON "production_orders"("warehouse_id");
        
        -- Add a comment to document the column
        COMMENT ON COLUMN "production_orders"."warehouse_id" IS 'Source warehouse for production order materials';
        
        RAISE NOTICE 'Successfully created warehouse_id column with TEXT type';
    END IF;
END $$;

