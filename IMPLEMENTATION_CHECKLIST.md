# 📋 IMPLEMENTATION CHECKLIST - CRITICAL FIXES

**Purpose:** Step-by-step guide to fix all critical issues  
**Timeline:** 9-10 business days  
**Status:** Ready to implement

---

## ISSUE #1: FINISHED GOODS BATCH CREATION (Days 1-2)

### Pre-Implementation
- [ ] Review ProductionOrdersService.ts (lines 1-100)
- [ ] Understand Batch model relationships
- [ ] Identify Dispatch warehouse retrieval logic
- [ ] Check warehouse zone logic

### Implementation Steps

#### Step 1.1: Create Helper Method for Batch Generation
**File:** `src/production-orders/production-orders.service.ts`

```typescript
private async generateFinishedGoodsBatchNumber(
  tenantClient: PrismaClient,
): Promise<string> {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  
  const count = await tenantClient.batch.count({
    where: {
      batchNumber: { startsWith: `FG-${year}${month}` },
    },
  });

  return `FG-${year}${month}-${String(count + 1).padStart(5, '0')}`;
}
```

**Checklist:**
- [ ] Method added
- [ ] Naming convention matches (FG-YYYYMM-XXXXX)
- [ ] Returns unique number

#### Step 1.2: Add Batch Creation on Production Completion
**File:** `src/production-orders/production-orders.service.ts` → `update()` method

**Location:** When status transitions to COMPLETED

```typescript
if (updateDto.status === ProductionOrderStatus.COMPLETED && !existing.actualEndDate) {
  updateData.actualEndDate = new Date();
  
  // NEW CODE HERE:
  await this.createFinishedGoodsBatch(
    tenantClient,
    id,
    productionOrder.completedQuantity,
    userId
  );
}
```

**Checklist:**
- [ ] Code added to correct location
- [ ] Calls before status update
- [ ] Passes correct parameters
- [ ] Error handling added

#### Step 1.3: Implement createFinishedGoodsBatch() Full Method
**File:** `src/production-orders/production-orders.service.ts`

**See:** `ERP_COMPREHENSIVE_AUDIT_REPORT.md` Section 4, Change #1 for full code

**Checklist:**
- [ ] Method finds dispatch warehouse
- [ ] Creates FINISHED_GOODS zone if missing
- [ ] Generates batch number
- [ ] Creates Batch record
- [ ] Creates WarehouseStockBalance
- [ ] Records StockLedger
- [ ] Transaction wrapped
- [ ] Error handling for missing warehouse

#### Step 1.4: Database Migration
**File:** Create new migration file

```bash
# Run: npx prisma migrate dev --name add_finished_goods_batch_creation
```

**Changes Needed:**
- [ ] No schema changes needed (existing models sufficient)
- [ ] Run migration to verify schema consistency

#### Step 1.5: Test Cases
**File:** `src/production-orders/production-orders.service.spec.ts`

**Test 1: Batch Created on Completion**
- [ ] Create production order
- [ ] Complete production order
- [ ] Verify batch exists with correct quantity
- [ ] Verify batch in dispatch warehouse
- [ ] Verify zone is FINISHED_GOODS

**Test 2: Batch Stock Balance Created**
- [ ] Complete production order
- [ ] Verify WarehouseStockBalance exists
- [ ] Verify quantity matches batch
- [ ] Verify availableQuantity = quantity

**Test 3: Stock Ledger Recorded**
- [ ] Complete production order
- [ ] Verify StockLedger entry created
- [ ] Verify type = IN
- [ ] Verify referenceType = PRODUCTION

**Checklist:**
- [ ] All 3 test cases pass
- [ ] Code coverage > 80%
- [ ] Error cases tested

### Post-Implementation Validation
- [ ] Manual test: Create → Complete production order
- [ ] Verify dispatch warehouse has batch
- [ ] Verify inventory reports show finished goods
- [ ] Verify no errors in logs

**Status:** ⏳ PENDING
**Effort:** 2-3 days

---

## ISSUE #2: WAREHOUSE TYPE VALIDATION (Days 2-3)

### Pre-Implementation
- [ ] Review Warehouse model (warehouseType field)
- [ ] Identify all stock movement entry points
- [ ] List all services that create stock movements

### Implementation Steps

#### Step 2.1: Create WarehouseValidationService
**File:** `src/common/services/warehouse-validation.service.ts` (NEW)

**See:** `ERP_COMPREHENSIVE_AUDIT_REPORT.md` Section 4, Change #2 for full code

