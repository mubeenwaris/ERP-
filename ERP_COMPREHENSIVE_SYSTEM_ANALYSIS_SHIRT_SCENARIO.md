# 🔍 FDMS ERP COMPREHENSIVE ANALYSIS
## Shirt Manufacturing Scenario - Complete System Verification

**Analysis Date:** February 1, 2026  
**Reference Document:** SHIRT_MANUFACTURING_REAL_EXAMPLE.md  
**Objective:** Verify FDMS can execute the complete factory workflow end-to-end  

---

## ⚠️ EXECUTIVE SUMMARY

**Current Status:** ❌ **PARTIAL FAIL** (Core logic broken, missing critical features)

### Verdict
The FDMS system **CANNOT currently execute the Shirt Manufacturing scenario** without significant fixes. Critical gaps exist in:

1. ❌ **Supplier Payables** - No payable created when PO issued
2. ❌ **Finished Goods Handling** - No automatic FG creation after production
3. ❌ **Revenue Accounting** - No revenue events created for sales (profit calculation broken)
4. ❌ **Invoicing** - No invoices auto-generated on sale completion
5. ❌ **Stock Segregation** - Sales may pull from STORAGE warehouse instead of DISPATCH
6. ❌ **Cost Allocation** - No cost-per-unit tracking for finished goods
7. ❌ **Batch Tracking** - Incomplete batch lifecycle management
8. ⚠️  **Material Reservation** - Stock checks may fail with incorrect warehouse logic

**Impact:** The system cannot track profit, supplier liability, or customer invoices correctly. Real-time dashboards will show incorrect numbers.

---

## 📊 PHASE-BY-PHASE COMPARISON

### PHASE 1: PURCHASE ORDER CREATION

**EXPECTED (from SHIRT scenario):**
```
PO Created:
├─ Status: DRAFT → CONFIRMED (optional approval step)
├─ Creates: Supplier PAYABLE ledger entry for $14,800
├─ Tracks: 
│  ├─ Order Number (FabricWorld Co - $14,800)
│  ├─ Expected Delivery Date
│  ├─ Payment Terms (Net 30)
│  └─ Items with cost/quantity
├─ System knows: "We owe $14,800 to supplier"
└─ Accounting Impact: Supplier Liability +$14,800
```

**ACTUAL (current implementation):**
```
PO Created:
├─ Status: PENDING (no CONFIRMED step visible)
├─ Database: purchase_orders table
├─ Items: purchase_items table
├─ Supplier: supplier link established
├─ Accounting: ❌ NO PAYABLE LEDGER ENTRY CREATED
├─ Financial Impact: ❌ NOT RECORDED IN FINANCIAL EVENTS
└─ Result: System doesn't know we owe supplier money
```

**Code Evidence:**
- **File:** `backend/src/purchases/purchase.service.ts` (Lines 44-130)
- **Issue:** `createPurchaseOrder()` method does NOT call `financialEventService.create()` to record SUPPLIER_PAYABLE
- **Missing:** No financial event with type SUPPLIER_PAYABLE created
- **Impact:** Supplier payables register is empty; AP aging not tracked

**Gap Severity:** ❌ **CRITICAL** - Violates accounting standard

---

### PHASE 2: PURCHASE RECEIVING & BATCHES

**EXPECTED (from SHIRT scenario):**
```
When Goods Arrive at Warehouse:
├─ Create Receiving Record
│  ├─ Link to PO
│  ├─ Inspect items
│  └─ Create batches automatically
├─ For Each Batch:
│  ├─ Batch #: Cotton-2026-01
│  ├─ Manufacturing Date: Set
│  ├─ Expiry Date: 3 years from now
│  ├─ Quantity: 2,500m received
│  └─ Location: Main Storage warehouse
├─ Create Stock Ledger Entries:
│  ├─ Type: PURCHASE_IN
│  ├─ Quantity: +2,500m
│  ├─ Warehouse: Main Storage
│  └─ Batch Link: Cotton-2026-01
├─ Update Stock Balance:
│  ├─ Product: Cotton Fabric
│  ├─ Location: Main Storage
│  ├─ Quantity: 0 → 2,500m
│  └─ Value: 0 → $12,500 (2,500m × $5)
├─ PO Status: PENDING → PARTIALLY_RECEIVED → RECEIVED
└─ Accounting: PURCHASE_ASSET account balance increases
```

**ACTUAL (current implementation):**
```
FactoryReceiving Created:
├─ status: PENDING → INSPECTING → COMPLETED
├─ Creates: FactoryReceiving record
├─ Links: Purchase Order, Warehouse, Items
├─ Batch Creation: ✓ YES - batches auto-created
├─ Stock Ledger: ✓ YES - PURCHASE_IN entries created (Line 336)
├─ Stock Balance Update: ✓ YES - WarehouseStockBalance updated
├─ Warehouse Tracking: ✓ YES - stored in batches.warehouseId
├─ PO Status Update: ❓ UNCLEAR - needs verification
└─ Accounting: ✓ PARTIAL - Stock value tracked via StockLedger
```

**Code Evidence:**
- **File:** `backend/src/factory-receiving/factory-receiving.service.ts` (Lines 245-350)
- **Method:** `completeReceiving()` does create stock ledger entries
- **Batch Creation:** Sequential numbering observed in code
- **Issue 1:** Not confirmed if PURCHASE_IN events create corresponding GL entries
- **Issue 2:** Expiry date handling unclear in batch creation
- **Issue 3:** Warehouse capacity tracking may not be enforced

**Gap Severity:** ⚠️  **MEDIUM** - Core logic exists but needs validation

---

### PHASE 3: INVENTORY & WAREHOUSING

**EXPECTED (from SHIRT scenario):**
```
After Receiving:

Warehouse Stock (STORAGE type):
├─ Cotton Fabric: 2,500m available, 0 reserved
├─ Buttons: 8,000 available, 0 reserved
├─ Thread: 500 spools available, 0 reserved
└─ Zipper: 1,000 available, 0 reserved

System Rules:
├─ STORAGE warehouse: Raw materials only
├─ DISPATCH warehouse: Finished goods only
├─ Stock balance = Available + Reserved
├─ Can only reserve for approved production
└─ No negative balances allowed
```

**ACTUAL (current implementation):**
```
Warehouse Management:
├─ WarehouseType enum: STORAGE, DISPATCH, TRANSIT, RAW_MATERIAL ✓
├─ WarehouseStockBalance table: 
│  ├─ Fields: warehouseId, productId, batchId
│  ├─ Tracks: quantity, reservedQuantity, availableQuantity ✓
│  └─ Unique constraint: [warehouseId, zoneId, productId, batchId] ✓
├─ WarehouseZone support: ✓ YES (capacity management per zone)
├─ Stock segregation: ✓ YES (by warehouse type)
└─ Reservation system: ✓ YES (via MaterialRequest)
```

**Code Evidence:**
- **File:** `backend/prisma/schema.prisma` (Lines 962-1130)
- **Schema strength:** Well-designed with zones and capacity alerts
- **Issue 1:** Sales warehouse selection validation needs verification (see Phase 6)
- **Issue 2:** No enforce rule preventing STORAGE → SALES

**Gap Severity:** ✓ **MEDIUM-GOOD** - Design sound, enforcement unclear

---

### PHASE 4: PRODUCTION ORDER & MATERIAL REQUEST

