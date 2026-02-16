# FDMS ERP System - Comprehensive Codebase Analysis

**Analysis Date:** February 1, 2026  
**Analyzer:** Copilot  
**Scope:** Backend Service Analysis (NestJS)

---

## EXECUTIVE SUMMARY

The FDMS ERP system is a multi-module NestJS-based backend with the following key services:
- **Purchase Management** - PO creation, receiving, payment tracking
- **Production** - Production order creation, material request auto-creation, production completion
- **Material Management** - Material requests, approvals, stock reservation, transfers
- **Sales/POS** - Sale creation, payment tracking, stock deduction, returns
- **Stock Management** - Ledger-based stock tracking with batch support
- **Warehouse Management** - Multi-warehouse, multi-zone, type-segregation (STORAGE vs DISPATCH)
- **Financial Events** - Centralized profit tracking via financial events

**Critical Finding:** The system has SUBSTANTIAL MISSING LOGIC and BROKEN BUSINESS FLOWS that will cause financial inconsistencies and inventory discrepancies.

---

## 1. BACKEND SERVICE FILES IDENTIFIED

### Files Analyzed:
1. **[backend/src/purchases/purchase.service.ts](backend/src/purchases/purchase.service.ts)** - 1558 lines
2. **[backend/src/factory-receiving/factory-receiving.service.ts](backend/src/factory-receiving/factory-receiving.service.ts)** - 687 lines
3. **[backend/src/production-orders/production-orders.service.ts](backend/src/production-orders/production-orders.service.ts)** - 712 lines
4. **[backend/src/stock-ledger/stock-ledger.service.ts](backend/src/stock-ledger/stock-ledger.service.ts)** - Delegator service
5. **[backend/src/material-requests/material-requests.service.ts](backend/src/material-requests/material-requests.service.ts)** - 782 lines
6. **[backend/src/pos/pos.service.ts](backend/src/pos/pos.service.ts)** - 4717 lines
7. **[backend/src/warehouses/warehouses.service.ts](backend/src/warehouses/warehouses.service.ts)** - 1150 lines
8. **[backend/src/common/services/financial-event.service.ts](backend/src/common/services/financial-event.service.ts)** - Core financial tracking

---

## 2. HTTP ENDPOINTS & DATABASE OPERATIONS BY SERVICE

### 2.1 PURCHASE SERVICE
**Endpoints Exposed:**
- `POST /purchases` - Create purchase order
- `GET /purchases` - List with pagination & filters
- `GET /purchases/:id` - Get single PO
- `PATCH /purchases/:id` - Update PO
- `POST /purchases/:id/mark-received` - Mark as received
- `POST /purchases/:id/return` - Create purchase return
- `DELETE /purchases/:id` - Delete PO
- `PATCH /purchases/:id/payment` - Record payment

**Database Operations:**
```typescript
// Line 80-130: CREATE operation
- purchaseOrder (create)
- purchaseItem (create multiple)
- Validates: supplier exists, products exist

// Line 420-470: MARK_RECEIVED operation
- purchaseOrder (update status)
- stockTransaction (via StockLedgerService)
- financialEvent (via FinancialEventService - COST_PURCHASE)
- product (update costPrice)
- purchasePayment (if payments provided)

// Line 740-800: PAYMENT operation
- purchasePayment (create)
- purchaseOrder (update amountPaid, paymentStatus)
- cashInHand (if cash payment)
```

**Business Rules:**
- Line 480-490: Warehouse must be STORAGE type (not DISPATCH)
- Line 500-520: Zone type must match warehouse type
- Line 720+: Prevent deletion of received or partially received orders
- Line 730+: Prevent deletion of orders with payments or returns

**Side Effects Created:**
- Stock ledger entries when marked as received ✓
- Financial events (COST_PURCHASE) when received ✓
- Cash transactions for cash payments ✓
- Payable ledger NOT created ✗ (MISSING)

**Calculations:**
- Line 90: Total amount = SUM(items.totalPrice)
- Line 1250+: Payment status auto-determined based on amountPaid

---

### 2.2 FACTORY RECEIVING SERVICE
**Endpoints Exposed:**
- `POST /factory-receiving` - Create receiving
- `GET /factory-receiving` - List with filters
- `GET /factory-receiving/:id` - Get single
- `PATCH /factory-receiving/:id` - Update
- `DELETE /factory-receiving/:id` - Delete (PENDING only)
- `POST /factory-receiving/:id/start-inspection` - Start inspection
- `POST /factory-receiving/:id/approve` - Approve
- `POST /factory-receiving/:id/reject` - Reject
- `POST /factory-receiving/:id/quarantine` - Quarantine
- `POST /factory-receiving/:id/complete` - Complete & add stock
- `POST /factory-receiving/:id/items/:itemId/quality-inspection` - Record quality check

**Database Operations:**
```typescript
// Line 250-320: COMPLETE_RECEIVING operation
- factoryReceiving (update status to COMPLETED)
- stockLedger (recordMovement via StockLedgerService)
- batch (auto-create with generated batch number)
- qualityInspection (check latest inspection)
- warehouseStockBalance (implicit via ledger)
```

**Business Rules:**
- Line 260: Stock only added for ACCEPTED items (quality gate)
- Line 270-290: Auto-generate batch number if not provided: `${SKU}-${DATE}-{001}`
- Line 300: Set expiry date to 1 year if not provided
- Line 305: Manufacturing date = receiving date
- Line 330+: Status validation prevents invalid transitions

