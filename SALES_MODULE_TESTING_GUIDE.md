# Sales Module - Testing Quick Start Guide

## Overview

This guide provides step-by-step instructions for testing the newly implemented Sales module with warehouse-based stock management, FIFO batch tracking, and expired batch prevention.

## Prerequisites

1. ✅ Backend build successful (`npm run build`)
2. ✅ Database running (PostgreSQL)
3. ✅ Backend server running (`npm run start:dev`)
4. ✅ Frontend running (`npm run dev`)

## Test Scenarios

### Scenario 1: Successful Sale with FIFO ✅

**Setup:**
1. Create a DISPATCH warehouse (status: ACTIVE)
2. Create a product (status: active)
3. Create 2 batches for the product:
   - Batch A: Received 2026-01-01, Quantity: 10
   - Batch B: Received 2026-01-15, Quantity: 10
4. Create a customer

**Test:**
1. Create a sale for 5 units of the product
2. Select the DISPATCH warehouse
3. Submit the sale

**Expected Result:**
- ✅ Sale created successfully
- ✅ Stock deducted from Batch A (oldest first)
- ✅ Batch A: consumed_quantity = 5, available_qty = 5
- ✅ Batch B: consumed_quantity = 0, available_qty = 10
- ✅ StockLedger entry created with type 'OUT'
- ✅ WarehouseStockBalance updated
- ✅ Customer balance updated (if credit sale)

**Verification Queries:**
```sql
-- Check StockLedger entry
SELECT * FROM stock_ledgers 
WHERE reference_type = 'SALE' 
AND reference_id = '<sale_id>'
ORDER BY created_at DESC;

-- Check batch consumption (should be Batch A)
SELECT batch_number, quantity, consumed_quantity, available_qty, status
FROM batches 
WHERE product_id = '<product_id>'
ORDER BY received_date ASC;

-- Check warehouse stock balance
SELECT quantity, available_quantity 
FROM warehouse_stock_balances
WHERE warehouse_id = '<warehouse_id>' 
AND product_id = '<product_id>';
```

---

### Scenario 2: Prevent Expired Batch Sale ❌

**Setup:**
1. Create a DISPATCH warehouse (status: ACTIVE)
2. Create a product (status: active)
3. Create 1 expired batch:
   - Batch C: Received 2025-01-01, Expiry: 2025-12-31, Quantity: 10
4. Create a customer

**Test:**
1. Create a sale for 5 units of the product
2. Select the DISPATCH warehouse
3. Submit the sale

**Expected Result:**
- ❌ Sale creation FAILS
- ❌ Error message: "No available batches found for product X (expired batches excluded)"
- ✅ No stock deducted
- ✅ No StockLedger entry created
- ✅ No customer balance change

---

### Scenario 3: Prevent Overselling ❌

**Setup:**
1. Create a DISPATCH warehouse (status: ACTIVE)
2. Create a product (status: active)
3. Create 1 batch:
   - Batch D: Quantity: 5, Available: 5
4. Create a customer

**Test:**
1. Create a sale for 10 units of the product (more than available)
2. Select the DISPATCH warehouse
3. Submit the sale

**Expected Result:**
- ❌ Sale creation FAILS
- ❌ Error message: "Insufficient stock for "Product X". Available: 5, Required: 10. Cannot oversell."
- ✅ No stock deducted
- ✅ No StockLedger entry created
- ✅ No customer balance change

---

### Scenario 4: Prevent Sale from STORAGE Warehouse ❌

**Setup:**
1. Create a STORAGE warehouse (not DISPATCH)
2. Create a product with stock in STORAGE warehouse
3. Create a customer

**Test:**
1. Create a sale for 5 units
2. Select the STORAGE warehouse
3. Submit the sale

**Expected Result:**
- ❌ Sale creation FAILS
- ❌ Error message: "Only DISPATCH warehouses can be used for sales. Selected warehouse is STORAGE type."
- ✅ No stock deducted
- ✅ No StockLedger entry created

---

### Scenario 5: Prevent Sale from INACTIVE Warehouse ❌

**Setup:**
1. Create a DISPATCH warehouse (status: INACTIVE)
2. Create a product with stock in warehouse
3. Create a customer

**Test:**
1. Create a sale for 5 units
2. Select the INACTIVE warehouse
3. Submit the sale

**Expected Result:**
- ❌ Sale creation FAILS
- ❌ Error message: "Warehouse "X" is INACTIVE. Only ACTIVE warehouses can be used for sales."
- ✅ No stock deducted
- ✅ No StockLedger entry created

---

### Scenario 6: Prevent Sale of Inactive Product ❌

**Setup:**
1. Create a DISPATCH warehouse (status: ACTIVE)
2. Create a product (status: INACTIVE)
3. Add stock for the product
4. Create a customer