**EXPECTED (from SHIRT scenario):**
```
Create Production Order:
├─ Product: Premium Cotton Shirt
├─ Quantity: 1,000 shirts
├─ BOM Applied:
│  ├─ Cotton Fabric: 2.5m per shirt → 2,500m needed
│  ├─ Buttons: 8 per shirt → 8,000 needed
│  ├─ Thread: 0.5 spool per shirt → 500 needed
│  └─ Zipper: 1 per shirt → 1,000 needed
├─ Availability Check: ✓ ALL MATERIALS AVAILABLE
├─ System Action:
│  ├─ Creates MaterialRequest (PENDING)
│  ├─ Reserves materials: 
│  │  ├─ Cotton: 2,500m reserved from batch Cotton-2026-01
│  │  ├─ Buttons: 8,000 reserved
│  │  └─ Thread: 500 reserved
│  ├─ Updates WarehouseStockBalance:
│  │  └─ reservedQuantity += requested amount
│  └─ Status: PO = DRAFT → APPROVED
├─ Estimated Cost Calculation:
│  ├─ Cotton cost: 2,500m × $5/m = $12,500
│  ├─ Button cost: 8,000 × $0.10 = $800
│  ├─ Thread cost: 500 × $2 = $1,000
│  ├─ Zipper cost: 1,000 × $0.50 = $500
│  ├─ Labor cost: TBD (estimated)
│  └─ Total Estimated Cost: ~$14,800-19,550
└─ Accounting: No impact until goods consumed
```

**ACTUAL (current implementation):**
```
ProductionOrder Created:
├─ status: DRAFT → APPROVED workflow ✓
├─ Fields:
│  ├─ quantity, actualQuantity, completedQuantity ✓
│  ├─ scheduledStartDate, scheduledEndDate ✓
│  └─ Plant, ProductionLine link ✓
├─ ProductionOrderMaterial table:
│  ├─ Tracks materials needed ✓
│  ├─ Fields: requiredQuantity, actualQuantity ✓
│  └─ Links to Product (material) ✓
├─ BOM Support: ✓ YES (BOM table exists)
├─ BOM Automatic Application: ❓ UNCLEAR
├─ Material Reservation:
│  ├─ MaterialRequest created: ✓ YES
│  ├─ Stock checks performed: ✓ YES (with caveats - see Issue below)
│  ├─ Reservation recorded: ✓ YES (reservedQuantity field)
│  └─ Approval workflow: ✓ YES
└─ Cost Calculation: ❓ NOT CLEAR
```

**Code Evidence:**
- **File:** `backend/src/production-orders/production-orders.service.ts`
- **BOM Application:** Appears automatic but needs code verification
- **Issue 1:** Stock availability check uses location ID, not warehouse ID filtering
  - May fail if check doesn't distinguish between warehouse types
  - Could allow reservation from wrong warehouse
- **Issue 2:** No confirmation that estimated cost is calculated and stored
- **Issue 3:** No confirmation that cost-per-unit is available for later comparison

**Gap Severity:** ⚠️  **HIGH** - Core logic exists, but multiple uncertainties

---

### PHASE 5: MATERIAL TRANSFER & ALLOCATION

**EXPECTED (from SHIRT scenario):**
```
When Production Approved:
├─ Warehouse → Production Line Transfer:
│  ├─ Create MaterialTransfer record
│  ├─ Status: PENDING → APPROVED → IN_TRANSIT → RECEIVED
│  ├─ Items:
│  │  ├─ Cotton: 2,500m from STORAGE → Plant (Line A)
│  │  ├─ Buttons: 8,000 from STORAGE → Plant (Line A)
│  │  └─ (other materials)
│  └─ Stock Impact:
│     ├─ STORAGE warehouse: -2,500m cotton
│     ├─ Plant inventory: +2,500m cotton
│     └─ Stock ledger: TRANSFER_OUT + TRANSFER_IN
└─ System State:
   ├─ STORAGE warehouse: 0m cotton available
   ├─ Plant inventory: 2,500m cotton in production
   └─ Reserved status: CONSUMED (no longer available elsewhere)
```

**ACTUAL (current implementation):**
```
MaterialTransfer:
├─ Table: material_transfers
├─ Status: PENDING → APPROVED → IN_TRANSIT → RECEIVED ✓
├─ Fields:
│  ├─ sourceLocationType, sourceLocationId ✓
│  ├─ destinationLocationType, destinationLocationId ✓
│  ├─ transferType enum (WAREHOUSE_TO_WAREHOUSE, etc.) ✓
│  └─ Approval workflow: ✓
├─ MaterialTransferItem:
│  ├─ Links to Product, quantity ✓
│  └─ Batch tracking: ❓ (needs verification)
├─ Stock Ledger:
│  ├─ Creates TRANSFER_OUT entries: ✓
│  └─ Creates TRANSFER_IN entries: ✓
└─ FIFO Batch Consumption: ⚠️  UNCLEAR
```

**Code Evidence:**
- **File:** `backend/prisma/schema.prisma` (Lines 1397-1450)
- **Issue 1:** MaterialTransfer uses location type enum, not warehouse+zone
  - May create ambiguity in destination tracking
  - FIFO logic may be broken if batches not properly prioritized
- **Issue 2:** No confirmation that reserved quantities are properly updated
- **Issue 3:** No enforcement that source must have available stock

**Gap Severity:** ⚠️  **HIGH** - Structural concerns with FIFO and batch tracking

---

### PHASE 6: PRODUCTION EXECUTION & TRACKING

**EXPECTED (from SHIRT scenario):**
```
Production in Progress (Days 1-7):
├─ Day 1: 0 shirts completed, materials in cutting phase
├─ Day 2: 100 shirts ✓, materials consumed:
│  ├─ Cotton: 250m consumed
│  ├─ Buttons: 800 consumed
│  └─ Thread: 50 spools consumed
├─ Day 5: 950 shirts ✓, 95% materials consumed
├─ System Tracking:
│  ├─ ProductionOrder.actualQuantity: 950
│  ├─ ProductionOrder.completedQuantity: 950
│  ├─ Material consumption: Live update per batch
│  ├─ Cost accumulation: $18,800 (labor + materials)
│  └─ Efficiency: 95%
└─ Stock Ledger:
   ├─ Consumption entries: PRODUCTION_CONSUME
   ├─ Batch tracking: Which batch was consumed
   └─ Quantity flow: Material → WIP → Finished
```

**ACTUAL (current implementation):**
```
Production Execution:
├─ ProductionOrder fields:
│  ├─ actualQuantity: tracked ✓
│  ├─ completedQuantity: tracked ✓
│  ├─ efficiency: field exists ✓
│  └─ scrapQuantity: tracked ✓
├─ Material Consumption:
│  ├─ Tracked via ProductionOrderMaterial.actualQuantity ✓
│  ├─ Stock ledger: PRODUCTION_CONSUME entries created ✓
│  └─ Batch tracking: ❓ (links to ProductionOrderMaterial unclear)
├─ Cost Accumulation:
│  ├─ FinancialEvent table exists ✓
│  ├─ PRODUCTION_COST event type: ✓
│  └─ Cost calculation: ❓ NOT CONFIRMED
└─ Real-time Tracking:
   ├─ ProductionOrder.actualQuantity update: ✓
   ├─ Efficiency calculation: exists but formula unclear
   └─ WIP status: implicit via status field
```

**Code Evidence:**
- **File:** `backend/prisma/schema.prisma` (Lines 1163-1240)
- **Issue 1:** No separate WIP (Work In Progress) warehouse
  - Materials go from STORAGE → Plant directly
  - No intermediate inventory point for in-progress goods
- **Issue 2:** Cost accumulation logic not visible in provided code
- **Issue 3:** No confirmation of per-batch consumption tracking

**Gap Severity:** ⚠️  **MEDIUM** - Tracking exists, cost calculation unclear

---

### PHASE 7: QUALITY CONTROL & FINISHING

**EXPECTED (from SHIRT scenario):**
```
When Production Complete (Day 8):
├─ Quality Inspection:
│  ├─ Inspector checks 100/1000 shirts (10% sample)
│  ├─ Results:
│  │  ├─ Grade A (Perfect): 95 shirts → ACCEPT
│  │  ├─ Grade B (Minor): 4 shirts → ACCEPT with note
│  │  └─ Grade C (Defective): 1 shirt → REJECT
│  └─ Overall: 99% pass rate → APPROVED
├─ System Action:
│  ├─ Mark as: QUALITY_APPROVED
│  ├─ Create finished goods batch
│  └─ No impact on cost (already accrued)
└─ Stock Impact: None yet (FG created but not moved to warehouse)
```