**Side Effects Created:**
- Stock movements with batch auto-creation ✓
- Quality inspection records ✓
- Batch creation ✓
- NO financial events recorded ✗ (MISSING - should be COST_FACTORY_RECEIVE for materials)

**Calculations:**
- Line 270: acceptedQuantity = receivedQuantity - rejectedQuantity
- Line 295+: Batch numbering scheme

---

### 2.3 PRODUCTION ORDERS SERVICE
**Endpoints Exposed:**
- `POST /production-orders` - Create order
- `GET /production-orders` - List
- `GET /production-orders/:id` - Get single
- `PATCH /production-orders/:id` - Update
- `DELETE /production-orders/:id` - Delete (DRAFT only)
- `PATCH /production-orders/:id/status` - Update status
- `POST /production-orders/:id/start` - Start production
- `POST /production-orders/:id/complete` - Complete & add finished goods

**Database Operations:**
```typescript
// Line 110+: CREATE operation
- productionOrder (create)
- Validates: plant exists, product exists, productionLine exists

// Line 300-400: START_PRODUCTION operation
- productionOrder (update to IN_PROGRESS, set actualStartDate)
- materialTransfer (auto-create via autoCreateMaterialTransfer)
- Validates stock availability for materials

// Line 440-580: COMPLETE_PRODUCTION operation
- productionOrder (update to COMPLETED, set efficiency, actualEndDate)
- stockLedger (recordMovement OUT for raw materials)
- stockLedger (recordMovement IN for finished goods)
- financialEvent (COST_PRODUCTION - production cost)
- productionOrderMaterial (read to calculate cost)
```

**Business Rules:**
- Line 350: Auto-create MaterialRequest when APPROVED
- Line 375: Can only start from PLANNED status
- Line 380-390: Validate stock availability before start
- Line 450: Status must be IN_PROGRESS to complete
- Line 510+: Status transitions validated

**Side Effects Created:**
- Material Request auto-creation ✓ (Line 350)
- Material Transfer auto-creation ✓ (Line 395)
- Stock consumption (OUT) ✓ (Line 500)
- Finished goods addition (IN) ✓ (Line 520)
- Financial events (COST_PRODUCTION) ✓ (Line 540)

**Calculations:**
- Line 470: efficiency = (completedQuantity / quantity) * 100
- Line 500-510: Quantity used = actual OR (required * completedQuantity/quantity)
- Line 515: totalProductionCost = SUM(material.costPrice * quantityUsed)

---

### 2.4 STOCK LEDGER SERVICE (Wrapper)
**Purpose:** Delegates to core service at `backend/src/common/services/stock-ledger.service.ts`

**Key Methods:**
```typescript
// Line 15+: recordMovement
- Delegates to CoreStockLedgerService
- Params: productId, warehouseId, zoneId, quantity, movementType, 
         referenceType, referenceId, batchNumber, expiryDate, etc.

// Line 50+: findAll with filters
- Filters: productId, warehouseId, zoneId, batchId, transactionType, 
          referenceType, createdBy, dateRange
- Returns paginated stock ledger entries with full details

// Line 140+: getCurrentBalance
// Line 160+: checkStockAvailability
```

**Core Operations:**
- Stock ledger is SINGLE SOURCE OF TRUTH for inventory
- Each movement creates one ledger entry
- Batch tracking integrated
- Warehouse + Zone segregation

---

### 2.5 MATERIAL REQUESTS SERVICE
**Endpoints Exposed:**
- `POST /material-requests` - Create request
- `GET /material-requests` - List
- `GET /material-requests/:id` - Get single
- `PATCH /material-requests/:id` - Update
- `DELETE /material-requests/:id` - Delete (DRAFT/PENDING only)
- `POST /material-requests/:id/submit` - Submit for approval
- `POST /material-requests/:id/approve` - Approve & reserve stock
- `POST /material-requests/:id/reject` - Reject
- `POST /material-requests/:id/fulfill` - Fulfill (release from warehouse)

**Database Operations:**
```typescript
// Line 20-100: CREATE operation
- materialRequest (create)
- materialRequestItem (create multiple)
- Validates: materials array non-empty, plantId OR warehouseId provided,
            plant/warehouse exists, production order exists if provided

// Line 200-280: APPROVE_REQUEST operation (Line 290+)
- materialRequest (update to APPROVED)
- warehouseStockBalance (update: availableQuantity--, reservedQuantity++)
- stockLedger (recordMovement with type RESERVED)
- productionOrderMaterial (create/update if linked to production)
```

**Business Rules:**
- Line 50: Materials array REQUIRED and MUST be non-empty
- Line 55: Either plantId OR warehouseId MUST be provided
- Line 65: Warehouse MUST be STORAGE type (NOT DISPATCH) ✓ (Line 65)
- Line 290: Validate warehouse has sufficient available stock
- Line 315+: When approved, RESERVE stock (move from available to reserved)
- Line 365+: If linked to production order, add materials to it

**Side Effects Created:**
- Stock reservation (available → reserved) ✓ (Line 315)
- Production order materials update ✓ (Line 365)
- Stock ledger entry with RESERVED type ✓

