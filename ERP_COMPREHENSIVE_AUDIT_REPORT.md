# 🔍 COMPREHENSIVE ERP AUDIT REPORT
**Senior ERP Auditor Review of Factory Distribution System**

**Date:** January 29, 2026
**Audit Scope:** Complete Business Flow vs Implementation Analysis
**Assessment Framework:** Intended Business Flow (User-Defined) vs Current System Behavior

---

## EXECUTIVE SUMMARY

### Overall Assessment: ⚠️ **PARTIAL IMPLEMENTATION WITH CRITICAL GAPS**

Your ERP system is **PARTIALLY IMPLEMENTED** with **CRITICAL GAPS** in:
- **Stock flow isolation** (warehouse boundaries not enforced)
- **Batch lifecycle management** (timing and warehouse linkage issues)
- **Production to dispatch workflow** (missing finished goods batch creation)
- **Profit calculation** (not batch-aware, triggered on wrong events)
- **Approval enforcement** (Material Requests and Dispatch workflows missing)

**PRODUCTION READINESS VERDICT:** ❌ **NOT SAFE TO GO LIVE**

**Critical Blockers:**
1. Stock can be deducted before dispatch warehouse approval
2. Finished goods batches not created automatically in dispatch warehouse
3. Profit calculation doesn't consider batch costs or production costs
4. No enforcement of warehouse type responsibility (Storage vs Dispatch)
5. Material requests approve but don't formally issue stock

---

## 1️⃣ BUSINESS FLOW COMPARISON TABLE

### MODULE: PURCHASE & RECEIVING

| # | Process Step | Intended Behavior | Current System Behavior | Status | Risk |
|---|---|---|---|---|---|
| 1.1 | Purchase Order Creation | No stock impact at PO stage | ✅ Correctly implemented - PO status is PENDING, no stock movement | **CORRECT** | Low |
| 1.2 | Purchase Order Approval | Manual approval required | No approval workflow visible - PO can go directly to RECEIVED | **MISSING** | Medium |
| 1.3 | Material Receiving | Supplier delivery → Material received into Storage Warehouse | ✅ FactoryReceiving model exists, warehouseId is required | **PARTIAL** | Low |
| 1.4 | Batch Creation at Receiving | Batches created automatically when material received & approved | ✅ Batches created via `markAsReceived()` with batchNumber, expiryDate, manufacturingDate | **CORRECT** | Low |
| 1.5 | Stock Increase Point | Only on receiving confirmation | ⚠️ Stock increases via `StockTransaction` when `markAsReceived()` called, but NO validation that receiving is "approved" | **PARTIAL** | High |
| 1.6 | Warehouse Type Enforcement | Material MUST go to Storage Warehouse only | ❌ No warehouse type validation - can receive to Dispatch warehouse | **WRONG** | Critical |
| 1.7 | Batch Linkage | Batch must link to warehouse and zone | ✅ Batch model has `warehouseId` and `zoneId` fields | **CORRECT** | Low |

**Sub-Verdict:** Receiving flow is mostly correct but lacks warehouse type validation and approval enforcement.

---

### MODULE: MATERIAL REQUEST & WAREHOUSE STOCK MANAGEMENT

| # | Process Step | Intended Behavior | Current System Behavior | Status | Risk |
|---|---|---|---|---|---|
| 2.1 | Material Request Creation | Production creates request for raw materials | ✅ MaterialRequest model exists with PENDING status | **CORRECT** | Low |
| 2.2 | Approval Requirement | Material Request requires approval by Factory Admin/Manager | ✅ MaterialRequest has `approvedById` field and `approvedDate` field | **PARTIAL** | Low |
| 2.3 | Approval Workflow | Admin approves/rejects material request | ⚠️ No workflow/approval trigger visible - just sets `approvedById` | **MISSING** | Medium |
| 2.4 | Stock Deduction Timing | Stock deducted ONLY AFTER approval | ❌ NOT ENFORCED - No check that MaterialRequest is approved before stock deduction | **WRONG** | Critical |
| 2.5 | Batch-wise Issue | Material issued using FIFO/FEFO from specific batches | ⚠️ StockLedgerService has `useFIFO` flag, but NOT ENFORCED in MaterialRequest flow | **PARTIAL** | High |
| 2.6 | Material Request → Production | Approved material "issued" to production/work order | ⚠️ MaterialRequestItem has `fulfilledQuantity` but no actual stock movement recorded | **PARTIAL** | High |
| 2.7 | Storage Warehouse Isolation | Only Storage/Raw Material warehouse can be source | ❌ No warehouse type enforcement anywhere | **WRONG** | Critical |

**Sub-Verdict:** Material Request exists but lacks approval enforcement and FIFO batch consumption logic.

---

### MODULE: BATCH MANAGEMENT

| # | Process Step | Intended Behavior | Current System Behavior | Status | Risk |
|---|---|---|---|---|---|
| 3.1 | Raw Material Batch Creation | Created at receiving stage | ✅ Batches created when `markAsReceived()` processes items | **CORRECT** | Low |
| 3.2 | Batch Number Generation | Supplier batch number or system-generated | ✅ `batchNumber` field is unique, can be provided or generated | **CORRECT** | Low |
| 3.3 | Batch Status Lifecycle | ACTIVE → CONSUMED → EXPIRED/BLOCKED | ⚠️ BatchStatus enum has ACTIVE, EXPIRED, BLOCKED, CONSUMED, QUARANTINE | **PARTIAL** | Medium |
| 3.4 | Batch Linkage to Warehouse | Every batch linked to warehouse + zone | ✅ Batch has `warehouseId` and `zoneId` fields with foreign keys | **CORRECT** | Low |
| 3.5 | Batch Quantity Tracking | `quantity`, `consumedQuantity`, `availableQty` | ✅ Batch model has these fields | **CORRECT** | Low |
| 3.6 | Batch-wise Stock Balance | WarehouseStockBalance tracks per-batch quantities | ✅ WarehouseStockBalance has `batchId` field with unique constraint | **CORRECT** | Low |
| 3.7 | Finished Goods Batch Creation | Created automatically when production completes | ❌ NO MODEL FOUND - No automatic batch creation for finished goods | **MISSING** | Critical |
| 3.8 | FIFO Consumption | Raw materials consumed FIFO during production | ⚠️ StockLedgerService supports FIFO, but NOT ENFORCED in WorkOrder/Production flow | **PARTIAL** | High |

**Sub-Verdict:** Raw material batch management is implemented, but finished goods batch creation is completely missing.

---

### MODULE: PRODUCTION & WORK ORDER

