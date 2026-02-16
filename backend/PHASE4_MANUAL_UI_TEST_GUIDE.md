# Phase 4 - Manual UI Testing Guide
## Complete Step-by-Step Testing Instructions

---

## 📋 **PREREQUISITES**

Before starting, ensure you have:
- ✅ Logged in as Admin or Manager
- ✅ At least 1 Product created
- ✅ At least 1 Warehouse created
- ✅ At least 1 Zone created (optional but recommended)
- ✅ Backend running and accessible
- ✅ Frontend running on `http://localhost:3000`

---

## ⚠️ **IMPORTANT: Warehouse/Zone Selection Required**

**Recent Update (2026-01-20):** Purchase receipts now **REQUIRE** explicit warehouse and zone selection.

- **Warehouse selection is MANDATORY** when receiving a purchase order
- **Zone selection is OPTIONAL** but recommended for better stock tracking
- **You must explicitly select** warehouse and zone in the receive form - no defaults will be used
- If warehouse/zone are not provided, the system will reject the receive operation with an error
- This ensures proper stock tracking and prevents "Unknown" warehouse/zone in transactions

**Testing the Fix:**
1. Create a new purchase order
2. Receive it (it will use the default warehouse/zone automatically)
3. Check the Stock Transactions page — the new transaction should show the correct warehouse and zone (not "Unknown")

---

## 🎯 **TEST 1: Stock Increase via Purchase Order (Basic Stock Entry)**

### **Objective:** Verify stock increases correctly and creates ledger entries

### **Steps:**

1. **Navigate to Purchases**
   - Go to: `Dashboard → Purchases` or `http://localhost:3000/dashboard/purchases`
   - Click **"Create Purchase Order"** or **"New Purchase"** button

2. **Create Purchase Order**
   - Select a **Supplier**
   - Add at least **1 Product** with quantity (e.g., 100 units)
   - Fill in other required fields
   - Click **"Save"** or **"Create"**

3. **Receive the Purchase Order**
   - Find the purchase order you just created
   - Click **"Receive"** or **"Mark as Received"** button
   - **IMPORTANT:** In the receive form, you **MUST** select:
     - **Warehouse:** Select the warehouse where stock will be stored (REQUIRED)
     - **Zone:** Select the zone within the warehouse (OPTIONAL but recommended)
   - If warehouse/zone fields are not visible, check the API payload or contact support
   - Confirm the receipt

4. **Verify Stock Increased**
   - Go to: `Dashboard → Stock → Balances` or `http://localhost:3000/dashboard/stock/balances`
   - Search for the product you purchased
   - **Expected:** Stock quantity should show the purchased amount (e.g., 100 units)

5. **Verify Stock Ledger Entry**
   - Go to: `Dashboard → Warehouse Stock → Transactions` or `http://localhost:3000/dashboard/warehouse-stock/transactions`
   - **Note:** If you see "No transactions found", click the **"Refresh"** button
   - Filter by the product you purchased (use search box or product filter)
   - **Expected:** You should see a transaction with:
     - Type: **IN** (green badge)
     - Quantity: **+100** (positive, green color)
     - Reference: Purchase Order number or reference ID
     - **Warehouse: Your warehouse name** (should NOT show "Unknown")
     - **Zone: Zone name** (if zone exists, should NOT show "No Zone")
     - **Batch: Batch number** (if batch info was provided, should NOT show "No Batch")
     - Created By: User who created the purchase
   - **If still no transactions:** Check browser console for errors, verify purchase was received successfully
   - **If warehouse shows "Unknown":** This means the transaction was created before the fix. Create a NEW purchase order and receive it with explicit warehouse/zone selection.

6. **Verify Warehouse/Zone Display (New Transactions)**
   - **Important:** Warehouse and zone must be explicitly selected when receiving. No defaults are used.
   - Create a **NEW Purchase Order**:
     - Go to: `Dashboard → Purchases → Create Purchase Order`
     - Add a product (different from previous test)
     - Quantity: **50 units**
     - Save the order
   - **Receive the Order with Warehouse/Zone:**
     - Click **"Receive"** or **"Mark as Received"**
     - **MUST select Warehouse** (required field)
     - **Optionally select Zone** (recommended)
     - Complete the receive process
   - **Check Stock Transactions Page:**
     - Go to: `Dashboard → Warehouse Stock → Transactions`
     - Find the NEW transaction you just created
     - **Expected:**
       - **Warehouse:** Should show the warehouse name you selected (e.g., "warehouse-stocks" or "wood main warehouse hel")
       - **Zone:** Should show the zone name you selected (e.g., "north-pakistan"), or "No Zone" if you didn't select a zone
       - **Batch:** Should show "No Batch" unless batch info was provided
   - **Verify Summary Cards:**
     - **Total In:** Should show the sum of all IN transactions
     - **Total Out:** Should show the sum of all OUT transactions
     - **Net Movement:** Should show the difference