**Checklist:**
- [ ] Service created
- [ ] validateWarehouseType() method implemented
- [ ] Validates warehouse exists
- [ ] Validates warehouse type matches
- [ ] Validates warehouse is active
- [ ] Error messages are clear

#### Step 2.2: Apply Validation in Purchase Service
**File:** `src/purchases/purchase.service.ts` → `markAsReceived()` method

**Location:** After warehouse is found (around line 680)

```typescript
// NEW: Validate warehouse is STORAGE type
await this.warehouseValidationService.validateWarehouseType(
  tenantClient,
  warehouseId,
  'STORAGE',
);
```

**Checklist:**
- [ ] Validation added
- [ ] Correct location (before stock movement)
- [ ] Error message clear

#### Step 2.3: Apply Validation in Sales Service
**File:** `src/sales/sales.service.ts` (CREATE IF MISSING)

**Location:** In completeSale() method

```typescript
// NEW: Validate warehouse is DISPATCH type
if (sale.warehouseId) {
  await this.warehouseValidationService.validateWarehouseType(
    tenantClient,
    sale.warehouseId,
    'DISPATCH',
  );
}
```

**Checklist:**
- [ ] Validation added
- [ ] Handles cases where warehouseId is null
- [ ] Error message clear

#### Step 2.4: Apply Validation in Material Request Service
**File:** `src/material-requests/material-requests.service.ts`

**Location:** In approve() and fulfill() methods

```typescript
// NEW: Validate warehouse is STORAGE type
if (!storageWarehouse || storageWarehouse.warehouseType !== 'STORAGE') {
  throw new BadRequestException('No storage warehouse available for plant');
}
```

**Checklist:**
- [ ] Validation in approve()
- [ ] Validation in fulfill()
- [ ] Error message clear

#### Step 2.5: Test Cases
**File:** `src/common/services/warehouse-validation.service.spec.ts` (NEW)

**Test 1: Correct Warehouse Type Passes**
- [ ] Warehouse type matches required type
- [ ] Warehouse is active
- [ ] No error thrown

**Test 2: Wrong Warehouse Type Fails**
- [ ] Warehouse type doesn't match
- [ ] Error thrown
- [ ] Error message includes warehouse name and type

**Test 3: Inactive Warehouse Fails**
- [ ] Warehouse type correct
- [ ] Warehouse is inactive
- [ ] Error thrown with message "not active"

**Test 4: Missing Warehouse Fails**
- [ ] Warehouse doesn't exist
- [ ] Error thrown with NotFoundException
- [ ] Clear warehouse ID in error

**Checklist:**
- [ ] All 4 test cases pass
- [ ] Code coverage > 80%

### Post-Implementation Validation
- [ ] Try receiving to DISPATCH warehouse (should fail)
- [ ] Try selling from STORAGE warehouse (should fail)
- [ ] Verify receiving to STORAGE works
- [ ] Verify selling from DISPATCH works

**Status:** ⏳ PENDING
**Effort:** 2 days

---

## ISSUE #3: STOCK DEDUCTION ON SALES (Days 3)

### Pre-Implementation
- [ ] Create sales.service.ts if missing
- [ ] Review Sale and SaleItem models
- [ ] Check StockLedgerService.recordMovement()

### Implementation Steps

#### Step 3.1: Create Sales Service (If Missing)
**File:** `src/sales/sales.service.ts` (CHECK IF EXISTS)

If exists, update it. If missing, create new.

**Checklist:**
- [ ] File exists or created
- [ ] Has completeSale() method
- [ ] Imports all dependencies

#### Step 3.2: Add Stock Deduction Method
**File:** `src/sales/sales.service.ts`

**See:** `ERP_COMPREHENSIVE_AUDIT_REPORT.md` Section 4, Change #4 for full code

**Methods to Add:**
- [ ] completeSale()
- [ ] getAvailableStock()
- [ ] consumeStockFIFO()
- [ ] getBatchCost() (helper)

**Checklist:**
- [ ] All methods implemented
- [ ] FIFO logic correct
- [ ] Batch linkage works
- [ ] Error handling comprehensive

#### Step 3.3: Call from Sales Controller
**File:** `src/sales/sales.controller.ts`

**Location:** When sale status changes to COMPLETED

```typescript
@Post(':id/complete')
async completeSale(@Param('id') id: string) {
  return this.salesService.completeSale(tenantClient, id, userId);
}
```

**Checklist:**
- [ ] Controller endpoint created
- [ ] Calls service method
- [ ] Error handling in controller

#### Step 3.4: Update SaleItem Schema
**File:** `prisma/schema.prisma`

**Changes:**
```prisma
model SaleItem {
  // ... existing fields ...
  batchId           String?         @map("batch_id")
  batch             Batch?          @relation(fields: [batchId], references: [id])
}
```