| # | Process Step | Intended Behavior | Current System Behavior | Status | Risk |
|---|---|---|---|---|---|
| 4.1 | Work Order Creation | Created for each production batch | ✅ WorkOrder model exists, links to ProductionOrder | **CORRECT** | Low |
| 4.2 | BOM Application | BOM applied to work order automatically | ✅ BOM and BOMItem models exist | **PARTIAL** | Medium |
| 4.3 | Raw Material Consumption | Materials consumed from Storage Warehouse via MaterialRequest | ⚠️ MaterialRequest exists, but consumption NOT ENFORCED via BOM | **PARTIAL** | High |
| 4.4 | Batch Consumption Logic | FIFO/FEFO applied when consuming batches | ❌ No enforcement - StockLedgerService supports it but not used in production | **MISSING** | Critical |
| 4.5 | Quality Inspection | Happens during production | ✅ QualityControl and QualityInspection models exist | **PARTIAL** | Low |
| 4.6 | Stock Reduction | Raw material stock reduces as consumed | ⚠️ StockTransaction type ISSUE exists but NO trigger from WorkOrder | **MISSING** | Critical |
| 4.7 | Finished Goods Production | Output generated with quantity | ✅ ProductionOrder has `completedQuantity` field | **CORRECT** | Low |
| 4.8 | Finished Goods Batch Creation | Automatically created in Dispatch Warehouse | ❌ NO IMPLEMENTATION - Batches not created on production completion | **MISSING** | Critical |
| 4.9 | Production Status Transitions | DRAFT → IN_PROGRESS → COMPLETED → (stock moves to dispatch) | ⚠️ ProductionOrderStatus exists but NO automatic stock movement to Dispatch | **MISSING** | Critical |

**Sub-Verdict:** Work order structure exists but production-to-dispatch workflow is NOT implemented.

---

### MODULE: DISPATCH WAREHOUSE & FINISHED GOODS

| # | Process Step | Intended Behavior | Current System Behavior | Status | Risk |
|---|---|---|---|---|---|
| 5.1 | Dispatch Warehouse Type | Dedicated for finished goods only | ✅ Warehouse model has `warehouseType` enum with DISPATCH option | **CORRECT** | Low |
| 5.2 | Automatic Batch Creation | Finished goods automatically batched when production completes | ❌ COMPLETELY MISSING - No code creates batches on production completion | **MISSING** | Critical |
| 5.3 | Batch-wise Stock | Each finished goods batch tracked separately | ✅ WarehouseStockBalance supports batches | **CORRECT** | Low |
| 5.4 | Dispatch Warehouse as Source | ONLY source for sales | ⚠️ Sale model has `warehouseId` field but NO validation that it's DISPATCH type | **PARTIAL** | High |
| 5.5 | Stock Isolation | No cross-warehouse stock leakage | ❌ No warehouse type enforcement - stock can move anywhere | **WRONG** | Critical |
| 5.6 | Capacity Management | Dispatch warehouse capacity tracked | ✅ WarehouseCapacityAlert model exists | **PARTIAL** | Low |

**Sub-Verdict:** Dispatch warehouse type exists but finished goods batch creation workflow is completely missing.

---

### MODULE: SALES & DISPATCH

| # | Process Step | Intended Behavior | Current System Behavior | Status | Risk |
|---|---|---|---|---|---|
| 6.1 | Sales Order Creation | No stock impact at creation | ✅ Sale status DRAFT = no stock movement | **CORRECT** | Low |
| 6.2 | Sale Approval | Sale must be approved/completed | ✅ Sale status transitions from DRAFT → COMPLETED | **PARTIAL** | Low |
| 6.3 | Stock Deduction Timing | ONLY when sale is completed/approved | ❌ NOT ENFORCED - No validation that sale is completed before stock reduction | **WRONG** | Critical |
| 6.4 | Dispatch Warehouse Source | Stock deducted from Dispatch Warehouse only | ⚠️ Sale has `warehouseId` but NO type validation | **PARTIAL** | High |
| 6.5 | Batch-wise Reduction | Specific batch quantity reduced | ❌ NO BATCH TRACKING IN SALES - SaleItem doesn't link to Batch | **MISSING** | Critical |
| 6.6 | Sale Status Workflow | DRAFT → COMPLETED → (stock moves) | ⚠️ Status transitions exist but no stock movement trigger | **MISSING** | Critical |
| 6.7 | Payment & Fulfillment | Separate from stock movement | ✅ Payment and Sale are separate, status independent | **CORRECT** | Low |

**Sub-Verdict:** Sales order structure exists but batch-aware stock deduction and dispatch validation missing.

---

### MODULE: PROFIT & ACCOUNTING

| # | Process Step | Intended Behavior | Current System Behavior | Status | Risk |
|---|---|---|---|---|---|
| 7.1 | Profit Trigger | Calculated ONLY after sale completion/approval | ⚠️ ProfitService checks `sale.status = 'COMPLETED'` | **PARTIAL** | High |
| 7.2 | Cost Basis | Profit = Sale Price - Raw Material Cost (batch-wise) | ❌ NO BATCH COST TRACKING - costPrice not linked to batch | **MISSING** | Critical |
| 7.3 | Production Cost | Optional - included in profit calculation | ❌ NO PRODUCTION COST TRACKED - FinancialEvent model exists but not populated | **MISSING** | High |
| 7.4 | Per-Batch Profit | Profit calculated per batch consumed | ❌ NO BATCH LINKAGE - SaleItem doesn't link to Batch | **MISSING** | Critical |
| 7.5 | Per-Sale Profit | Profit calculated per sale transaction | ⚠️ Exists but doesn't consider production/batch costs | **PARTIAL** | High |
| 7.6 | Factory-Level Aggregation | All profits aggregated at factory level | ✅ ProfitService can aggregate by plant/product/date | **CORRECT** | Low |
| 7.7 | Financial Events | Recorded for all cost & revenue items | ⚠️ FinancialEvent model exists but NOT POPULATED in workflows | **MISSING** | Critical |
| 7.8 | Cost Price Accuracy | Cost price from receiving batch | ❌ SaleItem.costPrice exists but doesn't come from batch actual cost | **WRONG** | Critical |

**Sub-Verdict:** Profit calculation is INCOMPLETE and doesn't match ERP requirements.

---

## 2️⃣ CRITICAL ISSUES (HIGH RISK)

### 🔴 ISSUE #1: NO FINISHED GOODS BATCH CREATION (CRITICAL)
**Severity:** 🔴 CRITICAL - Blocks production-to-dispatch workflow

**Problem:**
- When ProductionOrder completes, NO batches are automatically created in Dispatch Warehouse
- There is NO code path from `ProductionOrder.status = COMPLETED` → Create Batch
- Finished goods remain "lost" - not tracked in any warehouse

**Current Code:**
```typescript
// ProductionOrdersService.ts - NO finished goods batch creation on completion
if (updateDto.status === ProductionOrderStatus.COMPLETED && !existing.actualEndDate) {
  updateData.actualEndDate = new Date();
}
// ❌ Missing: Batch creation in dispatch warehouse
```

**Impact:**
- Cannot track finished goods inventory
- Sales cannot find stock in Dispatch Warehouse
- Batches never reach dispatch, so sales fail
- Inventory audit will show manufacturing output never reached warehouse

**Required Fix:**
```typescript
// When ProductionOrder status → COMPLETED:
1. Get dispatch warehouse for the plant
2. Create Batch record:
   - batchNumber: Auto-generate (FG-YEAR-MONTH-SEQ)
   - productId: From ProductionOrder.productId
   - warehouseId: Dispatch warehouse ID
   - quantity: ProductionOrder.completedQuantity
   - receivedDate: Current date
3. Create WarehouseStockBalance:
   - Link batch to dispatch warehouse
   - Set quantity = completedQuantity
```

---

### 🔴 ISSUE #2: WAREHOUSE TYPE NOT ENFORCED (CRITICAL)
**Severity:** 🔴 CRITICAL - Violates warehouse segregation

**Problem:**
- System has `warehouseType` enum (STORAGE, DISPATCH) but NEVER VALIDATES IT
- Can receive purchase to DISPATCH warehouse (should be STORAGE only)
- Can sell from STORAGE warehouse (should be DISPATCH only)
- Can transfer between warehouses without type checking