### **✅ Success Criteria:**
- [ ] Stock balance increased
- [ ] Ledger entry created with correct type (IN)
- [ ] Reference ID links to purchase order
- [ ] **NEW transactions show correct warehouse name (not "Unknown")**
- [ ] **NEW transactions show correct zone name (if zone exists)**
- [ ] Summary cards show correct totals

---

## 🎯 **TEST 2: Batch Creation with Expiry Date**

### **Objective:** Verify batches are created when batch information is provided

### **Steps:**

1. **Create Purchase Order with Batch Info**
   - Go to: `Dashboard → Purchases → Create Purchase Order`
   - Add a product
   - **Enter Batch Number:** e.g., "BATCH-2025-001"
   - **Enter Expiry Date:** e.g., "2025-12-31" (future date)
   - **Enter Manufacturing Date:** e.g., "2025-01-01" (optional)
   - Save and receive the order

2. **Verify Batch Created**
   - Go to: `Dashboard → Batches` or `http://localhost:3000/dashboard/batches`
   - Search for batch number "BATCH-2025-001"
   - **Expected:** Batch should appear with:
     - Status: **ACTIVE**
     - Batch Number: "BATCH-2025-001"
     - Expiry Date: "2025-12-31"
     - Available Quantity: 100 (or your purchased quantity)

3. **View Batch Details**
   - Click on the batch to view details
   - **Expected:** Should show:
     - Product name
     - Warehouse location
     - Expiry date
     - Manufacturing date (if provided)
     - Available quantity

### **✅ Success Criteria:**
- [ ] Batch created with correct batch number
- [ ] Expiry date saved correctly
- [ ] Batch status is ACTIVE
- [ ] Available quantity matches purchased quantity

---

## 🎯 **TEST 3: FIFO Batch Consumption (Sale)**

### **Objective:** Verify oldest batches are consumed first (FIFO)

### **Steps:**

1. **Create Two Purchase Orders for Same Product**
   
   **Purchase Order 1 (Oldest):**
   - Go to: `Dashboard → Purchases → Create Purchase Order`
   - Add product (e.g., "Product A")
   - Quantity: **100 units**
   - Batch Number: "BATCH-OLD-001"
   - Received Date: **Today** (or earlier date)
   - Save and receive

   **Purchase Order 2 (Newer):**
   - Create another purchase order
   - Same product: "Product A"
   - Quantity: **50 units**
   - Batch Number: "BATCH-NEW-002"
   - Received Date: **Tomorrow** (or later date)
   - Save and receive

2. **Verify Stock Balance**
   - Go to: `Dashboard → Stock → Balances`
   - Check "Product A" stock
   - **Expected:** Total stock = 150 units (100 + 50)

3. **Create a Sale**
   - Go to: `Dashboard → POS` or `Dashboard → Sales`
   - Create a new sale
   - Add "Product A"
   - Quantity: **120 units** (more than first batch)
   - Complete the sale

4. **Verify FIFO Consumption**
   - Go to: `Dashboard → Batches`
   - Check "BATCH-OLD-001"
   - **Expected:** 
     - Status: **CONSUMED** (fully consumed: 100 units)
     - Available Quantity: **0**
   
   - Check "BATCH-NEW-002"
   - **Expected:**
     - Status: **ACTIVE** (partially consumed: 20 units remaining)
     - Available Quantity: **30** (50 - 20 = 30)

5. **Verify Stock Ledger Entries**
   - Go to: `Dashboard → Warehouse Stock → Transactions`
   - Filter by "Product A"
   - **Expected:** You should see:
     - Two OUT transactions (one for each batch consumed)
     - Or one transaction showing consumption from multiple batches
     - Quantities: -100 and -20 (or -120 total)