**Checklist:**
- [ ] Schema updated
- [ ] Migration created
- [ ] Migration applied

#### Step 3.5: Test Cases
**File:** `src/sales/sales.service.spec.ts`

**Test 1: Sufficient Stock - Sale Completes**
- [ ] Create batch with quantity 100
- [ ] Create sale for 50
- [ ] Complete sale
- [ ] Verify stock reduced to 50
- [ ] Verify batch linked to sale item

**Test 2: Insufficient Stock - Sale Fails**
- [ ] Create batch with quantity 30
- [ ] Create sale for 50
- [ ] Attempt to complete
- [ ] Error thrown
- [ ] Stock unchanged

**Test 3: Multiple Batches - FIFO Applied**
- [ ] Create batch 1 (qty 30, received day 1)
- [ ] Create batch 2 (qty 30, received day 2)
- [ ] Create sale for 50
- [ ] Complete sale
- [ ] Verify batch 1 completely consumed
- [ ] Verify batch 2 partially consumed (20 left)

**Test 4: Wrong Warehouse - Sale Fails**
- [ ] Create batch in STORAGE warehouse
- [ ] Create sale
- [ ] Attempt to complete
- [ ] Error thrown about wrong warehouse

**Test 5: Stock Ledger Created**
- [ ] Complete sale
- [ ] Verify StockLedger entry exists
- [ ] Verify type = OUT
- [ ] Verify quantity = negative

**Checklist:**
- [ ] All 5 test cases pass
- [ ] Code coverage > 85%

### Post-Implementation Validation
- [ ] Manual test: Sell more than available (should fail)
- [ ] Manual test: Sell from STORAGE (should fail)
- [ ] Manual test: Normal sale (should work)
- [ ] Verify batch quantities in database

**Status:** ⏳ PENDING
**Effort:** 2 days

---

## ISSUE #4: MATERIAL REQUEST APPROVAL (Days 4-5)

### Pre-Implementation
- [ ] Review MaterialRequest and MaterialRequestItem models
- [ ] Check existing create() method
- [ ] Plan approval state transitions

### Implementation Steps

#### Step 4.1: Implement approve() Method
**File:** `src/material-requests/material-requests.service.ts`

**See:** `ERP_COMPREHENSIVE_AUDIT_REPORT.md` Section 4, Change #5 for full code

**Checklist:**
- [ ] Method validates status is PENDING
- [ ] Validates storage warehouse exists
- [ ] Checks stock availability for all items
- [ ] Reserves stock (updates reservedQuantity)
- [ ] Sets approvedDate and approvedById
- [ ] Changes status to APPROVED

#### Step 4.2: Implement fulfill() Method
**File:** `src/material-requests/material-requests.service.ts`

**See:** `ERP_COMPREHENSIVE_AUDIT_REPORT.md` Section 4, Change #5 for full code

**Checklist:**
- [ ] Method validates status is APPROVED
- [ ] Consumes reserved stock using FIFO
- [ ] Deducts from quantity and reservedQuantity
- [ ] Records StockLedger
- [ ] Sets fulfilledDate and fulfilledById
- [ ] Changes status to FULFILLED

#### Step 4.3: Helper Method - consumeStockForMaterialRequest()
**File:** `src/material-requests/material-requests.service.ts`

**See:** `ERP_COMPREHENSIVE_AUDIT_REPORT.md` Section 4, Change #5 for full code

**Checklist:**
- [ ] Gets reserved batches only
- [ ] Applies FIFO by receivedDate
- [ ] Updates WarehouseStockBalance
- [ ] Records StockLedger
- [ ] Updates batch consumedQuantity
- [ ] Throws error if insufficient reserved

#### Step 4.4: Add Endpoints
**File:** `src/material-requests/material-requests.controller.ts`

```typescript
@Post(':id/approve')
async approve(
  @Param('id') id: string,
  @Body() dto: { comments?: string },
) {
  return this.materialRequestsService.approve(
    tenantClient,
    id,
    dto.comments,
    userId,
  );
}

@Post(':id/fulfill')
async fulfill(@Param('id') id: string) {
  return this.materialRequestsService.fulfill(tenantClient, id, userId);
}
```

**Checklist:**
- [ ] Both endpoints created
- [ ] Proper HTTP methods (POST)
- [ ] Swagger documentation added

#### Step 4.5: Update Schema (If Needed)
**File:** `prisma/schema.prisma`

Check if these fields exist in MaterialRequestItem:
- [ ] approvedQuantity (should exist)
- [ ] fulfilledQuantity (should exist)