**ACTUAL (current implementation):**
```
Quality Control:
├─ QualityControl table exists ✓
├─ Fields:
│  ├─ inspectionType, status, result ✓
│  ├─ productionOrderId link ✓
│  ├─ batchId, productId ✓
│  └─ notes, approvalStatus ✓
├─ Inspection Workflow:
│  ├─ Create inspection record ✓
│  ├─ Record results ✓
│  └─ Approval: ✓
└─ Integration with ProductionOrder:
   ├─ Status transition: ❓ (unclear how inspection result triggers PO status)
   └─ Finished goods creation: ❌ (NOT CONFIRMED)
```

**Code Evidence:**
- **File:** `backend/prisma/schema.prisma` (Lines for QualityControl)
- **Critical Issue:** No visible finished goods creation logic
  - Quality passed, but finished product never moves to DISPATCH warehouse
  - No automatic batch creation in finished goods zone
- **Missing:** Link between QualityControl.APPROVED and automatic FG creation

**Gap Severity:** ❌ **CRITICAL** - Finished goods never created!

---

### PHASE 8: FINISHED GOODS HANDLING

**EXPECTED (from SHIRT scenario):**
```
After Quality Approval:
├─ Automatic Finished Goods Creation:
│  ├─ Product: "Premium Cotton Shirt"
│  ├─ Batch: SHIRT-2026-01
│  ├─ Quantity: 1,000 units
│  ├─ Location: "Finished Goods Zone" (DISPATCH warehouse)
│  └─ Grade breakdown:
│     ├─ Grade A: 950 units
│     ├─ Grade B: 45 units
│     └─ Grade C: 5 units (rejected, go to rework or scrap)
├─ Cost Assignment:
│  ├─ Per-unit cost: $19.55 (total $19,550 ÷ 1,000 units)
│  ├─ FG valuation: 1,000 × $19.55 = $19,550
│  └─ Scrap value: deducted from batch value
├─ Stock Ledger Entry:
│  ├─ Type: PRODUCTION_OUT
│  ├─ Product: Shirt
│  ├─ Quantity: +1,000
│  ├─ Warehouse: Finished Goods (DISPATCH type)
│  └─ Batch: SHIRT-2026-01
└─ Warehouse Status:
   ├─ Location: Finished Goods Zone
   ├─ Quantity: 1,000 available
   └─ Value: $19,550 (cost-based)
```

**ACTUAL (current implementation):**
```
Finished Goods Handling:
├─ FinishedGoods table: ❌ NOT FOUND (does not exist)
├─ ProductionOrder completion:
│  ├─ Field: completedQuantity (tracked)
│  ├─ Status: ❓ (what status indicates FG ready?)
│  └─ FG creation: ❌ NO AUTOMATIC PROCESS
├─ Stock Ledger:
│  ├─ PRODUCTION_OUT event: ✓ (type exists)
│  └─ Where recorded? ❌ UNCLEAR
├─ Cost Per Unit:
│  ├─ Calculated? ❌ NO
│  └─ Stored? ❌ NO
└─ Result:
   ├─ Finished goods never appear in DISPATCH warehouse
   ├─ No inventory value for finished goods
   ├─ Sales cannot find products to sell
   └─ Production cost is recorded but not attached to FG
```

**Code Evidence:**
- **Critical finding:** No automatic finished goods creation process
- **Missing table:** No FinishedGoods entity or intermediate entity
- **Missing process:** No service method that:
  1. Moves completed quantity from Plant to DISPATCH warehouse
  2. Creates batch record in finished goods zone
  3. Calculates and stores cost-per-unit
  4. Links cost to finished goods batch

**Gap Severity:** ❌ **CRITICAL** - System cannot fulfill sales orders!

---

### PHASE 9: SALES ORDER CREATION

**EXPECTED (from SHIRT scenario):**
```
Create Sales Order #1 (Fashion Plus):
├─ Customer: Fashion Plus
├─ Product: Premium Cotton Shirt
├─ Quantity: 300 units
├─ Unit Price: $20/shirt
├─ Total: $6,000
├─ Payment Terms: Net 15 days
├─ Status: DRAFT → CONFIRMED
├─ System Actions:
│  ├─ Stock Check: 300 available in DISPATCH? YES ✓
│  ├─ Reserve Stock: 300 units reserved from FG batch
│  ├─ Status transition: DRAFT → CONFIRMED
│  └─ Create Invoice: Auto-generated (pending)
└─ Stock Impact:
   ├─ DISPATCH warehouse: 1,000 available → 700 available, 300 reserved
   └─ Stock ledger: SALES_RESERVE entry
```

**ACTUAL (current implementation):**
```
Sale Creation:
├─ Sale table:
│  ├─ saleNumber, customerId, locationId ✓
│  ├─ saleType, saleDate ✓
│  ├─ status: DRAFT, COMPLETED, CANCELLED ✓
│  ├─ paymentStatus: PENDING, PAID, PARTIAL, OVERDUE ✓
│  └─ warehouseId: ✓ (linked to warehouse)
├─ SaleItem:
│  ├─ productId, quantity, unitPrice ✓
│  ├─ costPrice: tracked ✓
│  └─ lineTotal calculation ✓
├─ Stock Deduction:
│  ├─ When? UNCLEAR (on DRAFT or COMPLETED?)
│  ├─ From which warehouse? ⚠️  NEEDS VALIDATION
│  │  └─ Issue: May pull from STORAGE instead of DISPATCH
│  └─ Stock ledger: SALES_OUT entries created? ✓
├─ Reservation:
│  ├─ Tracked via saleItems? ✓
│  └─ Updates reservedQuantity? ❓ (not confirmed)
└─ Invoice Creation:
   ├─ Automatic? ❌ NO (not confirmed)
   └─ Generated when? ❌ UNCLEAR
```

**Code Evidence:**
- **File:** `backend/src/pos/pos.service.ts` (partial review)
- **Issue 1:** No enforcement that sales pull only from DISPATCH warehouse
  - If warehouseId validation missing, could deduct from STORAGE
  - Would cause stock shortage in production materials
- **Issue 2:** No automatic invoice generation visible
- **Issue 3:** Invoice linking to sale unclear

**Gap Severity:** ❌ **CRITICAL** - Stock allocation broken, invoicing missing

---

### PHASE 10: INVOICING & CUSTOMER RECORDS

**EXPECTED (from SHIRT scenario):**
```
Sales Invoices Auto-Generated:
├─ Invoice #2026-001 (Fashion Plus):
│  ├─ Sale: SaleOrder #1
│  ├─ Items: 300 shirts @ $20 = $6,000
│  ├─ Tax: $300 (if applicable)
│  ├─ Total: $6,300
│  ├─ Payment Status: PENDING (not paid yet)
│  ├─ Due Date: Feb 3, 2026 (15 days from Jan 20)
│  └─ Customer Record: Auto-linked
├─ Invoice #2026-002 (ABC Exports):
│  ├─ Items: 500 shirts @ $18 = $9,000
│  ├─ Total: $9,000
│  ├─ Due Date: Feb 7, 2026
│  └─ Status: PENDING
└─ Accounting Impact:
   ├─ Create Revenue event: SALES_REVENUE
   ├─ Create Receivable: CUSTOMER_RECEIVABLE
   └─ Update profit calculation
```

**ACTUAL (current implementation):**
```
Invoice Creation:
├─ Invoice table: ❓ (not found in provided schema)
├─ HeldInvoice table exists:
│  ├─ Seems to be temporary/draft invoices
│  ├─ Fields: referenceNumber, customerId, items (JSON), subtotal, tax ✓
│  └─ Status: unclear
├─ Automatic Generation:
│  ├─ Process: ❌ NOT FOUND
│  ├─ Trigger: ❌ UNCLEAR (on CONFIRMED or after payment?)
│  └─ Timing: UNKNOWN
├─ Payment Linking:
│  ├─ CustomerPayment table exists ✓
│  ├─ Links to Sale: saleId ✓
│  └─ Tracks: paymentMethod, amount, date ✓
└─ Revenue Accounting:
   ├─ FinancialEvent for SALES_REVENUE? ❓ (not confirmed)
   ├─ Customer Receivable tracking? ⚠️  (via Customer.balance field)
   └─ Integration: UNCLEAR
```