### **✅ Success Criteria:**
- [ ] Oldest batch (BATCH-OLD-001) fully consumed first
- [ ] Newer batch (BATCH-NEW-002) partially consumed
- [ ] Stock balance decreased by 120 units
- [ ] Ledger entries show correct batch consumption

---

## 🎯 **TEST 4: Expired Batch Blocking**

### **Objective:** Verify expired batches cannot be consumed

### **Steps:**

1. **Create Purchase Order with Expired Batch**
   - Go to: `Dashboard → Purchases → Create Purchase Order`
   - Add a product
   - Quantity: **50 units**
   - Batch Number: "BATCH-EXPIRED-001"
   - **Expiry Date: Past date** (e.g., "2024-01-01" - a date in the past)
   - Save and receive the order

2. **Verify Batch Status**
   - Go to: `Dashboard → Batches`
   - Find "BATCH-EXPIRED-001"
   - **Expected:** Status should be **EXPIRED** (or ACTIVE if cron job hasn't run yet)

3. **Try to Sell Expired Product**
   - Go to: `Dashboard → POS` or `Dashboard → Sales`
   - Create a new sale
   - Add the product with expired batch
   - Quantity: **10 units**
   - Try to complete the sale

4. **Verify Error Message**
   - **Expected:** 
     - Sale should **FAIL** or show error
     - Error message: "Expired batches blocked" or "Cannot consume expired batch"
     - Stock should **NOT** be deducted

5. **Check Batch Status**
   - Go back to: `Dashboard → Batches`
   - Check "BATCH-EXPIRED-001"
   - **Expected:** Available quantity should **NOT** change (still 50 units)

### **✅ Success Criteria:**
- [ ] Expired batch cannot be consumed
- [ ] Error message displayed
- [ ] Stock not deducted
- [ ] Batch available quantity unchanged

---

## 🎯 **TEST 5: Warehouse and Zone Stock Tracking**

### **Objective:** Verify stock is tracked separately by warehouse and zone, and warehouse/zone display correctly in transactions

### **Steps:**

1. **Create Stock in Warehouse A, Zone 1**
   - Go to: `Dashboard → Purchases → Create Purchase Order`
   - Add product
   - Quantity: **100 units**
   - Save the order
   - **Receive the order:**
     - Click **"Receive"** or **"Mark as Received"**
     - **MUST select Warehouse A** (required)
     - **Select Zone 1** (optional but recommended)
     - Complete the receive

2. **Create Stock in Warehouse A, Zone 2**
   - Create another purchase order
   - Same product
   - Quantity: **50 units**
   - Save the order
   - **Receive the order:**
     - Click **"Receive"** or **"Mark as Received"**
     - **MUST select Warehouse A** (required)
     - **Select Zone 2** (optional but recommended)
     - Complete the receive

3. **Verify Warehouse/Zone Display in Transactions (CRITICAL)**
   - Go to: `Dashboard → Warehouse Stock → Transactions`
   - Find the transactions you just created
   - **Expected:** 
     - **Warehouse column:** Should show actual warehouse name (e.g., "warehouse-stocks", "wood main warehouse hel")
     - **Warehouse should NOT show "Unknown"** (this indicates the fix is working)
     - **Zone column:** Should show zone name if zone exists (e.g., "north-pakistan"), or "No Zone" if no zones in warehouse
     - **Zone should NOT show "No Zone"** if zones exist in the warehouse
     - **Batch column:** Should show batch number if provided, or "No Batch" if not provided
   - **If warehouse shows "Unknown":** 
     - This means the transaction was created before the fix
     - Create a **NEW purchase order** and receive it
     - The new transaction should show the correct warehouse/zone

4. **Check Warehouse Stock**
   - Go to: `Dashboard → Factory → Warehouses`
   - Click on **Warehouse A** (or the default warehouse)
   - Go to **Stock** or **Capacity** tab
   - **Expected:** 
     - Total stock for product: **150 units** (100 + 50)
     - Zone 1 stock: **100 units** (if zones are tracked separately)
     - Zone 2 stock: **50 units** (if zones are tracked separately)

5. **Check Zone-Level Stock**
   - Go to: `Dashboard → Factory → Warehouses → [Warehouse A] → Zones`
   - Click on **Zone 1**
   - **Expected:** Stock shows **100 units**
   - Click on **Zone 2**
   - **Expected:** Stock shows **50 units**

6. **Verify Ledger Entries**
   - Go to: `Dashboard → Warehouse Stock → Transactions`
   - Filter by Warehouse A and the product
   - **Expected:** 
     - Two IN transactions
     - One with Zone 1
     - One with Zone 2
     - **Both transactions show correct warehouse name (not "Unknown")**
     - **Both transactions show correct zone names**

### **✅ Success Criteria:**
- [ ] Zone 1 stock = 100 units
- [ ] Zone 2 stock = 50 units
- [ ] Warehouse total = 150 units (sum of zones)
- [ ] Ledger entries show correct zoneId
- [ ] **NEW transactions show correct warehouse name (not "Unknown")**
- [ ] **NEW transactions show correct zone name (if zones exist)**

---

## 🎯 **TEST 6: Material Transfer with Batch Preservation**

### **Objective:** Verify batches are preserved during transfers

### **Steps:**

1. **Create Stock in Source Warehouse**
   - Go to: `Dashboard → Purchases → Create Purchase Order`
   - Warehouse: **Warehouse A**
   - Product: "Product X"
   - Quantity: **100 units**
   - Batch Number: "BATCH-TRANSFER-001"
   - Save and receive

2. **Create Material Transfer**
   - Go to: `Dashboard → Material Transfers` or `Dashboard → Factory → Transfers`
   - Click **"Create Transfer"** or **"New Transfer"**
   - **Source Warehouse:** Warehouse A
   - **Destination Warehouse:** Warehouse B
   - Add product: "Product X"
   - Quantity: **50 units**
   - Save and submit

3. **Start Transfer (Deduct from Source)**
   - Find the transfer you created
   - Click **"Start Transfer"** or **"Initiate"**
   - **Expected:** 
     - Source warehouse stock decreases by 50 units
     - Transfer status changes to "IN_TRANSIT"

4. **Receive Transfer (Add to Destination)**
   - Click **"Receive"** or **"Complete Transfer"**
   - **Expected:**
     - Destination warehouse stock increases by 50 units
     - Transfer status changes to "COMPLETED"

5. **Verify Batch Preservation**
   - Go to: `Dashboard → Batches`
   - Search for "BATCH-TRANSFER-001"
   - **Expected:**
     - Batch should exist in **both warehouses** (or show transfer history)
     - Batch number preserved
     - Expiry date preserved

6. **Verify Ledger Entries**
   - Go to: `Dashboard → Warehouse Stock → Transactions`
   - Filter by "Product X"
   - **Expected:**
     - **TRANSFER_OUT** from Warehouse A (-50)
     - **TRANSFER_IN** to Warehouse B (+50)
     - Both entries reference the same transfer ID

### **✅ Success Criteria:**
- [ ] Source warehouse stock decreased
- [ ] Destination warehouse stock increased
- [ ] Batch information preserved
- [ ] Ledger shows TRANSFER_OUT and TRANSFER_IN entries

---

## 🎯 **TEST 7: Material Request Fulfillment (FIFO)**

### **Objective:** Verify material requests use FIFO when releasing stock

### **Steps:**

1. **Create Stock with Multiple Batches**
   - Create 2 purchase orders for same product:
     - Batch 1: 100 units, received today
     - Batch 2: 50 units, received tomorrow
   - Receive both orders

2. **Create Material Request**
   - Go to: `Dashboard → Material Requests` or `Dashboard → Factory → Requests`
   - Click **"Create Request"**
   - Add product
   - Quantity: **120 units**
   - Select warehouse
   - Save and submit

3. **Approve Material Request**
   - Find the request
   - Click **"Approve"**
   - **Expected:** System validates stock availability

4. **Fulfill Material Request**
   - Click **"Fulfill"** or **"Release"**
   - **Expected:**
     - Stock is released using FIFO
     - Oldest batch consumed first

5. **Verify FIFO Consumption**
   - Go to: `Dashboard → Batches`
   - **Expected:**
     - Oldest batch: Fully consumed (100 units)
     - Newer batch: Partially consumed (20 units remaining)

6. **Verify Ledger Entry**
   - Go to: `Dashboard → Warehouse Stock → Transactions`
   - Filter by the product
   - **Expected:**
     - OUT transaction with reference to Material Request
     - Quantity: -120

### **✅ Success Criteria:**
- [ ] Material request fulfilled
- [ ] FIFO logic applied (oldest batch first)
- [ ] Stock decreased correctly
- [ ] Ledger entry created

---

## 🎯 **TEST 8: Factory Receiving with Quality Inspection**

### **Objective:** Verify batch creation and stock entry only on quality acceptance

### **Steps:**

1. **Create Factory Receiving**
   - Go to: `Dashboard → Factory Receiving` or `Dashboard → Factory → Receiving`
   - Click **"Create Receiving"** or **"New Receiving"**
   - Add product
   - Quantity: **100 units**
   - Batch Number: "BATCH-QC-001"
   - Expiry Date: Future date
   - Save

2. **Perform Quality Inspection**
   - Find the receiving
   - Click **"Quality Inspection"** or **"Inspect"**
   - **Accept:** 80 units
   - **Reject:** 20 units
   - Add rejection reason
   - Save inspection

3. **Complete Receiving**
   - Click **"Complete"** or **"Finalize"**
   - **Expected:**
     - Only accepted quantity (80 units) added to stock
     - Rejected quantity (20 units) NOT added to stock

4. **Verify Batch Created**
   - Go to: `Dashboard → Batches`
   - Search for "BATCH-QC-001"
   - **Expected:**
     - Batch exists with 80 units (accepted quantity only)
     - Status: ACTIVE

5. **Verify Stock Balance**
   - Go to: `Dashboard → Stock → Balances`
   - Check the product
   - **Expected:** Stock = 80 units (not 100)

6. **Verify Ledger Entry**
   - Go to: `Dashboard → Warehouse Stock → Transactions`
   - Filter by the product
   - **Expected:**
     - IN transaction with quantity: +80
     - Reference: Factory Receiving number
     - Remarks mention quality acceptance

### **✅ Success Criteria:**
- [ ] Only accepted quantity added to stock
- [ ] Rejected quantity excluded
- [ ] Batch created with accepted quantity only
- [ ] Ledger entry shows correct quantity

---

## 🎯 **TEST 9: Stock Ledger View and Filtering**

### **Objective:** Verify stock ledger displays all transactions correctly

### **Steps:**

1. **Navigate to Stock Ledger**
   - Go to: `Dashboard → Warehouse Stock → Transactions`
   - Or: `http://localhost:3000/dashboard/warehouse-stock/transactions`

2. **View All Transactions**
   - **Expected:** List of all stock movements
   - Each entry should show:
     - Date & Time
     - Transaction Type (IN, OUT, TRANSFER_IN, TRANSFER_OUT, ADJUSTMENT)
     - Product name
     - Warehouse
     - Zone (if applicable)
     - Batch number (if applicable)
     - Quantity (+ or -)
     - Reference (Purchase Order, Sale, Transfer, etc.)
     - Created By (user name)

3. **Filter by Product**
   - Use product filter dropdown
   - Select a product
   - **Expected:** Only transactions for that product shown

4. **Filter by Warehouse**
   - Use warehouse filter dropdown
   - Select a warehouse
   - **Expected:** Only transactions for that warehouse shown

5. **Filter by Transaction Type**
   - Use transaction type filter
   - Select "IN" or "OUT"
   - **Expected:** Only matching transaction types shown

6. **Filter by Date Range**
   - Set start date and end date
   - **Expected:** Only transactions within date range shown

7. **Search Functionality**
   - Use search box
   - Search by product name, batch number, or reference
   - **Expected:** Matching transactions filtered

### **✅ Success Criteria:**
- [ ] All transactions visible
- [ ] Filters work correctly
- [ ] Date range filtering works
- [ ] Search works
- [ ] Transaction details complete

---

## 🎯 **TEST 10: Batch Expiry Management**

### **Objective:** Verify expired batches are automatically marked

### **Steps:**

1. **Create Batch with Near Expiry**
   - Create purchase order with:
     - Batch Number: "BATCH-EXPIRING-001"
     - Expiry Date: **Today** or **Tomorrow**
     - Quantity: 50 units
   - Receive the order

2. **Check Batch Status**
   - Go to: `Dashboard → Batches`
   - Find "BATCH-EXPIRING-001"
   - **Expected:** Status should be **ACTIVE**

3. **Wait for Cron Job (or Manually Trigger)**
   - The system runs a cron job daily at 2 AM to mark expired batches
   - **Alternative:** If you can manually trigger, do so
   - **Expected:** Batch with past expiry date should be marked **EXPIRED**

4. **Check Expiring Batches Page**
   - Go to: `Dashboard → Batches → Expiring` or `http://localhost:3000/dashboard/batches/expiring`
   - **Expected:** Batches expiring soon should be listed
   - Should show days until expiry

5. **Verify Expired Batch Cannot Be Used**
   - Try to create a sale with expired batch
   - **Expected:** Should fail with error message

### **✅ Success Criteria:**
- [ ] Expired batches marked correctly
- [ ] Expiring batches page shows near-expiry items
- [ ] Expired batches blocked from consumption

---

## 🎯 **TEST 11: Stock Adjustment**

### **Objective:** Verify stock adjustments create ledger entries

### **Steps:**

1. **Navigate to Stock Balances**
   - Go to: `Dashboard → Stock → Balances`
   - Find a product with existing stock

2. **Create Stock Adjustment**
   - Click **"Adjust"** or **"Adjust Stock"** button
   - Enter adjustment quantity (positive or negative)
   - Add reason/remarks
   - Save adjustment

3. **Verify Stock Updated**
   - Check stock balance
   - **Expected:** Stock should reflect the adjustment

4. **Verify Ledger Entry**
   - Go to: `Dashboard → Warehouse Stock → Transactions`
   - Filter by the product
   - **Expected:**
     - ADJUSTMENT transaction
     - Quantity matches adjustment amount
     - Remarks show adjustment reason

### **✅ Success Criteria:**
- [ ] Stock balance updated
- [ ] ADJUSTMENT ledger entry created
- [ ] Remarks saved correctly

---

## 🎯 **TEST 12: Warehouse Details Page**

### **Objective:** Verify warehouse details show correct stock information

### **Steps:**

1. **Navigate to Warehouse**
   - Go to: `Dashboard → Factory → Warehouses`
   - Click on any warehouse

2. **Check Warehouse Overview**
   - **Expected:** Should show:
     - Total Capacity
     - Used Capacity
     - Available Capacity
     - Capacity percentage

3. **Check Zones Section**
   - Scroll to zones section
   - **Expected:** All zones listed with their details

4. **Check Stock Summary**
   - Scroll to stock summary section
   - **Expected:** 
     - Top products by stock
     - Stock quantities per product
     - Links to product details

5. **Check Capacity Alerts**
   - Look for capacity alerts section
   - **Expected:** 
     - Alerts if capacity threshold exceeded
     - Warning/error indicators

### **✅ Success Criteria:**
- [ ] Warehouse details load without errors
- [ ] Capacity information displayed correctly
- [ ] Zones listed
- [ ] Stock summary visible
- [ ] No console errors

---

## 🎯 **TEST 13: Batch Details View**

### **Objective:** Verify batch details show complete information

### **Steps:**

1. **Navigate to Batches**
   - Go to: `Dashboard → Batches`
   - Click on any batch

2. **Check Batch Overview**
   - **Expected:** Should show:
     - Batch Number
     - Product name
     - Warehouse
     - Zone (if applicable)
     - Status (ACTIVE, EXPIRED, CONSUMED, etc.)
     - Available Quantity
     - Total Quantity
     - Consumed Quantity
     - Expiry Date
     - Manufacturing Date
     - Received Date

3. **Check Consumption History**
   - Look for "History" or "Consumption" tab
   - **Expected:** 
     - List of all stock movements for this batch
     - Dates and quantities
     - Reference transactions

4. **Check Stock Locations**
   - Look for "Locations" tab
   - **Expected:** 
     - Warehouse and zone information
     - Stock distribution

### **✅ Success Criteria:**
- [ ] Batch details complete
- [ ] All dates displayed correctly
- [ ] Quantities accurate
- [ ] History tab shows transactions

---

## 📊 **QUICK VERIFICATION CHECKLIST**

After completing all tests, verify:

- [ ] **Stock increases** create ledger entries
- [ ] **Stock decreases** use FIFO (oldest batch first)
- [ ] **Expired batches** blocked from consumption
- [ ] **Stock Ledger** shows all movements
- [ ] **Warehouse/Zone** stock tracked separately
- [ ] **Batch status** updates correctly (ACTIVE → CONSUMED)
- [ ] **Stock balance** = sum of ledger entries
- [ ] **Material transfers** preserve batch information
- [ ] **Material requests** use FIFO
- [ ] **Factory receiving** only adds accepted quantities
- [ ] **Batch expiry** management works
- [ ] **Stock adjustments** create ledger entries
- [ ] **UI pages** load without errors

---

## 🐛 **COMMON ISSUES & TROUBLESHOOTING**

### **Issue 1: Stock not updating**
- **Check:** Is the service using StockLedgerService?
- **Check:** Was the transaction completed?
- **Check:** Check browser console for errors

### **Issue 2: FIFO not working**
- **Check:** Batch receivedDate is set correctly
- **Check:** Batch status is ACTIVE
- **Check:** ExpiryDate is not in the past

### **Issue 3: Expired batch consumed**
- **Check:** `allowExpired` flag is false (default)
- **Check:** Batch expiryDate is in the past
- **Check:** Cron job has run to mark batches as expired

### **Issue 4: Stock balance mismatch**
- **Check:** WarehouseStockBalance table
- **Check:** Sum of ledger entries matches balance
- **Check:** No orphaned entries

### **Issue 5: UI errors (TypeError, undefined)**
- **Check:** Browser console for errors
- **Check:** Backend API responses
- **Check:** Data structure matches expected format

### **Issue 6: Zones not displaying**
- **Check:** Warehouse has zones created
- **Check:** API endpoint returns zones correctly
- **Check:** Frontend hook handles data correctly

### **Issue 7: DELETE zone returns 404**
- **Check:** Backend DELETE endpoint exists
- **Check:** Backend container is rebuilt and restarted
- **Check:** Route is registered in logs

---

## ⚡ **5-MINUTE QUICK TEST**

If you're short on time, run these 4 critical tests:

1. **Create Purchase** → Receive → Check stock increased ✅
2. **Create Sale** → Check stock decreased ✅  
3. **Check Stock Ledger** → Verify entries exist ✅
4. **Check Batch** → Verify FIFO (oldest consumed first) ✅

**If all 4 pass → Phase 4 working! 🎉**

---

## 📝 **TEST RESULTS TEMPLATE**

Use this template to record your test results:

```
Date: _______________
Tester: _______________

Test 1: Stock Increase via Purchase - [ ] PASS [ ] FAIL
Test 2: Batch Creation - [ ] PASS [ ] FAIL
Test 3: FIFO Consumption - [ ] PASS [ ] FAIL
Test 4: Expired Batch Blocking - [ ] PASS [ ] FAIL
Test 5: Warehouse/Zone Tracking - [ ] PASS [ ] FAIL
Test 6: Material Transfer - [ ] PASS [ ] FAIL
Test 7: Material Request - [ ] PASS [ ] FAIL
Test 8: Factory Receiving - [ ] PASS [ ] FAIL
Test 9: Stock Ledger View - [ ] PASS [ ] FAIL
Test 10: Batch Expiry - [ ] PASS [ ] FAIL
Test 11: Stock Adjustment - [ ] PASS [ ] FAIL
Test 12: Warehouse Details - [ ] PASS [ ] FAIL
Test 13: Batch Details - [ ] PASS [ ] FAIL

Overall Status: [ ] ALL PASS [ ] SOME FAIL [ ] ALL FAIL

Notes:
_________________________________________________
_________________________________________________
_________________________________________________
```

---

## 🎯 **SUMMARY**

This guide covers all Phase 4 features:
- ✅ Stock Ledger (immutable audit trail)
- ✅ Batch Management (FIFO, expiry)
- ✅ Warehouse/Zone Stock Tracking
- ✅ Material Transfers (batch preservation)
- ✅ Material Requests (FIFO fulfillment)
- ✅ Factory Receiving (quality gates)
- ✅ Stock Adjustments
- ✅ Batch Expiry Management

**Time Required:** 
- Full test: ~60-90 minutes
- Quick test: ~5 minutes

**Status:** Ready for comprehensive testing ✅

---

**Last Updated:** 2025-01-20
**Version:** 1.0