If missing, add them and create migration.

#### Step 4.6: Test Cases
**File:** `src/material-requests/material-requests.service.spec.ts`

**Test 1: Approve with Sufficient Stock**
- [ ] Create material request
- [ ] Create batches with sufficient stock
- [ ] Call approve()
- [ ] Verify status = APPROVED
- [ ] Verify approvedById set
- [ ] Verify stock reserved

**Test 2: Approve with Insufficient Stock**
- [ ] Create material request
- [ ] Create batches with insufficient stock
- [ ] Call approve()
- [ ] Error thrown
- [ ] Status remains PENDING
- [ ] Stock not reserved

**Test 3: Fulfill Approved Request**
- [ ] Approve request (reserves stock)
- [ ] Call fulfill()
- [ ] Verify status = FULFILLED
- [ ] Verify stock deducted from quantity
- [ ] Verify reservedQuantity = 0
- [ ] Verify StockLedger created

**Test 4: Cannot Fulfill Without Approval**
- [ ] Create request (status PENDING)
- [ ] Call fulfill()
- [ ] Error thrown
- [ ] Status remains PENDING

**Test 5: FIFO Applied During Fulfillment**
- [ ] Create 2 batches
- [ ] Approve request
- [ ] Call fulfill()
- [ ] Verify oldest batch consumed first
- [ ] Verify correct quantities

**Test 6: Multiple Items in Request**
- [ ] Create request with 3 items
- [ ] Approve (all items approved)
- [ ] Fulfill (all items fulfilled)
- [ ] Verify all 3 items have quantities > 0

**Checklist:**
- [ ] All 6 test cases pass
- [ ] Code coverage > 85%
- [ ] Edge cases handled

### Post-Implementation Validation
- [ ] Manual test: Approve request (should work)
- [ ] Manual test: Fulfill without approval (should fail)
- [ ] Manual test: Fulfill approved (should work)
- [ ] Verify stock quantities match database

**Status:** ⏳ PENDING
**Effort:** 2-3 days

---

## ISSUE #5: BATCH-AWARE PROFIT CALCULATION (Days 6-7)

### Pre-Implementation
- [ ] Review profit.service.ts
- [ ] Check FinancialEvent model
- [ ] Plan batch cost tracking

### Implementation Steps

#### Step 5.1: Update SaleItem Schema
**File:** `prisma/schema.prisma`

**Add Fields:**
```prisma
model SaleItem {
  // ... existing fields ...
  batchId           String?         @map("batch_id")
  batch             Batch?          @relation(fields: [batchId], references: [id])
  actualCostPrice   Decimal?        @map("actual_cost_price") @db.Decimal(10, 2)
}
```

**Checklist:**
- [ ] Fields added to schema
- [ ] Migration created
- [ ] Migration applied

#### Step 5.2: Update ProfitService
**File:** `src/profit/profit.service.ts`

**See:** `ERP_COMPREHENSIVE_AUDIT_REPORT.md` Section 4, Change #3 for full code

**Methods to Update:**
- [ ] getProfitByProduct() - use actualCostPrice
- [ ] Add getBatchCost() helper
- [ ] Add getProductionCost() helper

**Checklist:**
- [ ] getProfitByProduct() reads batchId
- [ ] Uses actualCostPrice from SaleItem
- [ ] Aggregates production costs
- [ ] Calculates margins

#### Step 5.3: Record Financial Events
**File:** `src/purchases/purchase.service.ts`

**Location:** In markAsReceived() when stock increases

```typescript
await this.financialEventService.createEvent(tenantClient, {
  type: 'COST_PURCHASE',
  amount: new Decimal(purchaseOrder.totalAmount),
  referenceType: 'PURCHASE',
  referenceId: purchaseOrder.id,
  productId: purchaseOrder.items[0].productId,
});
```

**Checklist:**
- [ ] Financial event created on purchase receipt
- [ ] Type = COST_PURCHASE
- [ ] Amount = total purchase amount
- [ ] Linked to purchase order

#### Step 5.4: Record Production Costs
**File:** `src/production-orders/production-orders.service.ts`

**Location:** In createFinishedGoodsBatch() when finished goods created

```typescript
const productionCost = await this.calculateProductionCost(productionOrder);
await this.financialEventService.createEvent(tenantClient, {
  type: 'COST_PRODUCTION',
  amount: new Decimal(productionCost),
  referenceType: 'PRODUCTION',
  referenceId: productionOrder.id,
  productId: productionOrder.productId,
});
```

