# PHASE 1: ACCEPTANCE TEST GUIDE
## Foundation & Control - Validation Verification

**Purpose:** Verify that all Phase 1 enforcement rules work correctly  
**Scope:** Testing validation gates, error messages, and transaction safety  
**Duration:** ~2-3 hours for full test suite  
**Environment:** Staging environment (not production)

---

## 🧪 TEST SETUP

### Prerequisites:
1. Database is clean (no leftover test data)
2. Backend service is running
3. You have authenticated credentials (admin user)
4. Postman or similar REST client available
5. Database client for raw query verification

### Test Data Setup:
```sql
-- Create test locations
INSERT INTO locations (id, name, code) VALUES 
  ('loc-storage-1', 'Storage Location', 'STORAGE-LOC-1'),
  ('loc-dispatch-1', 'Dispatch Location', 'DISPATCH-LOC-1');

-- Create STORAGE warehouse
INSERT INTO warehouses (id, name, code, warehouse_type, location_id, total_capacity, available_capacity, status, is_active)
VALUES ('wh-storage-1', 'Raw Materials Warehouse', 'STORAGE-001', 'STORAGE', 'loc-storage-1', 10000, 10000, 'ACTIVE', true);

-- Create DISPATCH warehouse
INSERT INTO warehouses (id, name, code, warehouse_type, location_id, total_capacity, available_capacity, status, is_active)
VALUES ('wh-dispatch-1', 'Finished Goods Warehouse', 'DISPATCH-001', 'DISPATCH', 'loc-dispatch-1', 10000, 10000, 'ACTIVE', true);

-- Create zones
INSERT INTO warehouse_zones (id, warehouse_id, name, code, zone_type, total_capacity, available_capacity, is_active)
VALUES 
  ('zone-storage-1', 'wh-storage-1', 'Raw Materials', 'RAW-001', 'RAW_MATERIALS', 10000, 10000, true),
  ('zone-dispatch-1', 'wh-dispatch-1', 'Finished Goods', 'FG-001', 'FINISHED_GOODS', 10000, 10000, true);

-- Create test product
INSERT INTO products (id, name, sku, cost_price) VALUES 
  ('prod-1', 'Test Product', 'TEST-001', 100);

-- Create supplier
INSERT INTO suppliers (id, name, code, contact_person) VALUES 
  ('sup-1', 'Test Supplier', 'SUP-001', 'Supplier Contact');
```

---

## 🧪 TEST SUITE

### TEST 1: Cannot Receive Purchase into DISPATCH Warehouse
**Rule:** Only STORAGE warehouses can receive purchases  
**Expected Result:** ❌ REJECTED with explicit error

#### Steps:
1. Create purchase order:
   ```
   POST /purchases
   Body: {
     "supplierId": "sup-1",
     "items": [{
       "productId": "prod-1",
       "quantity": 100,
       "costPrice": 100
     }],
     "orderDate": "2026-01-29"
   }
   Response: 201 with purchaseId = "po-1"
   ```

2. Try to receive into DISPATCH warehouse:
   ```
   POST /purchases/po-1/mark-received
   Body: {
     "warehouseId": "wh-dispatch-1",  ← WRONG WAREHOUSE TYPE
     "zoneId": "zone-dispatch-1",
     "receivedItems": [{
       "itemId": "po-item-1",
       "acceptedQuantity": 100
     }],
     "receivedDate": "2026-01-29"
   }
   ```

#### Expected:
```
Status: 400 Bad Request
Response: {
  "message": "VALIDATION FAILED: Purchase Receipt can only be received into STORAGE warehouses. Warehouse \"Finished Goods Warehouse\" is type DISPATCH. DISPATCH warehouses are reserved for sales only."
}
```

#### Verification:
- ✓ Error contains "STORAGE warehouses"
- ✓ Error mentions warehouse type (DISPATCH)
- ✓ No purchase marked as RECEIVED
- ✓ No stock balance created

---

### TEST 2: Cannot Receive into Wrong Zone Type
**Rule:** STORAGE warehouses can only have RAW_MATERIALS or QUARANTINE zones  
**Expected Result:** ❌ REJECTED with explicit error

#### Steps:
1. Create purchase order (same as TEST 1)

2. Try to receive into STORAGE warehouse but FINISHED_GOODS zone:
   ```
   POST /purchases/po-2/mark-received
   Body: {
     "warehouseId": "wh-storage-1",   ← Correct warehouse
     "zoneId": "zone-dispatch-1",      ← WRONG ZONE TYPE
     "receivedItems": [{
       "itemId": "po-item-1",
       "acceptedQuantity": 100
     }],
     "receivedDate": "2026-01-29"
   }
   ```