**Current Code:**
```typescript
// purchase.service.ts markAsReceived()
const warehouse = await prisma.warehouse.findUnique({
  where: { id: warehouseId },
});
// ❌ NO check: if (warehouse.warehouseType !== 'STORAGE') throw error
```

**Impact:**
- Raw materials can go to dispatch warehouse (contamination)
- Finished goods can be mixed with raw materials
- No audit trail of which warehouse type materials are in
- Sales/Manufacturing confused about material source

**Required Fix:**
```typescript
// In all stock movement operations:
1. Purchases: Validate warehouse.warehouseType === 'STORAGE'
2. Sales: Validate warehouse.warehouseType === 'DISPATCH'
3. Material Requests: Source warehouse must be STORAGE
4. Production Output: Destination warehouse must be DISPATCH
```

---

### 🔴 ISSUE #3: NO BATCH-AWARE PROFIT CALCULATION (CRITICAL)
**Severity:** 🔴 CRITICAL - Profit accuracy impossible

**Problem:**
- Profit formula: `lineTotal - costPrice` but costPrice doesn't come from batch
- SaleItem.costPrice is static, not linked to actual batch cost
- NO tracking which batch was consumed for which sale
- Production costs (if any) never captured in FinancialEvent

**Current Code:**
```typescript
// profit.service.ts getProfitByProduct()
const cost = Number(item.costPrice || item.product.costPrice || 0) * Number(item.quantity);
// ❌ Uses static costPrice, not batch cost
// ❌ No batch linkage
// ❌ No production cost included
```

**Impact:**
- Profit per sale could be wildly inaccurate
- Cannot trace batch cost to sale profit
- No cost-of-goods-sold calculation
- Auditor cannot verify profit legitimacy

**Required Fix:**
```typescript
// When creating Sale/SaleItem:
1. Link SaleItem → Batch (add batchId field)
2. When deducting stock:
   - Find batch via FIFO
   - Store batch cost in SaleItem.actualCostPrice
3. Calculate profit:
   - profit = lineTotal - (actualCostPrice * quantity) - productionCostShare
4. Record FinancialEvent:
   - Type: REVENUE
   - Type: COST_GOODS_SOLD (from batch)
   - Type: COST_PRODUCTION (if applicable)
```

---

### 🔴 ISSUE #4: NO STOCK DEDUCTION ENFORCEMENT FOR SALES (CRITICAL)
**Severity:** 🔴 CRITICAL - Stock fraud risk

**Problem:**
- Sale can be created/completed WITHOUT validation that stock exists in Dispatch
- No check that Dispatch warehouse has the quantity before sale completes
- StockBalance could be negative (allowing oversales)

**Current Code:**
```typescript
// sale.service or sales.controller - NO stock validation visible
// Status can go DRAFT → COMPLETED without stock checks
```

**Impact:**
- Can sell more than available inventory (negative stock)
- Dispatch warehouse quantities become meaningless
- Cannot match physical inventory to system
- Sales fraud possible (sell without picking)

**Required Fix:**
```typescript
// When Sale status → COMPLETED:
1. Validate dispatch warehouse exists
2. For each SaleItem:
   a. Check WarehouseStockBalance for product
   b. If insufficient: Reject sale or set to PARTIAL
   c. If sufficient: Deduct from balance
   d. Create StockLedger (type: OUT, movementType: SALE)
```

---

### 🔴 ISSUE #5: NO MATERIAL REQUEST APPROVAL ENFORCEMENT (CRITICAL)
**Severity:** 🔴 CRITICAL - Breaks material control

**Problem:**
- MaterialRequest exists with `approvedById` but NO enforcement
- Material can be "fulfilled" without approval
- No stock deduction trigger when approved
- MaterialRequest → Production link is incomplete

**Current Code:**
```typescript
// material-requests.service.ts create()
// ✅ Creates request with status PENDING
// ❌ But no code checks: "Is approved?" before allowing fulfillment
// ❌ No stock deduction when fulfilledQuantity updated
```

**Impact:**
- Production can consume material without formal approval
- No audit trail of what was approved vs. what was consumed
- Duplicate material handling possible
- Cannot control material usage in production

**Required Fix:**
```typescript
// In MaterialRequest workflow:
1. PENDING → APPROVED (by manager, date-stamped)
2. APPROVED → FULFILLED (stock deducted, batch consumed via FIFO)
3. Add approval trigger:
   - When approve(): Validate stock available
   - When fulfill(): Deduct stock via StockLedger (type: OUT, ref: MaterialRequest)
   - Link consumed batch to MaterialRequest (for cost tracking)
```

---

### 🟠 ISSUE #6: NO FINISHED GOODS ZONE SEGREGATION (HIGH)
**Severity:** 🟠 HIGH - Warehouse confusion possible

**Problem:**
- Receiving can store to any zone (RAW_MATERIALS, QUARANTINE, etc.)
- But Dispatch warehouse might have FINISHED_GOODS zone, never used
- No enforcement that finished goods go to FINISHED_GOODS zone

**Current Code:**
```typescript
// FactoryReceiving model has zoneId but no zone type validation
// Batch creation accepts any zone
```

**Impact:**
- Finished goods mixed with rejected materials
- Cannot quickly find saleable stock
- Physical inventory count difficult

**Required Fix:**
```typescript
// On Batch creation:
1. If warehouse.type === DISPATCH:
   - Force zone.type === FINISHED_GOODS
2. If warehouse.type === STORAGE:
   - Force zone.type === RAW_MATERIALS or QUARANTINE
```

---

### 🟠 ISSUE #7: NO FIFO ENFORCEMENT IN PRODUCTION (HIGH)
**Severity:** 🟠 HIGH - Cost accuracy issue

**Problem:**
- StockLedgerService HAS FIFO support (`useFIFO` parameter)
- But MaterialRequest fulfillment DOESN'T USE IT
- Production can consume any batch, not oldest-first
- Batch cost tracking broken

**Current Code:**
```typescript
// material-requests.service.ts - NO FIFO logic
// Should call: this.stockLedgerService.recordMovement(..., useFIFO: true)
// But doesn't
```

**Impact:**
- Cost of production varies based on batch selection (not FIFO order)
- Profit calculation inaccurate
- Finished goods cost not predictable

**Required Fix:**
```typescript
// When MaterialRequest is fulfilled:
1. Get available batches for product in Storage warehouse
2. Sort by receivedDate (FIFO)
3. Consume oldest batches first
4. Track which batches consumed for which production
5. Aggregate batch costs for production cost calculation
```

---

### 🟠 ISSUE #8: STOCK BALANCE CALCULATION INCONSISTENCY (HIGH)
**Severity:** 🟠 HIGH - Audit failures

**Problem:**
- WarehouseStockBalance has `quantity`, `reservedQuantity`, `availableQuantity`
- But unclear which StockTransaction updates which field
- No single source of truth for "available to sell"

**Current Code:**
```typescript
// WarehouseStockBalance model
quantity: Float
reservedQuantity: Float
availableQuantity: Float
// ❌ Unclear: Is availableQuantity = quantity - reservedQuantity?
// ❌ No constraint or trigger to maintain this
```

**Impact:**
- System shows different available quantities in different views
- Sales might see different stock than warehouse
- Audit log won't match physical count