**Checklist:**
- [ ] Financial event created on production completion
- [ ] Type = COST_PRODUCTION
- [ ] Amount calculated correctly
- [ ] Linked to production order

#### Step 5.5: Record COGS on Sale
**File:** `src/sales/sales.service.ts`

**Location:** In completeSale() when sale completed

```typescript
await this.financialEventService.createEvent(tenantClient, {
  type: 'COST_GOODS_SOLD',
  amount: new Decimal(item.actualCostPrice || 0).times(item.quantity),
  referenceType: 'SALE',
  referenceId: saleId,
  productId: item.productId,
});
```

**Checklist:**
- [ ] Financial event created on sale completion
- [ ] Type = COST_GOODS_SOLD
- [ ] Amount = actualCostPrice × quantity
- [ ] Linked to sale

#### Step 5.6: Test Cases
**File:** `src/profit/profit.service.spec.ts`

**Test 1: Profit Calculation Basic**
- [ ] Create batch (cost 100, qty 10)
- [ ] Create sale (price 150, qty 5)
- [ ] Complete sale
- [ ] Calculate profit
- [ ] Verify profit = (150×5) - (100×5) = 250

**Test 2: Multiple Batches Different Costs**
- [ ] Create batch 1 (cost 80, qty 5)
- [ ] Create batch 2 (cost 120, qty 5)
- [ ] Create sale (qty 10)
- [ ] Complete sale
- [ ] Verify FIFO: uses batch 1 first
- [ ] Verify profit = (price×10) - (80×5 + 120×5)

**Test 3: Margin Calculation**
- [ ] Create sale with known cost and price
- [ ] Complete sale
- [ ] Get profit
- [ ] Verify margin = (profit / revenue) × 100

**Test 4: Production Cost Included**
- [ ] Create production with cost 500
- [ ] Complete production (creates batch)
- [ ] Create sale from batch
- [ ] Complete sale
- [ ] Verify profit considers production cost

**Test 5: Only Completed Sales Count**
- [ ] Create draft sale (cost tracked but not profit)
- [ ] Create completed sale (profit counted)
- [ ] Get profit by product
- [ ] Verify only completed sale in result

**Checklist:**
- [ ] All 5 test cases pass
- [ ] Margin calculations correct
- [ ] Financial events properly recorded

### Post-Implementation Validation
- [ ] Manual test: Complete sale, check profit report
- [ ] Verify profit = revenue - cost
- [ ] Verify financial events recorded
- [ ] Run profit report for date range

**Status:** ⏳ PENDING
**Effort:** 3-4 days

---

## FINAL CHECKLIST

### Pre-Launch Testing (Days 8-10)

#### End-to-End Flow Test
- [ ] **Purchase Flow:**
  - [ ] Create PO
  - [ ] Receive to STORAGE warehouse
  - [ ] Verify batch created
  - [ ] Verify stock increases

- [ ] **Production Flow:**
  - [ ] Create Material Request
  - [ ] Approve Material Request (stock reserved)
  - [ ] Fulfill Material Request (stock deducted)
  - [ ] Create Production Order
  - [ ] Complete Production Order
  - [ ] Verify finished goods batch created in DISPATCH
  - [ ] Verify finished goods stock balance

- [ ] **Sales Flow:**
  - [ ] Create Sales Order
  - [ ] Complete Sales Order
  - [ ] Verify stock deducted from DISPATCH
  - [ ] Verify batch linked to sale
  - [ ] Verify sale cannot exceed available

- [ ] **Profit Flow:**
  - [ ] Check profit calculation
  - [ ] Verify uses batch cost
  - [ ] Verify includes production cost
  - [ ] Verify correct margin

#### Validation Checks
- [ ] Receiving to DISPATCH fails
- [ ] Selling from STORAGE fails
- [ ] Material request approve without stock fails
- [ ] Sale completion without dispatch stock fails
- [ ] Stock ledger matches warehouse balance

#### Database Integrity
- [ ] No orphaned batches
- [ ] All stock movements logged
- [ ] No negative stock balances
- [ ] All batches linked to warehouse

#### Error Handling
- [ ] Clear error messages
- [ ] Proper HTTP status codes
- [ ] No unhandled exceptions
- [ ] Proper validation on all inputs

### Deployment Readiness
- [ ] All migrations applied
- [ ] All tests pass (coverage > 80%)
- [ ] No console errors
- [ ] Seed data created for testing
- [ ] Documentation updated
- [ ] Rollback plan prepared

**Status:** Ready for launch after checklist completion

---

**Total Estimated Timeline:** 9-10 business days  
**Current Status:** Ready to implement  
**Next Step:** Start Issue #1 (Finished Goods Batch Creation)
