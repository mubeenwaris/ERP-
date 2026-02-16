# Material Transfer - Quick Testing & Verification Guide

**Date:** January 30, 2026  
**Purpose:** Verify all fixes are working correctly

---

## ✅ Quick Testing Checklist

### Test 1: UI Label Updates ⭐ KEY TEST

**Steps:**
1. Navigate to: `http://localhost:3000/dashboard/factory/material-transfers/create`
2. Initially should show: "From Warehouse" / "To Warehouse"
3. Click on "Transfer Type" dropdown
4. Select "Warehouse to Plant"
5. **Expected Result:** Labels should change to "From Warehouse" / "To Plant"

**Verification:**
- ✅ Labels changed? YES → PASS
- ❌ Labels still show "To Warehouse"? NO → FAIL

---

### Test 2: Warehouse to Warehouse Transfer

**Setup:**
```
Transfer Type: Warehouse to Warehouse
From Warehouse: Main Storage (WH-001)
To Warehouse: Production Warehouse (WH-002)
Product: Raw Material A
Quantity: 100 units
```

**Steps:**
1. Fill form as above
2. Add item (Raw Material A, 100 units)
3. Submit
4. Approve transfer
5. Start transfer
6. Receive transfer

**Database Verification:**
```sql
-- Check stock balances after receive
SELECT warehouse_id, product_id, quantity 
FROM warehouse_stock_balances 
WHERE product_id = 'raw-material-a'
ORDER BY warehouse_id;

-- Expected: WH-001 reduced by 100, WH-002 increased by 100

-- Check stock ledger
SELECT * FROM stock_ledger 
WHERE reference_type = 'MATERIAL_TRANSFER' 
ORDER BY created_at DESC LIMIT 2;

-- Expected: Two entries - TRANSFER_OUT and TRANSFER_IN
```

**Result:** ✅ PASS if both entries exist with correct quantities

---

### Test 3: Warehouse to Plant Transfer ⭐ PRIMARY FIX

**Setup:**
```
Transfer Type: Warehouse to Plant ← KEY!
From Warehouse: Main Storage (WH-001)
To Plant: Plant A (PLANT-001)
Product: Raw Material B
Quantity: 50 units
```

**Steps:**
1. Select "Warehouse to Plant"
2. **Verify UI says:** "From Warehouse" / "To Plant" ✅
3. Fill form
4. Add item (Raw Material B, 50 units)
5. Submit
6. Check API response (DevTools → Network)

**Network Verification (DevTools):**
```json
{
  "transferType": "WAREHOUSE_TO_PLANT",
  "sourceLocationType": "WAREHOUSE",  // ✅ Correct
  "destinationLocationType": "PLANT",  // ✅ CORRECT (was hardcoded before)
  "sourceLocationId": "wh-001",
  "destinationLocationId": "plant-001"
}
```

**Continue Flow:**
1. Approve transfer
2. Start transfer
3. Receive transfer

**Database Verification:**
```sql
-- Check warehouse stock decreased
SELECT warehouse_id, quantity FROM warehouse_stock_balances 
WHERE warehouse_id = 'wh-001' AND product_id = 'raw-material-b';
-- Expected: qty reduced by 50

-- Check plant stock increased
SELECT warehouse_id, quantity FROM warehouse_stock_balances 
WHERE warehouse_id = 'plant-001' AND product_id = 'raw-material-b';
-- Expected: qty increased by 50

-- Check transfer ledger entries
SELECT transaction_type, quantity, warehouse_id FROM stock_ledger 
WHERE reference_type = 'MATERIAL_TRANSFER' 
ORDER BY created_at DESC LIMIT 2;
-- Expected: 
--   TRANSFER_OUT: -50, warehouse_id = wh-001
--   TRANSFER_IN: +50, warehouse_id = plant-001
```

**Result:** ✅ PASS if all quantities match and both warehouses updated

---

### Test 4: Plant to Warehouse Transfer

**Setup:**
```
Transfer Type: Plant to Warehouse ← Verify UI shows "From Plant"
From Plant: Plant A (PLANT-001)
To Warehouse: Main Storage (WH-001)
Product: Finished Product X
Quantity: 25 units
```