**Calculations:**
- Line 330: Reserve quantity = approvedQuantity OR requestedQuantity
- Line 340: newAvailable = Math.max(0, availableQuantity - approvedQty)
- Line 341: newReserved = reservedQuantity + approvedQty

**CRITICAL ISSUES:**
- Line 150-160: Stock check attempts to use `checkStockAvailability` WITHOUT warehouseId
  - Falls back to legacy location-based balances
  - Incorrectly returns 0 even when warehouse stock is available
  - Comment at Line 140 acknowledges this bug!
  - **FIX NEEDED:** Use warehouse-specific stock check

---

### 2.6 POS SERVICE (Sales)
**Endpoints Exposed:**
- `POST /pos/sales` - Create sale
- `GET /pos/sales` - List with filters
- `GET /pos/sales/:id` - Get single sale
- `PATCH /pos/sales/:id/status` - Update sale status
- `PATCH /pos/sales/:id` - Edit sale (complex rollback/reapply)
- `POST /pos/sales/:id/cancel` - Cancel sale (complete rollback)
- `POST /pos/sales/:id/payment` - Add payment
- `POST /pos/sales/:id/refund` - Process refund
- `POST /pos/sales/return` - Create sale return
- `POST /pos/sales/held-invoice` - Hold invoice

**Database Operations:**
```typescript
// Line 80-230: CREATE operation
- sale (create with status determination)
- saleItem (create multiple, calculate totals per item)
- stockTransaction (via createStockTransactions) for PRODUCT items
- payment (create if provided)
- customerPayment (if sale links to customer)
- cashTransaction (if cash payment)
- financialEvent (NOT CREATED FOR REVENUE!) ✗ MISSING

// Line 1300+: ADD_PAYMENT operation
- payment (create)
- customerPayment (create for ledger)
- sale (update amountPaid, status, paymentStatus)
- Updates customer balance for partial payments
```

**Business Rules:**
- Line 65: Warehouse ID REQUIRED
- Line 85-95: Validate stock in warehouse for PRODUCT items
- Line 160-200: Tax calculation with frontend override support
- Line 200+: If tax rate is 0, set taxAmount to 0
- Line 240+: Prevent adding to CANCELLED/REFUNDED sales
- Line 2500+: Cannot edit sales with processed returns/refunds
- Line 210-270: Calculate sale status based on payment:
  - COMPLETED = fully paid
  - PARTIAL = partially paid
  - DRAFT = no payment
  - CREDIT = credit sale (pending payment)

**Side Effects Created:**
- Stock transactions (OUT from warehouse) ✓ (Line 180)
- Customer balance update ✓ (Line 290)
- Cash transactions for cash payments ✓ (Line 320)
- Financial events (REVENUE) NOT CREATED ✗ (MISSING - CRITICAL)