**Test:**
1. Create a sale for 5 units of the inactive product
2. Select the DISPATCH warehouse
3. Submit the sale

**Expected Result:**
- ❌ Sale creation FAILS
- ❌ Error message: "Product "X" is inactive and cannot be sold"
- ✅ No stock deducted
- ✅ No StockLedger entry created

---

### Scenario 7: Sale Cancellation with Stock Reversal ✅

**Setup:**
1. Create a successful sale (see Scenario 1)

**Test:**
1. Cancel the sale
2. Provide cancellation reason

**Expected Result:**
- ✅ Sale status changed to CANCELLED
- ✅ Stock added back to warehouse
- ✅ StockLedger entry created with type 'RETURN'
- ✅ Customer balance reversed
- ✅ Cash transaction reversed (if cash payment)

**Verification Queries:**
```sql
-- Check StockLedger entries (should have both OUT and RETURN)
SELECT transaction_type, quantity, remarks
FROM stock_ledgers 
WHERE reference_type IN ('SALE', 'SALE_CANCELLATION')
AND reference_id = '<sale_id>'
ORDER BY created_at ASC;

-- Check warehouse stock balance (should be restored)
SELECT quantity, available_quantity 
FROM warehouse_stock_balances
WHERE warehouse_id = '<warehouse_id>' 
AND product_id = '<product_id>';

-- Check sale status
SELECT status, cancelled_at, cancellation_reason
FROM sales
WHERE id = '<sale_id>';
```

---

### Scenario 8: FIFO Across Multiple Batches ✅

**Setup:**
1. Create a DISPATCH warehouse (status: ACTIVE)
2. Create a product (status: active)
3. Create 3 batches:
   - Batch E: Received 2026-01-01, Quantity: 3, Available: 3
   - Batch F: Received 2026-01-10, Quantity: 5, Available: 5
   - Batch G: Received 2026-01-20, Quantity: 10, Available: 10
4. Create a customer

**Test:**
1. Create a sale for 7 units of the product
2. Select the DISPATCH warehouse
3. Submit the sale

**Expected Result:**
- ✅ Sale created successfully
- ✅ Batch E: consumed_quantity = 3, available_qty = 0, status = CONSUMED
- ✅ Batch F: consumed_quantity = 4, available_qty = 1, status = ACTIVE
- ✅ Batch G: consumed_quantity = 0, available_qty = 10, status = ACTIVE
- ✅ Total consumed: 3 + 4 = 7 units
- ✅ StockLedger has 2 entries (one per batch consumed)

**Verification Queries:**
```sql
-- Check batch consumption order
SELECT batch_number, received_date, consumed_quantity, available_qty, status
FROM batches 
WHERE product_id = '<product_id>'
ORDER BY received_date ASC;

-- Check StockLedger entries (should be 2 entries for 2 batches)
SELECT batch_id, quantity, remarks
FROM stock_ledgers 
WHERE reference_type = 'SALE' 
AND reference_id = '<sale_id>'
ORDER BY created_at ASC;
```

---

## API Testing with Swagger

### 1. Access Swagger UI
```
http://localhost:3000/api
```

### 2. Authenticate
1. Click "Authorize" button
2. Enter credentials
3. Click "Authorize"

### 3. Test Endpoints

#### Create Sale
```
POST /api/pos/sales

Request Body:
{
  "saleType": "RETAIL",
  "customerId": "<customer_id>",
  "warehouseId": "<warehouse_id>",
  "saleDate": "2026-01-29T12:00:00Z",
  "taxRate": 15,
  "discountType": "PERCENTAGE",
  "discountValue": 0,
  "items": [
    {
      "itemType": "PRODUCT",
      "productId": "<product_id>",
      "itemName": "Product A",
      "quantity": 5,
      "unitPrice": 100,
      "itemTaxRate": 15,
      "itemDiscountType": "PERCENTAGE",
      "itemDiscountRate": 0
    }
  ],
  "payments": [
    {
      "paymentMethod": "CASH",
      "amount": 575,
      "paymentDate": "2026-01-29T12:00:00Z"
    }
  ]
}
```

#### Get Sale by ID
```
GET /api/pos/sales/{id}
```

#### Cancel Sale
```
POST /api/pos/sales/{id}/cancel

Request Body:
{
  "reason": "Customer requested cancellation"
}
```

---

## Database Verification Queries

### Check Stock Ledger Entries
```sql
SELECT 
  sl.id,
  sl.transaction_type,
  sl.quantity,
  sl.reference_type,
  sl.reference_id,
  sl.opening_qty,
  sl.closing_qty,
  sl.remarks,
  p.name as product_name,
  w.name as warehouse_name,
  b.batch_number,
  u.name as created_by,
  sl.created_at
FROM stock_ledgers sl
LEFT JOIN products p ON sl.product_id = p.id
LEFT JOIN warehouses w ON sl.warehouse_id = w.id
LEFT JOIN batches b ON sl.batch_id = b.id
LEFT JOIN users u ON sl.created_by = u.id
WHERE sl.reference_type IN ('SALE', 'SALE_CANCELLATION')
ORDER BY sl.created_at DESC
LIMIT 20;
```