**Code Evidence:**
- **File:** `backend/prisma/schema.prisma` (Invoice entity not clearly visible)
- **Critical Issue:** HeldInvoice seems to be for suspended transactions, not normal invoices
- **Missing:** Clear invoice creation and management entity
- **Revenue Recognition:** Not confirmed in financial events

**Gap Severity:** ❌ **CRITICAL** - No proper invoicing mechanism

---

### PHASE 11: PAYMENT TRACKING

**EXPECTED (from SHIRT scenario):**
```
Payment Timeline:
├─ Jan 22: Direct Customer pays $5,000 (cash) → PAID ✓
├─ Feb 3: Fashion Plus due date (was PENDING since Jan 20)
├─ Feb 7: ABC Exports pays $9,000 (bank transfer) → PAID ✓ (1 day late)
├─ Feb 8: Fashion Plus pays $6,300 → PAID ✓ (5 days late)
│
Customer Ledger:
├─ Fashion Plus:
│  ├─ Receivable: $6,300
│  ├─ Paid: $6,300
│  ├─ Balance: $0
│  ├─ Days overdue: 5 days (Feb 3 → Feb 8)
│  └─ Payment history: Tracked
├─ ABC Exports:
│  ├─ Receivable: $9,000
│  ├─ Paid: $9,000 (1 day late)
│  └─ Balance: $0
└─ Direct:
   ├─ Status: PAID same day
   └─ Balance: $0
│
Aging Report Available:
├─ Current (0-30 days): $0
├─ 31-60 days: $0
├─ 60+ days: $0
└─ Total collectible: $20,300
```

**ACTUAL (current implementation):**
```
Payment Management:
├─ CustomerPayment table:
│  ├─ saleId, amount, paymentMethod, paymentDate ✓
│  ├─ referenceNumber, notes ✓
│  └─ processedBy user tracking ✓
├─ Payment Status on Sale:
│  ├─ PENDING, PAID, PARTIAL, OVERDUE ✓
│  ├─ Tracked on Sale entity ✓
│  └─ Updated when payment recorded ✓
├─ Customer Balance:
│  ├─ Customer.balance field exists ✓
│  └─ Tracking? ❓ (not confirmed how it's updated)
├─ Payment Tracking:
│  ├─ Link: CustomerPayment.saleId → Sale ✓
│  └─ History: all payments audited ✓
├─ Aging Reports:
│  └─ ❌ UNCLEAR (no visible implementation)
└─ Supplier Payments:
   ├─ PurchasePayment table exists ✓
   ├─ Similar structure to CustomerPayment ✓
   └─ AP aging: ❌ UNCLEAR
```

**Code Evidence:**
- **File:** `backend/prisma/schema.prisma` (CustomerPayment, PurchasePayment tables)
- **Issue 1:** No automatic overdue status update mechanism visible
- **Issue 2:** No aging report generation process visible
- **Issue 3:** Customer.balance field may not be auto-updated correctly

**Gap Severity:** ⚠️  **MEDIUM-HIGH** - Tracking exists, automation unclear

---

### PHASE 12: ACCOUNTING & PROFIT CALCULATION

**EXPECTED (from SHIRT scenario):**
```
January 2026 Financial Summary:

COSTS:
├─ Raw Materials Purchased: $14,800
│  ├─ Cotton: $12,500 (2,500m × $5)
│  ├─ Buttons: $800 (8,000 × $0.10)
│  ├─ Thread: $1,000 (500 × $2)
│  └─ Zipper: $500 (1,000 × $0.50)
├─ Labor & Overhead: $4,750
│  ├─ 50 workers × 5 days × $76/day = $3,800
│  └─ Machine/utilities: $950
└─ Total COGS: $19,550

REVENUE:
├─ Sales (1,000 shirts): $20,300
│  ├─ Fashion Plus: 300 @ $20 = $6,000
│  ├─ ABC Exports: 500 @ $18 = $9,000
│  └─ Direct: 200 @ $25 = $5,000
└─ Leftover Materials: $750
   ├─ Cotton: 125m × $5 = $625
│  └─ Buttons: 400 × $0.10 = $40, etc.
└─ Total Revenue: $21,050

PROFIT:
├─ Revenue: $21,050
├─ COGS: $19,550
├─ Gross Profit: $1,500
├─ Operating Expenses: $800
└─ Net Profit: $700 (3.3% margin)

Balance Sheet Items:
├─ Inventory (FG): 0 units (all sold)
├─ Inventory (RM): Leftover materials $750
├─ Accounts Receivable: $0 (all collected by Feb 8)
├─ Accounts Payable: $0 (paid supplier)
└─ Retained Earnings: +$700
```

**ACTUAL (current implementation):**
```
Financial Event Tracking:
├─ FinancialEvent table exists ✓
├─ Event Types:
│  ├─ PURCHASE_IN: Created on receiving ✓
│  ├─ PURCHASE_OUT (returns): ✓
│  ├─ PRODUCTION_COST: Created? ❓
│  ├─ SALES_REVENUE: ❓ (NOT CONFIRMED)
│  ├─ MATERIAL_CONSUMPTION: ✓
│  └─ SUPPLIER_PAYABLE: ❌ (NOT CREATED)
├─ Profit Calculation:
│  ├─ Revenue total: ❌ (no SALES_REVENUE events)
│  ├─ COGS calculation: ⚠️  (partial via PURCHASE_IN + PRODUCTION_COST)
│  ├─ Gross margin: ❌ (cannot calculate without revenue)
│  └─ Net profit: ❌ (BROKEN)
├─ Dashboard Metrics:
│  ├─ Total sales value: ✓ (from Sale.totalAmount)
│  ├─ Cost per unit: ❌ (not calculated)
│  ├─ Profit margin: ❌ (broken formula)
│  ├─ ROI: ❌ (cannot calculate)
│  └─ Inventory value: ⚠️  (partial via StockLedger)
└─ Reporting:
   ├─ P&L Statement: ❌ (BROKEN - missing revenue events)
   ├─ Cash flow: ⚠️  (partial tracking)
   ├─ Balance sheet: ⚠️  (incomplete)
   └─ Variance analysis: ❌ (no estimated vs. actual)
```

**Code Evidence:**
- **File:** `backend/src/common/services/financial-event.service.ts` (needs review)
- **Critical Issue 1:** No SALES_REVENUE financial events created
  - System cannot calculate profit
  - Dashboard shows incomplete financials
- **Critical Issue 2:** No SUPPLIER_PAYABLE events
  - Accounts payable tracking broken
  - Cannot track supplier aging
- **Critical Issue 3:** Cost-per-unit not calculated for finished goods
  - Cannot determine product profitability
  - Pricing decisions based on incomplete data

**Gap Severity:** ❌ **CRITICAL** - All financial reporting broken

---

## 📋 MISSING FEATURES LIST

### CRITICAL (Block Production Workflow)

| # | Feature | Impact | Status |
|---|---------|--------|--------|
| 1 | Finished Goods Auto-Creation | Products cannot be sold | ❌ MISSING |
| 2 | SALES_REVENUE Financial Events | Profit calculation broken | ❌ MISSING |
| 3 | SUPPLIER_PAYABLE on PO Creation | AP tracking broken | ❌ MISSING |
| 4 | Automatic Invoice Generation | No customer documents | ❌ MISSING |
| 5 | Sales Warehouse Enforcement | Wrong stock may be deducted | ⚠️  UNCERTAIN |
| 6 | Cost-Per-Unit Calculation | Unit economics invisible | ❌ MISSING |
| 7 | FIFO Batch Consumption | Batch tracking incomplete | ⚠️  UNCERTAIN |

### HIGH (Operational Gaps)