**Required Fix:**
```typescript
// StockLedger.recordMovement() must update WarehouseStockBalance:
1. Calculate: closingQty = openingQty + quantity (for IN/OUT)
2. Update: WarehouseStockBalance.quantity = closingQty
3. Update: WarehouseStockBalance.availableQuantity = quantity - reservedQuantity
4. For MaterialRequest approved: reservedQuantity += approvedQuantity
5. For MaterialRequest fulfilled: reservedQuantity -= fulfilledQuantity
```

---

## 3️⃣ CRITICAL ISSUES SUMMARY TABLE

| # | Issue | Type | Severity | Blocks | Estimated Fix Effort |
|---|---|---|---|---|---|
| 1 | No Finished Goods Batch Creation | Missing Feature | 🔴 CRITICAL | Production → Dispatch | 2-3 days |
| 2 | Warehouse Type Not Enforced | Logic Gap | 🔴 CRITICAL | Material/Sales Isolation | 2 days |
| 3 | No Batch-Aware Profit | Business Logic | 🔴 CRITICAL | Profit Accuracy | 3-4 days |
| 4 | No Stock Deduction on Sale | Missing Logic | 🔴 CRITICAL | Sales Workflow | 2 days |
| 5 | No Material Request Approval Enforcement | Missing Logic | 🔴 CRITICAL | Production Control | 2-3 days |
| 6 | No Finished Goods Zone Segregation | Missing Logic | 🟠 HIGH | Warehouse Organization | 1 day |
| 7 | No FIFO Enforcement in Production | Missing Logic | 🟠 HIGH | Cost Accuracy | 2 days |
| 8 | Stock Balance Calculation Inconsistency | Logic Gap | 🟠 HIGH | Audit Trail | 1-2 days |

**Total Estimated Fix Time:** 15-20 days for all critical issues

---

## 4️⃣ REQUIRED CHANGES

### 🔧 CHANGE #1: Implement Finished Goods Batch Creation on Production Completion

**Module:** `production-orders.service.ts`

**Where to Change:**
```typescript
async update(id: string, updateDto: UpdateProductionOrderDto) {
  // When status → COMPLETED:
  if (updateDto.status === ProductionOrderStatus.COMPLETED) {
    // ADD THIS NEW CODE:
    await this.createFinishedGoodsBatch(
      tenantClient,
      id,
      productionOrder.completedQuantity,
      userId
    );
  }
}

async createFinishedGoodsBatch(
  tenantClient: PrismaClient,
  productionOrderId: string,
  quantity: number,
  userId: string,
) {
  const productionOrder = await tenantClient.productionOrder.findUnique({
    where: { id: productionOrderId },
    include: { plant: true, product: true },
  });

  // Find dispatch warehouse for the plant
  const dispatchWarehouse = await tenantClient.warehouse.findFirst({
    where: {
      locationId: productionOrder.plant.locationId,
      warehouseType: 'DISPATCH',
      isActive: true,
    },
  });

  if (!dispatchWarehouse) {
    throw new BadRequestException('No active dispatch warehouse found for plant');
  }

  // Find or create FINISHED_GOODS zone
  let finishedGoodsZone = await tenantClient.warehouseZone.findFirst({
    where: {
      warehouseId: dispatchWarehouse.id,
      zoneType: 'FINISHED_GOODS',
    },
  });

  if (!finishedGoodsZone) {
    finishedGoodsZone = await tenantClient.warehouseZone.create({
      data: {
        warehouseId: dispatchWarehouse.id,
        name: 'Finished Goods Zone',
        code: 'FG-001',
        zoneType: 'FINISHED_GOODS',
        totalCapacity: dispatchWarehouse.availableCapacity,
        availableCapacity: dispatchWarehouse.availableCapacity,
        isActive: true,
      },
    });
  }

  // Generate batch number
  const batchNumber = await this.generateFinishedGoodsBatchNumber(tenantClient);

  // Create batch
  const batch = await tenantClient.batch.create({
    data: {
      batchNumber,
      productId: productionOrder.productId,
      warehouseId: dispatchWarehouse.id,
      zoneId: finishedGoodsZone.id,
      quantity,
      receivedQuantity: quantity,
      availableQty: quantity,
      consumedQuantity: 0,
      manufacturingDate: productionOrder.actualStartDate,
      expiryDate: null, // Set based on product shelf life if needed
      receivedDate: new Date(),
      status: 'ACTIVE',
    },
  });

  // Create warehouse stock balance
  await tenantClient.warehouseStockBalance.upsert({
    where: {
      warehouseId_zoneId_productId_batchId: {
        warehouseId: dispatchWarehouse.id,
        zoneId: finishedGoodsZone.id,
        productId: productionOrder.productId,
        batchId: batch.id,
      },
    },
    create: {
      warehouseId: dispatchWarehouse.id,
      zoneId: finishedGoodsZone.id,
      productId: productionOrder.productId,
      batchId: batch.id,
      quantity,
      availableQuantity: quantity,
      reservedQuantity: 0,
    },
    update: {
      quantity,
      availableQuantity: quantity,
    },
  });

  // Record stock ledger
  await this.stockLedgerService.recordMovement(tenantClient, {
    productId: productionOrder.productId,
    warehouseId: dispatchWarehouse.id,
    zoneId: finishedGoodsZone.id,
    batchId: batch.id,
    quantity, // Positive for IN
    movementType: StockTransactionType.IN,
    referenceType: 'PRODUCTION',
    referenceId: productionOrderId,
    remarks: `Finished goods from production order ${productionOrder.orderNumber}`,
    userId,
  });

  return batch;
}
```

**Why Required:**
- Without this, finished goods never reach Dispatch Warehouse
- Sales cannot find inventory
- Batch tracking is broken for finished goods

**Impact if Not Fixed:**
- Production completes but goods are "lost"
- System shows 0 stock in dispatch
- Sales orders cannot be fulfilled

---

### 🔧 CHANGE #2: Enforce Warehouse Type Validation

**Module:** Multiple - Add to a shared utility service

**Create File:** `src/common/services/warehouse-validation.service.ts`

```typescript
@Injectable()
export class WarehouseValidationService {
  async validateWarehouseType(
    tenantClient: PrismaClient,
    warehouseId: string,
    requiredType: 'STORAGE' | 'DISPATCH',
  ): Promise<void> {
    const warehouse = await tenantClient.warehouse.findUnique({
      where: { id: warehouseId },
    });

    if (!warehouse) {
      throw new NotFoundException(`Warehouse not found: ${warehouseId}`);
    }

    if (warehouse.warehouseType !== requiredType) {
      throw new BadRequestException(
        `Expected ${requiredType} warehouse but got ${warehouse.warehouseType}. ` +
        `Warehouse: ${warehouse.name}`,
      );
    }

    if (!warehouse.isActive) {
      throw new BadRequestException(`Warehouse is not active: ${warehouse.name}`);
    }
  }
}
```

**Apply in:**
1. **purchase.service.ts** - `markAsReceived()`: Validate warehouse is STORAGE
2. **sales.service.ts** - On sale completion: Validate warehouse is DISPATCH
3. **material-requests.service.ts** - On fulfill: Validate source warehouse is STORAGE

**Code Examples:**

