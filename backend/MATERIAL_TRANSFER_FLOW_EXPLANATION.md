# Material Transfer Flow - Complete Explanation

## **The Flow: Warehouse → Batches → Transfer → Batches → Warehouse**

**Important**: Transfers **ALWAYS** go through batches. You cannot transfer directly from warehouse to warehouse.

---

## **Complete Flow Diagram**

```
┌─────────────────────────────────────────────────────────────────┐
│                    MATERIAL TRANSFER FLOW                        │
└─────────────────────────────────────────────────────────────────┘

SOURCE WAREHOUSE                    DESTINATION WAREHOUSE
     │                                      │
     │                                      │
     ▼                                      ▼
┌─────────────┐                      ┌─────────────┐
│  Warehouse  │                      │  Warehouse  │
│   (A)       │                      │   (B)       │
└─────────────┘                      └─────────────┘
     │                                      │
     │                                      │
     ▼                                      ▼
┌─────────────┐                      ┌─────────────┐
│   Batches   │                      │   Batches   │
│  (in A)     │                      │  (in B)     │
│             │                      │             │
│ Batch 1: 50 │                      │ Batch 1: 30 │
│ Batch 2: 30 │                      │ Batch 2: 20 │
└─────────────┘                      └─────────────┘
     │                                      ▲
     │                                      │
     │ START TRANSFER                      │ RECEIVE TRANSFER
     │ (APPROVED → IN_TRANSIT)             │ (IN_TRANSIT → RECEIVED)
     │                                      │
     ▼                                      │
┌──────────────────────────────────────────┘
│  TRANSFER PROCESS
│  ┌────────────────────────────────────┐
│  │ 1. Check stock in batches (A)      │
│  │ 2. Deduct from batches (FIFO)      │
│  │    - Batch 1: 50 → 39 (deduct 11) │
│  │ 3. Create StockLedger (TRANSFER_OUT)│
│  │ 4. Status: IN_TRANSIT              │
│  └────────────────────────────────────┘
│           │
│           │ (Stock in transit)
│           │
│  ┌────────────────────────────────────┐
│  │ 5. Receive at destination          │
│  │ 6. Add to batches (B)              │
│  │    - Preserve batch info if exists │
│  │    - Or create new batch           │
│  │ 7. Create StockLedger (TRANSFER_IN)│
│  │ 8. Status: RECEIVED                │
│  └────────────────────────────────────┘
└──────────────────────────────────────────┘
```

---

## **Step-by-Step Flow**

### **Phase 1: CREATE TRANSFER (PENDING)**
```
User creates transfer request
  ↓
Transfer record created in material_transfers table
  ↓
Items stored in material_transfer_items table
  ↓
Status: PENDING
  ↓
NO STOCK MOVEMENT YET
```

### **Phase 2: APPROVE TRANSFER (APPROVED)**
```
Admin/Manager approves transfer
  ↓
Status: APPROVED
  ↓
NO STOCK MOVEMENT YET
  ↓
Stock is still in source warehouse batches
```

### **Phase 3: START TRANSFER (IN_TRANSIT)**
```
User clicks "Start Transfer"
  ↓
┌─────────────────────────────────────────┐
│ SOURCE WAREHOUSE (A)                    │
│                                         │
│ 1. Check stock availability:            │
│    - Look for batches in warehouse A    │
│    - Check batch.availableQty           │
│    - Sum all active, non-expired batches│
│                                         │
│ 2. If no batches but stock exists:     │
│    - AUTO-CREATE batches from orphan    │
│      stock in warehouse_stock_balances  │
│                                         │
│ 3. Deduct stock from batches (FIFO):    │
│    - Find oldest batches first          │
│    - Update batch.consumedQuantity      │
│    - Update batch.availableQty          │
│    - Update warehouse_stock_balances    │
│                                         │
│ 4. Create StockLedger entries:          │
│    - Type: TRANSFER_OUT                 │
│    - Quantity: -11 (negative)            │
│    - Reference: MaterialTransfer ID     │
│    - Links to source batch              │
│                                         │
│ 5. Update transfer status:              │
│    - Status: IN_TRANSIT                 │
│    - Set transporterId                  │
│    - Set transportDetails               │
└─────────────────────────────────────────┘
  ↓
Stock is now "in transit"
Stock is deducted from source batches
Stock is NOT yet in destination
```

