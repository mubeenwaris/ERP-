# PHASE 1 - MANUAL UI TESTING GUIDE
## Complete Step-by-Step Procedures for QA Testing

**Document Purpose:** Detailed manual testing procedures for Phase 1 rules on the UI  
**Target Users:** QA Engineers, Product Testers, System Verifiers  
**Test Environment:** Staging (Docker containers running locally)  
**Execution Time:** 3-4 hours for complete testing  
**Status:** Ready for QA execution

---

## 📋 TABLE OF CONTENTS

1. [Test Environment Setup](#test-environment-setup)
2. [Test Data Preparation](#test-data-preparation)
3. [Rule 1 Manual Tests - Warehouse Type Segregation](#rule-1-manual-tests---warehouse-type-segregation)
4. [Rule 2 Manual Tests - Stock Deduction Before Profit](#rule-2-manual-tests---stock-deduction-before-profit)
5. [Rule 3 Manual Tests - Material Request Approval](#rule-3-manual-tests---material-request-approval)
6. [Rule 4 Manual Tests - No Negative Stock](#rule-4-manual-tests---no-negative-stock)
7. [Error Message Verification](#error-message-verification)
8. [Sign-Off Checklist](#sign-off-checklist)
9. [Troubleshooting](#troubleshooting)

---

## 🔧 TEST ENVIRONMENT SETUP

### Prerequisites
- Docker containers running locally
- Backend API accessible at `http://localhost:5000`
- Frontend running (or accessible via staging URL)
- Admin/QA user credentials available
- Database with test data loaded

### Step 0: Verify Backend is Running

1. Open PowerShell/Terminal
2. Run: `docker compose ps`
3. Expected: Both `backend` and `db` containers show "Up" status
4. Access API health check: `http://localhost:5000/api/health` (if endpoint exists)
5. Check backend logs: `docker compose logs backend --tail=20`

**Status Check:**
- ✓ Backend container running
- ✓ Database accessible
- ✓ No startup errors in logs

---

## 📊 TEST DATA PREPARATION

### Required Test Data Setup

Before running tests, ensure the following data exists in the system:

#### A. Warehouse Setup

**STORAGE Warehouse (for receiving purchases):**
- Name: `STORAGE_WH_TEST`
- Type: `STORAGE`
- Status: Active
- Zones:
  - Zone 1: `RAW_MATERIALS` type, capacity 1000 units
  - Zone 2: `QUARANTINE` type, capacity 500 units

**DISPATCH Warehouse (for sales):**
- Name: `DISPATCH_WH_TEST`
- Type: `DISPATCH`
- Status: Active
- Zones:
  - Zone 1: `FINISHED_GOODS` type, capacity 2000 units

**Invalid Warehouse (for error testing):**
- Name: `DISPATCH_WH_INVALID`
- Type: `DISPATCH`
- Status: Active
- Zones:
  - Zone 1: `RAW_MATERIALS` type (WRONG - DISPATCH should not have this)

#### B. Product Setup

**Product 1 - Raw Material:**
```
SKU: RAW-001
Name: Raw Steel Coils
Category: Raw Materials
Unit Price: 1000
Cost Price: 800
Stock: 0 (will be filled by purchase)
```

**Product 2 - Finished Goods:**
```
SKU: FG-001
Name: Steel Pipes
Category: Finished Goods
Unit Price: 2000
Cost Price: 1200
Stock: 0 (will be filled by production)
```

**Product 3 - For Overselling Test:**
```
SKU: TEST-OVERSTOCK
Name: Test Stock Product
Category: Mixed
Unit Price: 500
Cost Price: 300
Stock: 50 (pre-loaded)
```

#### C. User Setup

**Admin User:**
- Email: `admin@test.com`
- Password: `AdminTest@123`
- Role: Admin
- Permissions: All

**QA Tester User:**
- Email: `qa@test.com`
- Password: `QATest@123`
- Role: Sales Manager
- Permissions: Create Purchase, Create Sale, Create Material Request

---

## ✅ RULE 1 MANUAL TESTS - WAREHOUSE TYPE SEGREGATION

### What This Rule Tests
- Only STORAGE warehouses can receive purchases
- Only DISPATCH warehouses can serve sales
- Zone types must match warehouse types

---

### TEST 1.1: Receive Purchase to STORAGE Warehouse ✓ SHOULD SUCCEED

**Test Name:** Purchase Receipt to Correct Warehouse Type  
**Expected Result:** Success - Purchase marked as received  
**Time:** 5 minutes

#### Steps:

1. **Login to System**
   - Navigate to: `http://localhost:5000` or staging URL
   - Login with QA user credentials
   - Verify you're logged in (username visible in header)

2. **Create a Purchase Order**
   - Click: "Purchases" → "Create Purchase"
   - Fill details:
     - Supplier: Select any active supplier
     - Item: `RAW-001` (Raw Steel Coils)
     - Quantity: 100
     - Unit Price: 1000
     - Delivery Date: Today + 5 days
   - Click: "Create Purchase"
   - **Note the Purchase ID** (e.g., `PO-2026-00123`)

3. **Receive Purchase into STORAGE Warehouse**
   - Click: "Purchases" → "View Purchases"
   - Find the purchase you just created
   - Click: "Receive" or "Mark as Received"
   - Select Warehouse: `STORAGE_WH_TEST`
   - Select Zone: `RAW_MATERIALS` (under STORAGE)
   - Quantity Received: 100
   - Click: "Confirm Receipt"

4. **Verify Success**
   - ✓ Page shows success message
   - ✓ Purchase status changes to "RECEIVED"
   - ✓ Stock of RAW-001 increases by 100 in STORAGE_WH_TEST / RAW_MATERIALS zone
   - ✓ StockLedger entry created with:
     - Product: RAW-001
     - Quantity: 100
     - Warehouse: STORAGE_WH_TEST
     - Zone: RAW_MATERIALS
     - Reference Type: PURCHASE
     - Transaction Type: IN

#### Database Verification (Optional):
```sql
-- Verify stock was updated
SELECT * FROM warehouse_stock_balances 
WHERE product_id = 'RAW-001-ID' 
AND warehouse_id = 'STORAGE_WH_TEST-ID'
AND zone_id = 'RAW_MATERIALS-ID';

-- Verify stock ledger entry
SELECT * FROM stock_ledgers 
WHERE reference_id = 'PO-2026-00123'
AND reference_type = 'PURCHASE'
AND transaction_type = 'IN';
```

#### Sign-Off:
- Tester: ________________
- Date: ________________
- Result: ☐ PASS ☐ FAIL

---

### TEST 1.2: Receive Purchase to DISPATCH Warehouse ✗ SHOULD FAIL

**Test Name:** Purchase Receipt to Wrong Warehouse Type  
**Expected Result:** Failure - Explicit error message  
**Time:** 5 minutes

#### Steps:

1. **Create Another Purchase**
   - Click: "Purchases" → "Create Purchase"
   - Fill details:
     - Supplier: Any active supplier
     - Item: `RAW-001` (Raw Steel Coils)
     - Quantity: 50
     - Unit Price: 1000
   - Click: "Create Purchase"
   - Note the Purchase ID

2. **Attempt to Receive to DISPATCH Warehouse**
   - Click: "Purchases" → "View Purchases"
   - Find the new purchase
   - Click: "Receive" or "Mark as Received"
   - Select Warehouse: `DISPATCH_WH_TEST` (WRONG - this is DISPATCH type)
   - Click: "Confirm Receipt"

3. **Verify Error Message**
   - ✓ Error message appears (red banner or modal)
   - ✓ Error contains: "STORAGE warehouse" or "Warehouse type mismatch"
   - ✓ Error explicitly states: "DISPATCH warehouses cannot receive purchases"
   - ✓ Purchase status REMAINS "PENDING" (not changed to RECEIVED)
   - ✓ No stock movement occurs

#### Expected Error Messages:
```
"VALIDATION FAILED: Warehouse DISPATCH_WH_TEST is type DISPATCH. 
STORAGE warehouses are required for purchase receipt. 
Warehouse type segregation enforced."
```

#### Sign-Off:
- Tester: ________________
- Date: ________________
- Result: ☐ PASS ☐ FAIL

---

### TEST 1.3: Verify Zone Type Mismatch Detection

**Test Name:** Zone Type Validation  
**Expected Result:** Failure - Zone type doesn't match warehouse type  
**Time:** 5 minutes

#### Steps:

1. **Create Purchase for Zone Validation Test**
   - Create new purchase for `RAW-001`, Qty: 75
   - Note the Purchase ID

2. **Attempt to Receive to Wrong Zone Type**
   - Click: "Receive"
   - Select Warehouse: `DISPATCH_WH_INVALID` (has RAW_MATERIALS zone - wrong!)
   - Select Zone: `RAW_MATERIALS` (zone type exists but warehouse is DISPATCH)
   - Click: "Confirm Receipt"

3. **Verify Zone Validation Error**
   - ✓ Error message appears
   - ✓ Error mentions: "Zone type mismatch" or "Zone incompatible with warehouse"
   - ✓ States: "DISPATCH warehouses can only contain FINISHED_GOODS zones"
   - ✓ Purchase NOT received

#### Expected Error:
```
"VALIDATION FAILED: Zone has type RAW_MATERIALS. 
DISPATCH warehouses can only contain FINISHED_GOODS zones. 
Zone type mismatch."
```

#### Sign-Off:
- Tester: ________________
- Date: ________________
- Result: ☐ PASS ☐ FAIL

---

## ✅ RULE 2 MANUAL TESTS - STOCK DEDUCTION BEFORE PROFIT

### What This Rule Tests
- Sales cannot complete without stock deduction
- StockLedger must have OUT entry for each sale
- Profit validation framework is in place

**Note:** Phase 1 implements the framework. Phase 2 will enforce strict integration.

---

### TEST 2.1: Create Sale with Available Stock

**Test Name:** Sale Creation with Sufficient Stock  
**Expected Result:** Success - Sale created and stock reduced  
**Time:** 10 minutes

#### Prerequisites:
- STORAGE_WH_TEST has RAW-001 with stock of 100 (from Test 1.1)
- Transfer 50 units from STORAGE to DISPATCH warehouse manually (via inventory module)
  - Or: Create production batch of FG-001 with finished goods

#### Steps:

1. **Verify Stock Availability in DISPATCH Warehouse**
   - Click: "Inventory" or "Warehouses"
   - Navigate to: `DISPATCH_WH_TEST`
   - Check zone `FINISHED_GOODS` has available stock
   - If not, manually transfer 50 units from STORAGE

2. **Create a Sale**
   - Click: "Sales" → "Create Sale"
   - Select Customer: Any active customer
   - Add Item:
     - Product: `FG-001` (Finished Goods)
     - Quantity: 20
     - Unit Price: 2000
   - Click: "Calculate Total"
   - Verify subtotal shows: 40,000
   - Click: "Create Sale"
   - **Note the Sale ID** (e.g., `SALE-2026-00456`)

3. **Complete the Sale**
   - Sale should be created with status "PENDING"
   - Click: "Complete Sale" or "Finalize"
   - System should:
     - Reduce stock by 20 units
     - Create StockLedger entry with transaction_type = 'OUT'
     - Allow profit calculation

4. **Verify Stock Deduction**
   - ✓ Sale status changes to "COMPLETED"
   - ✓ Stock of FG-001 in DISPATCH_WH_TEST decreases by 20
   - ✓ StockLedger shows OUT entry for the sale
   - ✓ Profit can be calculated/viewed

#### Database Verification:
```sql
-- Verify stock deduction
SELECT * FROM warehouse_stock_balances 
WHERE product_id = 'FG-001-ID' 
AND warehouse_id = 'DISPATCH_WH_TEST-ID';

-- Verify stock ledger OUT entry
SELECT * FROM stock_ledgers 
WHERE reference_id = 'SALE-2026-00456'
AND reference_type = 'SALE'
AND transaction_type = 'OUT';
```

#### Sign-Off:
- Tester: ________________
- Date: ________________
- Result: ☐ PASS ☐ FAIL

---

### TEST 2.2: Attempt Sale Without Stock

**Test Name:** Sale Creation Without Sufficient Stock  
**Expected Result:** Failure - Sale rejected due to insufficient stock  
**Time:** 5 minutes

#### Steps:

1. **Create Sale for Non-Existent Stock**
   - Click: "Sales" → "Create Sale"
   - Select Customer: Any customer
   - Add Item:
     - Product: `FG-001`
     - Quantity: 10000 (unrealistic/unavailable)
   - Click: "Create Sale"

2. **Verify Stock Validation Error**
   - ✓ Error message appears
   - ✓ Error states: "Insufficient stock available"
   - ✓ Shows available quantity vs requested
   - ✓ Sale is NOT created
   - ✓ No stock movement occurs

#### Expected Error:
```
"VALIDATION FAILED: Insufficient stock for product FG-001. 
Available: 30, Requested: 10000. 
Deduct stock first from warehouse."
```

#### Sign-Off:
- Tester: ________________
- Date: ________________
- Result: ☐ PASS ☐ FAIL

---

### TEST 2.3: Verify StockLedger Entry for Each Sale

**Test Name:** Audit Trail - StockLedger Reconciliation  
**Expected Result:** Each completed sale has corresponding OUT entry  
**Time:** 5 minutes

#### Steps:

1. **View Sale History**
   - Click: "Sales" → "All Sales"
   - Filter: Status = "COMPLETED"
   - Note 2-3 completed sale IDs

2. **Check StockLedger**
   - Click: "Reports" → "Stock Ledger" or "Stock Transactions"
   - Filter: Reference Type = "SALE"
   - Filter: Transaction Type = "OUT"

3. **Verify Reconciliation**
   - ✓ For each COMPLETED sale, there's a matching OUT entry
   - ✓ Quantity in StockLedger matches sale quantity
   - ✓ Timestamp is after sale completion time
   - ✓ User who completed sale is recorded

#### Manual Check:
```
Completed Sales:
1. SALE-001: 20 units → StockLedger shows OUT: 20 units ✓
2. SALE-002: 15 units → StockLedger shows OUT: 15 units ✓
3. SALE-003: 10 units → StockLedger shows OUT: 10 units ✓
```

#### Sign-Off:
- Tester: ________________
- Date: ________________
- Result: ☐ PASS ☐ FAIL

---

## ✅ RULE 3 MANUAL TESTS - MATERIAL REQUEST APPROVAL

### What This Rule Tests
- Material requests must be APPROVED before FULFILLED
- Only approved requests can consume storage stock
- System prevents fulfillment of pending/rejected requests

---

### TEST 3.1: Create and Approve Material Request

**Test Name:** Material Request Approval Workflow  
**Expected Result:** Success - MR created, approved, then fulfilled  
**Time:** 10 minutes

#### Prerequisites:
- STORAGE_WH_TEST has stock of RAW-001 (from Test 1.1)

#### Steps:

1. **Create Material Request**
   - Click: "Materials" → "Create Material Request"
   - Fill details:
     - Product: `RAW-001`
     - Requested Quantity: 25
     - Required By: Tomorrow
     - Request Reason: "For Production Batch 001"
   - Click: "Submit Request"
   - **Note MR ID** (e.g., `MR-2026-00789`)
   - ✓ MR created with status: "PENDING"

2. **View Material Request**
   - Click: "Materials" → "Material Requests"
   - Find the MR you created
   - Status shows: "PENDING" (orange badge)

3. **Attempt Fulfillment Without Approval**
   - Click on the MR
   - Click: "Fulfill" button
   - **Expected:** Button disabled OR error message appears
   - Error should state: "MR must be approved before fulfillment"

4. **Approve Material Request**
   - Return to MR list
   - Click on the MR
   - Click: "Approve" button
   - Select Approver: Admin user
   - Add Approval Notes: "Approved for production"
   - Click: "Confirm Approval"
   - ✓ Status changes to: "APPROVED" (green badge)

5. **Fulfill Approved Material Request**
   - Click: "Fulfill" button
   - Select Source Warehouse: `STORAGE_WH_TEST`
   - Select Source Zone: `RAW_MATERIALS`
   - Quantity to Fulfill: 25
   - Click: "Confirm Fulfillment"
   - ✓ Status changes to: "FULFILLED"
   - ✓ Stock reduced in STORAGE_WH_TEST by 25 units

6. **Verify Stock Deduction**
   - Click: "Inventory"
   - Navigate to: `STORAGE_WH_TEST` → `RAW_MATERIALS`
   - ✓ Stock of RAW-001 decreased by 25
   - ✓ StockLedger shows OUT entry with reference_type = 'MATERIAL_REQUEST'

#### Database Verification:
```sql
-- Verify MR status progression
SELECT id, status, created_at, approved_at FROM material_requests 
WHERE id = 'MR-2026-00789';

-- Verify stock deduction
SELECT * FROM stock_ledgers 
WHERE reference_id = 'MR-2026-00789'
AND reference_type = 'MATERIAL_REQUEST'
AND transaction_type = 'OUT';
```

#### Sign-Off:
- Tester: ________________
- Date: ________________
- Result: ☐ PASS ☐ FAIL

---

### TEST 3.2: Reject Material Request (Cannot Fulfill)

**Test Name:** Rejected MR Prevents Fulfillment  
**Expected Result:** Rejected MR cannot be fulfilled  
**Time:** 5 minutes

#### Steps:

1. **Create Material Request**
   - Create new MR for `RAW-001`, Qty: 30
   - Note MR ID

2. **Reject the Material Request**
   - Click: "Approve" (shows approval dialog)
   - Select: "Reject"
   - Add Rejection Reason: "Not needed this period"
   - Click: "Confirm Rejection"
   - ✓ Status changes to: "REJECTED"

3. **Attempt to Fulfill Rejected MR**
   - Click: "Fulfill" button
   - Expected: Button disabled OR error message
   - Error should state: "Cannot fulfill rejected material request"

4. **Verify No Stock Movement**
   - Check Inventory: No stock of RAW-001 was deducted
   - Check StockLedger: No entry for this MR

#### Sign-Off:
- Tester: ________________
- Date: ________________
- Result: ☐ PASS ☐ FAIL

---

## ✅ RULE 4 MANUAL TESTS - NO NEGATIVE STOCK

### What This Rule Tests
- Stock quantities can NEVER go negative
- Database constraints prevent corruption
- Application validation prevents overselling

---

### TEST 4.1: Overselling Prevention at Application Level

**Test Name:** System Rejects Overselling  
**Expected Result:** Sale quantity exceeds stock - rejected  
**Time:** 5 minutes

#### Prerequisites:
- Product `TEST-OVERSTOCK` has stock of 50 units

#### Steps:

1. **Check Product Stock**
   - Click: "Inventory" or "Products"
   - Find: `TEST-OVERSTOCK`
   - Current Stock: 50 units

2. **Attempt to Create Sale Exceeding Stock**
   - Click: "Sales" → "Create Sale"
   - Add Item:
     - Product: `TEST-OVERSTOCK`
     - Quantity: 75 (exceeds available 50)
   - Click: "Create Sale"

3. **Verify Overselling Prevention**
   - ✓ Error message appears: "Insufficient stock"
   - ✓ Shows: "Available: 50, Requested: 75"
   - ✓ Sale is NOT created
   - ✓ Stock remains at 50

#### Expected Error:
```
"VALIDATION FAILED: Insufficient stock for product TEST-OVERSTOCK. 
Available: 50, Requested: 75. 
Available quantity is less than requested quantity."
```

#### Sign-Off:
- Tester: ________________
- Date: ________________
- Result: ☐ PASS ☐ FAIL

---

### TEST 4.2: Database Constraint Verification (Optional - Technical)

**Test Name:** Database-Level Negative Stock Prevention  
**Expected Result:** Database rejects any negative stock insert  
**Time:** 10 minutes (optional)

#### Prerequisites:
- Direct database access required
- DBA/Technical tester only

#### Steps:

1. **Attempt Direct SQL Update to Negative**
   ```sql
   -- Get a product/warehouse combination
   SELECT id FROM warehouse_stock_balances LIMIT 1;
   
   -- Try to set quantity to -10
   UPDATE warehouse_stock_balances 
   SET quantity = -10 
   WHERE id = 'some-id';
   ```

2. **Verify CHECK Constraint Blocks It**
   - ✓ SQL error appears:
     ```
     ERROR: new row for relation "warehouse_stock_balances" 
     violates check constraint "warehouse_stock_balances_quantity_check"
     ```
   - ✓ Update is ROLLED BACK
   - ✓ Quantity remains unchanged

3. **Verify All Constraints**
   ```sql
   -- List all CHECK constraints on warehouse_stock_balances
   SELECT constraint_name 
   FROM information_schema.table_constraints 
   WHERE table_name = 'warehouse_stock_balances' 
   AND constraint_type = 'CHECK';
   ```

   Expected constraints:
   - `warehouse_stock_balances_quantity_check` (quantity >= 0)
   - `warehouse_stock_balances_reserved_check` (reserved_quantity >= 0)
   - `warehouse_stock_balances_available_check` (available_quantity >= 0)

#### Sign-Off:
- Tester: ________________
- Date: ________________
- Result: ☐ PASS ☐ FAIL ☐ N/A

---

### TEST 4.3: Stock Reconciliation Report

**Test Name:** Stock Balance Audit - No Negative Records  
**Expected Result:** All stock quantities are non-negative  
**Time:** 5 minutes

#### Steps:

1. **Run Stock Balance Report**
   - Click: "Reports" → "Stock Balances" or "Inventory Summary"
   - Filter: All warehouses, all zones
   - Sort by: Quantity (ascending)

2. **Verify No Negative Values**
   - ✓ All quantities shown are >= 0
   - ✓ No red flags or warnings for negative stock
   - ✓ Totals reconcile with sum of all entries

3. **Check Specific Balances**
   - Look for products with low/zero stock
   - Verify they show 0, not negative values
   - Examples:
     ```
     RAW-001:    50 units ✓
     FG-001:     25 units ✓
     TEST-OLD:    0 units ✓ (not -5)
     ```

#### Database Verification:
```sql
-- Count negative stock records (should be 0)
SELECT COUNT(*) as negative_count FROM warehouse_stock_balances 
WHERE quantity < 0 
OR reserved_quantity < 0 
OR available_quantity < 0;

-- Should return: 0
```

#### Sign-Off:
- Tester: ________________
- Date: ________________
- Result: ☐ PASS ☐ FAIL

---

## 📝 ERROR MESSAGE VERIFICATION

All error messages must be explicit and follow the pattern:
```
"VALIDATION FAILED: [Problem Statement]. 
[Current State]. 
[Expected State or Action Required]."
```

### Message Validation Checklist

For each error message encountered during tests:

#### ✓ Rule 1 Errors (Warehouse Type)
- [ ] Contains: "VALIDATION FAILED"
- [ ] Mentions warehouse name: "Warehouse X is type Y"
- [ ] States expected type: "STORAGE warehouses are required"
- [ ] Shows rule: "Warehouse type segregation enforced"

**Example:**
```
VALIDATION FAILED: Warehouse DISPATCH_WH_TEST is type DISPATCH. 
STORAGE warehouses are required for purchase receipt. 
Warehouse type segregation enforced.
```

#### ✓ Rule 2 Errors (Stock Deduction)
- [ ] Contains: "Insufficient stock"
- [ ] Shows available: "Available: X"
- [ ] Shows requested: "Requested: Y"
- [ ] Actionable: Explains how to fix (deduct stock first)

**Example:**
```
VALIDATION FAILED: Insufficient stock for product FG-001. 
Available: 30, Requested: 50. 
Reduce quantity or transfer stock to warehouse.
```

#### ✓ Rule 3 Errors (MR Approval)
- [ ] Contains: "approved" keyword
- [ ] States current status
- [ ] Explains requirement: "must be APPROVED"
- [ ] Prevents action on wrong status

**Example:**
```
VALIDATION FAILED: Material request is PENDING. 
Only APPROVED material requests can be fulfilled. 
Get approval from manager first.
```

#### ✓ Rule 4 Errors (Negative Stock)
- [ ] Database: Mentions "check constraint"
- [ ] Application: "Cannot reduce below zero"
- [ ] Shows current: "Current stock: X"
- [ ] Prevents transaction

**Example:**
```
VALIDATION FAILED: Cannot deduct 50 units. 
Current stock for RAW-001 is 45 units. 
Requested deduction would result in negative stock.
```

### Sign-Off Checklist
- [ ] All error messages are clear and explicit
- [ ] No generic error messages (e.g., "Operation failed")
- [ ] Error messages mention the rule being enforced
- [ ] Error messages include current state and expected state
- [ ] Error messages are customer/user friendly

**Tester:** ________________  
**Date:** ________________

---

## 📋 SIGN-OFF CHECKLIST

### Test Execution Summary

| Test ID | Test Name | Expected | Actual | Status | Notes |
|---------|-----------|----------|--------|--------|-------|
| 1.1 | Purchase to STORAGE warehouse | ✓ Success | ☐ Pass ☐ Fail | | |
| 1.2 | Purchase to DISPATCH warehouse | ✗ Error | ☐ Pass ☐ Fail | | |
| 1.3 | Zone type mismatch | ✗ Error | ☐ Pass ☐ Fail | | |
| 2.1 | Sale with available stock | ✓ Success | ☐ Pass ☐ Fail | | |
| 2.2 | Sale without stock | ✗ Error | ☐ Pass ☐ Fail | | |
| 2.3 | StockLedger reconciliation | ✓ Verified | ☐ Pass ☐ Fail | | |
| 3.1 | MR approval workflow | ✓ Success | ☐ Pass ☐ Fail | | |
| 3.2 | Rejected MR fulfillment | ✗ Prevented | ☐ Pass ☐ Fail | | |
| 4.1 | Overselling prevention | ✗ Error | ☐ Pass ☐ Fail | | |
| 4.2 | DB constraint check | ✗ Error | ☐ Pass ☐ Fail | ☐ Optional |
| 4.3 | Stock reconciliation | ✓ Verified | ☐ Pass ☐ Fail | | |

### Overall Test Results

**Total Tests:** 11 (10 required, 1 optional)  
**Tests Passed:** ______ / 10  
**Tests Failed:** ______ / 10  
**Optional Tests Passed:** ______ / 1  

### Pass/Fail Criteria

**PASS Criteria:**
- ✅ All 10 required tests PASS
- ✅ All error messages are explicit (contain rule name + state + action)
- ✅ No negative stock found in database
- ✅ StockLedger reconciles with all transactions
- ✅ Warehouse type segregation enforced

**FAIL Criteria:**
- ❌ Any required test fails
- ❌ Error messages are generic or unclear
- ❌ Negative stock appears in database
- ❌ Stock movements are not logged in StockLedger
- ❌ Validation rules not enforced on UI

### Final Sign-Off

**Overall Status:** ☐ PASS (All requirements met) | ☐ FAIL (Blockers found)

**QA Tester Name:** ________________________  
**Signature:** ________________________  
**Date:** ________________________  
**Time Spent:** __________ hours  

**Senior QA/Product Manager Review:**

**Reviewer Name:** ________________________  
**Signature:** ________________________  
**Date:** ________________________  
**Comments:** ___________________________________________________________________________

### Issues Found (If Any)

#### Issue 1:
- **Rule Affected:** (1/2/3/4)
- **Severity:** ☐ Critical ☐ High ☐ Medium ☐ Low
- **Description:** 
- **Steps to Reproduce:** 
- **Expected Behavior:** 
- **Actual Behavior:** 
- **Assigned To:** 
- **Status:** ☐ Open ☐ In Progress ☐ Fixed ☐ Closed

---

## 🔧 TROUBLESHOOTING

### Common Issues During Testing

#### Issue: Backend not responding (http://localhost:5000 returns error)
**Solution:**
```powershell
# Check if containers are running
docker compose ps

# If not running, start them
docker compose up -d

# Check logs
docker compose logs backend --tail=50
```

#### Issue: Login fails with credentials
**Solution:**
- Verify credentials are correct (check test data setup)
- Clear browser cookies: Ctrl+Shift+Delete → Clear All
- Check if admin user exists in database:
  ```sql
  SELECT email, role FROM users WHERE email = 'admin@test.com';
  ```

#### Issue: Warehouse not appearing in dropdown
**Solution:**
- Verify warehouse exists and is marked active:
  ```sql
  SELECT id, name, type, is_active FROM warehouses WHERE name = 'STORAGE_WH_TEST';
  ```
- If not found, create it via UI or run setup script

#### Issue: Stock not updating after purchase/sale
**Solution:**
- Verify backend logs for errors:
  ```powershell
  docker compose logs backend --tail=100
  ```
- Check database transaction completed:
  ```sql
  SELECT * FROM warehouse_stock_balances WHERE product_id = 'RAW-001-ID';
  ```
- Restart backend and retry:
  ```powershell
  docker compose restart backend
  ```

#### Issue: Error message not showing (blank error)
**Solution:**
- Check browser console (F12 → Console tab) for JavaScript errors
- Check backend logs:
  ```powershell
  docker compose logs backend --tail=20
  ```
- Verify API endpoint returns error response:
  ```
  POST /api/purchases/{id}/receive
  Response: Check status code and message
  ```

#### Issue: Test data not loading
**Solution:**
- Run database setup script:
  ```sql
  -- Execute test data SQL (provided in PHASE_1_ACCEPTANCE_TESTS.md)
  ```
- Or manually create via UI following test data setup section

---

## 📞 SUPPORT

**Questions or Issues During Testing?**

1. Check this troubleshooting section first
2. Review PHASE_1_IMPLEMENTATION_COMPLETE.md for technical details
3. Check backend logs: `docker compose logs backend --tail=50`
4. Check database: Run provided SQL queries
5. Contact dev team with specific error messages

---

## 📊 TEST EXECUTION RECORD

**Session:** Phase 1 Manual UI Testing  
**Tester:** ________________________  
**Date:** ________________________  
**Duration:** __________ hours  
**Environment:** Staging (Docker Local)  

**Pre-Test Checks:**
- [ ] Backend running (docker compose ps shows both containers UP)
- [ ] Test data loaded (warehouses, products, users exist)
- [ ] UI accessible (can login successfully)
- [ ] Database accessible (can query tables)

**Test Execution:**
- [ ] Test 1.1 completed
- [ ] Test 1.2 completed
- [ ] Test 1.3 completed
- [ ] Test 2.1 completed
- [ ] Test 2.2 completed
- [ ] Test 2.3 completed
- [ ] Test 3.1 completed
- [ ] Test 3.2 completed
- [ ] Test 4.1 completed
- [ ] Test 4.2 completed (optional)
- [ ] Test 4.3 completed

**Post-Test Verification:**
- [ ] Error messages verified
- [ ] All pass/fail criteria checked
- [ ] Issues documented
- [ ] Sign-off completed

---

**END OF PHASE 1 MANUAL UI TESTING GUIDE**

This guide is ready for QA execution. Print or save for reference during testing.