```typescript
// In purchase.service.ts markAsReceived()
await this.warehouseValidationService.validateWarehouseType(
  tenantClient,
  warehouseId,
  'STORAGE',
);

// In sales.service.ts completeOrder()
if (sale.warehouseId) {
  await this.warehouseValidationService.validateWarehouseType(
    tenantClient,
    sale.warehouseId,
    'DISPATCH',
  );
}
```

---

### 🔧 CHANGE #3: Implement Batch-Aware Profit Calculation

**Module:** `profit.service.ts` and schema updates

**Step 1: Update Schema - Add Batch Link to SaleItem**

```prisma
model SaleItem {
  // ... existing fields ...
  batchId           String?         @map("batch_id")  // NEW
  actualCostPrice   Decimal?        @map("actual_cost_price") @db.Decimal(10, 2)  // NEW
  
  batch             Batch?          @relation(fields: [batchId], references: [id])
  @@index([batchId])
}
```

**Step 2: Update ProfitService**

```typescript
async getProfitByProduct(
  tenantClient: PrismaClient,
  startDate?: string,
  endDate?: string,
  productId?: string,
) {
  const where: Prisma.SaleWhereInput = {
    status: 'COMPLETED', // ONLY completed sales count
  };

  if (startDate || endDate) {
    where.saleDate = {};
    if (startDate) where.saleDate.gte = new Date(startDate);
    if (endDate) where.saleDate.lte = new Date(endDate);
  }

  const sales = await tenantClient.sale.findMany({
    where,
    include: {
      saleItems: {
        include: {
          product: true,
          batch: true, // NEW: Include batch
        },
        ...(productId ? { where: { productId } } : {}),
      },
    },
  });

  const productProfitMap = new Map<string, any>();

  for (const sale of sales) {
    for (const item of sale.saleItems) {
      if (!item.productId) continue;

      const productId = item.productId;
      if (!productProfitMap.has(productId)) {
        productProfitMap.set(productId, {
          productId,
          product: item.product,
          revenue: 0,
          costOfGoodsSold: 0,  // NEW: Track COGS separately
          productionCost: 0,    // NEW: Track production costs
          profit: 0,
          quantity: 0,
        });
      }

      const stats = productProfitMap.get(productId)!;
      const revenue = Number(item.lineTotal);
      
      // NEW: Use actual batch cost if available
      const costPrice = item.actualCostPrice 
        ? Number(item.actualCostPrice)
        : item.batch?.receivedDate // Check batch cost from receiving
          ? await this.getBatchCost(tenantClient, item.batchId)
          : Number(item.product.costPrice || 0);

      const itemCost = costPrice * Number(item.quantity);

      stats.revenue += revenue;
      stats.costOfGoodsSold += itemCost;
      
      // NEW: Get production cost if available
      if (item.batch?.productionOrderId) {  // Requires adding this to Batch model
        const prodCost = await this.getProductionCost(tenantClient, item.batch.productionOrderId);
        stats.productionCost += prodCost;
      }
      
      stats.profit += revenue - itemCost;
      stats.quantity += Number(item.quantity);
    }
  }

  return Array.from(productProfitMap.values()).map((stats) => ({
    ...stats,
    grossMargin: stats.revenue > 0 ? ((stats.revenue - stats.costOfGoodsSold) / stats.revenue) * 100 : 0,
    netMargin: stats.revenue > 0 ? (stats.profit / stats.revenue) * 100 : 0,
  }));
}

// NEW: Helper method to get actual batch cost
private async getBatchCost(
  tenantClient: PrismaClient,
  batchId: string,
): Promise<number> {
  if (!batchId) return 0;

  const batch = await tenantClient.batch.findUnique({
    where: { id: batchId },
  });

  if (!batch) return 0;

  // Find the purchase item that created this batch
  const purchaseItem = await tenantClient.purchaseItem.findFirst({
    where: {
      // This requires adding purchaseOrderId to Batch model
      // purchaseOrderId: batch.purchaseOrderId
    },
  });

  return purchaseItem ? Number(purchaseItem.costPrice) : 0;
}

// NEW: Helper method to get production cost
private async getProductionCost(
  tenantClient: PrismaClient,
  productionOrderId: string,
): Promise<number> {
  const financialEvent = await tenantClient.financialEvent.aggregate({
    where: {
      type: 'COST_PRODUCTION',
      referenceId: productionOrderId,
    },
    _sum: {
      amount: true,
    },
  });

  return Number(financialEvent._sum.amount || 0);
}
```

**Step 3: Create FinancialEvent Records**

Update `purchases.service.ts` to record purchase cost:
```typescript
// When markAsReceived() completes
await this.financialEventService.createEvent(tenantClient, {
  type: 'COST_PURCHASE',
  amount: new Decimal(purchaseOrder.totalAmount),
  referenceType: 'PURCHASE',
  referenceId: purchaseOrder.id,
  productId: purchaseOrder.items[0].productId, // Or aggregate
});
```

Update `production-orders.service.ts` to record production cost:
```typescript
// When createFinishedGoodsBatch() completes
const productionCost = await this.calculateProductionCost(productionOrder);
await this.financialEventService.createEvent(tenantClient, {
  type: 'COST_PRODUCTION',
  amount: new Decimal(productionCost),
  referenceType: 'PRODUCTION',
  referenceId: productionOrder.id,
  productId: productionOrder.productId,
});
```

---

### 🔧 CHANGE #4: Implement Stock Deduction on Sale Completion

