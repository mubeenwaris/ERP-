# Material Transfer Stock Issue - Root Cause Analysis & Fix

## Problem
**Error**: `Insufficient stock for material 16ed2c54-39ba-45c3-b4ff-193de809cd21. Required: 11`

## Diagnostic Steps

### Step 1: Use the Diagnostic API Endpoint

Call this endpoint to get detailed stock information:

```bash
GET /api/material-transfers/diagnostics/stock-check?productId=16ed2c54-39ba-45c3-b4ff-193de809cd21&warehouseId=be65fcc9-6138-4acc-aaae-be8e89bbe17e&requiredQuantity=11
```

**Response includes:**
- Summary (sufficient/insufficient, total available, shortage)
- All batches (active and inactive)
- Stock balances (aggregate and batch-specific)
- Recommendations for fixing the issue

### Step 2: Check Backend Logs

When you try to start the transfer, check the logs:

```bash
docker-compose logs -f backend | grep -i "STOCK-AVAILABILITY\|START-TRANSFER"
```

The logs will show:
- Warehouse ID being used
- Number of batches found
- Total available quantity
- Detailed batch information if insufficient

## Common Root Causes & Solutions

### Root Cause 1: No Batch Records Exist

**Symptoms:**
- Diagnostic shows `allBatchesCount: 0`
- Stock exists in `warehouse_stock_balances` but no batches

**Solution:**
Create batch records for existing stock. Run this SQL (adjust values as needed):

```sql
-- Find orphan stock (stock without batches)
SELECT 
  wsb.warehouse_id,
  wsb.product_id,
  wsb.quantity,
  wsb.available_quantity
FROM warehouse_stock_balances wsb
WHERE wsb.product_id = '16ed2c54-39ba-45c3-b4ff-193de809cd21'
  AND wsb.warehouse_id = 'be65fcc9-6138-4acc-aaae-be8e89bbe17e'
  AND wsb.batch_id IS NULL
  AND wsb.quantity > 0;

-- Create batch for orphan stock
INSERT INTO batches (
  id,
  batch_number,
  product_id,
  warehouse_id,
  quantity,
  consumed_quantity,
  available_qty,
  status,
  received_date,
  created_at,
  updated_at
)
SELECT 
  gen_random_uuid(),
  'BATCH-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || LPAD(ROW_NUMBER() OVER ()::text, 4, '0'),
  product_id,
  warehouse_id,
  quantity,
  0,
  available_quantity,
  'ACTIVE',
  NOW(),
  NOW(),
  NOW()
FROM warehouse_stock_balances
WHERE product_id = '16ed2c54-39ba-45c3-b4ff-193de809cd21'
  AND warehouse_id = 'be65fcc9-6138-4acc-aaae-be8e89bbe17e'
  AND batch_id IS NULL
  AND quantity > 0;

-- Update warehouse_stock_balances to link to new batch
UPDATE warehouse_stock_balances wsb
SET batch_id = b.id
FROM batches b
WHERE wsb.product_id = b.product_id
  AND wsb.warehouse_id = b.warehouse_id
  AND wsb.batch_id IS NULL
  AND b.batch_number LIKE 'BATCH-%'
  AND wsb.product_id = '16ed2c54-39ba-45c3-b4ff-193de809cd21'
  AND wsb.warehouse_id = 'be65fcc9-6138-4acc-aaae-be8e89bbe17e';
```

### Root Cause 2: All Batches Are Expired

**Symptoms:**
- Diagnostic shows `activeBatchesCount: 0` but `allBatchesCount > 0`
- All batches have `expiryDate` in the past

**Solution:**
Either:
1. **Update expiry dates** (if stock is still usable):
```sql
UPDATE batches
SET expiry_date = NULL  -- or set to future date
WHERE product_id = '16ed2c54-39ba-45c3-b4ff-193de809cd21'
  AND warehouse_id = 'be65fcc9-6138-4acc-aaae-be8e89bbe17e'
  AND expiry_date < NOW();
```

2. **Create new batches** with future expiry dates

### Root Cause 3: All Batches Are Deleted

**Symptoms:**
- Diagnostic shows batches with `deletedAt` not null
- `activeBatchesCount: 0`

