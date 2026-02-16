-- Restore Foreign Key Constraints
-- This migration restores FK constraints that were deferred in earlier migrations
-- to fix migration order issues where FKs referenced tables before they were created.

-- Restore supplier_transactions FK to suppliers
DO $$ 
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'supplier_transactions')
       AND EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'suppliers')
       AND NOT EXISTS (
           SELECT 1 FROM information_schema.table_constraints 
           WHERE constraint_name = 'supplier_transactions_supplier_id_fkey'
           AND table_name = 'supplier_transactions'
       ) THEN
        ALTER TABLE "supplier_transactions" 
        ADD CONSTRAINT "supplier_transactions_supplier_id_fkey" 
        FOREIGN KEY ("supplier_id") REFERENCES "suppliers"("id") 
        ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

-- Restore stock_ledgers FK to warehouses
DO $$ 
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'stock_ledgers')
       AND EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'warehouses')
       AND NOT EXISTS (
           SELECT 1 FROM information_schema.table_constraints 
           WHERE constraint_name = 'stock_ledgers_warehouse_id_fkey'
           AND table_name = 'stock_ledgers'
       ) THEN
        ALTER TABLE "stock_ledgers" 
        ADD CONSTRAINT "stock_ledgers_warehouse_id_fkey" 
        FOREIGN KEY ("warehouse_id") REFERENCES "warehouses"("id") 
        ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;

-- Restore stock_ledgers FK to warehouse_zones
DO $$ 
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'stock_ledgers')
       AND EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'warehouse_zones')
       AND NOT EXISTS (
           SELECT 1 FROM information_schema.table_constraints 
           WHERE constraint_name = 'stock_ledgers_zone_id_fkey'
           AND table_name = 'stock_ledgers'
       ) THEN
        ALTER TABLE "stock_ledgers" 
        ADD CONSTRAINT "stock_ledgers_zone_id_fkey" 
        FOREIGN KEY ("zone_id") REFERENCES "warehouse_zones"("id") 
        ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;

-- Restore stock_ledgers FK to batches
DO $$ 
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'stock_ledgers')
       AND EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'batches')
       AND NOT EXISTS (
           SELECT 1 FROM information_schema.table_constraints 
           WHERE constraint_name = 'stock_ledgers_batch_id_fkey'
           AND table_name = 'stock_ledgers'
       ) THEN
        ALTER TABLE "stock_ledgers" 
        ADD CONSTRAINT "stock_ledgers_batch_id_fkey" 
        FOREIGN KEY ("batch_id") REFERENCES "batches"("id") 
        ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;