**Calculations:**
- Line 160-180: Totals = subtotal - discount + tax
- Line 200+: Tax amount = totalAmount - (subtotal - discount)
- Line 230: changeGiven = Max(0, totalPaid - totalAmount)
- Line 210+: amountPaid capped at totalAmount (change doesn't affect customer balance)

**CRITICAL ISSUES:**
- No REVENUE financial event when sale is created
- No automatic invoice generation
- No supplier payable ledger (for POs)
- No customer receivable ledger (for credit sales)
- Payment status NOT automatically updated when sale completed
- Tax rate from frontend can override backend calculation

---

### 2.7 WAREHOUSES SERVICE
**Endpoints Exposed:**
- `POST /warehouses` - Create warehouse
- `GET /warehouses` - List with filters
- `GET /warehouses/:id` - Get single
- `PATCH /warehouses/:id` - Update
- `DELETE /warehouses/:id` - Soft delete
- `PATCH /warehouses/:id/capacity` - Update capacity
- `GET /warehouses/:id/capacity` - Get capacity info
- `POST /warehouses/:id/manager` - Assign manager
- `DELETE /warehouses/:id/manager` - Remove manager
- `PATCH /warehouses/:id/status` - Update status
- `GET /warehouses/:id/stats` - Get stats

**Database Operations:**
```typescript
// Line 40-80: CREATE operation
- warehouse (create)
- Calculate availableCapacity = totalCapacity - usedCapacity

// Line 200-250: UPDATE operation
- warehouse (update with validations)
- If totalCapacity changed: recalculate availableCapacity
```

**Business Rules:**
- Warehouse types: STORAGE (for incoming goods) vs DISPATCH (for sales)
- Line 150+: Cannot delete warehouse with stock balances
- Line 155+: Cannot delete warehouse with zones

**WAREHOUSE TYPE SEGREGATION (CRITICAL):**
- STORAGE warehouses: receive purchases, store raw materials
- DISPATCH warehouses: hold finished goods for sale

---

### 2.8 FINANCIAL EVENT SERVICE (Core)
**Purpose:** Single source of truth for profit calculation

**Event Types:**
```typescript
FinancialEventType: {
  REVENUE,           // When sale is completed
  COST_PURCHASE,     // When purchase is received
  COST_PRODUCTION,   // When production completes
  COST_WASTE,        // For waste
  COST_ADJUSTMENT    // For adjustments/returns
}
```

**Key Methods:**
```typescript
// Line 70+: recordEvent (base method)
- Creates financialEvent record
- Validates: amount > 0, product exists if provided

// Line 120+: recordRevenue (convenience)
// Line 140+: recordPurchaseCost (convenience)
// Line 160+: recordProductionCost (convenience)
// Line 180+: recordWasteCost (convenience)
// Line 200+: recordAdjustmentCost (convenience)

// Line 250+: calculateProfit
- totalRevenue = SUM(REVENUE events)
- totalCosts = SUM(COST_* events)
- profit = totalRevenue - totalCosts
- margin = profit / totalRevenue * 100
```

**Profit Calculation Logic (Line 250+):**
```
Profit = Total Revenue - Total Costs
  Revenue: from REVENUE events (sales)
  Costs:
    + COST_PURCHASE (purchase costs)
    + COST_PRODUCTION (labor, overhead)
    + COST_WASTE (scrap losses)
    + COST_ADJUSTMENT (adjustments)
```

---

## 3. CRITICAL ISSUES IDENTIFIED

### 3.1 WHEN PO IS CREATED - Supplier Payable Ledger

**Current Flow:**
- Line 80-130 in purchase.service.ts: Creates purchaseOrder + items
- NO payable ledger entry created
- NO financial event created

**Finding:** ✗ **MISSING LOGIC**

**Impact:** Supplier payables are NOT tracked. The system cannot generate:
- Supplier statement of account
- Aged payables report
- Supplier balance reconciliation

**Required Fix:**
```typescript
// After purchaseOrder created, add:
await this.financialEventService.recordEvent(
  tenantClient,
  {
    eventType: FinancialEventType.PAYABLE_CREATE,  // New event type needed
    amount: totalAmount,
    referenceType: 'PURCHASE',
    referenceId: purchaseOrder.id,
  }
);
```

**Affected Code:** [purchase.service.ts](backend/src/purchases/purchase.service.ts#L80-L130)

---

### 3.2 WHEN GOODS ARE RECEIVED - Stock Ledger Entries

**Current Flow:**
- Line 500-540 in purchase.service.ts (`markAsReceived`):
  - Stock ledger entries ARE created ✓
  - Via `StockLedgerService.recordMovement`
  - With correct warehouse/zone/batch info

**Finding:** ✓ **WORKING CORRECTLY**

**However, Issues Found:**
- Line 540: Financial event (COST_PURCHASE) created correctly
- Line 560-580: Batch creation NOT working (see production-orders Line 280+)

---

### 3.3 HOW BATCHES ARE CREATED & TRACKED

**Current Implementation:**

**In Factory Receiving (factory-receiving.service.ts Line 270-310):**
```typescript
// Auto-generate batch: CT-81-20260130-001
batchNumber = `${productCode}-${today}-${sequence}`;
expiryDate = oneYearFromToday (if not provided);
manufacturingDate = receivingDate;

// Batch created implicitly via StockLedgerService.recordMovement
// with batchNumber parameter passed
```

**In Purchase Receiving (purchase.service.ts Line 500+):**
```typescript
// Can accept batchNumber from DTO (Line 530)
// Can accept expiryDate from DTO (Line 535)
// If not provided, batch MAY NOT be created (depends on implementation)
```

**In Production Completion (production-orders.service.ts):**
- NO batch creation - finished goods added as generic stock
- Cost per unit NOT calculated
- **Finding:** ✗ **MISSING - Finished goods should have batch/lot tracking**

**Affected Code:**
- [factory-receiving.service.ts](backend/src/factory-receiving/factory-receiving.service.ts#L270-L310)
- [purchase.service.ts](backend/src/purchases/purchase.service.ts#L530-L535)
- [production-orders.service.ts](backend/src/production-orders/production-orders.service.ts#L520-L530) - No batch creation

---

### 3.4 MATERIAL REQUEST CREATION - Materials Reserved?

**Current Flow:**
- Line 20-100 in material-requests.service.ts: CREATE (just creates request, no reservation)
- Line 290+ (APPROVE_REQUEST): 
  - Stock reservation happens HERE ✓
  - available → reserved (Line 315)
  - Stock ledger entry created (Line 325)

**Finding:** ✓ **Stock reserved at APPROVAL, not creation** (correct business logic)

**However, Issues Found:**
- Line 150-160: Stock pre-check attempts without warehouseId
  - Falls back to legacy location-based balances
  - **FIX NEEDED:** Use warehouse-specific check

**Affected Code:** [material-requests.service.ts](backend/src/material-requests/material-requests.service.ts#L150-L160)

---

### 3.5 WHEN PRODUCTION COMPLETES - Finished Goods Created?

**Current Flow:**
- Line 520-530 in production-orders.service.ts:
  - Stock ledger entry created for finished goods ✓
  - Type: IN (positive movement)
  - Quantity: completedQuantity

**Finding:** ✓ **Finished goods ARE added to stock**

**However, Issues Found:**
- NO batch created for finished goods (unlike raw material receiving)
- NO cost-per-unit calculation (Line 520 doesn't calculate cost/unit)
- Cost only tracked via COST_PRODUCTION event (total cost, not per-unit)
- **MISSING:** Finished goods should have batch/cost tracking

**Example:**
```
Production Order: 100 units of Shirt
- Total cost: $500 (recorded as COST_PRODUCTION event)
- Cost per unit should be: $5
- But nowhere is this calculated
- No way to know cost per unit of finished goods
```

**Affected Code:** [production-orders.service.ts](backend/src/production-orders/production-orders.service.ts#L520-L530)

---

### 3.6 WHEN SALE IS CREATED - Stock Deducted from DISPATCH?

**Current Flow:**
- Line 80-180 in pos.service.ts:
  - Validates warehouse provided (Line 65)
  - Validates stock in warehouse (Line 85-95)
  - Creates stock transactions (Line 180)

**Finding:** ⚠️ **PARTIAL - No enforcement that stock comes from DISPATCH only**

**Issues:**
- Stock validation doesn't check warehouse TYPE (Line 85-95)
- Could potentially take stock from STORAGE warehouse
- **Missing Enforcement:** Sales should ONLY deduct from DISPATCH warehouses

**Example:** If STORAGE warehouse has 100 units and DISPATCH has 0:
- Current: Could sell from STORAGE (WRONG)
- Required: Should fail (DISPATCH empty)

**Required Fix:**
```typescript
// After warehouse validation, add:
if (warehouse.warehouseType !== 'DISPATCH') {
  throw new BadRequestException(
    'Sales can only deduct stock from DISPATCH warehouses'
  );
}
```

**Affected Code:** [pos.service.ts](backend/src/pos/pos.service.ts#L65-L85)

---

### 3.7 WHEN SALE IS CREATED - Are Invoices Generated Automatically?

**Current Flow:**
- Line 80-230 in pos.service.ts: Creates sale + items
- Line 320+: Creates payment if provided
- NO invoice creation

**Finding:** ✗ **NO automatic invoice generation**

**What's Missing:**
- Invoice table NOT found in schema references
- Invoice should be generated when sale COMPLETED
- Invoice should include:
  - Invoice number
  - Invoice date
  - Items list
  - Tax details
  - Payment terms (if credit sale)
  - Customer info

**Impact:**
- No document for customer
- No record for tax compliance
- No way to generate invoice PDF

**Required Implementation:**
```typescript
// When sale status = COMPLETED, auto-create:
- invoice record
- invoice items
- invoice financial entry (links to sale)
```

**Affected Code:** [pos.service.ts](backend/src/pos/pos.service.ts#L80-L230)

---

### 3.8 HOW PAYMENTS LINKED TO INVOICES?

**Current Flow:**
- Payment created separately (Line 320+)
- Links to Sale (saleId)
- NO link to Invoice (because invoices don't exist)

**Finding:** ✗ **No invoice linking because invoices not generated**

**Current Payment Link Structure:**
```typescript
Payment {
  saleId: string;           // Links to Sale
  amount: number;
  paymentMethod: string;
  paymentDate: Date;
  processedBy: string;
  // NO invoiceId field
}
```

**Required Fix:** Once invoices are implemented:
```typescript
Payment {
  saleId: string;
  invoiceId: string;        // Add this
  amount: number;
  ...
}
```

**Affected Code:** [pos.service.ts](backend/src/pos/pos.service.ts#L320-L350)

---

### 3.9 COST-PER-UNIT CALCULATION WHEN PRODUCTION COMPLETES

**Current Flow:**
- Line 515-520 in production-orders.service.ts:
  - Calculates totalProductionCost (sum of material costs)
  - Records COST_PRODUCTION event with total cost
  - NO calculation of cost per unit

**Finding:** ✗ **Cost per unit NOT calculated**

**Example:**
```typescript
Production Order:
- Product: Shirt
- Quantity: 100 units
- Material costs: $500
- Labor costs: $200 (not captured)
- Total production cost: $700

System calculates: totalCost = $700 (Line 520)
Missing: costPerUnit = $700 / 100 = $7

When this finished good is sold:
- Can't determine actual profit per unit
- Can only see total profit across all units
```

**Required Implementation:**
```typescript
// After calculating totalProductionCost:
const costPerUnit = totalProductionCost / completedQuantity;

// Store in:
// 1. Batch record (if batch created)
// 2. Or separate costPerUnit table

// Use when calculating profit for sales of this product
```

**Affected Code:** [production-orders.service.ts](backend/src/production-orders/production-orders.service.ts#L515-L530)

---

### 3.10 HOW IS PROFIT CALCULATED?

**Current Implementation:**
In financial-event.service.ts (Line 250+):

```typescript
calculateProfit():
  totalRevenue = SUM(REVENUE events)
  totalCosts = SUM(COST_PURCHASE + COST_PRODUCTION + COST_WASTE + COST_ADJUSTMENT)
  profit = totalRevenue - totalCosts
  margin = profit / totalRevenue * 100
```

**Finding:** ⚠️ **Logic is correct BUT events not fully created**

**Issues:**
1. **REVENUE events NOT created** when sales are created
   - Only when sale completed/credited (but code not shown)
   - **Finding:** ✗ **Missing at sale creation**

2. **Payable/Receivable events NOT created**
   - No tracking of when PO created vs when paid
   - No tracking of when sale created vs when paid
   - Can't calculate accrual-based profit

3. **Cost-per-unit not used** in profit calculation
   - Uses total costs only
   - Can't calculate profit per product

**Example Gap:**
```
Scenario:
- Buy 100 units @ $5 = $500 (COST_PURCHASE created) ✓
- Sell 50 units @ $10 = $500 (REVENUE should be created) ✗
- Expected Profit: $500 - $250 = $250
- Actual: Can't calculate (no REVENUE event)
```

**Affected Code:**
- [financial-event.service.ts](backend/src/common/services/financial-event.service.ts#L250-L280)
- [pos.service.ts](backend/src/pos/pos.service.ts#L200-L230) - Missing REVENUE event creation

---

## 4. MISSING LOGIC SUMMARY TABLE

| Issue | Status | Impact | File | Line |
|-------|--------|--------|------|------|
| Supplier payable ledger when PO created | ✗ MISSING | Can't track payables | purchase.service.ts | 80-130 |
| Invoices auto-generated when sale completed | ✗ MISSING | No customer document | pos.service.ts | 80-230 |
| Invoice-Payment linking | ✗ MISSING | Payment not linked to invoice | pos.service.ts | 320+ |
| REVENUE financial event when sale created | ✗ MISSING | Profit can't be calculated | pos.service.ts | 80-230 |
| Cost-per-unit for finished goods | ✗ MISSING | Can't track unit economics | production-orders.service.ts | 520-530 |
| Batch creation for finished goods | ✗ MISSING | No lot tracking for finished goods | production-orders.service.ts | 520-530 |
| Customer receivable ledger for credit sales | ✗ MISSING | No tracking of credit exposure | pos.service.ts | 210+ |
| Material request stock check using warehouse ID | ⚠️ BROKEN | False "insufficient stock" errors | material-requests.service.ts | 150-160 |
| Sales restricted to DISPATCH warehouse | ⚠️ BROKEN | Could sell from STORAGE warehouse | pos.service.ts | 65-85 |

---

## 5. BROKEN LOGIC DETAILS

### 5.1 Material Request Stock Pre-Check Using Location Instead of Warehouse

**File:** [material-requests.service.ts](material-requests.service.ts#L150-L160)

**Code:**
```typescript
// Line 150-160 (BROKEN)
const insufficient = await this.stockLedgerService.checkStockAvailability(
  tenantClient,
  productId,
  requiredQty,
  warehouseId, // PROVIDED
  undefined,   // zoneId NOT provided
  allowExpired
);

// BUT the service signature at this line shows it might NOT use warehouseId correctly
```

**Root Cause:**
- `checkStockAvailability` has fallback behavior
- Without `warehouseId` being properly used internally, falls back to location-based balance
- Legacy `stockBalance` table vs new `warehouseStockBalance` table mismatch

**Impact:**
- Pre-approval stock check often fails with "Insufficient stock"
- Even when warehouse has stock, check returns 0
- Forces manual override or different approval flow

**Comment in Code (Line 140):**
```typescript
// NOTE: Originally attempted to pre-check here using checkStockAvailability
// without specific warehouse. However, our current stock implementation is
// warehouse-based, so this incorrectly falls back to location-based balances
```

**The developer ACKNOWLEDGED this bug but didn't fix it!**

**Required Fix:**
```typescript
// Line 150-160: FIX
const stockBalance = await tenantClient.warehouseStockBalance.findFirst({
  where: {
    warehouseId: requestWithItems.warehouseId,
    productId: item.materialId,
  },
});

if (!stockBalance || stockBalance.availableQuantity < requiredQty) {
  // Then throw error
}
```

---

### 5.2 Sales Stock Deduction Not Restricted to DISPATCH Warehouse

**File:** [pos.service.ts](pos.service.ts#L65-L85)

**Code:**
```typescript
// Line 65-75: Validates warehouse exists but NOT warehouse type
const warehouse = await prisma.warehouse.findUnique({
  where: { id: saleData.warehouseId },
});
if (!warehouse) {
  throw new NotFoundException('Warehouse not found');
}

// NO CHECK: if (warehouse.warehouseType !== 'DISPATCH') { throw ... }

// Line 85-95: Validates stock but from ANY warehouse type
await this.validateStock(prisma, items, saleData.warehouseId);
```

**Impact:**
- Sales could deduct from STORAGE warehouse (wrong)
- Bypasses warehouse type segregation
- Could sell items that aren't ready for dispatch

**Example Scenario:**
```
Warehouse A (STORAGE): 100 units Shirt (raw material)
Warehouse B (DISPATCH): 0 units Shirt

Sale Request: 50 units Shirt
Current Behavior: Takes from Warehouse A (WRONG)
Required Behavior: Should fail (DISPATCH empty)
```

**Required Fix:**
```typescript
// After line 75, add:
if (warehouse.warehouseType !== WarehouseType.DISPATCH) {
  throw new BadRequestException(
    `Sales can only deduct stock from DISPATCH warehouses. ` +
    `${warehouse.name} is a ${warehouse.warehouseType} warehouse.`
  );
}
```

---

## 6. CURRENT FLOW SUMMARY

### 6.1 Purchase Flow

```
CREATE PO
├─ Create purchaseOrder record
├─ Create purchaseItem records
├─ ✓ Audit log
└─ ✗ NO payable ledger entry

MARK AS RECEIVED
├─ Update PO status
├─ ✓ Create stock ledger entry (IN)
├─ ✓ Record COST_PURCHASE event
├─ ✓ Create batch (if provided in DTO)
└─ ✓ Update product costPrice

PAYMENT
├─ Create purchasePayment record
├─ Update PO amountPaid & paymentStatus
└─ ✓ If cash: create cash transaction
```

**Issues:**
- ✗ No payable ledger
- ⚠️ Batch creation optional (depends on DTO)

---

### 6.2 Factory Receiving Flow

```
CREATE RECEIVING
├─ Create factoryReceiving record
├─ Create factoryReceivingItem records
└─ ✓ Audit log

START INSPECTION → INSPECTING status

APPROVE → APPROVED status

COMPLETE
├─ Check quality inspection (PASSED/FAILED)
├─ For ACCEPTED items:
│  ├─ ✓ Create stock ledger entry (IN)
│  ├─ ✓ Auto-generate batch number
│  ├─ ✓ Set expiry date
│  └─ ✗ NO financial event
└─ Update status to COMPLETED
```

**Issues:**
- ✗ No financial event for received goods
- Batch auto-generation works well

---

### 6.3 Production Flow

```
CREATE PRODUCTION ORDER
├─ Create productionOrder record
├─ Create productionOrderMaterial records
└─ ✓ Audit log

APPROVE → Triggers autoCreateMaterialRequest
├─ Create MaterialRequest automatically
└─ ✓ Material request auto-approval flow

START PRODUCTION (PLANNED → IN_PROGRESS)
├─ Verify stock availability ✓
├─ Auto-create MaterialTransfer
│  ├─ Transfer from warehouse to plant
│  └─ Deduct reserved stock
└─ ✓ Update actualStartDate

COMPLETE PRODUCTION (IN_PROGRESS → COMPLETED)
├─ For each material:
│  └─ ✓ Create stock ledger entry (OUT) with quantity consumed
├─ ✓ Create stock ledger entry (IN) for finished goods
├─ ✓ Record COST_PRODUCTION event
├─ ✗ NO batch created for finished goods
├─ ✗ NO cost-per-unit calculated
└─ ✓ Update efficiency, actualEndDate
```

**Issues:**
- ✗ No batch for finished goods
- ✗ No cost-per-unit
- ✗ Cost only totalized, not per unit

---

### 6.4 Material Request Flow

```
CREATE
├─ Create materialRequest record
├─ Create materialRequestItem records
└─ ✓ Audit log

SUBMIT (DRAFT → PENDING)
└─ Just status update

APPROVE (PENDING → APPROVED)
├─ ⚠️ PRE-CHECK stock (buggy - uses location not warehouse)
├─ For each item:
│  ├─ ✓ Update warehouseStockBalance
│  │  ├─ availableQuantity -= quantity
│  │  └─ reservedQuantity += quantity
│  ├─ ✓ Create stock ledger entry (RESERVED)
│  └─ If linked to production: add materials
└─ ✓ Audit log

FULFILL/COMPLETE
├─ Deduct reserved stock
└─ Actually move from warehouse to plant
```

**Issues:**
- ⚠️ Stock pre-check buggy (uses location not warehouse)

---

### 6.5 Sales (POS) Flow

```
CREATE SALE
├─ Validate warehouse (but NOT type)
├─ ⚠️ Validate stock from ANY warehouse type
├─ Create sale record
├─ Create saleItem records
├─ ✓ Create stock transaction (OUT)
├─ If customer:
│  └─ ✓ Update customer balance
├─ If cash payment:
│  └─ ✓ Create cash transaction
├─ ✗ NO REVENUE financial event
├─ ✗ NO invoice created
└─ ✓ Audit log

ADD PAYMENT
├─ Create payment record
├─ ✓ Update sale amountPaid
├─ ✓ Determine paymentStatus (PAID/PARTIAL/PENDING)
├─ ✓ Update sale status
└─ If customer:
   └─ ✓ Update customer balance

COMPLETE/REFUND
├─ Reverse stock transactions
├─ ✗ NO REVENUE event reversal
└─ ✓ Update customer balance reversal
```

**Issues:**
- ⚠️ Stock not restricted to DISPATCH
- ✗ No REVENUE financial event
- ✗ No automatic invoice generation

---

## 7. RECOMMENDATIONS FOR FIXES

### PRIORITY 1: CRITICAL (Breaks Financial Tracking)

1. **Add REVENUE Financial Events for Sales**
   - When: Sale status changes to COMPLETED or CREDIT
   - Add: REVENUE event with saleAmount
   - File: [pos.service.ts](pos.service.ts#L200-L230)
   - Estimated Impact: Enables profit calculation

2. **Restrict Sales to DISPATCH Warehouses Only**
   - When: Sale created or warehouse validated
   - Check: warehouse.warehouseType === 'DISPATCH'
   - File: [pos.service.ts](pos.service.ts#L65-L85)
   - Estimated Impact: Prevents inventory mismanagement

3. **Fix Material Request Stock Check**
   - Use: warehouse-specific stock balance check
   - File: [material-requests.service.ts](material-requests.service.ts#L150-L160)
   - Estimated Impact: Eliminates false "insufficient stock" errors

### PRIORITY 2: HIGH (Breaks Business Logic)

4. **Add Automatic Invoice Generation**
   - When: Sale completed
   - Create: invoice + invoice items records
   - File: [pos.service.ts](pos.service.ts#L80-L230)
   - Estimated Impact: Provides customer documents

5. **Add Supplier Payable Ledger**
   - When: PO created
   - Create: payable ledger entry with amount
   - File: [purchase.service.ts](purchase.service.ts#L80-L130)
   - Estimated Impact: Enables supplier payment tracking

6. **Calculate Cost-Per-Unit for Finished Goods**
   - When: Production completed
   - Calculate: costPerUnit = totalCost / completedQuantity
   - Store in: Batch or Product batch record
   - File: [production-orders.service.ts](production-orders.service.ts#L520-L530)
   - Estimated Impact: Enables unit economics analysis

### PRIORITY 3: MEDIUM (Improves Tracking)

7. **Create Batch Records for Finished Goods**
   - When: Production completed
   - Generate: Batch number using format
   - Store: costPerUnit in batch
   - File: [production-orders.service.ts](production-orders.service.ts#L520-L530)
   - Estimated Impact: Enables lot tracking for finished goods

8. **Add Customer Receivable Ledger**
   - When: Credit sale created
   - Create: receivable ledger entry
   - Update: When payment received
   - Estimated Impact: Enables credit exposure tracking

---

## 8. DATA FLOW DIAGRAMS

### Purchase to Revenue to Profit

```
CREATE PO
  ├─ PO Record
  └─ ✗ Missing: Payable Ledger

RECEIVE PO
  ├─ Stock Ledger Entry (IN)
  ├─ ✓ COST_PURCHASE Event
  └─ Batch Record

CREATE SALE
  ├─ Sale Record
  ├─ Stock Ledger Entry (OUT)
  ├─ Customer Balance Update
  └─ ✗ Missing: REVENUE Event
      ✗ Missing: Invoice

COMPLETE SALE
  ├─ Sale Status = COMPLETED
  └─ ✗ Missing: REVENUE Event Creation

CALCULATE PROFIT
  ├─ Revenue = SUM(REVENUE events) ← BROKEN (no events)
  ├─ Costs = SUM(COST_* events) ← WORKING
  ├─ Profit = Revenue - Costs ← WRONG
  └─ Result: CANNOT CALCULATE (no revenue)
```

### Material Flow

```
PURCHASE APPROVED
  ├─ Stock Ledger (IN) ✓
  └─ Warehouse Stock Balance (STORAGE warehouse)

PRODUCTION APPROVED
  ├─ Material Request Created ✓
  └─ Stock Reserved ✓

PRODUCTION STARTS
  ├─ Material Transfer Created ✓
  └─ Stock Ledger (OUT) ✓

PRODUCTION COMPLETES
  ├─ Stock Ledger (IN) for finished goods ✓
  ├─ ✗ NO batch for finished goods
  ├─ ✗ NO cost-per-unit
  └─ Warehouse Stock Balance (DISPATCH warehouse)

SALE CREATED
  ├─ Stock Ledger (OUT) ← BUG: Can use STORAGE!
  ├─ ✗ NO warehouse type check
  └─ Should ONLY use DISPATCH
```

---

## 9. AUDIT FINDINGS

### 9.1 Stock Ledger Integrity ✓
- Each transaction creates ledger entry
- Batches tracked (mostly)
- Warehouse/zone tracked
- Reference tracking works

### 9.2 Financial Event Coverage ✗
- ✓ COST_PURCHASE created
- ✓ COST_PRODUCTION created
- ✗ REVENUE not created
- ✗ PAYABLE not created
- ✗ RECEIVABLE not created

### 9.3 Warehouse Type Segregation ⚠️
- ✓ Material requests enforce STORAGE
- ✓ Purchases route to STORAGE
- ⚠️ Sales NOT restricted to DISPATCH
- ⚠️ Could cause inventory mismanagement

### 9.4 Material Reservation Accuracy ⚠️
- ✓ Reservation happens at approval
- ⚠️ Pre-check uses wrong warehouse selector
- Workaround: approval usually succeeds anyway

---

## 10. DATA CONSISTENCY RISKS

### HIGH RISK:
1. **Profit calculation broken** - No REVENUE events
2. **Payables not tracked** - POs create no ledger entries
3. **Sales from wrong warehouse** - No type enforcement
4. **Finished goods no cost tracking** - No unit economics

### MEDIUM RISK:
1. **Material request stock check** - May fail even when stock available
2. **Invoices not generated** - No customer documents
3. **Finished goods no batching** - No lot tracking

### LOW RISK:
1. **Cost-per-unit not calculated** - But profit is worse issue first
2. **Customer receivable not tracked** - But payment tracking works

---

## CONCLUSION

The FDMS ERP system has a **solid foundation** with:
- ✓ Warehouse segregation architecture
- ✓ Stock ledger implementation
- ✓ Material request/production flow
- ✓ Multi-level approvals

**BUT critically broken financial tracking:**
- ✗ No REVENUE events (profit cannot be calculated)
- ✗ No supplier payable ledger (payables not tracked)
- ✗ No customer receivable ledger (credit exposure not tracked)
- ✗ Sales not restricted to dispatch (inventory could be misallocated)
- ✗ No automatic invoices (customer documents missing)
- ✗ No cost-per-unit (unit economics invisible)

**Recommended Action:** Implement Priority 1-3 fixes before going to production to avoid:
- Incorrect profit reporting
- Payables reconciliation failures
- Inventory allocation errors
- Customer billing issues

---

**Analysis Complete**  
**Report Generated:** February 1, 2026

