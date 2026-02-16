# 🏗️ 3-PHASE EXECUTION PLAN
## Factory Distribution ERP - Alignment with Mandatory Business Flow

**Date:** January 29, 2026  
**Purpose:** Strategic implementation roadmap to align existing system with required business flow  
**Scope:** Backend logic, database integrity, API behavior (no UI changes)  
**Factory Count:** Single factory (multi-location support assumed)

---

## 📊 BASELINE: CURRENT STATE vs TARGET STATE

### Required Mandatory Flow (Source of Truth)
```
Supplier
   ↓
Purchase Order (no stock impact)
   ↓
Receiving into STORAGE Warehouse (stock ↑ here ONLY)
   ↓
Material Request (ONLY way to move raw materials)
   ↓
Approval + Material Fulfillment
   ↓
Production / Work Order (consumes via BOM + FIFO)
   ↓
Finished Goods created automatically in DISPATCH Warehouse
   ↓
Sale (ONLY from Dispatch Warehouse batches)
   ↓
Stock deducted (FIFO from Dispatch)
   ↓
Profit calculated (ONLY after sale completion)
```

### Current System State

**What Exists:**
- ✅ PurchaseOrder model (status: PENDING → RECEIVED)
- ✅ FactoryReceiving + Batch models
- ✅ MaterialRequest model
- ✅ WorkOrder model
- ✅ Warehouse model (with type: STORAGE/DISPATCH)
- ✅ Sale model
- ✅ ProfitService (foundation)
- ✅ StockLedger service (FIFO capable)