**Verification Steps:**
1. Select "Plant to Warehouse"
2. **Verify UI says:** "From Plant" / "To Warehouse" ✅
3. Verify API sends correct location types
4. Complete transfer workflow
5. Verify stock moved from plant to warehouse

**Result:** ✅ PASS

---

### Test 5: Plant to Plant Transfer

**Setup:**
```
Transfer Type: Plant to Plant ← Verify UI shows "From Plant" / "To Plant"
From Plant: Plant A (PLANT-001)
To Plant: Plant B (PLANT-002)
Product: Work in Progress (WIP-100)
Quantity: 30 units
```

**Verification:**
1. UI should show: "From Plant" / "To Plant" ✅
2. API should send: sourceLocationType='PLANT', destinationLocationType='PLANT' ✅
3. Complete transfer
4. Verify stock moved between plants

**Result:** ✅ PASS

---

## 🔍 Detailed Verification Process

### Step 1: Inspect UI in Browser

```html
<!-- Before Fix (Wrong): -->
<label>From Warehouse *</label>  <!-- Always "Warehouse" -->
<label>To Warehouse *</label>    <!-- Always "Warehouse" -->

<!-- After Fix (Correct): -->
<label>From {sourceLocationType} *</label>  <!-- Dynamic! -->
<label>To {destinationLocationType} *</label> <!-- Dynamic! -->
```

**How to check:**
1. Open browser DevTools (F12)
2. Elements tab
3. Navigate to Material Transfers → Create
4. Select "Warehouse to Plant"
5. Search for "To Plant" in HTML
6. Should find: `<label>To Plant *</label>`

**Result:** ✅ Found "To Plant" label = FIX WORKING

---

### Step 2: Inspect Network Requests

```
1. Open DevTools (F12)
2. Network tab
3. Create a Material Transfer
4. Look for POST request: /api/material-transfers
5. Click on it
6. Go to "Payload" or "Request Body"
7. Look for:
   - sourceLocationType: value should match transfer type
   - destinationLocationType: value should match transfer type
```

**Example - Warehouse to Plant:**
```json
{
  "transferType": "WAREHOUSE_TO_PLANT",
  "sourceLocationType": "WAREHOUSE",  ← ✅ Correct
  "destinationLocationType": "PLANT",  ← ✅ Correct (not hardcoded)
}
```

**Result:** ✅ Correct types = FIX WORKING

---

### Step 3: Inspect Database

**After completing a full transfer workflow:**

```bash
# Log into database
psql postgresql://user:password@localhost:5432/tenant_db

# Run verification queries:

-- Query 1: Check stock movements
SELECT 
  id,
  product_id,
  warehouse_id,
  quantity,
  transaction_type,
  reference_type,
  reference_id,
  created_at
FROM stock_ledger
WHERE reference_type = 'MATERIAL_TRANSFER'
ORDER BY created_at DESC
LIMIT 10;

-- Expected: Multiple entries showing TRANSFER_OUT and TRANSFER_IN
-- Check that warehouse_id is correct (not mismatched)

-- Query 2: Check current stock balances
SELECT 
  warehouse_id,
  product_id,
  quantity,
  available_quantity,
  reserved_quantity,
  updated_at
FROM warehouse_stock_balances
WHERE product_id = 'YOUR_PRODUCT_ID'
ORDER BY warehouse_id;

-- Expected: 
-- - Source warehouse: qty reduced
-- - Destination warehouse/plant: qty increased

-- Query 3: Check material transfer record
SELECT 
  id,
  transfer_number,
  status,
  source_location_type,
  source_location_id,
  destination_location_type,
  destination_location_id,
  created_at
FROM material_transfer
ORDER BY created_at DESC
LIMIT 5;

-- Expected: source_location_type and destination_location_type match transfer type
```

**Result:** ✅ All balances updated correctly = FIX WORKING

---

## 🎯 Complete Test Scenario

### Scenario: Transfer from Warehouse to Plant

**Setup:**
```
Warehouse: Main Storage (WH-001) - has 1000 units of Product A
Plant A (PLANT-001) - has 0 units of Product A
Goal: Transfer 100 units from warehouse to plant
```

