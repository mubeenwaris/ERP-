DO $$ 
BEGIN
    -- Only run this migration if the production_orders table exists
    IF EXISTS (
        SELECT 1
        FROM information_schema.tables
        WHERE table_name = 'production_orders'
          AND table_schema = 'public'
    ) THEN
        -- Check if the warehouse_id column already exists before adding it
        IF NOT EXISTS (
            SELECT 1 
            FROM information_schema.columns 
            WHERE table_name = 'production_orders' 
              AND table_schema = 'public'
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
        END IF;
    END IF;
END $$;