#### Expected:
```
Status: 400 Bad Request
Response: {
  "message": "VALIDATION FAILED: Zone \"Finished Goods\" has type FINISHED_GOODS. STORAGE warehouses can only contain RAW_MATERIALS or QUARANTINE zones. Zone type mismatch."
}
```

#### Verification:
- ✓ Error mentions zone type mismatch
- ✓ Error explains valid zone types
- ✓ No purchase marked as RECEIVED
- ✓ No stock balance created

---

### TEST 3: Can Receive into Correct STORAGE + RAW_MATERIALS Zone
**Rule:** STORAGE + RAW_MATERIALS is correct path  
**Expected Result:** ✅ SUCCESS

#### Steps:
1. Create purchase order (same as TEST 1)

2. Receive into correct warehouse+zone:
   ```
   POST /purchases/po-3/mark-received
   Body: {
     "warehouseId": "wh-storage-1",    ← STORAGE warehouse
     "zoneId": "zone-storage-1",       ← RAW_MATERIALS zone
     "receivedItems": [{
       "itemId": "po-item-1",
       "acceptedQuantity": 100
     }],
     "receivedDate": "2026-01-29"
   }
   ```

#### Expected:
```
Status: 200 OK
Response: {
  "id": "po-3",
  "status": "RECEIVED",
  "items": [{...}],
  ...
}
```

#### Verification:
```sql
-- Verify stock balance created
SELECT * FROM warehouse_stock_balances 
WHERE warehouse_id = 'wh-storage-1' 
AND product_id = 'prod-1';
-- Expected: quantity = 100

-- Verify stock ledger entry created
SELECT * FROM stock_ledgers 
WHERE reference_type = 'PURCHASE' 
AND reference_id = 'po-3';
-- Expected: quantity = 100, type = IN
```

- ✓ Purchase status = RECEIVED
- ✓ warehouse_stock_balances.quantity = 100
- ✓ stock_ledger entry exists with type = IN
- ✓ No discrepancies between balance and ledger

---

### TEST 4: Cannot Complete Sale without Stock in DISPATCH
**Rule:** Sales require DISPATCH warehouse with stock  
**Expected Result:** ❌ REJECTED with explicit error

#### Steps:
1. Create sale with items (without deducting from dispatch):
   ```
   POST /pos/sales
   Body: {
     "locationId": "loc-dispatch-1",
     "customerId": null,
     "saleType": "DIRECT",
     "items": [{
       "productId": "prod-1",
       "itemType": "PRODUCT",
       "itemName": "Test Product",
       "quantity": 50,
       "unitPrice": 200
     }],
     "warehouseId": "wh-dispatch-1"  ← Empty dispatch warehouse
   }
   ```

#### Expected:
```
Status: 400 Bad Request (or 409 Conflict)
Response: {
  "message": "VALIDATION FAILED: Insufficient stock. Required: 50, Available: 0. Cannot proceed with stock deduction (would result in negative stock)."
}
OR
{
  "message": "Cannot complete sale. No stock found for material prod-1 in any warehouse. Required: 50"
}
```

#### Verification:
- ✓ Sale creation rejected if stock insufficient
- ✓ Error mentions insufficient stock
- ✓ No sale record created (or created as DRAFT, not COMPLETED)
- ✓ No stock deduction happened

---

### TEST 5: Cannot Complete Sale from STORAGE Warehouse
**Rule:** Sales can only come from DISPATCH warehouse  
**Expected Result:** ❌ REJECTED with explicit error

#### Setup:
```sql
-- Insert test batch into STORAGE warehouse
INSERT INTO warehouse_stock_balances (id, warehouse_id, zone_id, product_id, quantity, available_quantity)
VALUES ('bal-1', 'wh-storage-1', 'zone-storage-1', 'prod-1', 100, 100);
```

#### Steps:
1. Try to create sale from STORAGE:
   ```
   POST /pos/sales
   Body: {
     "locationId": "loc-storage-1",
     "customerId": null,
     "saleType": "DIRECT",
     "items": [{
       "productId": "prod-1",
       "quantity": 50,
       "unitPrice": 200
     }],
     "warehouseId": "wh-storage-1"  ← WRONG WAREHOUSE TYPE
   }
   ```

