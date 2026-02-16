-- CreateEnum
CREATE TYPE "StockTransactionType" AS ENUM ('IN', 'OUT', 'ADJUSTMENT', 'TRANSFER_IN', 'TRANSFER_OUT', 'RETURN');

-- AlterTable: Update StockLedger transaction_type to use StockTransactionType enum
-- First, check if stock_ledgers table exists and has data
DO $$ 
BEGIN
    -- If table exists, we need to migrate existing data
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'stock_ledgers') THEN
        -- Add temporary column with new enum type
        ALTER TABLE "stock_ledgers" ADD COLUMN IF NOT EXISTS "transaction_type_new" "StockTransactionType";
        
        -- Map existing TransactionType values to StockTransactionType
        -- This is a one-time data migration
        UPDATE "stock_ledgers" 
        SET "transaction_type_new" = CASE
            WHEN "transaction_type"::text = 'PURCHASE' THEN 'IN'::"StockTransactionType"
            WHEN "transaction_type"::text = 'SALE' THEN 'OUT'::"StockTransactionType"
            WHEN "transaction_type"::text = 'WASTE' THEN 'OUT'::"StockTransactionType"
            WHEN "transaction_type"::text = 'PRODUCTION' THEN 'IN'::"StockTransactionType"
            WHEN "transaction_type"::text = 'TRANSFER' THEN 'TRANSFER_IN'::"StockTransactionType"
            WHEN "transaction_type"::text = 'ADJUSTMENT' THEN 'ADJUSTMENT'::"StockTransactionType"
            WHEN "transaction_type"::text = 'RECEIPT' THEN 'IN'::"StockTransactionType"
            WHEN "transaction_type"::text = 'ISSUE' THEN 'OUT'::"StockTransactionType"
            ELSE 'ADJUSTMENT'::"StockTransactionType"
        END;
        
        -- Drop old column and rename new one
        ALTER TABLE "stock_ledgers" DROP COLUMN IF EXISTS "transaction_type";
        ALTER TABLE "stock_ledgers" RENAME COLUMN "transaction_type_new" TO "transaction_type";
        ALTER TABLE "stock_ledgers" ALTER COLUMN "transaction_type" SET NOT NULL;
    END IF;
END $$;

-- CreateTable: StockLedger (only if it doesn't exist)
CREATE TABLE IF NOT EXISTS "stock_ledgers" (
    "id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "warehouse_id" TEXT,
    "zone_id" TEXT,
    "batch_id" TEXT,
    "quantity" DOUBLE PRECISION NOT NULL,
    "transaction_type" "StockTransactionType" NOT NULL,
    "reference_type" TEXT NOT NULL,
    "reference_id" TEXT NOT NULL,
    "opening_qty" DOUBLE PRECISION,
    "closing_qty" DOUBLE PRECISION,
    "remarks" TEXT,
    "created_by" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "stock_ledgers_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'stock_ledgers_product_id_fkey'
    ) THEN
        ALTER TABLE "stock_ledgers" ADD CONSTRAINT "stock_ledgers_product_id_fkey" 
        FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey (warehouse FK will be added in fix_warehouse_fk_order migration)
-- Note: This FK is deferred because warehouses table may not exist at this point in migration history
-- DO $$ 
-- BEGIN
--     IF NOT EXISTS (
--         SELECT 1 FROM information_schema.table_constraints 
--         WHERE constraint_name = 'stock_ledgers_warehouse_id_fkey'
--     ) THEN
--         ALTER TABLE "stock_ledgers" ADD CONSTRAINT "stock_ledgers_warehouse_id_fkey" 
--         FOREIGN KEY ("warehouse_id") REFERENCES "warehouses"("id") ON DELETE SET NULL ON UPDATE CASCADE;
--     END IF;
-- END $$;

-- AddForeignKey (warehouse_zones FK will be added in fix_warehouse_fk_order migration)
-- Note: This FK is deferred because warehouse_zones table may not exist at this point in migration history
-- DO $$ 
-- BEGIN
--     IF NOT EXISTS (
--         SELECT 1 FROM information_schema.table_constraints 
--         WHERE constraint_name = 'stock_ledgers_zone_id_fkey'
--     ) THEN
--         ALTER TABLE "stock_ledgers" ADD CONSTRAINT "stock_ledgers_zone_id_fkey" 
--         FOREIGN KEY ("zone_id") REFERENCES "warehouse_zones"("id") ON DELETE SET NULL ON UPDATE CASCADE;
--     END IF;
-- END $$;

-- AddForeignKey (batches FK will be added in fix_warehouse_fk_order migration)
-- Note: This FK is deferred because batches table may not exist at this point in migration history
-- DO $$ 
-- BEGIN
--     IF NOT EXISTS (
--         SELECT 1 FROM information_schema.table_constraints 
--         WHERE constraint_name = 'stock_ledgers_batch_id_fkey'
--     ) THEN
--         ALTER TABLE "stock_ledgers" ADD CONSTRAINT "stock_ledgers_batch_id_fkey" 
--         FOREIGN KEY ("batch_id") REFERENCES "batches"("id") ON DELETE SET NULL ON UPDATE CASCADE;
--     END IF;
-- END $$;

-- AddForeignKey
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'stock_ledgers_created_by_fkey'
    ) THEN
        ALTER TABLE "stock_ledgers" ADD CONSTRAINT "stock_ledgers_created_by_fkey" 
        FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;

-- CreateIndex
CREATE INDEX IF NOT EXISTS "stock_ledgers_product_id_idx" ON "stock_ledgers"("product_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "stock_ledgers_warehouse_id_idx" ON "stock_ledgers"("warehouse_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "stock_ledgers_batch_id_idx" ON "stock_ledgers"("batch_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "stock_ledgers_created_at_idx" ON "stock_ledgers"("created_at");

