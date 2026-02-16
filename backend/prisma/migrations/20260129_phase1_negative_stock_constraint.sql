/*
  PHASE 1: FOUNDATION & CONTROL
  Add constraint to prevent negative stock quantities
  
  Rule: Stock quantities must NEVER go below zero
  This prevents overselling and maintains data integrity
*/

-- Add check constraint to warehouse_stock_balances table
ALTER TABLE warehouse_stock_balances
ADD CONSTRAINT check_positive_quantity 
CHECK (quantity >= 0);

-- Add check constraint to prevent reserved quantity from being negative
ALTER TABLE warehouse_stock_balances
ADD CONSTRAINT check_non_negative_reserved_quantity
CHECK (reserved_quantity >= 0);

-- Add check constraint to ensure available quantity is never negative
ALTER TABLE warehouse_stock_balances
ADD CONSTRAINT check_non_negative_available_quantity
CHECK (available_quantity >= 0);

-- Verify no existing data violates these constraints
-- (This will fail if there are negative quantities, requiring manual cleanup first)
DO $$
DECLARE
  negative_count INT;
BEGIN
  SELECT COUNT(*) INTO negative_count 
  FROM warehouse_stock_balances 
  WHERE quantity < 0 OR reserved_quantity < 0 OR available_quantity < 0;
  
  IF negative_count > 0 THEN
    RAISE WARNING 'Found % records with negative quantities. Manual cleanup required before deploying Phase 1.', negative_count;
  END IF;
END$$;