#### Expected (After Phase 2 integration):
```
Status: 400 Bad Request
Response: {
  "message": "VALIDATION FAILED: Sale can only be fulfilled from DISPATCH warehouses. Warehouse \"Raw Materials Warehouse\" is type STORAGE. STORAGE warehouses contain raw materials only."
}
```

#### Verification:
- ✓ Sale rejected when warehouse is STORAGE
- ✓ Stock in STORAGE not deducted
- ✓ Sale never created

---

### TEST 6: Cannot Fulfill Material Request without Approval
**Rule:** Material Request must be APPROVED before FULFILL  
**Expected Result:** ❌ REJECTED with explicit error

#### Setup:
```sql
-- Create material request in PENDING status
INSERT INTO material_requests (id, request_number, status, plant_id, required_date, requested_by_id)
VALUES ('mr-1', 'MR-001', 'PENDING', 'plant-1', '2026-02-01', 'user-1');

INSERT INTO material_request_items (id, request_id, material_id, requested_quantity, approved_quantity)
VALUES ('mri-1', 'mr-1', 'prod-1', 50, 0);
```

#### Steps:
1. Try to fulfill without approval:
   ```
   POST /material-requests/mr-1/fulfill
   Body: {
     "warehouseId": "wh-storage-1"
   }
   ```

#### Expected:
```
Status: 400 Bad Request
Response: {
  "message": "Can only fulfill material requests that are approved"
}
```

#### Verification:
- ✓ Fulfill rejected when status ≠ APPROVED
- ✓ No stock deducted from STORAGE
- ✓ Material request status still = PENDING
- ✓ No stock ledger entry created

---

### TEST 7: Can Fulfill Material Request after Approval
**Rule:** After approval, fulfillment deducts stock  
**Expected Result:** ✅ SUCCESS

#### Setup (continuing from TEST 6):
1. Approve the request:
   ```
   POST /material-requests/mr-1/approve
   Body: {
     "approverId": "user-admin-1",
     "comments": "Approved for production"
   }
   Response: 200 OK, status = APPROVED
   ```

2. Fulfill the request:
   ```
   POST /material-requests/mr-1/fulfill
   Body: {
     "warehouseId": "wh-storage-1"
   }
   ```

#### Expected:
```
Status: 200 OK
Response: {
  "id": "mr-1",
  "status": "FULFILLED",
  "items": [{...}],
  ...
}
```

#### Verification:
```sql
-- Check stock deducted from STORAGE
SELECT * FROM warehouse_stock_balances 
WHERE warehouse_id = 'wh-storage-1' AND product_id = 'prod-1';
-- Expected: quantity decreased by 50

-- Check stock ledger entry
SELECT * FROM stock_ledgers 
WHERE reference_type = 'MATERIAL_REQUEST' 
AND reference_id = 'mr-1';
-- Expected: quantity = -50 (OUT), type = OUT
```

- ✓ Material request status = FULFILLED
- ✓ Stock deducted from warehouse_stock_balances
- ✓ Stock ledger entry created with OUT type
- ✓ No discrepancies

---

### TEST 8: Cannot Deduct Stock Below Zero (Database Constraint)
**Rule:** warehouse_stock_balances.quantity >= 0 (DATABASE CONSTRAINT)  
**Expected Result:** ❌ REJECTED by database

#### Setup:
```sql
-- Create balance with 10 units
INSERT INTO warehouse_stock_balances (id, warehouse_id, zone_id, product_id, quantity, available_quantity)
VALUES ('bal-test', 'wh-storage-1', 'zone-storage-1', 'prod-1', 10, 10);
```

#### Steps:
1. Try to violate constraint directly (simulating application bug):
   ```sql
   UPDATE warehouse_stock_balances 
   SET quantity = -5 
   WHERE id = 'bal-test';
   ```

#### Expected:
```
ERROR: check constraint "check_positive_quantity" of relation "warehouse_stock_balances" is violated
```

#### Verification:
- ✓ Database rejects negative quantity
- ✓ Transaction rolls back
- ✓ Data integrity maintained even if app code has bug

---

### TEST 9: Stock Balance & Ledger Reconciliation
**Rule:** warehouse_stock_balances must match sum of stock_ledgers  
**Expected Result:** ✅ BALANCED

#### Setup:
Perform these operations in sequence:
1. Receive 200 units (TEST 3)
2. Approve and fulfill material request for 50 units (TEST 7)
3. *(Phase 2) Create sale for 30 units*