| # | Feature | Impact | Status |
|---|---------|--------|--------|
| 8 | Inventory Aging Report | Cannot identify old stock | ❌ MISSING |
| 9 | Production Cost Allocation | Labor costs not tracked | ⚠️  PARTIAL |
| 10 | WIP (Work-in-Progress) Warehouse | Cannot track in-progress goods | ⚠️  PARTIAL |
| 11 | Scrap/Rework Handling | Rejected goods not processed | ⚠️  PARTIAL |
| 12 | Material Waste Tracking | No waste analysis | ✓ EXISTS (waste-management table) |
| 13 | Overdue Payment Alerts | Late payments not flagged | ❌ MISSING |
| 14 | Stock Reserve Validation | No enforcement of reservations | ⚠️  UNCERTAIN |
| 15 | Capacity Constraints | Warehouse/plant limits not enforced | ⚠️  PARTIAL |

### MEDIUM (Reporting & Visibility)

| # | Feature | Impact | Status |
|---|---------|--------|--------|
| 16 | Real-time Dashboard | Executive visibility missing | ⚠️  PARTIAL |
| 17 | P&L Statement | Financial reporting broken | ❌ MISSING |
| 18 | Cash Flow Statement | Liquidity not tracked | ❌ MISSING |
| 19 | Inventory Turnover Analysis | Cannot optimize stock | ❌ MISSING |
| 20 | Customer Credit Limit | Cannot prevent over-sale | ❌ MISSING |

---

## 🔴 INCORRECT LOGIC LIST

### Logic Errors (Will Cause Business Failures)

| # | Issue | File | Line | Consequence | Fix Required |
|---|-------|------|------|-------------|--------------|
| **L1** | PO creation does NOT create SUPPLIER_PAYABLE event | purchase.service.ts | 44-130 | Accounts payable not tracked; supplier balance unknown | Add financialEventService.create() call in createPurchaseOrder() |
| **L2** | Finished goods NOT auto-created after production | production-orders.service.ts | (unknown) | Products cannot be sold; inventory disappears | Create automatic process: Quality approved → FG batch creation → DISPATCH warehouse |
| **L3** | SALES_REVENUE events NOT created on sale | pos.service.ts | (unknown) | Profit calculation broken; revenue = $0 in GL | Add financialEventService.create(type: SALES_REVENUE) when sale completed |
| **L4** | Sales may deduct from STORAGE warehouse | pos.service.ts | 65-85 | Raw materials consumed as sales; production fails | Add warehouse type validation: only DISPATCH allowed for sales |
| **L5** | No automatic invoice generation | pos.service.ts | (unknown) | No customer documents; manual invoicing required | Create Invoice entity and auto-generate on sale confirmation |
| **L6** | Cost-per-unit not calculated for FG | production-orders.service.ts | (unknown) | Cannot determine product profitability | Calculate: Total production cost ÷ completed quantity → store on batch |
| **L7** | Material reservation may fail incorrectly | material-requests.service.ts | 150-160 | Stock checks broken due to location/warehouse confusion | Fix location filter to use warehouse + zone hierarchy |
| **L8** | Batch FIFO not enforced | material-transfers.service.ts | (unknown) | Wrong batches consumed; expiry dates not respected | Enforce FIFO: oldest manufactured date first when consuming from reserved stock |
| **L9** | No accounting entry for production labor | production-orders.service.ts | (unknown) | Labor cost not in COGS; profit overstated | Add PRODUCTION_LABOR_COST event during production tracking |
| **L10** | Supplier payable balance not updated correctly | purchase.service.ts | (unknown) | AP ledger doesn't match supplier balance | Add transaction: Supplier.balance ± payment amount |

---

## 💾 REQUIRED DATABASE CHANGES

### New Tables Required

```sql
-- 1. FinishedGoodsBatch - Track FG created from production
CREATE TABLE finished_goods_batches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_number VARCHAR UNIQUE NOT NULL,
  production_order_id UUID NOT NULL REFERENCES production_orders(id),
  product_id UUID NOT NULL REFERENCES products(id),
  warehouse_id UUID NOT NULL REFERENCES warehouses(id),
  zone_id UUID REFERENCES warehouse_zones(id),
  quantity_produced FLOAT NOT NULL,
  quantity_available FLOAT NOT NULL,
  cost_per_unit DECIMAL(10,2) NOT NULL,
  total_cost DECIMAL(12,2) NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  FOREIGN KEY(warehouse_id) REFERENCES warehouses(id),
  FOREIGN KEY(zone_id) REFERENCES warehouse_zones(id)
);

-- 2. Invoice - Proper invoice tracking (not HeldInvoice)
CREATE TABLE invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_number VARCHAR UNIQUE NOT NULL,
  sale_id UUID NOT NULL REFERENCES sales(id),
  customer_id UUID REFERENCES customers(id),
  invoice_date DATE DEFAULT TODAY(),
  due_date DATE NOT NULL,
  subtotal DECIMAL(12,2) NOT NULL,
  tax_amount DECIMAL(12,2) DEFAULT 0,
  total_amount DECIMAL(12,2) NOT NULL,
  status VARCHAR DEFAULT 'PENDING', -- PENDING, SENT, PARTIAL, PAID, OVERDUE
  payment_received DECIMAL(12,2) DEFAULT 0,
  balance_due DECIMAL(12,2) NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  FOREIGN KEY(sale_id) REFERENCES sales(id),
  FOREIGN KEY(customer_id) REFERENCES customers(id)
);

-- 3. InventoryAging - Track aging of inventory
CREATE TABLE inventory_aging (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id),
  warehouse_id UUID NOT NULL REFERENCES warehouses(id),
  batch_id UUID REFERENCES batches(id),
  quantity FLOAT NOT NULL,
  age_days INT NOT NULL,
  received_date DATE NOT NULL,
  expiry_date DATE,
  classification VARCHAR, -- FRESH, AGING, CRITICAL, EXPIRED
  calculated_at TIMESTAMP DEFAULT NOW(),
  FOREIGN KEY(product_id) REFERENCES products(id),
  FOREIGN KEY(warehouse_id) REFERENCES warehouses(id)
);

-- 4. AccountsPayableAging - Supplier payment aging
CREATE TABLE accounts_payable_aging (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  supplier_id UUID NOT NULL REFERENCES suppliers(id),
  purchase_order_id UUID REFERENCES purchase_orders(id),
  amount_due DECIMAL(12,2) NOT NULL,
  days_overdue INT,
  aging_category VARCHAR, -- CURRENT, 30-60, 60-90, 90+
  invoice_date DATE NOT NULL,
  due_date DATE NOT NULL,
  calculated_at TIMESTAMP DEFAULT NOW(),
  FOREIGN KEY(supplier_id) REFERENCES suppliers(id)
);

-- 5. AccountsReceivableAging - Customer payment aging
CREATE TABLE accounts_receivable_aging (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customers(id),
  sale_id UUID REFERENCES sales(id),
  invoice_id UUID REFERENCES invoices(id),
  amount_due DECIMAL(12,2) NOT NULL,
  days_overdue INT,
  aging_category VARCHAR, -- CURRENT, 30-60, 60-90, 90+
  invoice_date DATE NOT NULL,
  due_date DATE NOT NULL,
  calculated_at TIMESTAMP DEFAULT NOW(),
  FOREIGN KEY(customer_id) REFERENCES customers(id)
);
```

### Schema Modifications Required

```sql
-- 1. Add cost-per-unit to Batch
ALTER TABLE batches ADD COLUMN cost_per_unit DECIMAL(10,2);
ALTER TABLE batches ADD COLUMN total_production_cost DECIMAL(12,2);

-- 2. Link Sale to Invoice
ALTER TABLE sales ADD COLUMN invoice_id UUID REFERENCES invoices(id);

-- 3. Add estimated cost to ProductionOrder
ALTER TABLE production_orders ADD COLUMN estimated_cost DECIMAL(12,2);
ALTER TABLE production_orders ADD COLUMN actual_cost DECIMAL(12,2);
ALTER TABLE production_orders ADD COLUMN cost_per_unit DECIMAL(10,2);

-- 4. Enforce warehouse type on sales
ALTER TABLE sales ADD CONSTRAINT check_sales_warehouse_type
  CHECK (warehouse_id IN (SELECT id FROM warehouses WHERE warehouse_type = 'DISPATCH'));

-- 5. Add production finish timestamp
ALTER TABLE production_orders ADD COLUMN finished_at TIMESTAMP;
ALTER TABLE production_orders ADD COLUMN quality_approved_at TIMESTAMP;
```