### Check Warehouse Stock Balances
```sql
SELECT 
  wsb.id,
  w.name as warehouse_name,
  p.name as product_name,
  b.batch_number,
  wsb.quantity,
  wsb.reserved_quantity,
  wsb.available_quantity,
  wsb.last_updated
FROM warehouse_stock_balances wsb
JOIN warehouses w ON wsb.warehouse_id = w.id
JOIN products p ON wsb.product_id = p.id
LEFT JOIN batches b ON wsb.batch_id = b.id
WHERE wsb.warehouse_id = '<warehouse_id>'
ORDER BY p.name, b.received_date;
```

### Check Batch Status
```sql
SELECT 
  b.batch_number,
  p.name as product_name,
  w.name as warehouse_name,
  b.quantity,
  b.consumed_quantity,
  b.available_qty,
  b.status,
  b.received_date,
  b.expiry_date,
  b.created_at
FROM batches b
JOIN products p ON b.product_id = p.id
JOIN warehouses w ON b.warehouse_id = w.id
WHERE b.product_id = '<product_id>'
ORDER BY b.received_date ASC;
```

### Check Sales
```sql
SELECT 
  s.id,
  s.sale_number,
  s.status,
  s.payment_status,
  s.total_amount,
  s.amount_paid,
  c.name as customer_name,
  w.name as warehouse_name,
  u.name as created_by,
  s.created_at,
  s.completed_at,
  s.cancelled_at,
  s.cancellation_reason
FROM sales s
LEFT JOIN customers c ON s.customer_id = c.id
LEFT JOIN warehouses w ON s.warehouse_id = w.id
LEFT JOIN users u ON s.created_by = u.id
ORDER BY s.created_at DESC
LIMIT 20;
```

---

## Common Issues & Solutions

### Issue 1: "Warehouse not found"
**Cause:** Invalid warehouse ID
**Solution:** Verify warehouse exists and ID is correct

### Issue 2: "Only DISPATCH warehouses can be used for sales"
**Cause:** Selected warehouse is STORAGE type
**Solution:** Select a DISPATCH warehouse or change warehouse type

### Issue 3: "Warehouse is INACTIVE"
**Cause:** Selected warehouse status is not ACTIVE
**Solution:** Activate the warehouse or select a different one

### Issue 4: "Product is inactive"
**Cause:** Product status is inactive
**Solution:** Activate the product or select a different one

### Issue 5: "Insufficient stock"
**Cause:** Not enough stock in warehouse
**Solution:** Add stock to warehouse or reduce sale quantity

### Issue 6: "No available batches found (expired batches excluded)"
**Cause:** All batches are expired
**Solution:** Add new batches or allow expired batches (not recommended)

---

## Success Indicators

### ✅ Sale Created Successfully
- Sale record created in `sales` table
- Sale items created in `sale_items` table
- StockLedger entry created with type 'OUT'
- WarehouseStockBalance updated (quantity decreased)
- Batch consumed_quantity increased
- Customer balance updated (if credit sale)
- Payment recorded
- Cash transaction created (if cash payment)

### ✅ Sale Cancelled Successfully
- Sale status changed to CANCELLED
- StockLedger entry created with type 'RETURN'
- WarehouseStockBalance updated (quantity increased)
- Customer balance reversed
- Cash transaction reversed

### ✅ Validation Working
- Cannot sell from STORAGE warehouse
- Cannot sell from INACTIVE warehouse
- Cannot sell inactive products
- Cannot sell expired batches
- Cannot oversell (insufficient stock)
- Clear error messages displayed

---

## Next Steps

1. ✅ Run all test scenarios above
2. ✅ Verify database entries match expected results
3. ✅ Test concurrent sales (multiple users)
4. ✅ Test performance with large datasets
5. ✅ Document any issues found
6. ✅ Fix issues if any
7. ✅ Deploy to staging
8. ✅ User acceptance testing
9. ✅ Deploy to production

---

## Support

For issues or questions:
1. Check `SALES_MODULE_CRITICAL_ISSUES.md` for technical details
2. Check `SALES_MODULE_IMPLEMENTATION_COMPLETE.md` for implementation details
3. Check `SALES_MODULE_EXECUTIVE_SUMMARY.md` for high-level overview
4. Review StockLedgerService code: `backend/src/common/services/stock-ledger.service.ts`
5. Review POS Service code: `backend/src/pos/pos.service.ts`