#### Verification:
```sql
-- Get final balance
SELECT quantity FROM warehouse_stock_balances 
WHERE warehouse_id = 'wh-storage-1' AND product_id = 'prod-1';
-- Expected: 120 (200 - 50 - 30)

-- Verify ledger entries sum to same
SELECT 
  SUM(CASE WHEN movement_type = 'IN' THEN quantity ELSE 0 END) as total_in,
  SUM(CASE WHEN movement_type = 'OUT' THEN quantity ELSE 0 END) as total_out,
  SUM(CASE WHEN movement_type = 'IN' THEN quantity 
      WHEN movement_type = 'OUT' THEN -quantity ELSE 0 END) as net_movement
FROM stock_ledgers
WHERE product_id = 'prod-1' AND warehouse_id = 'wh-storage-1';
-- Expected: total_in = 200, total_out = 80, net_movement = 120
```

- ✓ Balance = 120
- ✓ Ledger in = 200
- ✓ Ledger out = 80
- ✓ Net = 120 (matches balance)
- ✓ No discrepancies

---

### TEST 10: Error Messages Are Explicit
**Rule:** All validation errors must name the rule and reason  
**Expected Result:** ✅ ERRORS INCLUDE RULE NAME

#### Collect all errors from tests 1-9 and verify each contains:
1. "VALIDATION FAILED:" prefix
2. Rule name (e.g., "STORAGE warehouses", "cannot go negative")
3. Current state (e.g., "is type DISPATCH")
4. Expected state (e.g., "must be STORAGE")
5. Action (e.g., "REJECTED to prevent...")

#### Example Check:
```
✓ TEST 1 error: "VALIDATION FAILED: Purchase Receipt can only be received into STORAGE warehouses. Warehouse \"...\" is type DISPATCH. DISPATCH warehouses are reserved for sales only."
✓ TEST 4 error: "VALIDATION FAILED: Insufficient stock. Required: 50, Available: 0. Cannot proceed with stock deduction..."
✓ TEST 8 error: "check constraint \"check_positive_quantity\" ... is violated"
```

---

## 📋 TEST EXECUTION LOG

### Tester: ________________
### Date: ________________
### Environment: [ ] Dev [ ] Staging [ ] Production

| # | Test | Expected | Actual | Pass/Fail | Notes |
|---|---|---|---|---|---|
| 1 | Reject DISPATCH for receipt | 400 | | ✓/✗ | |
| 2 | Reject wrong zone type | 400 | | ✓/✗ | |
| 3 | Accept STORAGE + RAW | 200 | | ✓/✗ | |
| 4 | Reject empty DISPATCH | 400 | | ✓/✗ | |
| 5 | Reject STORAGE for sale | 400 | | ✓/✗ | |
| 6 | Reject unfulfilled MR | 400 | | ✓/✗ | |
| 7 | Accept approved MR | 200 | | ✓/✗ | |
| 8 | DB constraint blocks negative | ERROR | | ✓/✗ | |
| 9 | Ledger matches balance | ✓ | | ✓/✗ | |
| 10 | Errors explicit | ✓ | | ✓/✗ | |

### Summary:
- Total Tests: 10
- Passed: ___/10
- Failed: ___/10
- Blocked: ___/10

### Issues Found:
```
1. [CRITICAL/HIGH/MEDIUM/LOW] - Description
2. 
```

### Sign-off:
- Tester Name: ________________
- Signature: ________________
- Date: ________________

---

## 🔧 TROUBLESHOOTING

### Issue: "WarehouseValidationService not found"
**Solution:** 
1. Ensure `warehouse-validation.service.ts` was created
2. Add to `common.module.ts` providers
3. Restart backend service

### Issue: "Database constraint failed"
**Solution:**
1. Run migration: `npx prisma migrate deploy`
2. Check for existing negative quantities
3. If found, fix manually or skip migration and Phase 1

### Issue: "Test data not inserting"
**Solution:**
1. Verify IDs don't conflict with existing data
2. Check foreign key relationships
3. Ensure tenant_id matches if using multi-tenant

---

## ✅ SIGN-OFF CHECKLIST

Before marking Phase 1 complete:

- [ ] All 10 tests passed
- [ ] No critical issues found
- [ ] Error messages verified as explicit
- [ ] Database constraints working
- [ ] Stock ledger reconciliation correct
- [ ] Tester sign-off obtained
- [ ] Results documented
- [ ] Issues logged in Jira (if any)
- [ ] Ready for Phase 2 integration

---

**END OF ACCEPTANCE TEST GUIDE**