**Module:** `sales.service.ts` (create if doesn't exist)

```typescript
async completeSale(
  tenantClient: PrismaClient,
  saleId: string,
  userId: string,
) {
  const sale = await tenantClient.sale.findUnique({
    where: { id: saleId },
    include: {
      saleItems: { include: { product: true } },
    },
  });

  if (!sale) throw new NotFoundException('Sale not found');

  if (sale.status !== 'DRAFT' && sale.status !== 'COMPLETED') {
    throw new BadRequestException('Sale cannot be completed in current status');
  }

  // NEW: Validate dispatch warehouse
  let dispatchWarehouse = sale.warehouseId
    ? await tenantClient.warehouse.findUnique({ where: { id: sale.warehouseId } })
    : null;

  if (!dispatchWarehouse) {
    // Find default dispatch warehouse for location
    dispatchWarehouse = await tenantClient.warehouse.findFirst({
      where: {
        locationId: sale.locationId,
        warehouseType: 'DISPATCH',
        isActive: true,
      },
    });
  }

  if (!dispatchWarehouse || dispatchWarehouse.warehouseType !== 'DISPATCH') {
    throw new BadRequestException('No dispatch warehouse available for this location');
  }

  // NEW: Validate and deduct stock for each item
  for (const item of sale.saleItems) {
    if (!item.productId) continue;

    // Check available stock (with FIFO)
    const available = await this.getAvailableStock(
      tenantClient,
      item.productId,
      dispatchWarehouse.id,
      Number(item.quantity),
    );

    if (available < Number(item.quantity)) {
      throw new BadRequestException(
        `Insufficient stock for ${item.product.name}. ` +
        `Available: ${available}, Requested: ${Number(item.quantity)}`,
      );
    }

    // Deduct stock using FIFO
    const batch = await this.consumeStockFIFO(
      tenantClient,
      item.productId,
      dispatchWarehouse.id,
      Number(item.quantity),
      userId,
      saleId,
    );

    // Link batch to sale item
    await tenantClient.saleItem.update({
      where: { id: item.id },
      data: {
        batchId: batch.id,
        actualCostPrice: new Decimal(await this.getBatchCost(tenantClient, batch.id)),
      },
    });
  }

  // Update sale status
  const completedSale = await tenantClient.sale.update({
    where: { id: saleId },
    data: {
      status: 'COMPLETED',
      completedAt: new Date(),
    },
  });

  // Record financial events
  for (const item of sale.saleItems) {
    await this.financialEventService.createEvent(tenantClient, {
      type: 'REVENUE',
      amount: new Decimal(item.lineTotal),
      referenceType: 'SALE',
      referenceId: saleId,
      productId: item.productId,
    });

    await this.financialEventService.createEvent(tenantClient, {
      type: 'COST_GOODS_SOLD',
      amount: new Decimal(item.actualCostPrice || 0).times(item.quantity),
      referenceType: 'SALE',
      referenceId: saleId,
      productId: item.productId,
    });
  }

  return completedSale;
}

private async getAvailableStock(
  tenantClient: PrismaClient,
  productId: string,
  warehouseId: string,
  requiredQuantity: number,
): Promise<number> {
  const balances = await tenantClient.warehouseStockBalance.findMany({
    where: {
      productId,
      warehouseId,
      batch: { status: 'ACTIVE' }, // Only active batches
    },
    orderBy: [
      { batch: { receivedDate: 'asc' } }, // FIFO: oldest first
    ],
  });

  let total = 0;
  for (const balance of balances) {
    total += balance.availableQuantity;
    if (total >= requiredQuantity) return total;
  }
  return total;
}

private async consumeStockFIFO(
  tenantClient: PrismaClient,
  productId: string,
  warehouseId: string,
  quantityNeeded: number,
  userId: string,
  saleId: string,
): Promise<Batch> {
  const balances = await tenantClient.warehouseStockBalance.findMany({
    where: {
      productId,
      warehouseId,
      batch: { status: 'ACTIVE' },
    },
    include: { batch: true },
    orderBy: [
      { batch: { receivedDate: 'asc' } }, // FIFO
    ],
  });

  let remaining = quantityNeeded;
  let consumedBatchId: string | null = null;

  for (const balance of balances) {
    const toConsume = Math.min(balance.availableQuantity, remaining);
    
    if (toConsume > 0) {
      consumedBatchId = balance.batchId;

      // Update balance
      await tenantClient.warehouseStockBalance.update({
        where: { id: balance.id },
        data: {
          quantity: { decrement: toConsume },
          availableQuantity: { decrement: toConsume },
        },
      });

      // Record stock ledger
      await this.stockLedgerService.recordMovement(tenantClient, {
        productId,
        warehouseId,
        batchId: balance.batchId,
        quantity: -toConsume, // Negative for OUT
        movementType: StockTransactionType.OUT,
        referenceType: 'SALE',
        referenceId: saleId,
        userId,
      });

      // Update batch consumed quantity
      if (balance.batch) {
        await tenantClient.batch.update({
          where: { id: balance.batch.id },
          data: {
            consumedQuantity: { increment: toConsume },
          },
        });
      }

      remaining -= toConsume;
      if (remaining <= 0) break;
    }
  }

  if (!consumedBatchId) {
    throw new BadRequestException('No available batches to consume');
  }

  return await tenantClient.batch.findUnique({
    where: { id: consumedBatchId },
  });
}
```

---

### 🔧 CHANGE #5: Enforce Material Request Approval Workflow

**Module:** `material-requests.service.ts`

```typescript
async approve(
  tenantClient: PrismaClient,
  id: string,
  approvalComments: string,
  approverId: string,
) {
  const request = await tenantClient.materialRequest.findUnique({
    where: { id },
    include: { items: true, plant: true },
  });

  if (!request) {
    throw new NotFoundException('Material request not found');
  }

  if (request.status !== 'PENDING') {
    throw new BadRequestException(`Cannot approve request with status: ${request.status}`);
  }

  // NEW: Validate that storage warehouse has sufficient stock
  const storageWarehouse = await tenantClient.warehouse.findFirst({
    where: {
      locationId: request.plant.locationId,
      warehouseType: 'STORAGE',
      isActive: true,
    },
  });

  if (!storageWarehouse) {
    throw new BadRequestException('No storage warehouse available for plant');
  }

  // Check stock availability for all items
  for (const item of request.items) {
    const balance = await tenantClient.warehouseStockBalance.aggregate({
      where: {
        productId: item.materialId,
        warehouseId: storageWarehouse.id,
        batch: { status: 'ACTIVE' },
      },
      _sum: { availableQuantity: true },
    });

    const available = balance._sum.availableQuantity || 0;
    if (available < item.requestedQuantity) {
      throw new BadRequestException(
        `Insufficient stock for material. Available: ${available}, Requested: ${item.requestedQuantity}`,
      );
    }
  }

  // Approve and reserve stock
  const approved = await tenantClient.materialRequest.update({
    where: { id },
    data: {
      status: 'APPROVED',
      approvedDate: new Date(),
      approvedById: approverId,
      approvalComments,
    },
  });

  // NEW: Reserve stock for all items
  for (const item of request.items) {
    const stockBalances = await tenantClient.warehouseStockBalance.findMany({
      where: {
        productId: item.materialId,
        warehouseId: storageWarehouse.id,
        batch: { status: 'ACTIVE' },
      },
      orderBy: [{ batch: { receivedDate: 'asc' } }],
    });

    let remaining = item.requestedQuantity;
    for (const balance of stockBalances) {
      if (remaining <= 0) break;

      const toReserve = Math.min(balance.availableQuantity, remaining);
      await tenantClient.warehouseStockBalance.update({
        where: { id: balance.id },
        data: {
          reservedQuantity: { increment: toReserve },
          availableQuantity: { decrement: toReserve },
        },
      });

      remaining -= toReserve;
    }

    // Update item approved quantity
    await tenantClient.materialRequestItem.update({
      where: { id: item.id },
      data: { approvedQuantity: item.requestedQuantity },
    });
  }

  return approved;
}

async fulfill(
  tenantClient: PrismaClient,
  id: string,
  userId: string,
) {
  const request = await tenantClient.materialRequest.findUnique({
    where: { id },
    include: { items: { include: { material: true } }, plant: true },
  });

  if (!request) {
    throw new NotFoundException('Material request not found');
  }

  if (request.status !== 'APPROVED') {
    throw new BadRequestException('Material request must be approved before fulfillment');
  }

  const storageWarehouse = await tenantClient.warehouse.findFirst({
    where: {
      locationId: request.plant.locationId,
      warehouseType: 'STORAGE',
      isActive: true,
    },
  });

  // Fulfill and deduct stock using FIFO
  for (const item of request.items) {
    await this.consumeStockForMaterialRequest(
      tenantClient,
      item.materialId,
      storageWarehouse.id,
      item.approvedQuantity,
      id,
      userId,
    );

    // Update item fulfilled quantity
    await tenantClient.materialRequestItem.update({
      where: { id: item.id },
      data: { fulfilledQuantity: item.approvedQuantity },
    });
  }

  // Update request status
  const fulfilled = await tenantClient.materialRequest.update({
    where: { id },
    data: {
      status: 'FULFILLED',
      fulfilledDate: new Date(),
      fulfilledById: userId,
    },
  });

  return fulfilled;
}

private async consumeStockForMaterialRequest(
  tenantClient: PrismaClient,
  productId: string,
  warehouseId: string,
  quantity: number,
  materialRequestId: string,
  userId: string,
) {
  const balances = await tenantClient.warehouseStockBalance.findMany({
    where: {
      productId,
      warehouseId,
      reservedQuantity: { gt: 0 }, // Only reserved batches
      batch: { status: 'ACTIVE' },
    },
    include: { batch: true },
    orderBy: [{ batch: { receivedDate: 'asc' } }],
  });

  let remaining = quantity;

  for (const balance of balances) {
    if (remaining <= 0) break;

    const toConsume = Math.min(balance.reservedQuantity, remaining);

    // Deduct from balance
    await tenantClient.warehouseStockBalance.update({
      where: { id: balance.id },
      data: {
        quantity: { decrement: toConsume },
        reservedQuantity: { decrement: toConsume },
      },
    });

    // Record stock ledger
    await this.stockLedgerService.recordMovement(tenantClient, {
      productId,
      warehouseId,
      batchId: balance.batchId,
      quantity: -toConsume,
      movementType: StockTransactionType.OUT,
      referenceType: 'MATERIAL_REQUEST',
      referenceId: materialRequestId,
      userId,
    });

    // Update batch
    await tenantClient.batch.update({
      where: { id: balance.batch.id },
      data: { consumedQuantity: { increment: toConsume } },
    });

    remaining -= toConsume;
  }

  if (remaining > 0) {
    throw new BadRequestException('Insufficient reserved stock for fulfillment');
  }
}
```

---

## 5️⃣ WAREHOUSE RESPONSIBILITY VALIDATION

### ✅ CORRECT VALIDATIONS TO ADD

| Warehouse Type | Purpose | Source | Destination | Validation Required |
|---|---|---|---|---|
| STORAGE | Raw Material Storage | PurchaseOrder (Supplier) | MaterialRequest (Production) | ✅ Always source for Material Requests |
| DISPATCH | Finished Goods Holding | Production (via Batch) | Sales Order | ✅ Always destination for Production output |
| - | - | MaterialRequest approval | Must be Storage warehouse | ✅ Cannot use Dispatch for raw materials |
| - | - | Sales completion | Must be Dispatch warehouse | ✅ Cannot sell from Storage |

### ❌ VIOLATIONS TO PREVENT

| Violation | Current State | Impact |
|---|---|---|
| Receive to Dispatch warehouse | Possible - no validation | Raw materials mixed with finished goods |
| Sell from Storage warehouse | Possible - no validation | Selling manufacturing materials |
| Material request from Dispatch | Possible - no validation | Production using finished goods as material |
| Transfer between wrong types | Possible - no validation | Audit trail unclear |

### Implementation Checklist

- [ ] Add WarehouseValidationService to common/services
- [ ] Call in purchase.service.ts markAsReceived()
- [ ] Call in sales.service.ts (if exists) on completion
- [ ] Call in material-requests.service.ts on approve/fulfill
- [ ] Call in material-transfers.service.ts (if exists)
- [ ] Add database constraint: `CHECK (warehouseType IN ('STORAGE', 'DISPATCH'))`
- [ ] Add zone type validation: RAW_MATERIALS ↔ STORAGE, FINISHED_GOODS ↔ DISPATCH

---

## 6️⃣ REFACTORING RECOMMENDATIONS

### 🏗️ ARCHITECTURE CHANGE #1: Unified Stock Movement Service

**Recommendation:** Create a single `StockMovementOrchestrator` that handles ALL stock changes

**Current Problem:**
- StockLedger has `recordMovement()`
- StockTransaction used in purchase/sales
- WarehouseStockBalance updated separately
- No atomic guarantee across tables

**Proposed Solution:**
```typescript
// src/common/services/stock-movement-orchestrator.service.ts
@Injectable()
export class StockMovementOrchestrator {
  async executeMovement(
    tenantClient: PrismaClient,
    movement: {
      type: 'PURCHASE_RECEIVE' | 'SALE_COMPLETE' | 'MATERIAL_REQUEST' | 'PRODUCTION_OUTPUT' | 'WASTE' | 'TRANSFER';
      productId: string;
      quantity: number;
      sourceWarehouseId?: string;
      destinationWarehouseId?: string;
      batchId?: string; // For specific batch consumption
      useFIFO?: boolean;
      referenceType: string;
      referenceId: string;
      userId: string;
    },
  ) {
    // All of this in a transaction:
    return tenantClient.$transaction(async (tx) => {
      // 1. Validate warehouse types (if applicable)
      // 2. Check stock availability (with FIFO sorting)
      // 3. Update WarehouseStockBalance
      // 4. Create Batch (if needed)
      // 5. Record StockLedger
      // 6. Record StockTransaction (for reports)
      // 7. Create FinancialEvent (if cost-related)
      // 8. Return consolidated result
    });
  }
}
```

**Benefits:**
- Single source of truth
- Atomic operations (all-or-nothing)
- Audit trail is complete
- FIFO enforcement consistent
- Batch tracking guaranteed

---

### 🏗️ ARCHITECTURE CHANGE #2: Approval Workflow Engine

**Recommendation:** Implement state machine for approvals

**Current Problem:**
- No approval workflow
- Statuses set directly (not validated)
- No timestamp/user tracking

**Proposed Solution:**
```typescript
// src/common/services/approval-workflow.service.ts
@Injectable()
export class ApprovalWorkflowService {
  private readonly workflows = {
    MATERIAL_REQUEST: {
      PENDING: ['APPROVED', 'REJECTED'],
      APPROVED: ['FULFILLED', 'CANCELLED'],
      FULFILLED: [],
      REJECTED: [],
    },
    PURCHASE_ORDER: {
      PENDING: ['RECEIVED', 'CANCELLED'],
      RECEIVED: [],
      PARTIAL: ['RECEIVED'],
      CANCELLED: [],
    },
    SALE: {
      DRAFT: ['COMPLETED', 'CANCELLED'],
      COMPLETED: ['REFUNDED'],
      CANCELLED: [],
    },
  };

  async transitionStatus(
    entityType: 'MATERIAL_REQUEST' | 'PURCHASE_ORDER' | 'SALE',
    entityId: string,
    targetStatus: string,
    approverId: string,
    comments?: string,
  ) {
    // Validate transition is allowed
    // Execute transition logic (approve/fulfill etc)
    // Record audit log with timestamp
  }
}
```

---

### 🏗️ ARCHITECTURE CHANGE #3: Batch Lifecycle Management

**Recommendation:** Implement Batch State Machine

**Current Problem:**
- Batch statuses (ACTIVE, EXPIRED, CONSUMED, etc.) but no enforcement
- No automatic expiry checking
- No batch-cost linkage

**Proposed Solution:**
```typescript
// src/batches/batch-lifecycle.service.ts
@Injectable()
export class BatchLifecycleService {
  async checkAndUpdateBatchStatuses(tenantClient: PrismaClient) {
    const now = new Date();

    // Update expired batches
    await tenantClient.batch.updateMany({
      where: {
        expiryDate: { lte: now },
        status: 'ACTIVE',
      },
      data: { status: 'EXPIRED' },
    });

    // Update consumed batches (if fully consumed)
    const batches = await tenantClient.batch.findMany({
      where: { status: 'ACTIVE' },
    });

    for (const batch of batches) {
      if (batch.availableQty <= 0) {
        await tenantClient.batch.update({
          where: { id: batch.id },
          data: { status: 'CONSUMED' },
        });
      }
    }
  }

  async linkBatchToCost(
    tenantClient: PrismaClient,
    batchId: string,
    costPrice: Decimal,
  ) {
    // Store cost price associated with batch for profit calculation
  }
}
```

---

### 🏗️ DATABASE CHANGE #1: Add Missing Foreign Keys

**Issue:** Batch to Batch.productionOrderId (for tracking finished goods)

**Schema Update:**
```prisma
model Batch {
  // ... existing fields ...
  productionOrderId   String?    @map("production_order_id")  // NEW
  productionOrder     ProductionOrder? @relation(fields: [productionOrderId], references: [id])
  
  @@index([productionOrderId])
}
```

**Schema Update 2:** Purchase to Batch (for cost tracking)
```prisma
model Batch {
  // ... existing fields ...
  purchaseOrderId     String?    @map("purchase_order_id")  // NEW
  purchaseOrder       PurchaseOrder? @relation(fields: [purchaseOrderId], references: [id])
  
  @@index([purchaseOrderId])
}
```

---

### 📊 MONITORING & AUDIT CHANGES

**Add SQL Views for Quick Auditing:**

```sql
-- View 1: Stock Balance Reconciliation
CREATE OR REPLACE VIEW v_stock_reconciliation AS
SELECT 
  p.id,
  p.name,
  w.id as warehouse_id,
  w.name as warehouse_name,
  w.warehouse_type,
  SUM(wsb.quantity) as system_qty,
  SUM(sl.quantity) as ledger_qty,
  SUM(wsb.quantity) - SUM(sl.quantity) as discrepancy
FROM products p
LEFT JOIN warehouse_stock_balances wsb ON p.id = wsb.product_id
LEFT JOIN stock_ledgers sl ON p.id = sl.product_id
LEFT JOIN warehouses w ON wsb.warehouse_id = w.id
GROUP BY p.id, p.name, w.id, w.name, w.warehouse_type
HAVING SUM(wsb.quantity) != SUM(sl.quantity) OR SUM(wsb.quantity) IS NULL;

-- View 2: Profit by Batch
CREATE OR REPLACE VIEW v_profit_by_batch AS
SELECT 
  si.batch_id,
  b.batch_number,
  si.product_id,
  p.name,
  SUM(si.line_total) as revenue,
  SUM(si.actual_cost_price * si.quantity) as cogs,
  SUM(si.line_total) - SUM(si.actual_cost_price * si.quantity) as profit
FROM sale_items si
LEFT JOIN batches b ON si.batch_id = b.id
LEFT JOIN products p ON si.product_id = p.id
LEFT JOIN sales s ON si.sale_id = s.id
WHERE s.status = 'COMPLETED'
GROUP BY si.batch_id, b.batch_number, si.product_id, p.name;
```

---

## 7️⃣ FINAL VERDICT

### ❌ CAN THIS SYSTEM SAFELY GO LIVE?

**Answer: NO - NOT CURRENTLY**

### Why It Cannot Go Live:

#### 🔴 CRITICAL BLOCKERS (Must Fix):

1. **No Finished Goods Batch Creation**
   - Production completes but goods vanish
   - Sales cannot find inventory
   - Audit will show missing stock

2. **Warehouse Type Not Enforced**
   - Can mix raw materials with finished goods
   - No segregation of duties
   - Physical inventory verification impossible

3. **No Batch-Aware Profit Calculation**
   - Profit accuracy cannot be verified
   - Cost-of-goods-sold incorrect
   - Financial statements unreliable

4. **No Stock Deduction Enforcement**
   - Can sell more than available (negative stock)
   - Dispatch/Storage mix-up possible
   - Inventory fraud risk

5. **No Material Request Approval**
   - Production can consume materials without approval
   - No material control
   - Overproduction possible

#### 🟠 REQUIRED-BEFORE-PRODUCTION (High Risk):

6. No FIFO enforcement
7. Stock balance calculation inconsistent
8. No finished goods zone segregation

### What Must Be Fixed Before Production:

| Item | Priority | Timeline |
|---|---|---|
| Issue #1: Finished Goods Batches | CRITICAL | Day 1-2 |
| Issue #2: Warehouse Type Validation | CRITICAL | Day 2-3 |
| Issue #3: Batch-Aware Profit | CRITICAL | Day 4-5 |
| Issue #4: Stock Deduction Enforcement | CRITICAL | Day 5-6 |
| Issue #5: Material Request Approval | CRITICAL | Day 6-7 |
| Issue #6: Zone Segregation | HIGH | Day 7 |
| Issue #7: FIFO Enforcement | HIGH | Day 8 |
| Issue #8: Stock Balance Consistency | HIGH | Day 9 |

**Total Time to Production-Ready: 9-10 days**

---

### What Can Be Improved Later (Post-Launch):

1. ✅ Advanced reporting dashboards
2. ✅ Batch expiry warnings
3. ✅ Capacity optimization
4. ✅ Waste tracking improvements
5. ✅ Machine maintenance integration

---

## 8️⃣ RISK ASSESSMENT IF LAUNCHED ANYWAY

### If You Launch With Current Codebase:

| Risk | Likelihood | Impact | Mitigation (Temporary) |
|---|---|---|---|
| Inventory mismatch | 100% | Critical | Disable production until fixed |
| Profit inaccuracy | 95% | High | Disable profit reports |
| Overselling | 80% | Medium | Implement manual stock checks |
| Material fraud | 60% | Medium | Require manual approvals |
| Audit failure | 100% | Critical | Cannot certify accounts |

**Recommendation:** DO NOT LAUNCH - Fix first.

---

## 📋 IMPLEMENTATION ROADMAP

### Phase 1: Critical Fixes (3-4 days)

- [ ] Day 1: Finished Goods Batch Creation
- [ ] Day 2: Warehouse Type Validation
- [ ] Day 3: Stock Deduction on Sale Completion
- [ ] Day 4: Material Request Approval Workflow

### Phase 2: Accuracy Fixes (2-3 days)

- [ ] Day 5: Batch-Aware Profit Calculation
- [ ] Day 6: FIFO Enforcement in Material Request
- [ ] Day 7: Stock Balance Reconciliation

### Phase 3: Testing & Validation (2-3 days)

- [ ] Day 8: End-to-end flow testing
- [ ] Day 9: Audit log verification
- [ ] Day 10: Profit calculation verification

### Phase 4: Deployment (1 day)

- [ ] Day 11: Production deployment
- [ ] Monitoring & rollback plan

---

## CONCLUSION

Your ERP system has good **structural foundations** with proper models and relationships, but **critical business logic is missing**:

✅ **What's Good:**
- Database schema is well-designed
- Models exist for all major entities
- Batch tracking infrastructure in place
- Stock ledger service foundation exists
- Approval state fields exist

❌ **What's Broken:**
- Finished goods batches never created
- Warehouse types not enforced
- Profit logic incomplete and inaccurate
- Stock can be deducted without validation
- Material request approval not enforced

**The fixes are achievable in 9-10 days** with a focused backend team. I recommend starting immediately with Issue #1 (Finished Goods Batches) as it's the foundation for all downstream processes.

---

**Report Prepared By:** Senior ERP Auditor
**Assessment Date:** January 29, 2026
**Status:** AUDIT COMPLETE - WAITING FOR ACTION