### **Phase 4: RECEIVE TRANSFER (RECEIVED)**
```
User clicks "Receive Transfer"
  ↓
User enters actual quantities received
  ↓
┌─────────────────────────────────────────┐
│ DESTINATION WAREHOUSE (B)              │
│                                         │
│ 1. Calculate accepted quantity:         │
│    - actualQuantity - damagedQuantity   │
│                                         │
│ 2. Find source batch info:             │
│    - Look up StockLedger entries        │
│    - Get batch info from source         │
│    - Preserve batchNumber, expiryDate   │
│                                         │
│ 3. Add stock to destination batches:    │
│    - If source batch exists:            │
│      * Try to find same batch in B      │
│      * If found, add to existing batch  │
│      * If not, create new batch with    │
│        same batchNumber                 │
│    - If no source batch:                │
│      * Create new batch                 │
│                                         │
│ 4. Update batch records:                │
│    - batch.quantity += acceptedQty     │
│    - batch.availableQty += acceptedQty   │
│    - batch.receivedDate = NOW()         │
│                                         │
│ 5. Update warehouse_stock_balances:     │
│    - Link to destination batch          │
│    - Update quantity and availableQty   │
│                                         │
│ 6. Create StockLedger entries:          │
│    - Type: TRANSFER_IN                  │
│    - Quantity: +11 (positive)           │
│    - Reference: MaterialTransfer ID     │
│    - Links to destination batch         │
│                                         │
│ 7. Update transfer status:              │
│    - Status: RECEIVED                   │
│    - Set receivedDate                   │
│    - Set receivedById                   │
└─────────────────────────────────────────┘
  ↓
Stock is now in destination warehouse batches
Transfer is complete
```

---

## **Key Points**

### **1. Stock is ALWAYS in Batches**
- Stock cannot exist without a batch record
- Warehouse_stock_balances is just a summary/aggregate
- The actual stock is tracked in the `batches` table

### **2. Transfer Flow is Batch-to-Batch**
```
Source Warehouse Batches → Transfer → Destination Warehouse Batches
```

**NOT**: `Warehouse → Warehouse` (direct)

### **3. FIFO (First In First Out)**
- When deducting from source, oldest batches are consumed first
- Batch `receivedDate` determines order
- Ensures oldest stock moves first

### **4. Batch Preservation**
- When receiving, system tries to preserve batch information:
  - Same batch number
  - Same expiry date
  - Same manufacturing date
- This maintains traceability

### **5. Automatic Batch Creation**
- If stock exists in `warehouse_stock_balances` but no batches:
  - System automatically creates batches
  - Links warehouse_stock_balances to new batches
  - Makes stock immediately available

---

## **Database Tables Involved**

### **1. `batches` Table**
- Stores actual stock quantities
- Tracks: quantity, consumedQuantity, availableQty
- Linked to warehouse and product

### **2. `warehouse_stock_balances` Table**
- Aggregate/summary view
- Can have batch-specific rows (batchId != null)
- Can have aggregate rows (batchId = null)
- Used for quick lookups

### **3. `stock_ledger` Table**
- Audit trail of all stock movements
- Records every TRANSFER_OUT and TRANSFER_IN
- Links to batches for traceability

### **4. `material_transfers` Table**
- Transfer request/record
- Tracks status, locations, dates

### **5. `material_transfer_items` Table**
- Items being transferred
- Tracks quantities, actual quantities, damaged quantities

---

## **Example Flow**

### **Scenario**: Transfer 11 units of Product X from Warehouse A to Warehouse B

**Before Transfer:**
```
Warehouse A:
  Batch 1: quantity=50, availableQty=50, receivedDate=2026-01-01
  Batch 2: quantity=30, availableQty=30, receivedDate=2026-01-15

Warehouse B:
  Batch 1: quantity=20, availableQty=20, receivedDate=2026-01-10
```

**After START TRANSFER:**
```
Warehouse A:
  Batch 1: quantity=50, consumedQuantity=11, availableQty=39
  Batch 2: quantity=30, consumedQuantity=0, availableQty=30

Warehouse B:
  (No change yet)

StockLedger:
  Entry 1: TRANSFER_OUT, quantity=-11, batchId=Batch1-A, referenceId=Transfer123
```

**After RECEIVE TRANSFER:**
```
Warehouse A:
  Batch 1: quantity=50, consumedQuantity=11, availableQty=39
  Batch 2: quantity=30, consumedQuantity=0, availableQty=30

Warehouse B:
  Batch 1: quantity=20, availableQty=20
  Batch 2: quantity=11, availableQty=11, batchNumber="BATCH-20260101-XXXX" (from source)

StockLedger:
  Entry 1: TRANSFER_OUT, quantity=-11, batchId=Batch1-A
  Entry 2: TRANSFER_IN, quantity=+11, batchId=Batch2-B, referenceId=Transfer123
```

---

## **Summary**

**The flow is:**
1. **Source Warehouse** → Stock stored in **Batches**
2. **Start Transfer** → Deduct from **Source Batches** (FIFO)
3. **Stock in Transit** → No longer in source, not yet in destination
4. **Receive Transfer** → Add to **Destination Batches** (preserve batch info)
5. **Complete** → Stock now in **Destination Warehouse Batches**

**Transfers NEVER go directly warehouse-to-warehouse. They ALWAYS go through batches.**

This ensures:
- ✅ Traceability (know which batch came from where)
- ✅ FIFO compliance (oldest stock moves first)
- ✅ Batch integrity (preserve batch numbers, expiry dates)
- ✅ Accurate stock tracking (every movement is logged)