**What's Broken:**
- ❌ No warehouse type validation (STORAGE vs DISPATCH)
- ❌ No finished goods batch auto-creation
- ❌ Material Request has no approval enforcement
- ❌ No stock movement triggered by Material Request approval
- ❌ No stock deduction validation on sales
- ❌ No batch linkage in sales (profit can't be batch-aware)
- ❌ Profit triggers on wrong events or not at all

---

# PHASE 1: FOUNDATION & CONTROL (SAFETY FIRST)
## Objective
**Prevent incorrect stock movement, wrong warehouse usage, and premature stock/profit updates through enforcement rules and validation gates.**

### Why Phase 1 First?
- Cannot build correct workflows on broken foundation
- Must establish rules BEFORE adding flow logic
- Other phases depend on these guards being in place

---

## 1.1 RULES TO ENFORCE

### Rule 1: Warehouse Type Segregation (CRITICAL)
**Statement:** Only STORAGE warehouses can receive purchased materials. Only DISPATCH warehouses can serve sales.

**Current Violation:** No validation exists. Code can:
- Receive purchases to DISPATCH warehouse
- Sell from STORAGE warehouse
- Create confusion in physical inventory

**Enforcement Required:**
```
On PurchaseOrder.markAsReceived(warehouseId):
  - Validate: warehouse.warehouseType === 'STORAGE'
  - Reject: Warehouse is not STORAGE
  
On Sale.complete():
  - Validate: sale.warehouseId OR default warehouse.warehouseType === 'DISPATCH'
  - Reject: Cannot sell from non-DISPATCH warehouse
  
On WarehouseZone creation:
  - Validate: STORAGE warehouse → only RAW_MATERIALS or QUARANTINE zones
  - Validate: DISPATCH warehouse → only FINISHED_GOODS zone
```

**Why This First?** Without this rule, Phase 2 logic cannot work (can't trust where materials come from or go to).

---

### Rule 2: Stock Deduction Must Precede Profit Recording (CRITICAL)
**Statement:** Profit must not be calculated until stock is physically deducted from dispatch warehouse.

**Current Violation:** 
- No stock deduction logic exists on sales
- Profit service doesn't check if sale actually deducted stock
- Can calculate profit from "phantom" sales that don't move stock

**Enforcement Required:**
```
On Sale.complete():
  - Before status transition to COMPLETED:
    a) Validate: Dispatch warehouse has required quantity
    b) If insufficient: Throw BadRequest (sale cannot complete)
    c) Deduct stock from WarehouseStockBalance
    d) Create StockLedger entry (OUT, type: SALE)
  - After stock deduction:
    e) ONLY THEN allow sale.status = COMPLETED
    
On ProfitService.calculateProfit():
  - Validate: sale.status === COMPLETED (not DRAFT or PARTIAL)
  - Validate: StockLedger has corresponding OUT entry
  - Reject: Cannot calculate profit for sales with no stock movement
```

**Why This First?** Phase 2 and 3 depend on this. Profit is only trustworthy after stock is deducted.

---

### Rule 3: Material Request is the Only Path from Storage (CRITICAL)
**Statement:** Raw materials can ONLY leave Storage Warehouse via approved Material Request. No other path exists.

**Current Violation:**
- MaterialRequest exists but has no approval enforcement
- No code prevents direct stock withdrawal
- Production could theoretically consume stock without request

**Enforcement Required:**
```
On MaterialRequest creation:
  - Status = PENDING (not yet approved)
  
On MaterialRequest.approve(approverId):
  - Validate: approverId is MANAGER or ADMIN role
  - Validate: Storage warehouse has stock for all materials
  - If insufficient: Reject approval
  - If sufficient: Mark approved, RESERVE stock (reservedQuantity += amount)
  - Create audit log: "Approved by [name]"
  
On MaterialRequest.fulfill():
  - Validate: Status === APPROVED (not PENDING)
  - Consume reserved stock (quantity -= amount, reservedQuantity -= amount)
  - Create StockLedger entry (OUT, type: MATERIAL_REQUEST, linkedTo: WorkOrder/Production)
  
On Material Fulfillment:
  - Block: No other code path can consume Storage warehouse stock
  - Exception: Only MarkAsReceived() can increase Storage (purchases)
```

**Why This First?** Establishes the control point that prevents uncontrolled material usage.

---

### Rule 4: Stock Quantities Must Be Positive (CRITICAL)
**Statement:** No warehouse stock balance can go negative. This prevents "selling what you don't have."

**Current Violation:**
- WarehouseStockBalance can be decremented below zero
- No constraint on database level
- No validation in code

**Enforcement Required:**
```
Database Level:
  - ALTER TABLE warehouse_stock_balances
    ADD CONSTRAINT check_positive_quantity
    CHECK (quantity >= 0)
  
Application Level (before any OUT movement):
  - On StockLedger.recordMovement(type: OUT):
    a) Calculate: projected_qty = currentQty - outQuantity
    b) If projected_qty < 0: Throw InsufficientStock error
    c) If sufficient: Proceed with movement
    
  - On WarehouseStockBalance.update(decrement):
    a) Before update: Validate new quantity >= 0
    b) If invalid: Rollback transaction
```

**Why This First?** Prevents entire classes of logic errors. Makes all downstream code trustworthy.

---

## 1.2 AFFECTED MODULES (PHASE 1 CHANGES)

### Module 1: Purchase Service (`src/purchases/purchase.service.ts`)
**Current:** MarkAsReceived() exists but no warehouse validation  
**Required Changes:**
- Add warehouse type check before stock increase
- Add constraint validation on WarehouseStockBalance
- Validate zone belongs to warehouse

**Lines to Check:** Lines 616-700 (markAsReceived method)

### Module 2: Warehouse Validation Service (`src/common/services/warehouse-validation.service.ts`)
**Current:** Does not exist  
**Required Changes:**
- Create new service
- Implement: validateWarehouseTypeForReceiving()
- Implement: validateWarehouseTypeForSales()
- Implement: validateZoneTypeMatch()

**Scope:** New file, ~150 lines

### Module 3: Stock Ledger Service (`src/common/services/stock-ledger.service.ts`)
**Current:** Supports FIFO but no negative stock validation  
**Required Changes:**
- Add check before any OUT movement: `if (projectedQty < 0) throw Error`
- This is a GUARD, not a new feature

**Lines to Check:** Lines 100-150 (recordMovement method)

### Module 4: Material Request Service (`src/material-requests/material-requests.service.ts`)
**Current:** Create works, but approve/fulfill not enforced  
**Required Changes:**
- Add status validation before fulfillment
- Block fulfill if status !== APPROVED
- This prevents "unauthorized" material withdrawal

**Lines to Check:** Lines 90-180 (current state)

### Module 5: Sale Service (likely missing or incomplete)
**Current:** Might not exist as standalone service  
**Required Changes:**
- Add completeSale() method (NEW)
- Add stock validation gate before status change
- Prevent status → COMPLETED without stock deduction

**Scope:** New method, ~100 lines

### Module 6: Database Constraints
**Current:** WarehouseStockBalance can go negative  
**Required Changes:**
- Add CHECK constraint: quantity >= 0
- Migration file required

---

## 1.3 VALIDATION GATES (PHASE 1 SAFEGUARDS)

### Gate 1: Warehouse Type Validation (All Stock Movements)
```
┌─ Stock Movement Request ─┐
│ (Purchase/Sale/Transfer) │
└──────────────┬────────────┘
               ↓
        ┌──────────────┐
        │ Identify     │
        │ Warehouse(s) │
        └──────────────┘
               ↓
        ┌──────────────────────────────┐
        │ Is warehouse type correct    │
        │ for this operation?          │
        │ (STORAGE for IN,             │
        │  DISPATCH for OUT)           │
        └──────────────────────────────┘
           ↙ YES              ↖ NO
          ✓                   ✗ REJECT
        Proceed           "Wrong warehouse type"
```

### Gate 2: Stock Availability Check (Before Any OUT)
```
┌─ OUT Movement Request ─┐
│ (Sale/Transfer/Waste)  │
└────────────┬───────────┘
             ↓
      ┌──────────────┐
      │ Calculate:   │
      │ needed - qty │
      └──────────────┘
             ↓
      ┌─────────────────────┐
      │ Is qty sufficient?  │
      │ (qty >= needed)     │
      └─────────────────────┘
         ↙ YES         ↖ NO
        ✓              ✗ REJECT
      Deduct        "Insufficient stock"
```

### Gate 3: Material Request Status Validation
```
┌─ Material Request Fulfill ─┐
└────────────┬───────────────┘
             ↓
      ┌──────────────────┐
      │ Check status:    │
      │ Must be APPROVED │
      └──────────────────┘
         ↙ YES         ↖ NO
        ✓              ✗ REJECT
      Deduct        "Not approved"
```

---

## 1.4 ENFORCEMENT MATRIX (WHO VALIDATES WHAT)

| Operation | Warehouse Type Check | Stock Availability | Approval Check | Negative Stock Block |
|---|---|---|---|---|
| Purchase Receipt | ✅ STORAGE only | - | - | ✅ Prevent negative |
| Material Request Approve | - | ✅ Must exist | ✅ Manager role | - |
| Material Request Fulfill | STORAGE only | ✅ Must exist | ✅ Status=APPROVED | ✅ Prevent negative |
| Sale Complete | ✅ DISPATCH only | ✅ Must exist | - | ✅ Prevent negative |
| Production Output | ✅ Auto to DISPATCH | - | - | - |
| Waste Adjustment | Varies | ✅ If negative | - | ✅ Prevent negative |

---

## 1.5 RISK IF PHASE 1 IS SKIPPED

| Risk | Impact | Likelihood | Damage |
|---|---|---|---|
| Raw materials in dispatch | Food contamination, product recalls | HIGH | CRITICAL |
| Stock goes negative | Overselling, inventory mismatch | HIGH | CRITICAL |
| Unauthorized material withdrawal | Overspend, theft risk | MEDIUM | HIGH |
| No approval trail | Audit failure, cannot trace decisions | HIGH | CRITICAL |
| Profit from unsold goods | Financial statement fraud | MEDIUM | CRITICAL |

**Result:** System cannot be audited or trusted. Production halt likely.

---

## 1.6 PHASE 1 DEPENDENCIES

**None.** Phase 1 is foundational. It has no dependencies.

**Blockers for Phase 2:** All Phase 1 rules must be enforced before Phase 2 can work correctly.

---

# PHASE 2: FLOW COMPLETION (WORKFLOW LINKAGE)
## Objective
**Complete missing workflow links: Material Request → Production → Finished Goods Batch → Dispatch Warehouse. Ensure each transition moves stock correctly and maintains the mandatory flow.**

### Why Phase 2 After Phase 1?
- Phase 1 ensures we CAN'T make wrong stock movements
- Phase 2 ensures we MAKE correct stock movements in right sequence
- Depends on Phase 1's validation gates

---

## 2.1 MISSING WORKFLOW POINTS

### Missing Point 1: Material Fulfillment → Stock Deduction from Storage (CRITICAL)
**Current State:**
- MaterialRequest created (✓ works)
- MaterialRequest approved (✓ field exists, but no workflow)
- MaterialRequest fulfilled (✗ no stock deduction happens)

**Problem:** Material is "approved" but stock never leaves Storage Warehouse. Production consumes from thin air.

**Required Logic:**
```
When MaterialRequest.approve(approverId):
  1. Validate: approverId is Manager/Admin
  2. Validate: Material quantities available in Storage Warehouse
  3. If insufficient: Reject approval with reason
  4. If sufficient: 
     a) Set status = APPROVED
     b) Set approvedById = approverId
     c) Set approvedDate = now
     d) RESERVE stock: WarehouseStockBalance.reservedQuantity += amount
     e) Create AuditLog: "Material approved by [manager name]"

When MaterialRequest.fulfill():
  1. Validate: status === APPROVED (not PENDING)
  2. For each MaterialRequestItem:
     a) Get FIFO batches from Storage Warehouse
     b) Consume oldest batches first (FIFO)
     c) Deduct from: WarehouseStockBalance.quantity (and reservedQuantity)
     d) Create StockLedger: OUT, type=MATERIAL_REQUEST, linkedBatch=consumed_batch
  3. Set status = FULFILLED
  4. Create AuditLog: "Material issued to [WorkOrder/Production]"
```

**Where This Happens:**
- Files: `src/material-requests/material-requests.service.ts`
- Database: Update `WarehouseStockBalance` (quantity, reservedQuantity)
- Database: Insert `StockLedger` entries for each batch consumed

---

### Missing Point 2: Production Completion → Finished Goods Batch in Dispatch (CRITICAL)
**Current State:**
- ProductionOrder created (✓ works)
- ProductionOrder completed (status = COMPLETED, but...)
- ✗ No batch created in Dispatch Warehouse
- ✗ Finished goods stock never appears anywhere

**Problem:** Production finishes but goods are "lost." Sales can't find inventory.

**Required Logic:**
```
When ProductionOrder.updateStatus(COMPLETED):
  1. Validate: completedQuantity > 0
  2. Get Dispatch Warehouse for this plant location
  3. If no Dispatch Warehouse: Reject with error
  4. Generate batch number: FG-YYYY-MM-XXXXX
  5. Create Batch:
     - batchNumber = generated
     - productId = ProductionOrder.productId
     - warehouseId = DispatchWarehouse.id
     - zoneId = FINISHED_GOODS zone (create if missing)
     - quantity = completedQuantity
     - receivedDate = now
     - status = ACTIVE
  6. Create WarehouseStockBalance:
     - warehouseId = DispatchWarehouse.id
     - zoneId = FINISHED_GOODS zone
     - productId = ProductionOrder.productId
     - batchId = new batch.id
     - quantity = completedQuantity
     - availableQuantity = completedQuantity
     - reservedQuantity = 0
  7. Create StockLedger:
     - type = IN
     - movementType = PRODUCTION
     - quantity = completedQuantity
     - linkedBatch = new batch
     - referenceId = ProductionOrder.id
  8. Set status = COMPLETED
  9. Create AuditLog: "Production [OrderNumber] completed, [qty] units → Dispatch"
```

**Where This Happens:**
- Files: `src/production-orders/production-orders.service.ts`
- Method: `update()` method, when status → COMPLETED
- Database: Insert Batch, WarehouseStockBalance, StockLedger

---

### Missing Point 3: FIFO Batch Consumption in Material Requests (IMPORTANT)
**Current State:**
- StockLedgerService has FIFO logic (built but unused)
- Material fulfillment doesn't enforce FIFO
- Could consume newest batches instead of oldest

**Problem:** Cost accuracy broken. Should use FIFO (oldest first) but doesn't.

**Required Logic:**
```
When MaterialRequest.fulfill():
  For each material item:
    1. Get ALL active Batches in Storage Warehouse for this product
    2. Sort by: receivedDate ASC (oldest first = FIFO)
    3. For each Batch (in order):
       a) If batch.availableQty >= amount_needed:
          - Consume entirely from this batch
          - Move to next item
       b) Else:
          - Consume all of this batch
          - amount_needed -= consumed
          - Move to next batch
    4. If remaining amount_needed > 0 after all batches:
       - Reject: "Insufficient stock" (should not happen if Phase 1 works)
```

**Where This Happens:**
- Files: `src/material-requests/material-requests.service.ts` → `fulfill()` method
- Calls: StockLedgerService.recordMovement() with useFIFO=true
- Database: StockLedger must record which batch(es) consumed

---

### Missing Point 4: Sale Stock Deduction from Dispatch (CRITICAL)
**Current State:**
- Sale can be created (✓ works)
- Sale status can change to COMPLETED (✓ works)
- ✗ No stock deduction happens
- ✗ No validation that Dispatch has stock

**Problem:** Sale completes without checking or deducting stock. Can oversell.

**Required Logic:**
```
When Sale.complete():
  1. Determine target warehouse: sale.warehouseId OR default Dispatch warehouse
  2. Validate warehouse.warehouseType === DISPATCH
  3. For each SaleItem:
     a) Check: Dispatch warehouse has product in stock
     b) If insufficient: Reject entire sale (or PARTIAL status)
     c) If sufficient: Deduct using FIFO:
        i. Get active Batches in Dispatch for this product
        ii. Sort by receivedDate ASC
        iii. Consume oldest first
        iv. Link batch to SaleItem.batchId
        v. Store batch cost in SaleItem.actualCostPrice
  4. Create StockLedger:
     - type = OUT
     - movementType = SALE
     - quantity = negative (deduction)
     - linkedBatch = consumed batch
     - referenceId = Sale.id
  5. Set sale.status = COMPLETED
  6. Create AuditLog: "Sale [number] completed, stock deducted from Dispatch"
```

**Where This Happens:**
- Files: `src/sales/sales.service.ts` (create if missing)
- Method: `complete()` method (new)
- Database: Update WarehouseStockBalance, insert StockLedger, update SaleItem.batchId

---

### Missing Point 5: FIFO Batch Consumption in Sales (IMPORTANT)
**Current State:**
- Same as Material Request: FIFO logic exists but not used
- Sales could grab any batch instead of oldest

**Problem:** Older inventory never gets used. Could expire.

**Required Logic:**
```
When Sale.complete():
  For each SaleItem:
    1. Get ALL active Batches in Dispatch Warehouse for this product
    2. Sort by: receivedDate ASC (oldest first = FIFO)
    3. For each Batch:
       a) If batch.availableQty >= saleItem.quantity:
          - Use this batch entirely
          - Store: saleItem.batchId = batch.id
          - Move to next item
       b) Else:
          - Use all of this batch
          - quantity_remaining -= batch.availableQty
          - Move to next batch
    4. If remaining > 0:
       - Could fill from multiple batches
       - Store first (primary) batch in saleItem.batchId
       - Log: "Sale consumed from batches [list]"
```

**Where This Happens:**
- Files: `src/sales/sales.service.ts` → `complete()` method
- Database: SaleItem.batchId must be set

---

## 2.2 FLOW COMPLETION DEPENDENCIES

```
Phase 1 Rules Enforced
         ↓
Material Request Approval + Fulfillment
         ↓
Production Completion → FG Batch Creation
         ↓
Sale Completion → Stock Deduction
         ↓
(All linked with FIFO at each step)
```

**Dependency Order:**
1. Material approval/fulfillment (provides flow from Storage)
2. Production FG batch creation (provides flow to Dispatch)
3. Sale completion (provides flow from Dispatch)
4. FIFO applied at each step (ensures cost accuracy)

---

## 2.3 REQUIRED LOGIC CHANGES

### Change 1: Material Request Approval Workflow
**Module:** `material-requests.service.ts`

**Current Code Behavior:**
```typescript
// Probably just creates MaterialRequest with PENDING status
async create(createDto) {
  return tenantClient.materialRequest.create({
    data: {
      ...createDto,
      status: 'PENDING',
    },
  });
}
// No approve() method
```

**Required New Code:**
```typescript
async approve(id: string, approverId: string, comments?: string) {
  // 1. Get request with items
  const request = await tenantClient.materialRequest.findUnique({
    where: { id },
    include: { items: true },
  });
  
  // 2. Validate status is PENDING
  if (request.status !== 'PENDING') {
    throw new BadRequestException('Can only approve PENDING requests');
  }
  
  // 3. Validate stock exists
  for (const item of request.items) {
    const available = await getAvailableStockInStorage(
      item.materialId,
      item.requestedQuantity,
    );
    if (available < item.requestedQuantity) {
      throw new BadRequestException('Insufficient stock');
    }
  }
  
  // 4. Reserve stock
  for (const item of request.items) {
    await reserveStockInStorage(item.materialId, item.requestedQuantity);
  }
  
  // 5. Update request
  return tenantClient.materialRequest.update({
    where: { id },
    data: {
      status: 'APPROVED',
      approvedById: approverId,
      approvedDate: new Date(),
      approvalComments: comments,
    },
  });
}

async fulfill(id: string, userId: string) {
  const request = await tenantClient.materialRequest.findUnique({
    where: { id },
    include: { items: true },
  });
  
  // Validate status is APPROVED
  if (request.status !== 'APPROVED') {
    throw new BadRequestException('Can only fulfill APPROVED requests');
  }
  
  // Consume reserved stock using FIFO
  for (const item of request.items) {
    await consumeStockFromStorageFIFO(
      item.materialId,
      item.approvedQuantity,
      'MATERIAL_REQUEST',
      id,
      userId,
    );
  }
  
  // Update request
  return tenantClient.materialRequest.update({
    where: { id },
    data: {
      status: 'FULFILLED',
      fulfilledById: userId,
      fulfilledDate: new Date(),
    },
  });
}
```

---

### Change 2: Production Completion → FG Batch Creation
**Module:** `production-orders.service.ts`

**Current Code Behavior:**
```typescript
async update(id: string, updateDto) {
  const order = await tenantClient.productionOrder.findUnique({ where: { id } });
  
  if (updateDto.status === 'COMPLETED') {
    return tenantClient.productionOrder.update({
      where: { id },
      data: { status: 'COMPLETED', completedQuantity: updateDto.completedQuantity },
    });
  }
  // No batch creation
}
```

**Required New Code:**
```typescript
async update(id: string, updateDto) {
  const order = await tenantClient.productionOrder.findUnique({
    where: { id },
    include: { plant: true },
  });
  
  if (updateDto.status === 'COMPLETED') {
    // 1. Find Dispatch Warehouse
    const dispatchWh = await tenantClient.warehouse.findFirst({
      where: {
        locationId: order.plant.locationId,
        warehouseType: 'DISPATCH',
        isActive: true,
      },
    });
    
    if (!dispatchWh) {
      throw new Error('No dispatch warehouse found');
    }
    
    // 2. Find or create FINISHED_GOODS zone
    let zone = await tenantClient.warehouseZone.findFirst({
      where: {
        warehouseId: dispatchWh.id,
        zoneType: 'FINISHED_GOODS',
      },
    });
    
    if (!zone) {
      zone = await tenantClient.warehouseZone.create({
        data: {
          warehouseId: dispatchWh.id,
          name: 'Finished Goods',
          code: 'FG-001',
          zoneType: 'FINISHED_GOODS',
          totalCapacity: dispatchWh.availableCapacity,
          availableCapacity: dispatchWh.availableCapacity,
        },
      });
    }
    
    // 3. Create batch
    const batchNumber = await generateBatchNumber('FG');
    const batch = await tenantClient.batch.create({
      data: {
        batchNumber,
        productId: order.productId,
        warehouseId: dispatchWh.id,
        zoneId: zone.id,
        quantity: updateDto.completedQuantity,
        receivedDate: new Date(),
        status: 'ACTIVE',
      },
    });
    
    // 4. Create stock balance
    await tenantClient.warehouseStockBalance.create({
      data: {
        warehouseId: dispatchWh.id,
        zoneId: zone.id,
        productId: order.productId,
        batchId: batch.id,
        quantity: updateDto.completedQuantity,
        availableQuantity: updateDto.completedQuantity,
      },
    });
    
    // 5. Create stock ledger
    await this.stockLedgerService.recordMovement({
      productId: order.productId,
      warehouseId: dispatchWh.id,
      batchId: batch.id,
      quantity: updateDto.completedQuantity,
      movementType: 'IN',
      referenceType: 'PRODUCTION',
      referenceId: id,
    });
    
    // 6. Update order
    return tenantClient.productionOrder.update({
      where: { id },
      data: {
        status: 'COMPLETED',
        completedQuantity: updateDto.completedQuantity,
      },
    });
  }
}
```

---

### Change 3: Sale Completion → Stock Deduction from Dispatch
**Module:** `sales.service.ts` (NEW or extend existing)

**Current Code Behavior:**
```typescript
// Probably just updates status without stock deduction
async updateStatus(id: string, newStatus: string) {
  return tenantClient.sale.update({
    where: { id },
    data: { status: newStatus },
  });
}
```

**Required New Code:**
```typescript
async completeSale(id: string, userId: string) {
  const sale = await tenantClient.sale.findUnique({
    where: { id },
    include: { saleItems: { include: { product: true } } },
  });
  
  // 1. Determine Dispatch warehouse
  let dispatchWh = null;
  if (sale.warehouseId) {
    dispatchWh = await tenantClient.warehouse.findUnique({
      where: { id: sale.warehouseId },
    });
    if (dispatchWh?.warehouseType !== 'DISPATCH') {
      throw new BadRequestException('Sale warehouse must be DISPATCH type');
    }
  } else {
    dispatchWh = await tenantClient.warehouse.findFirst({
      where: {
        locationId: sale.locationId,
        warehouseType: 'DISPATCH',
        isActive: true,
      },
    });
  }
  
  if (!dispatchWh) {
    throw new BadRequestException('No dispatch warehouse available');
  }
  
  // 2. Validate stock for all items
  for (const item of sale.saleItems) {
    const available = await getAvailableStockInDispatch(
      item.productId,
      dispatchWh.id,
    );
    if (available < item.quantity) {
      throw new BadRequestException('Insufficient stock in dispatch');
    }
  }
  
  // 3. Deduct stock using FIFO
  for (const item of sale.saleItems) {
    const consumedBatch = await consumeStockFromDispatchFIFO(
      item.productId,
      dispatchWh.id,
      item.quantity,
      'SALE',
      id,
      userId,
    );
    
    // Link batch to sale item
    await tenantClient.saleItem.update({
      where: { id: item.id },
      data: {
        batchId: consumedBatch.id,
        actualCostPrice: consumedBatch.costPrice, // For profit calculation
      },
    });
  }
  
  // 4. Update sale
  return tenantClient.sale.update({
    where: { id },
    data: {
      status: 'COMPLETED',
      completedAt: new Date(),
    },
  });
}
```

---

## 2.4 VALIDATION CHECKS FOR PHASE 2

### Validation 1: Material Approval Precondition
```
Material Request Approval Request
         ↓
  ┌──────────────────┐
  │ Is status =      │
  │ PENDING?         │
  └──────────────────┘
     ↙ YES     ↖ NO
    ✓          ✗ Reject "Not pending"
    
  ┌──────────────────┐
  │ Is approver      │
  │ Manager/Admin?   │
  └──────────────────┘
     ↙ YES     ↖ NO
    ✓          ✗ Reject "Unauthorized"
    
  ┌──────────────────┐
  │ Storage has all  │
  │ materials?       │
  └──────────────────┘
     ↙ YES     ↖ NO
    ✓          ✗ Reject "Insufficient stock"
    
  ┌──────────────────┐
  │ RESERVE stock    │
  │ Set status=APPR  │
  └──────────────────┘
```

### Validation 2: Material Fulfillment Precondition
```
Material Request Fulfillment Request
         ↓
  ┌──────────────────┐
  │ Is status =      │
  │ APPROVED?        │
  └──────────────────┘
     ↙ YES     ↖ NO
    ✓          ✗ Reject "Not approved"
    
  ┌──────────────────┐
  │ Reserved stock   │
  │ still available? │
  └──────────────────┘
     ↙ YES     ↖ NO
    ✓          ✗ Reject "Insufficient"
    
  ┌──────────────────┐
  │ Consume FIFO     │
  │ (oldest first)   │
  │ Set status=FULF  │
  └──────────────────┘
```

### Validation 3: Production Completion Precondition
```
Production Completion Request
         ↓
  ┌──────────────────┐
  │ completedQty > 0?│
  └──────────────────┘
     ↙ YES     ↖ NO
    ✓          ✗ Reject "Zero quantity"
    
  ┌──────────────────┐
  │ Dispatch WH      │
  │ exists for plant?│
  └──────────────────┘
     ↙ YES     ↖ NO
    ✓          ✗ Reject "No dispatch WH"
    
  ┌──────────────────┐
  │ Create FG batch  │
  │ in Dispatch      │
  │ Set status=COMPL │
  └──────────────────┘
```

### Validation 4: Sale Completion Precondition
```
Sale Completion Request
         ↓
  ┌──────────────────┐
  │ Warehouse type   │
  │ = DISPATCH?      │
  └──────────────────┘
     ↙ YES     ↖ NO
    ✓          ✗ Reject "Wrong warehouse"
    
  ┌──────────────────┐
  │ Dispatch has all │
  │ items in stock?  │
  └──────────────────┘
     ↙ YES     ↖ NO
    ✓          ✗ Reject "Insufficient"
    
  ┌──────────────────┐
  │ Consume FIFO     │
  │ from Dispatch    │
  │ Link batch to    │
  │ sale item        │
  │ Set status=COMPL │
  └──────────────────┘
```

---

## 2.5 PHASE 2 DEPENDENCIES

**Depends On:** Phase 1 (all rules enforced)

**Blockers for Phase 3:** Material Request workflow, Production batch creation, and Sale deduction must all work before profit can be calculated.

---

# PHASE 3: PROFIT & FINALIZATION (COST & CONTROL)
## Objective
**Calculate profit ONLY after sale approval, ensure profit is batch-aware and cost-correct, lock financial data after completion to prevent mutation.**

### Why Phase 3 Last?
- Phases 1 and 2 ensure stock movements are correct
- Phase 3 calculates financial results BASED ON correct stock movements
- Only trustworthy if stock flow is locked in first

---

## 3.1 PROFIT LOGIC RULES

### Rule 1: Profit Calculation Trigger Point (CRITICAL)
**Statement:** Profit can ONLY be calculated after Sale is in COMPLETED status AND stock has been deducted from Dispatch Warehouse.

**Current Violation:**
- No profit calculation trigger exists
- If calculation exists, it doesn't validate sale completion
- Could calculate profit for unsold goods

**Rule Definition:**
```
ProfitService.calculateProfit() can ONLY execute when:
  a) sale.status === COMPLETED (not DRAFT, PARTIAL, CANCELLED)
  b) StockLedger has OUT entry for this sale
  c) SaleItem.batchId is populated (batch is known)
  d) SaleItem.actualCostPrice is populated (cost is known)

If any condition fails:
  - Profit calculation throws error
  - Returns 0 or null (not a value)
  - No profit recorded to database
```

**Why This Matters:** Prevents calculating profit for:
- Sales that haven't been completed
- Sales without actual stock deduction
- Sales without known batch cost

---

### Rule 2: Profit Must Be Batch-Aware (CRITICAL)
**Statement:** Profit calculation must use actual cost from consumed batch, not generic product cost price.

**Current Violation:**
- SaleItem has costPrice field (generic)
- Batch cost (what was paid for this specific batch) not tracked
- Profit calculated with wrong cost

**Rule Definition:**
```
For each SaleItem in a completed Sale:
  Revenue = saleItem.lineTotal (what customer paid)
  Cost = saleItem.actualCostPrice × saleItem.quantity
         (actualCostPrice comes from the batch, not the product)
  Profit = Revenue - Cost

Example:
  Product cost price: 100
  Batch 1 cost: 80 (old purchase, cheaper)
  Batch 2 cost: 120 (new purchase, expensive)
  
  If sale uses Batch 1: Cost = 80 (correct)
  If calculation uses product price 100: Cost = 100 (wrong!)
```

**Where Cost Comes From:**
```
Batch.costPrice (should exist or be calculated)
  ← PurchaseItem.costPrice (what was paid for this batch)
  ← When batch created via MarkAsReceived()
```

---

### Rule 3: Profit Components Must Be Tracked Separately (IMPORTANT)
**Statement:** Profit must be broken down into components: COGS (Cost of Goods Sold), Production Cost, Profit.

**Rule Definition:**
```
For each completed Sale:
  Revenue = sum(saleItem.lineTotal)
  COGS = sum(saleItem.actualCostPrice × quantity)  ← Raw material cost
  ProductionCost = (if applicable, sum of labor/overhead)
  GrossProfit = Revenue - COGS
  NetProfit = GrossProfit - ProductionCost

Track separately:
  - FinancialEvent[REVENUE] = Revenue
  - FinancialEvent[COST_GOODS_SOLD] = COGS
  - FinancialEvent[COST_PRODUCTION] = ProductionCost (if any)
```

**Why Separate:** Allows different profit reports:
- Gross profit (revenue - COGS only)
- Operating profit (gross - overhead)
- Net profit (bottom line)

---

### Rule 4: Profit Cannot Be Recalculated or Mutated (CRITICAL)
**Statement:** Once profit is recorded for a completed sale, it becomes immutable. Cannot be recalculated if cost changes later.

**Current Violation:**
- If batch cost changes, profit could be recalculated
- No "locking" mechanism exists
- Profit is mutable (can be wrong)

**Rule Definition:**
```
When Sale.status = COMPLETED:
  1. Calculate profit
  2. Store in FinancialEvent (immutable ledger)
  3. Set Sale.profitLocked = true
  
If anyone tries to modify:
  - Sale.status
  - SaleItem.actualCostPrice
  - Related Batch.costPrice
  
Then:
  If Sale.profitLocked = true:
    REJECT change with error
    "Cannot modify completed sale"

Exception:
  - Only ADMIN can unlock (audit trail required)
  - Creates reverse entry + new entry (not mutation)
```

---

### Rule 5: Profit Calculation Must Account for All Cost Sources (IMPORTANT)
**Statement:** Profit must include raw material cost AND production cost (if any).

**Rule Definition:**
```
Total Cost = Raw Material Cost + Production Cost

Raw Material Cost:
  - From batch FIFO consumption
  - Stored in SaleItem.actualCostPrice

Production Cost:
  - From FinancialEvent[COST_PRODUCTION] linked to batch
  - Allocated per unit produced

Example:
  Raw material cost: 100/unit
  Production cost: 50/unit (labor, overhead)
  Sale price: 300/unit
  Profit: 300 - 100 - 50 = 150/unit
```

---

## 3.2 PROFIT CALCULATION TRIGGERS

### Trigger 1: Sale Completion (Primary)
```
Event: Sale.status transitions to COMPLETED

Action:
  1. Validate: All SaleItems have batchId populated
  2. Validate: All SaleItems have actualCostPrice set
  3. For each SaleItem:
     a) revenue = lineTotal
     b) cogs = actualCostPrice × quantity
     c) itemProfit = revenue - cogs
  4. Sum across all items:
     totalRevenue = sum(lineTotal)
     totalCOGS = sum(cogs)
     totalProfit = totalRevenue - totalCOGS
  5. Get production cost (if batch linked to ProductionOrder):
     productionCost = FinancialEvent[COST_PRODUCTION] for that order
  6. Net Profit = totalProfit - productionCost
  7. Create FinancialEvent records:
     - REVENUE: totalRevenue
     - COST_GOODS_SOLD: totalCOGS
     - NET_PROFIT: netProfit
  8. Set: sale.profitLocked = true
```

**Where:** `src/sales/sales.service.ts` → `complete()` method

### Trigger 2: Batch Cost Lock (Safety)
```
Event: Batch is consumed by a Sale

Precondition: 
  Batch.costPrice must be locked before sale uses it

Action:
  When Batch is created via MarkAsReceived():
    1. costPrice = purchaseItem.costPrice
    2. batchCostLocked = true
    
  If anyone tries to update Batch.costPrice:
    If batchCostLocked = true:
      REJECT change
      "Batch cost is locked (in use by sale)"
```

**Where:** `src/batches/` (validation on update)

### Trigger 3: No Manual Profit Entry (Prevention)
```
Rule: Profit CANNOT be manually created or edited

Prevention:
  - No API endpoint to POST /profits
  - No API endpoint to PUT /profits/:id
  - Profit created ONLY as side effect of Sale completion
  
Exception:
  - ADMIN only: Can reverse/adjust with audit trail
  - Creates new FinancialEvent (doesn't mutate old)
```

---

## 3.3 BATCH COST TRACKING LOGIC

### How Batch Cost Is Determined

```
Purchase Order Created
         ↓
Purchase Item: cost_price = 100
         ↓
Purchase Marked as Received
         ↓
Batch Created
  batch.costPrice = purchaseItem.costPrice = 100
  batch.costLocked = true
         ↓
Material Request approved (reserves batch)
         ↓
Material Request fulfilled (consumes batch)
         ↓
Production uses consumed batch
         ↓
Production completed, FG batch created
  fgBatch.costPrice = sum(raw material batches consumed)
         ↓
Sale created from FG batch
         ↓
Sale completed
  saleItem.actualCostPrice = fgBatch.costPrice
  profit = revenue - actualCostPrice
```

### Where Cost Is Stored

| Entity | Field | Origin | Locked? |
|---|---|---|---|
| PurchaseItem | costPrice | Manual input | ✓ Yes |
| Batch (Raw Material) | costPrice | PurchaseItem.costPrice | ✓ Yes |
| Batch (Finished Goods) | costPrice | Sum of consumed raw batches | ✓ Yes |
| SaleItem | actualCostPrice | Batch.costPrice | ✓ Yes |
| FinancialEvent | amount | Calculated at completion | ✓ Yes |

---

## 3.4 AUDIT & LOCKING STRATEGY

### Immutability Levels

**Level 1: Batch Cost Lock**
```
Status: ACTIVE → CONSUMED
Action: costPrice becomes immutable

Code:
  If Batch.status !== CONSUMED:
    Allow update Batch.costPrice
  If Batch.status = CONSUMED:
    REJECT update Batch.costPrice
    "Cost is locked (batch consumed)"
```

**Level 2: Sale Profit Lock**
```
Status: DRAFT → COMPLETED
Action: Profit calculated and locked

Code:
  If Sale.status !== COMPLETED:
    Allow change status
  If Sale.status = COMPLETED:
    If anyone tries: UPDATE sale.status:
      REJECT with error
      "Sale is completed and locked"
      
    If anyone tries: UPDATE saleItem.actualCostPrice:
      REJECT with error
      "Sale profit is locked"
      
    If anyone tries: UPDATE saleItem.quantity:
      REJECT with error
      "Sale profit is locked"
```

**Level 3: Financial Event Immutability**
```
Table: financial_events
Type: Immutable ledger (like accounting journal)

Rules:
  - INSERT allowed (on sale completion)
  - UPDATE not allowed
  - DELETE not allowed
  
Exception:
  - ADMIN can INSERT reverse entry:
    financialEvent[REVENUE_REVERSAL] = -previousAmount
    financialEvent[COGS_REVERSAL] = -previousAmount
    (Creates new records, doesn't change old)
```

---

## 3.5 PROFIT CALCULATION CODE STRUCTURE

### Helper 1: Get Sale Costs
```typescript
async getSaleCosts(saleId: string) {
  const sale = await tenantClient.sale.findUnique({
    where: { id: saleId },
    include: {
      saleItems: {
        include: {
          batch: { select: { costPrice: true } },
        },
      },
    },
  });
  
  // Calculate COGS
  let totalCOGS = 0;
  for (const item of sale.saleItems) {
    const itemCost = item.batch?.costPrice || item.product?.costPrice || 0;
    totalCOGS += itemCost * item.quantity;
  }
  
  return { totalCOGS };
}
```

### Helper 2: Get Production Costs
```typescript
async getProductionCosts(batchId: string) {
  // Find if this batch came from a production order
  // and get the associated production cost
  
  const batch = await tenantClient.batch.findUnique({
    where: { id: batchId },
  });
  
  if (!batch.productionOrderId) {
    return 0; // No production cost (purchased finished goods?)
  }
  
  const productionCost = await tenantClient.financialEvent.aggregate({
    where: {
      type: 'COST_PRODUCTION',
      referenceId: batch.productionOrderId,
    },
    _sum: { amount: true },
  });
  
  return productionCost._sum.amount || 0;
}
```

### Helper 3: Lock Profit
```typescript
async lockProfit(saleId: string) {
  return tenantClient.sale.update({
    where: { id: saleId },
    data: {
      profitLocked: true,
      lockedAt: new Date(),
    },
  });
}
```

### Main: Calculate and Record Profit
```typescript
async calculateAndRecordProfit(saleId: string) {
  // 1. Get sale
  const sale = await tenantClient.sale.findUnique({
    where: { id: saleId },
    include: { saleItems: true },
  });
  
  // Validate
  if (sale.status !== 'COMPLETED') {
    throw new Error('Sale must be completed');
  }
  
  if (sale.profitLocked) {
    throw new Error('Profit already locked');
  }
  
  // 2. Calculate revenue
  const revenue = sale.saleItems.reduce((sum, item) => sum + item.lineTotal, 0);
  
  // 3. Calculate COGS
  const { totalCOGS } = await this.getSaleCosts(saleId);
  
  // 4. Get production costs
  const productionCost = await this.getProductionCosts(saleId); // simplified
  
  // 5. Calculate profit
  const grossProfit = revenue - totalCOGS;
  const netProfit = grossProfit - productionCost;
  
  // 6. Create financial events
  await tenantClient.financialEvent.createMany({
    data: [
      {
        type: 'REVENUE',
        amount: revenue,
        referenceId: saleId,
        referenceType: 'SALE',
      },
      {
        type: 'COST_GOODS_SOLD',
        amount: totalCOGS,
        referenceId: saleId,
        referenceType: 'SALE',
      },
      {
        type: 'NET_PROFIT',
        amount: netProfit,
        referenceId: saleId,
        referenceType: 'SALE',
      },
    ],
  });
  
  // 7. Lock profit
  await this.lockProfit(saleId);
}
```

---

## 3.6 VALIDATION CHECKS FOR PHASE 3

### Validation 1: Sale Completion Precondition (Before Profit)
```
Sale.complete() called
         ↓
  ┌──────────────────┐
  │ Is status =      │
  │ DRAFT or PARTIAL?│
  └──────────────────┘
     ↙ YES     ↖ NO
    ✓          ✗ Reject "Already completed"
    
  ┌──────────────────┐
  │ Stock deducted?  │
  │ (StockLedger OUT │
  │  entry exists)   │
  └──────────────────┘
     ↙ YES     ↖ NO
    ✓          ✗ Reject "Stock not deducted"
    
  ┌──────────────────┐
  │ All saleItems    │
  │ have batchId?    │
  └──────────────────┘
     ↙ YES     ↖ NO
    ✓          ✗ Reject "Batch not set"
    
  ┌──────────────────┐
  │ All saleItems    │
  │ have actualCost? │
  └──────────────────┘
     ↙ YES     ↖ NO
    ✓          ✗ Reject "Cost not set"
    
  ┌──────────────────┐
  │ Calculate profit │
  │ Create FE record │
  │ Lock sale        │
  └──────────────────┘
```

### Validation 2: Batch Cost Lock Precondition
```
Attempt to modify Batch.costPrice
         ↓
  ┌──────────────────┐
  │ Is batch.status  │
  │ = CONSUMED?      │
  └──────────────────┘
     ↙ YES     ↖ NO
    ✗          ✓
  Reject   Allow update
  "Locked"  (before used)
```

### Validation 3: Profit Immutability Precondition
```
Attempt to modify completed Sale
         ↓
  ┌──────────────────┐
  │ Is sale.status   │
  │ = COMPLETED?     │
  └──────────────────┘
     ↙ YES     ↖ NO
    ✗          ✓
  Reject   Allow change
  "Locked"
```

---

## 3.7 PHASE 3 DEPENDENCIES

**Depends On:**
- Phase 1 (rules enforced, stock accurate)
- Phase 2 (workflows complete, batches linked)

**Critical Requirements:**
- Sale.complete() from Phase 2 must have deducted stock first
- SaleItem.batchId must be populated (Phase 2)
- SaleItem.actualCostPrice must be populated (Phase 2)
- All FinancialEvents are immutable (Phase 3 only)

---

# 📊 CROSS-PHASE DEPENDENCY MAP

```
                    ┌─────────────┐
                    │  PHASE 1    │
                    │ FOUNDATION  │
                    │  & CONTROL  │
                    └──────┬──────┘
                           │
          ┌────────────────┼────────────────┐
          │                │                │
    Warehouse Type    Stock Validation    Negative Block
    Enforcement       (No oversell)        Prevention
          │                │                │
          └────────────────┼────────────────┘
                           ↓
                    ┌─────────────┐
                    │  PHASE 2    │
                    │    FLOW     │
                    │ COMPLETION  │
                    └──────┬──────┘
                           │
    ┌──────────────────────┼──────────────────────┐
    │                      │                      │
Material Request      Production FG         Sale Stock
Approve/Fulfill       Batch Creation        Deduction
    │                      │                      │
    ├─ Reserve stock   ├─ Create batch       ├─ Deduct FIFO
    ├─ Deduct FIFO     ├─ Set batch.id       ├─ Link batch
    └─ Link to Prod    └─ Link to Dispatch   └─ Set cost
                           │
          ┌────────────────┴────────────────┐
          │                                 │
    All stock movements must have:    All batches must have:
    - Reference type (PURCHASE/MR/PROD/SALE)
    - Reference ID (linked entity)
    - Batch ID (which batch)
    - Audit log entry
                           │
          ┌────────────────┴────────────────┐
          │                                 │
    Only then can profit be calculated    │
                           │
                           ↓
                    ┌─────────────┐
                    │  PHASE 3    │
                    │   PROFIT    │
                    │ & FINALIZE  │
                    └──────┬──────┘
                           │
              ┌────────────┼────────────┐
              │            │            │
        Cost Tracking  Batch Costing  Profit Lock
              │            │            │
         From batches  From PurchaseItem immutable
         FIFO order    (batch.costPrice)
              │            │            │
              └────────────┼────────────┘
                           ↓
              ┌────────────────────┐
              │  Profit Calculated │
              │  & Recorded in FE  │
              │  (Immutable Ledger)│
              └────────────────────┘
```

---

# 🎯 SUCCESS CRITERIA FOR 3 PHASES

## Phase 1 Success: Rules Are Enforced
- [ ] Cannot receive purchase to DISPATCH warehouse
- [ ] Cannot sell from STORAGE warehouse
- [ ] Cannot deduct stock below zero
- [ ] Material Request requires approval before fulfillment
- [ ] All violations throw clear errors with reasons

## Phase 2 Success: Flow Is Complete
- [ ] Material Request approval reserves storage stock
- [ ] Material Request fulfillment deducts using FIFO
- [ ] Production completion creates batch in Dispatch
- [ ] Sale completion deducts from Dispatch using FIFO
- [ ] Batch linkage is maintained throughout
- [ ] Stock movements create audit log

## Phase 3 Success: Profit Is Correct & Safe
- [ ] Profit calculated only after sale completion
- [ ] Profit uses batch cost, not generic cost
- [ ] Profit includes both COGS and production cost (if any)
- [ ] Profit is recorded in immutable FinancialEvent ledger
- [ ] Completed sales cannot be modified
- [ ] Audit trail shows all cost calculations

---

# 📋 IMPLEMENTATION SEQUENCE

**Phase 1 (5-7 days):** Foundation & Control
- Days 1-2: Warehouse type validation service + checks
- Days 2-3: Material Request approval enforcement
- Days 3-4: Stock deduction validation gates
- Days 4-5: Database constraints (no negative stock)
- Days 5-6: Testing Phase 1 in isolation
- Day 7: Integration testing Phase 1

**Phase 2 (5-7 days):** Flow Completion (Depends on Phase 1)
- Days 1-2: Material Request fulfill() with FIFO
- Days 2-3: Production complete() → FG batch creation
- Days 3-4: Sale complete() → stock deduction from Dispatch
- Days 4-5: FIFO enforcement in sale completion
- Days 5-6: Testing Phase 2 workflows
- Day 7: Integration testing Phase 1+2

**Phase 3 (3-4 days):** Profit & Finalization (Depends on Phase 1+2)
- Days 1: Batch cost tracking logic
- Day 2: Profit calculation on sale completion
- Day 3: Profit locking & immutability
- Day 4: Testing Phase 3 + integration all 3 phases

**Total Timeline:** 13-18 days

---

# 🔒 GOVERNANCE & ROLLBACK PLAN

### Phase 1 Rollback
- Easiest to rollback (validation only, no data structure changes)
- If Phase 1 fails: Remove validation, revert code to before Phase 1

### Phase 2 Rollback
- Medium difficulty (schema changes, batch creation logic)
- If Phase 2 fails: Reverse schema migrations, revert service code
- Note: May have orphaned batches in database (clean up manual)

### Phase 3 Rollback
- Hardest to rollback (immutable ledger, financial events)
- If Phase 3 fails: Carefully reverse FinancialEvent records
- Note: Profit calculations are recorded, may need audit reset

### Prevention Strategy
- Implement each phase on feature branch
- Full testing on staging before merge to main
- Phase 1 must be 100% stable before Phase 2 starts
- Phase 2 must be 100% stable before Phase 3 starts
- Only merge to production if all tests pass

---

# ✅ PHASE GATE CRITERIA

**Gate 1: Before Phase 2 Can Start**
- [ ] Phase 1 code reviewed and approved
- [ ] Phase 1 has 90%+ test coverage
- [ ] Phase 1 passes all integration tests
- [ ] No regressions in existing purchase flow
- [ ] No regressions in existing sale flow

**Gate 2: Before Phase 3 Can Start**
- [ ] Phase 2 code reviewed and approved
- [ ] Phase 2 has 90%+ test coverage
- [ ] Phase 2 passes all workflow tests
- [ ] Material Request → Production → Dispatch proven working
- [ ] FIFO proven working in production

**Gate 3: Before Production Deployment**
- [ ] Phase 3 code reviewed and approved
- [ ] All 3 phases integrated and tested
- [ ] End-to-end test: Purchase → Storage → MR → Prod → Dispatch → Sale → Profit
- [ ] Stock audit: Database stock matches expected
- [ ] Profit audit: Profit calculation verified against manual calc
- [ ] Load test: Performance acceptable
- [ ] Security review: No SQL injection, auth issues
- [ ] Rollback plan tested and ready

---

# 📝 SUMMARY

This 3-phase plan transforms your ERP from **broken but structured** to **safe and correct**:

**Phase 1** establishes that **you CANNOT make wrong stock movements** (safety first).

**Phase 2** establishes that **you MUST follow the mandatory flow** (workflow enforcement).

**Phase 3** establishes that **profit is only trustworthy if flow is correct** (financial integrity).

The phases build on each other. Each phase depends on the previous one being correct. This sequencing prevents implementing profit logic on broken stock movements, or workflow logic without safety guards.

**Result:** After all 3 phases, your ERP will:
✅ Prevent stock mismatch (Phase 1)
✅ Complete the entire mandatory flow (Phase 2)
✅ Calculate trustworthy, batch-aware profit (Phase 3)

This is the **strategic execution plan**. The tactical implementation guide (code changes, test cases, etc.) follows this plan.