**Solution:**
Restore batches:
```sql
UPDATE batches
SET deleted_at = NULL
WHERE product_id = '16ed2c54-39ba-45c3-b4ff-193de809cd21'
  AND warehouse_id = 'be65fcc9-6138-4acc-aaae-be8e89bbe17e'
  AND deleted_at IS NOT NULL
  AND available_qty > 0;
```

### Root Cause 4: All Batches Are Consumed

**Symptoms:**
- Batches exist but `availableQty = 0` for all
- `consumedQuantity = quantity` for all batches

**Solution:**
Add more stock:
1. Create new batches with stock
2. Or adjust batch quantities if there was an error

### Root Cause 5: Insufficient Available Quantity

**Symptoms:**
- Batches exist and are active
- But `totalAvailable < requiredQuantity`

**Solution:**
1. Add more stock to existing batches
2. Create new batches with additional stock
3. Reduce the transfer quantity

### Root Cause 6: Wrong Warehouse ID

**Symptoms:**
- Stock exists in a different warehouse
- Warehouse ID mismatch

**Solution:**
Verify the correct warehouse ID:
1. Check the transfer's `sourceLocationId`
2. Verify stock exists in that warehouse
3. Update transfer if wrong warehouse selected

## Quick Fix Script

Run this to check and fix common issues:

```sql
-- 1. Check current state
SELECT 
  'Batches' as type,
  COUNT(*) as count,
  SUM(available_qty) as total_available
FROM batches
WHERE product_id = '16ed2c54-39ba-45c3-b4ff-193de809cd21'
  AND warehouse_id = 'be65fcc9-6138-4acc-aaae-be8e89bbe17e'
  AND status = 'ACTIVE'
  AND deleted_at IS NULL
  AND (expiry_date IS NULL OR expiry_date > NOW())
  AND available_qty > 0;

-- 2. If no batches, create from warehouse_stock_balances
DO $$
DECLARE
  v_batch_id UUID;
  v_stock_qty NUMERIC;
BEGIN
  SELECT quantity INTO v_stock_qty
  FROM warehouse_stock_balances
  WHERE product_id = '16ed2c54-39ba-45c3-b4ff-193de809cd21'
    AND warehouse_id = 'be65fcc9-6138-4acc-aaae-be8e89bbe17e'
    AND batch_id IS NULL
    AND quantity > 0
  LIMIT 1;

  IF v_stock_qty IS NOT NULL AND v_stock_qty >= 11 THEN
    -- Create batch
    v_batch_id := gen_random_uuid();
    
    INSERT INTO batches (
      id, batch_number, product_id, warehouse_id,
      quantity, consumed_quantity, available_qty, status,
      received_date, created_at, updated_at
    ) VALUES (
      v_batch_id,
      'AUTO-' || TO_CHAR(NOW(), 'YYYYMMDD-HH24MISS'),
      '16ed2c54-39ba-45c3-b4ff-193de809cd21',
      'be65fcc9-6138-4acc-aaae-be8e89bbe17e',
      v_stock_qty,
      0,
      v_stock_qty,
      'ACTIVE',
      NOW(),
      NOW(),
      NOW()
    );

    -- Link warehouse_stock_balance to batch
    UPDATE warehouse_stock_balances
    SET batch_id = v_batch_id
    WHERE product_id = '16ed2c54-39ba-45c3-b4ff-193de809cd21'
      AND warehouse_id = 'be65fcc9-6138-4acc-aaae-be8e89bbe17e'
      AND batch_id IS NULL;
      
    RAISE NOTICE 'Created batch % with quantity %', v_batch_id, v_stock_qty;
  ELSE
    RAISE NOTICE 'No stock found or insufficient quantity';
  END IF;
END $$;
```

## Verification

After applying fixes, verify:

1. **Check diagnostic endpoint again** - should show `sufficient: true`
2. **Try starting transfer** - should succeed
3. **Check logs** - should show sufficient stock

## Enhanced Error Messages

The backend now provides detailed error messages including:
- Actual available quantity
- Number of batches found
- Detailed batch information
- Recommendations

Check the backend logs when the error occurs for full details.

## Prevention

To prevent this issue:
1. Always create batches when adding stock
2. Keep batch expiry dates current
3. Don't delete batches unless stock is actually removed
4. Use the diagnostic endpoint before creating transfers
5. Monitor batch status regularly