**Before Fix (Would Fail):**
1. User selects "Warehouse to Plant"
2. Form still shows "From Warehouse" / "To Warehouse" ❌ Confusing
3. Form sends: sourceLocationType='WAREHOUSE', destinationLocationType='WAREHOUSE' ❌
4. Backend rejects: "Destination must be WAREHOUSE, but got PLANT" ❌
5. Transfer fails ❌

**After Fix (Works):**
1. User selects "Warehouse to Plant"
2. Form shows "From Warehouse" / "To Plant" ✅ Clear!
3. Form sends: sourceLocationType='WAREHOUSE', destinationLocationType='PLANT' ✅
4. Backend accepts and validates both ✅
5. Transfer created successfully ✅
6. After approval and start:
   - WH-001: 1000 - 100 = 900 ✅
   - PLANT-001: 0 + 100 = 100 ✅
7. Transfer received: Complete ✅

---

## 📋 Test Results Template

```
TEST DATE: _______________
TESTER: ___________________

Test 1: UI Label Updates
□ Warehouse to Warehouse: "From Warehouse" / "To Warehouse" ✅
□ Warehouse to Plant: "From Warehouse" / "To Plant" ✅
□ Plant to Warehouse: "From Plant" / "To Warehouse" ✅
□ Plant to Plant: "From Plant" / "To Plant" ✅
□ Department to Department: "From Department" / "To Department" ✅
RESULT: PASS / FAIL

Test 2: Network Request Verification
□ sourceLocationType = correct value ✅
□ destinationLocationType = correct value ✅
□ transferType = selected value ✅
RESULT: PASS / FAIL

Test 3: Database Updates
□ warehouse_stock_balances updated correctly ✅
□ stock_ledger entries created ✅
□ TRANSFER_OUT and TRANSFER_IN both present ✅
□ Quantities match expected values ✅
RESULT: PASS / FAIL

Test 4: Complete Transfer Workflow
□ Create transfer ✅
□ Approve transfer ✅
□ Start transfer (stock deducted) ✅
□ Receive transfer (stock added) ✅
RESULT: PASS / FAIL

OVERALL RESULT: PASS / FAIL
NOTES: _____________________
```

---

## 🚀 Quick Smoke Test (5 minutes)

```
1. Open browser → Material Transfers Create
2. Select "Warehouse to Plant"
3. Verify UI shows: "From Warehouse" / "To Plant"
   Result: ✅ PASS or ❌ FAIL
4. Fill form and submit
5. Open DevTools → Network
6. Check request body has correct location types
   Result: ✅ PASS or ❌ FAIL
7. Complete transfer workflow
8. Query database to check balances
   Result: ✅ PASS or ❌ FAIL

OVERALL: ✅ All tests passing = READY FOR PRODUCTION
```

---

## ⚠️ Common Issues & Solutions

### Issue 1: UI labels not changing
**Symptom:** Selecting "Warehouse to Plant" but labels still show "Warehouse"
**Cause:** Browser cache not cleared
**Solution:** 
```bash
1. Ctrl+Shift+Delete (or Cmd+Shift+Delete on Mac)
2. Clear cache and cookies
3. Refresh page
4. Try again
```

### Issue 2: Frontend code not updated
**Symptom:** UI labels still hardcoded
**Cause:** JavaScript not recompiled
**Solution:**
```bash
1. Stop dev server (Ctrl+C)
2. Delete .next folder: rm -rf .next
3. npm run dev (or yarn dev)
4. Wait for compilation
5. Try again
```

### Issue 3: Backend still rejecting transfers
**Symptom:** "Cannot transfer to Plant" error
**Cause:** Backend code needs restart
**Solution:**
```bash
1. Restart backend server
2. Clear any caches
3. Try transfer again
```

### Issue 4: Database shows wrong warehouse_id
**Symptom:** Stock updated in wrong warehouse
**Cause:** Old location type logic still running
**Solution:**
```bash
1. Verify frontend change is applied
2. Verify network request has correct location types
3. Check backend logs for location type processing
4. Clear database and test with fresh data
```

---

**Testing Status:** Ready for verification ✅