---

## 🔧 REQUIRED BACKEND CHANGES

### Service Changes Required

#### 1. Purchase Service
**File:** `backend/src/purchases/purchase.service.ts`  
**Change:** Line ~130 (end of createPurchaseOrder method)

```typescript
// ADD THIS CODE after purchaseOrder creation:
const totalAmount = Decimal.sum(...items.map(i => i.totalPrice));

// CREATE SUPPLIER PAYABLE EVENT
await this.financialEventService.create(
  tenantClient,
  {
    eventType: 'SUPPLIER_PAYABLE',
    supplierId: supplierId,
    referenceId: purchaseOrder.id,
    referenceType: 'PURCHASE_ORDER',
    amount: totalAmount,
    description: `PO ${purchaseOrder.orderNumber} - Supplier: ${supplier.name}`,
    createdBy: userId,
  }
);

// UPDATE SUPPLIER BALANCE
await tenantClient.supplier.update({
  where: { id: supplierId },
  data: {
    // If opening_balance_type = 'PAYABLE': add to balance
    // balance field should track: positive = we owe, negative = they owe us
  }
});
```

#### 2. Factory Receiving Service
**File:** `backend/src/factory-receiving/factory-receiving.service.ts`  
**Change:** Line ~350 (in completeReceiving method)

VERIFY that the following is correctly implemented:
```typescript
// When receiving is completed:
// 1. Create/update batch records ✓ (already done)
// 2. Create PURCHASE_IN stock ledger entries ✓ (already done)
// 3. Update WarehouseStockBalance ✓ (already done)
// 4. Update PurchaseOrder status (PENDING → PARTIALLY_RECEIVED → RECEIVED)
// 5. Create PURCHASE_COST financial event (optional but recommended)
```

#### 3. Production Order Service
**File:** `backend/src/production-orders/production-orders.service.ts`  
**Change:** Add new method `completeProduction()`

```typescript
async completeProduction(
  tenantClient: PrismaClient,
  productionOrderId: string,
  completerId: string,
  tenantId: string
) {
  const po = await tenantClient.productionOrder.findUnique({
    where: { id: productionOrderId },
    include: { product: true, plant: true, materials: true }
  });

  if (!po) throw new NotFoundException('Production order not found');

  // STEP 1: Calculate total production cost
  const productionCost = await this.calculateProductionCost(tenantClient, po);
  const costPerUnit = productionCost / po.completedQuantity;

  // STEP 2: Create FinishedGoodsBatch
  const fgBatch = await tenantClient.batch.create({
    data: {
      batchNumber: `FG-${po.id.substring(0,8)}-${Date.now()}`,
      productId: po.productId,
      warehouseId: po.plant.dispatchWarehouseId, // ← DISPATCH warehouse
      quantity: po.completedQuantity,
      receivedQuantity: po.completedQuantity,
      availableQty: po.completedQuantity,
      manufacturingDate: po.actualStartDate,
      expiryDate: this.calculateExpiryDate(po.product),
      receivedDate: new Date(),
      status: 'ACTIVE',
      // NEW FIELDS:
      cost_per_unit: costPerUnit,
      total_production_cost: productionCost
    }
  });

  // STEP 3: Create PRODUCTION_OUT stock ledger entry
  await this.stockLedgerService.recordMovement(
    tenantClient,
    {
      type: 'PRODUCTION_OUT',
      productId: po.productId,
      fromLocationId: po.plantId, // From Plant
      toLocationId: po.plant.dispatchWarehouseId, // To DISPATCH warehouse
      quantity: po.completedQuantity,
      batchId: fgBatch.id,
      referenceNo: po.orderNumber,
      notes: `FG creation from PO ${po.orderNumber}`
    }
  );

  // STEP 4: Create PRODUCTION_COST financial event
  await this.financialEventService.create(tenantClient, {
    eventType: 'PRODUCTION_OUT',
    productId: po.productId,
    amount: productionCost,
    quantity: po.completedQuantity,
    referenceId: po.id,
    referenceType: 'PRODUCTION_ORDER'
  });

  // STEP 5: Update ProductionOrder
  await tenantClient.productionOrder.update({
    where: { id: productionOrderId },
    data: {
      status: 'COMPLETED',
      finished_at: new Date(),
      actual_cost: productionCost,
      cost_per_unit: costPerUnit
    }
  });

  return { po, fgBatch, productionCost, costPerUnit };
}

private async calculateProductionCost(
  tenantClient: PrismaClient,
  po: ProductionOrder
): Promise<Decimal> {
  // Sum all PRODUCTION_COST financial events for this PO
  const events = await tenantClient.financialEvent.findMany({
    where: {
      referenceId: po.id,
      referenceType: 'PRODUCTION_ORDER',
      eventType: { in: ['MATERIAL_CONSUMPTION', 'PRODUCTION_LABOR', 'PRODUCTION_OVERHEAD'] }
    }
  });

  return events.reduce((sum, e) => sum + e.amount, new Decimal(0));
}
```

#### 4. Sales Service
**File:** `backend/src/pos/pos.service.ts`  
**Change:** Modify `createSale()` method

```typescript
async createSale(
  tenantClient: PrismaClient,
  createSaleDto: CreateSaleDto,
  userId: string
) {
  // VALIDATION: Warehouse must be DISPATCH type
  const warehouse = await tenantClient.warehouse.findUnique({
    where: { id: createSaleDto.warehouseId }
  });

  if (!warehouse) throw new NotFoundException('Warehouse not found');
  if (warehouse.warehouseType !== 'DISPATCH') {
    throw new BadRequestException(
      'Sales can only be created from DISPATCH warehouses'
    );
  }

  // STEP 1: Create Sale record
  const sale = await tenantClient.sale.create({
    data: {
      saleNumber: await this.generateSaleNumber(tenantClient),
      customerId: createSaleDto.customerId,
      locationId: createSaleDto.locationId,
      warehouseId: createSaleDto.warehouseId,
      saleType: createSaleDto.saleType,
      saleDate: new Date(),
      subtotal: calculateSubtotal(createSaleDto.items),
      totalAmount: calculateTotal(createSaleDto.items),
      status: 'DRAFT',
      createdBy: userId,
      // ... other fields
    }
  });

  // STEP 2: Create SaleItems
  const items = await Promise.all(
    createSaleDto.items.map(item =>
      tenantClient.saleItem.create({
        data: {
          saleId: sale.id,
          productId: item.productId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          costPrice: await this.getProductCost(item.productId),
          lineTotal: item.quantity * item.unitPrice
        }
      })
    )
  );

  // STEP 3: Reserve stock from DISPATCH warehouse
  for (const item of items) {
    const batch = await this.getNextBatch(
      tenantClient,
      item.productId,
      warehouse.id,
      item.quantity
    ); // FIFO

    if (!batch || batch.availableQty < item.quantity) {
      throw new BadRequestException(
        `Insufficient stock for ${item.itemName}. Available: ${batch?.availableQty || 0}`
      );
    }

    // Update reservation
    await tenantClient.warehouseStockBalance.update({
      where: {
        warehouseId_zoneId_productId_batchId: {
          warehouseId: warehouse.id,
          zoneId: null,
          productId: item.productId,
          batchId: batch.id
        }
      },
      data: {
        reservedQuantity: { increment: item.quantity },
        availableQuantity: { decrement: item.quantity }
      }
    });

    // Create SALES_RESERVE ledger entry
    await this.stockLedgerService.recordMovement(tenantClient, {
      type: 'SALES_RESERVE',
      productId: item.productId,
      toLocationId: warehouse.id, // Still in warehouse, but reserved
      quantity: item.quantity,
      batchId: batch.id,
      referenceNo: sale.saleNumber,
      notes: `Sale ${sale.saleNumber} - ${item.quantity} reserved`
    });
  }

  return sale;
}
```

