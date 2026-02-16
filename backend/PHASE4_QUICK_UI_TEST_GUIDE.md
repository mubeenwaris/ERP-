# Phase 4 Quick UI Testing Guide

## 🎯 Quick Test Steps (15 minutes)

### Prerequisites
- Login as Admin/Manager
- Have at least 1 Product, 1 Warehouse, 1 Zone created

---

## Test 1: Stock Increase (Purchase Receipt) - 2 min

**Steps:**
1. Go to **Purchases** → Create Purchase Order
2. Add product(s) with quantities
3. Mark as **Received**
4. **Verify:**
   - Stock balance increased
   - Batch created (if batch number/expiry provided)
   - Stock Ledger entry created

**Expected:**
- Stock balance shows new quantity
- Batch appears in Batches list (if batch info provided)
- Stock Ledger shows `IN` transaction type

---

## Test 2: FIFO Batch Consumption (Sale) - 3 min

**Steps:**
1. Create **2 Purchase Orders** for same product:
   - PO1: 100 units, Batch "BATCH-001", Received Date: Today
   - PO2: 50 units, Batch "BATCH-002", Received Date: Tomorrow
2. Go to **POS/Sales** → Create Sale
3. Sell 120 units of the product
4. **Verify:**
   - Oldest batch (BATCH-001) consumed first
   - BATCH-001: 100 units consumed (fully consumed)
   - BATCH-002: 20 units consumed (partial)
   - Stock Ledger shows `OUT` transactions

**Expected:**
- BATCH-001 status = CONSUMED
- BATCH-002 availableQty = 30 (50 - 20)
- Stock balance decreased by 120

---

## Test 3: Expired Batch Blocking - 3 min

**Steps:**
1. Create Purchase Order with **expired batch**:
   - Expiry Date: Past date (e.g., 2024-01-01)
   - Receive the order
2. Try to **sell** the product
3. **Verify:**
   - Sale should fail or show error
   - Expired batch not consumed
   - Error message about expired stock

**Expected:**
- Error: "Expired batches blocked" or similar
- Batch status = EXPIRED (if cron job ran)
- Stock not deducted

---

## Test 4: Stock Ledger View - 2 min

**Steps:**
1. Go to **Stock Ledger** (if UI exists) or check via API
2. Filter by:
   - Product
   - Warehouse
   - Transaction Type (IN/OUT)
   - Date range
3. **Verify:**
   - All stock movements visible
   - Opening/Closing quantities shown
   - Reference IDs link to source (Purchase/Sale)

**Expected:**
- Complete audit trail
- All transactions listed
- Can trace stock history

---

## Test 5: Warehouse/Zone Stock - 2 min

**Steps:**
1. Create stock in **Warehouse A, Zone 1**
2. Create stock in **Warehouse A, Zone 2**
3. Check stock balance for each zone
4. **Verify:**
   - Zone-level stock tracked separately
   - Warehouse aggregate = Zone1 + Zone2
   - Stock Ledger shows zoneId

**Expected:**
- Zone 1 stock ≠ Zone 2 stock
- Warehouse total = sum of zones
- Ledger entries include zoneId

---

## Test 6: Stock Transfer (FIFO) - 3 min

**Steps:**
1. Create stock in **Warehouse A** (oldest batch first)
2. Create **Material Transfer** from Warehouse A → Warehouse B
3. Transfer 50 units
4. **Verify:**
   - Oldest batch consumed from source
   - Batch preserved at destination
   - Stock Ledger shows:
     - `TRANSFER_OUT` from Warehouse A
     - `TRANSFER_IN` to Warehouse B

**Expected:**
- Source warehouse stock decreased
- Destination warehouse stock increased
- Batch integrity maintained

---

## ✅ Quick Verification Checklist

- [ ] Stock increase creates ledger entry
- [ ] Stock decrease uses FIFO (oldest first)
- [ ] Expired batches blocked from consumption
- [ ] Stock Ledger shows all movements
- [ ] Warehouse/Zone stock tracked separately
- [ ] Batch status updates correctly (ACTIVE → CONSUMED)
- [ ] Stock balance = sum of ledger entries

---

## 🐛 Common Issues to Check

1. **Stock not updating?**
   - Check if service uses StockLedgerService
   - Verify transaction completed

2. **FIFO not working?**
   - Check batch receivedDate
   - Verify status = ACTIVE
   - Check expiryDate not in past

3. **Expired batch consumed?**
   - Verify `allowExpired` flag
   - Check batch expiryDate
   - Verify cron job ran (marks expired)

4. **Stock balance mismatch?**
   - Check WarehouseStockBalance table
   - Verify ledger entries sum correctly
   - Check for orphaned entries

---

## 📊 API Endpoints to Test (if UI not ready)

```bash
# Check stock balance
GET /api/stock-ledger/product/{productId}/balance?warehouseId={id}

# Check availability
GET /api/stock-ledger/product/{productId}/availability?warehouseId={id}&quantity=50

# List ledger entries
GET /api/stock-ledger?productId={id}&warehouseId={id}

# Record movement (via service, not direct API)
POST /api/stock-ledger
```

---

## ⚡ 5-Minute Quick Test

**Fastest way to verify Phase 4:**

1. **Create Purchase** → Receive → Check stock increased ✅
2. **Create Sale** → Check stock decreased ✅  
3. **Check Stock Ledger** → Verify entries exist ✅
4. **Check Batch** → Verify FIFO (oldest consumed first) ✅

**If all 4 pass → Phase 4 working! 🎉**

---

**Time Required:** 15 minutes (full test) or 5 minutes (quick test)
**Status:** Ready for testing ✅