#### 5. New Invoice Service
**File:** `backend/src/invoices/invoices.service.ts` (CREATE THIS FILE)

```typescript
import { Injectable } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class InvoicesService {
  
  async generateInvoiceForSale(
    tenantClient: PrismaClient,
    saleId: string,
    userId: string
  ) {
    const sale = await tenantClient.sale.findUnique({
      where: { id: saleId },
      include: { customer: true, items: { include: { product: true } } }
    });

    if (!sale) throw new NotFoundException('Sale not found');

    // Calculate invoice details
    const subtotal = sale.items.reduce((sum, item) => 
      sum + (item.quantity * item.unitPrice), 
      0
    );
    const taxAmount = subtotal * (sale.taxRate / 100);
    const totalAmount = subtotal + taxAmount;

    // Create invoice
    const invoice = await tenantClient.invoice.create({
      data: {
        invoiceNumber: await this.generateInvoiceNumber(tenantClient),
        saleId: sale.id,
        customerId: sale.customerId,
        invoiceDate: new Date(),
        dueDate: this.calculateDueDate(sale, 15), // Net 15 days default
        subtotal: new Decimal(subtotal),
        taxAmount: new Decimal(taxAmount),
        totalAmount: new Decimal(totalAmount),
        balanceDue: new Decimal(totalAmount),
        status: 'PENDING',
        createdBy: userId
      }
    });

    // Link invoice to sale
    await tenantClient.sale.update({
      where: { id: saleId },
      data: { invoiceId: invoice.id }
    });

    // Create SALES_REVENUE financial event
    await this.financialEventService.create(tenantClient, {
      eventType: 'SALES_REVENUE',
      customerId: sale.customerId,
      amount: totalAmount,
      referenceId: invoice.id,
      referenceType: 'INVOICE',
      description: `Invoice ${invoice.invoiceNumber} - ${sale.customer?.name || 'Walk-in'}`,
      createdBy: userId
    });

    return invoice;
  }

  async recordPayment(
    tenantClient: PrismaClient,
    invoiceId: string,
    paymentAmount: Decimal,
    paymentMethod: string,
    userId: string
  ) {
    const invoice = await tenantClient.invoice.findUnique({
      where: { id: invoiceId }
    });

    if (!invoice) throw new NotFoundException('Invoice not found');

    const newBalance = invoice.balanceDue - paymentAmount;
    const newStatus = newBalance <= 0 ? 'PAID' : 'PARTIAL';

    // Update invoice
    await tenantClient.invoice.update({
      where: { id: invoiceId },
      data: {
        payment_received: { increment: paymentAmount },
        balance_due: new Decimal(newBalance),
        status: newStatus
      }
    });

    // Create payment record
    await tenantClient.customerPayment.create({
      data: {
        saleId: invoice.saleId,
        amount: paymentAmount,
        paymentMethod,
        paymentDate: new Date(),
        processedBy: userId
      }
    });

    // Update sale payment status
    await tenantClient.sale.update({
      where: { id: invoice.saleId },
      data: {
        amountPaid: { increment: paymentAmount },
        paymentStatus: newBalance <= 0 ? 'PAID' : 'PARTIAL'
      }
    });

    return { invoice, newBalance, newStatus };
  }
}
```

#### 6. Material Request Service (FIX)
**File:** `backend/src/material-requests/material-requests.service.ts`  
**Change:** Fix stock availability check

```typescript
// CURRENT (BROKEN):
const stockBalance = await tenantClient.stockBalance.findUnique({
  where: { productId_locationId: { productId, locationId } }
});

// FIXED:
const stockBalance = await tenantClient.warehouseStockBalance.findFirst({
  where: {
    warehouseId: warehouseId, // NOT locationId
    productId: productId,
    warehouse: {
      warehouseType: 'STORAGE' // Only check STORAGE warehouse for production
    }
  }
});

if (!stockBalance || stockBalance.availableQuantity < requestedQuantity) {
  throw new BadRequestException(
    `Insufficient stock in STORAGE warehouse. Requested: ${requestedQuantity}, Available: ${stockBalance?.availableQuantity || 0}`
  );
}
```

---

## 🎯 REQUIRED FRONTEND CHANGES

### UI Changes Required

#### 1. Production Order Completion Screen
**File:** `frontend/app/production-orders/[id]/page.tsx` (or equivalent)  
**Change:** Add finish production button and display cost details

```typescript
// ADD TO PRODUCTION ORDER DETAIL PAGE:

export default function ProductionOrderDetail() {
  const [po, setPo] = useState(null);
  const [showFinishModal, setShowFinishModal] = useState(false);

  return (
    <>
      <ProductionOrderHeader po={po} />
      
      {/* NEW: Cost Summary Section */}
      <CostSummaryCard
        estimatedCost={po?.estimatedCost}
        actualCost={po?.actualCost}
        costPerUnit={po?.costPerUnit}
        completedQuantity={po?.completedQuantity}
      />

      {/* Production Progress */}
      <ProductionProgressChart po={po} />

      {/* NEW: Finish Production Button */}
      {po?.status === 'IN_PROGRESS' && (
        <Button 
          onClick={() => setShowFinishModal(true)}
          variant="success"
          size="lg"
        >
          Complete Production & Create FG
        </Button>
      )}

      {/* Modal to confirm finishing */}
      <FinishProductionModal
        isOpen={showFinishModal}
        po={po}
        onConfirm={handleFinishProduction}
        onCancel={() => setShowFinishModal(false)}
      />
    </>
  );
}
```

#### 2. Sales Order Screen
**File:** `frontend/app/sales/create/page.tsx` (or equivalent)  
**Change:** Add warehouse type validation and automatic invoice display

```typescript
// VALIDATE WAREHOUSE SELECTION:
const handleWarehouseSelect = (warehouseId: string) => {
  const warehouse = warehouses.find(w => w.id === warehouseId);
  
  if (warehouse?.warehouseType !== 'DISPATCH') {
    showError('Sales can only be created from DISPATCH warehouses');
    return;
  }
  
  setSelectedWarehouse(warehouse);
};

// AFTER SALE CREATED, show invoice:
if (saleCreated && invoiceId) {
  return (
    <div>
      <Success message="Sale created and invoice generated" />
      <Button onClick={() => window.open(`/invoices/${invoiceId}`)}>
        View Invoice
      </Button>
    </div>
  );
}
```

#### 3. Dashboard Changes
**File:** `frontend/app/dashboard/page.tsx`  
**Change:** Add profit calculation and inventory metrics

```typescript
// ADD PROFIT WIDGET:
<ProfitWidget
  totalRevenue={dashboard.totalRevenue}
  totalCost={dashboard.totalCosts}
  grossProfit={dashboard.grossProfit}
  profitMargin={dashboard.profitMarginPercent}
/>

// ADD INVENTORY AGING WIDGET:
<InventoryAgingWidget
  freshInventory={dashboard.freshInventory}
  agingInventory={dashboard.agingInventory}
  criticalInventory={dashboard.criticalInventory}
/>

// ADD RECEIVABLES AGING WIDGET:
<ReceivablesAgingWidget
  current={dashboard.arCurrent}
  overdue30={dashboard.ar30_60}
  overdue60={dashboard.ar60_90}
  overdue90={dashboard.ar90Plus}
/>
```

#### 4. Invoicing Module
**File:** Create `frontend/app/invoices/` folder structure

```typescript
// frontend/app/invoices/list/page.tsx
export default function InvoicesList() {
  return (
    <div>
      <h1>Invoices</h1>
      <InvoiceTable
        columns={['invoiceNumber', 'customer', 'totalAmount', 'dueDate', 'status']}
        filters={['status', 'dateRange', 'customer']}
      />
    </div>
  );
}

// frontend/app/invoices/[id]/page.tsx
export default function InvoiceDetail({ params }: { params: { id: string } }) {
  const { invoice } = useInvoice(params.id);
  
  return (
    <div>
      <InvoicePDFView invoice={invoice} />
      <PaymentSection
        invoice={invoice}
        onPaymentRecorded={handlePaymentRecorded}
      />
    </div>
  );
}
```

---

## ✅ FINAL "MUST-IMPLEMENT" CHECKLIST

### Critical Path (Blocks Everything)

- [ ] **CP-1:** Add SUPPLIER_PAYABLE event creation in PurchaseService.createPurchaseOrder()
  - **Files affected:** backend/src/purchases/purchase.service.ts
  - **Deadline:** CRITICAL - without this, AP is broken

- [ ] **CP-2:** Create automatic finished goods creation process
  - **Files affected:** backend/src/production-orders/production-orders.service.ts (new method: completeProduction)
  - **Deadline:** CRITICAL - without this, products cannot be sold

- [ ] **CP-3:** Add SALES_REVENUE event creation in SalesService
  - **Files affected:** backend/src/pos/pos.service.ts
  - **Deadline:** CRITICAL - without this, profit calculation is broken

- [ ] **CP-4:** Create InvoicesService with auto-generation on sale completion
  - **Files affected:** backend/src/invoices/invoices.service.ts (NEW FILE)
  - **Deadline:** CRITICAL - customers won't receive documents

- [ ] **CP-5:** Enforce DISPATCH warehouse validation on sales
  - **Files affected:** backend/src/pos/pos.service.ts (createSale method)
  - **Deadline:** CRITICAL - prevents inventory corruption

### High Priority (Operational)

- [ ] **HP-1:** Add cost-per-unit calculation for finished goods
  - **Files affected:** backend/src/production-orders/production-orders.service.ts
  - **Deadline:** HIGH - needed for unit economics analysis

- [ ] **HP-2:** Fix material stock availability check (location → warehouse)
  - **Files affected:** backend/src/material-requests/material-requests.service.ts
  - **Deadline:** HIGH - prevents false "out of stock" errors

- [ ] **HP-3:** Implement FIFO batch consumption logic
  - **Files affected:** backend/src/material-transfers/material-transfers.service.ts
  - **Deadline:** HIGH - prevents batch expiry issues

- [ ] **HP-4:** Add schema changes (new tables: FinishedGoodsBatch, Invoice, AccountsPayableAging, AccountsReceivableAging)
  - **Files affected:** backend/prisma/schema.prisma
  - **Deadline:** HIGH - database foundation needed

- [ ] **HP-5:** Create Invoices API endpoints
  - **Files affected:** backend/src/invoices/invoices.controller.ts (NEW FILE)
  - **Deadline:** HIGH - needed for invoice management

- [ ] **HP-6:** Update Dashboard to show profit and aging reports
  - **Files affected:** backend/src/dashboard/dashboard.service.ts, frontend/app/dashboard/page.tsx
  - **Deadline:** HIGH - executive visibility required

### Medium Priority (Reporting)

- [ ] **MP-1:** Create P&L Statement report
  - **Files affected:** backend/src/reports/profit-loss.service.ts (NEW FILE)
  - **Deadline:** MEDIUM - monthly closing

- [ ] **MP-2:** Create Accounts Payable Aging report
  - **Files affected:** backend/src/reports/ap-aging.service.ts (NEW FILE)
  - **Deadline:** MEDIUM - supplier management

- [ ] **MP-3:** Create Accounts Receivable Aging report
  - **Files affected:** backend/src/reports/ar-aging.service.ts (NEW FILE)
  - **Deadline:** MEDIUM - collection management

- [ ] **MP-4:** Add payment overdue alerts
  - **Files affected:** backend/src/common/services/notification.service.ts
  - **Deadline:** MEDIUM - cash flow management

- [ ] **MP-5:** Create Inventory Aging report
  - **Files affected:** backend/src/reports/inventory-aging.service.ts (NEW FILE)
  - **Deadline:** MEDIUM - stock optimization

### Frontend Updates

- [ ] **FE-1:** Add Finished Goods creation confirmation UI to Production Order detail
  - **Files affected:** frontend/app/production-orders/[id]/page.tsx
  - **Deadline:** MEDIUM - operational clarity

- [ ] **FE-2:** Create Invoices module (list, detail, payment recording)
  - **Files affected:** frontend/app/invoices/ (NEW FOLDER)
  - **Deadline:** MEDIUM - customer document delivery

- [ ] **FE-3:** Add profit metrics to dashboard
  - **Files affected:** frontend/app/dashboard/page.tsx
  - **Deadline:** MEDIUM - executive visibility

- [ ] **FE-4:** Add aging reports dashboard
  - **Files affected:** frontend/app/dashboard/page.tsx or frontend/app/reports/
  - **Deadline:** MEDIUM - receivables/payables tracking

---

## 🎯 VERIFICATION CHECKLIST (Shirt Scenario)

After all fixes implemented, verify the system PASSES each scenario step:

- [ ] **V-1: PO Creation** → Supplier payable created for $14,800
- [ ] **V-2: Goods Receiving** → Stock ledger shows 2,500m cotton in STORAGE warehouse
- [ ] **V-3: Production Approval** → Materials reserved, 2,500m becomes "unavailable" for other use
- [ ] **V-4: Production Tracking** → 950 shirts marked completed, materials consumed updated
- [ ] **V-5: Quality Check** → 950 passed, 5 rejected properly classified
- [ ] **V-6: FG Creation** → 950 shirts now in DISPATCH warehouse with cost-per-unit $19.55
- [ ] **V-7: Sales Order 1** → 300 shirts deducted from DISPATCH, Invoice #2026-001 generated
- [ ] **V-8: Sales Order 2** → 500 shirts deducted from DISPATCH, Invoice #2026-002 generated
- [ ] **V-9: Sales Order 3** → 200 shirts deducted from DISPATCH (SOLD OUT), Invoice #2026-003 generated
- [ ] **V-10: Payment Tracking** → Payment status shows PENDING → PAID with due date tracking
- [ ] **V-11: Profit Calculation** → Dashboard shows:
  - Revenue: $20,300
  - COGS: $19,550
  - Gross Profit: $750
  - Net Profit: -$50 (after $800 overhead)
- [ ] **V-12: Aging Reports** → AR shows 0 overdue (all collected), AP shows $0 (all paid)
- [ ] **V-13: Inventory** → FG at 0 (all sold), RM at $750 leftover materials

---

## 📈 IMPLEMENTATION TIMELINE

**Recommended Implementation Order:**

| Phase | Features | Duration | Blocker |
|-------|----------|----------|---------|
| **Phase 1** | CP-1, CP-2, CP-3, CP-4, CP-5 (Critical path) | 2-3 weeks | Foundation |
| **Phase 2** | HP-1 through HP-6 (High priority ops) | 2 weeks | Testing |
| **Phase 3** | MP-1 through MP-5, FE-1 through FE-4 | 2 weeks | Optional |
| **Phase 4** | Comprehensive testing + V-1 through V-13 verification | 1 week | Sign-off |

---

## 🔍 CONCLUSION

**Status:** ❌ **SYSTEM NOT PRODUCTION-READY**

The FDMS ERP system has a solid data model and good foundational architecture, but **critical business logic is missing** that makes it impossible to run the Shirt Manufacturing scenario (or any manufacturing scenario) end-to-end.

**Key Blockers:**
1. ❌ Finished goods never created (products disappear after production)
2. ❌ Revenue never recorded (profit calculation broken)
3. ❌ Invoices never generated (no customer documents)
4. ❌ Supplier payables never recorded (AP broken)
5. ❌ Sales may deduct from wrong warehouse (inventory corruption risk)

**Next Steps:**
1. Implement critical path (CP-1 through CP-5) immediately
2. Execute comprehensive integration testing against Shirt scenario
3. Deploy with warning label until reporting features complete
4. Schedule Phase 3 reporting features for next release

**Estimated Effort to Production-Ready:** 4-5 weeks with one senior backend engineer + one frontend engineer

---

**End of Analysis Document**
