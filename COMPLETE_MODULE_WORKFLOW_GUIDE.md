# 📚 Complete Module Workflow Guide - FDMS System

**Document:** Complete Integration & Module Flow  
**Version:** 1.0  
**Date:** January 30, 2026  
**Purpose:** Shows how every module works and flows together

---

## 🎯 System Architecture Overview

```
┌────────────────────────────────────────────────────────────────────────┐
│                     FACTORY & DISTRIBUTION SYSTEM                      │
├────────────────────────────────────────────────────────────────────────┤
│                                                                        │
│  ┌──────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │ PURCHASE │→ │  WAREHOUSE   │→ │ PRODUCTION   │→ │    SALES     │  │
│  │  MODULE  │  │   MODULE     │  │   MODULE     │  │   MODULE     │  │
│  └──────────┘  └──────────────┘  └──────────────┘  └──────────────┘  │
│                                                                        │
│  ├─────────────────────────────────────────────────────────────────┤  │
│  │ FINANCE MODULE (tracks all transactions across all modules)    │  │
│  ├─────────────────────────────────────────────────────────────────┤  │
│  │ QUALITY & COMPLIANCE (validates each step)                     │  │
│  └────────────────────────────────────────────────────────────────┘  │
│                                                                        │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 📖 Module Directory

1. [Module 1: Purchase Management](#module-1-purchase-management)
2. [Module 2: Warehouse & Inventory](#module-2-warehouse--inventory)
3. [Module 3: Material Requests](#module-3-material-requests)
4. [Module 4: Production](#module-4-production)
5. [Module 5: Sales Management](#module-5-sales-management)
6. [Module 6: Finance & Costing](#module-6-finance--costing)
7. [Module 7: Quality Control](#module-7-quality-control)
8. [Module 8: Compliance & Audit](#module-8-compliance--audit)
9. [Cross-Module Integration](#cross-module-integration)

---

## MODULE 1: PURCHASE MANAGEMENT

### 📌 Purpose
Manage supplier purchases, track orders, and bring materials into the system.

### 🔄 Workflow

```
START
  ↓
[1] MANAGER Creates Purchase Order
  ├─ Selects Supplier (e.g., "Raw Materials Co")
  ├─ Adds Items (Product, Quantity, Unit Price)
  ├─ Selects Warehouse Location
  ├─ Sets Delivery Date
  └─ Status: PENDING
  ↓
[2] ADMIN Approves PO
  └─ Status: APPROVED
  ↓
[3] Supplier Ships Materials
  ↓
[4] WAREHOUSE_STAFF Receives Goods
  ├─ Creates Material Receiving Record
  ├─ Enters Received Quantities
  ├─ Adds Batch Numbers & Dates
  ├─ Performs Quality Check
  └─ Status: PENDING_APPROVAL
  ↓
[5] ADMIN/MANAGER Approves Receiving
  ├─ Validates quantities
  ├─ Triggers Stock Update (WAREHOUSE MODULE)
  ├─ Creates Stock Transactions
  └─ Status: COMPLETED
  ↓
[6] ACCOUNTANT Receives Invoice
  ├─ Validates against PO & GRN (Three-way Match)
  ├─ Records Payable
  └─ Links to FINANCE MODULE
  ↓
END: Materials now available in warehouse for Production/Sales
```

### 📊 Key Entities

```
Purchase Order
├─ ID: PO-2024-001
├─ Supplier: ABC Materials Ltd
├─ Status: PENDING → APPROVED → RECEIVED → COMPLETED
├─ Items: [Product, Qty, Price, Total]
├─ Warehouse: Main Storage
├─ Total Amount: $10,000
└─ Payment Status: Not Due → Due → Paid

Material Receiving
├─ ID: REC-2024-001
├─ PO Reference: PO-2024-001
├─ Status: PENDING → COMPLETED
├─ Received Items: [Product, Batch, Qty, MfgDate, ExpiryDate]
├─ GRN (Goods Receipt Note): GRN-2024-001
└─ Quality Inspection: PASS/FAIL
```

### 🎯 Output to Other Modules

```
Purchase Module → Warehouse Module
├─ Triggers: Stock Receipt Transaction
├─ Updates: WarehouseStockBalance (+quantity)
├─ Creates: Stock Ledger Entry
└─ Generates: GRN (Goods Receipt Note)

Purchase Module → Finance Module
├─ Records: Purchase Invoice
├─ Creates: Payable (Supplier Ledger)
├─ Amount: Total PO value
└─ Due Date: Based on payment terms
```

---

## MODULE 2: WAREHOUSE & INVENTORY

### 📌 Purpose
Real-time inventory management, stock tracking, warehouse organization, and stock movements.

### 🔄 Workflow

```
START: Stock Management
  ↓
[1] Stock Receipt (From Purchase Module)
  ├─ Source: Purchase Order Approved
  ├─ Action: Create RECEIPT Transaction
  ├─ Update: WarehouseStockBalance
  │   └─ quantity += received_qty
  │   └─ available_quantity += received_qty
  └─ Result: Stock Available
  ↓
[2] WAREHOUSE_STAFF Views Stock Overview
  ├─ Total Quantity: 1000 units
  ├─ Available: 950 units
  ├─ Reserved: 50 units (pending orders)
  ├─ Stock Value: $5,000
  └─ By Warehouse/Batch/Product
  ↓
[3] Material Requests for Production (From Material Request Module)
  ├─ Request: 500 units of Raw Material A
  ├─ Status: PENDING APPROVAL
  ├─ Reserved Stock: YES (50 units blocked)
  └─ Available Reduces: 950 - 50 = 900
  ↓
[4] Material Request Approved (From Material Request Module)
  ├─ Action: Create ISSUE Transaction
  ├─ Update: WarehouseStockBalance
  │   └─ quantity -= approved_qty
  │   └─ available_quantity -= approved_qty
  └─ Result: Stock Consumed
  ↓
[5] Stock Transfer (Between Warehouses)
  ├─ From: Main Storage Warehouse
  ├─ To: Production Warehouse
  ├─ Quantity: 100 units
  ├─ Action: Create TRANSFER Transaction
  ├─ Source Update: quantity -= 100
  └─ Destination Update: quantity += 100
  ↓
[6] Sales Orders (From Sales Module)
  ├─ Request: 50 units of Finished Product
  ├─ Check: Available Stock ≥ 50?
  ├─ If YES → Create ISSUE Transaction
  ├─ If NO → Error: Insufficient Stock
  └─ Update: Stock -= 50 units
  ↓
[7] Stocktake/Inventory Check
  ├─ Physical Count
  ├─ Compare with System
  ├─ If Variance: Create ADJUSTMENT Transaction
  └─ Reconcile: Corrections Made
  ↓
[8] Stock Ledger Review
  ├─ View all transactions: RECEIPT, ISSUE, TRANSFER, ADJUSTMENT
  ├─ Audit Trail: Every movement logged
  ├─ Batch Tracking: By batch, expiry date
  └─ ABC Analysis: Stock classification
  ↓
END: Real-time inventory visibility maintained
```

### 📊 Key Entities

```
Warehouse
├─ ID: WH-001
├─ Name: Main Storage
├─ Address: Factory Location
├─ Capacity: 10,000 units
└─ Zones: [Raw Materials, Finished Goods, QC]

WarehouseStockBalance
├─ Warehouse: WH-001
├─ Product: Raw Material A
├─ Quantity: 1000 (current stock)
├─ Reserved: 50 (blocked for orders)
├─ Available: 950 (available for use)
└─ Last Updated: Today 10:30 AM

StockTransaction
├─ Type: RECEIPT / ISSUE / TRANSFER / ADJUSTMENT
├─ Product: Raw Material A
├─ Quantity: +1000 (or -50, or 0 for transfer)
├─ FromWarehouse: WH-001 (if transfer)
├─ ToWarehouse: WH-002 (if transfer)
├─ Reference: PO-2024-001 (what triggered it)
├─ Timestamp: Auto-recorded
└─ Audit: Immutable record

StockLedger (Summary)
├─ Product: Raw Material A
├─ Opening: 500 units
├─ Receipts: +1000
├─ Issues: -300
├─ Transfers: 0
├─ Adjustments: -5
├─ Closing: 1195 units
└─ Period: January 2026
```

### 🎯 Output to Other Modules

```
Warehouse Module → Production Module
├─ Provides: Available raw materials list
├─ Validates: Sufficient stock for production
├─ On Production Start: Reserves stock
└─ On Production Complete: Issues stock

Warehouse Module → Sales Module
├─ Provides: Available finished goods
├─ Validates: Stock before creating sale
├─ On Sale: Issues stock
└─ On Return: Receives stock back

Warehouse Module → Finance Module
├─ Stock Value: Total inventory value
├─ FIFO/LIFO: Costing calculation
├─ Adjustments: Any write-offs
└─ Reconciliation: Stock vs. ledger
```

---

## MODULE 3: MATERIAL REQUESTS

### 📌 Purpose
Request raw materials from warehouse for production orders. Manages material flow from storage to production with approval workflow.

### 🔄 Workflow

```
START: Production Needs Materials
  ↓
[1] MANAGER Creates Material Request
  ├─ Links to: Production Order
  ├─ Source Warehouse: Storage Warehouse (filtered)
  ├─ Selects Items:
  │   ├─ System shows ONLY products from selected warehouse
  │   ├─ Display: "Product Name (Code) - 500 available"
  │   └─ Add Quantity: 300 units (must be ≤ available)
  ├─ Status: PENDING
  └─ PreValidation: Qty ≤ Available (warning if not)
  ↓
[2] Stock Reservation (Warehouse Module)
  ├─ Action: Reserved += requested_qty
  ├─ Available -= requested_qty
  ├─ Example: 
  │   ├─ Before: Qty=500, Available=500, Reserved=0
  │   └─ After: Qty=500, Available=200, Reserved=300
  └─ Result: Stock blocked for this request
  ↓
[3] ADMIN Reviews Material Request
  ├─ Checks: Quantity, Source Warehouse, Production Order Link
  ├─ Validates: Is stock still available?
  │   ├─ If YES → Proceed to Approval
  │   └─ If NO → Error: "Insufficient stock" (show deficit)
  └─ Status: PENDING_APPROVAL
  ↓
[4] ADMIN Approves Material Request
  ├─ Triggers Multiple Actions:
  │
  │   ACTION A: Stock Reduction (Warehouse Module)
  │   ├─ Create ISSUE Transaction
  │   ├─ Update WarehouseStockBalance:
  │   │   ├─ quantity -= 300
  │   │   ├─ available_quantity -= 300
  │   │   └─ reserved_quantity -= 300
  │   ├─ Example After:
  │   │   ├─ Qty=200, Available=200, Reserved=0
  │   │   └─ Transaction: REC-2024-001 → PROD-2024-001
  │   └─ Result: Materials "moved" from warehouse to production
  │
  │   ACTION B: Production Order Link (Production Module)
  │   ├─ If MaterialRequest.productionOrderId exists
  │   ├─ Link Materials to Production Order
  │   ├─ Production can now START using these materials
  │   └─ Status: Materials Ready for Production
  │
  │   ACTION C: Audit Logging (Compliance Module)
  │   ├─ Log: Who approved, when, what quantity
  │   ├─ Reference: Material Request ID
  │   └─ Trail: Complete audit record
  │
  └─ Status: APPROVED
  ↓
[5] PRODUCTION_MANAGER Receives Materials
  ├─ Materials now available for production
  ├─ Production Order can START
  ├─ Raw materials ready on production line
  └─ Status in PO: READY_TO_START → IN_PRODUCTION
  ↓
[6] Production Completes (Production Module)
  ├─ Consume: Raw Materials (already issued)
  ├─ Produce: Finished Goods
  ├─ Add Waste: If any scrap
  └─ Status: COMPLETED
  ↓
END: Materials consumed, Production completed
```

### 📊 Key Entities

```
MaterialRequest
├─ ID: MR-2024-001
├─ ProductionOrder: PROD-2024-001 (link)
├─ SourceWarehouse: Main Storage (filtered to show only storage WH)
├─ Status: PENDING → PENDING_APPROVAL → APPROVED → REJECTED
├─ Items:
│   ├─ Product: Raw Material A (from selected warehouse only)
│   ├─ Quantity: 300 units (must be ≤ available)
│   ├─ Available: 500 units (displayed in UI)
│   └─ Uom: KG
├─ ReservedStock: 300 units (from PENDING state)
├─ ApprovedDate: 2026-01-30
└─ ApprovedBy: ADMIN-001
```

### 🎯 Key Features

```
1. WAREHOUSE FILTERING
   ├─ Only show products from SELECTED warehouse
   ├─ NOT all products in system
   ├─ UI Display: "Product (Code) - 500 available"
   └─ Auto-update when warehouse selection changes

2. QUANTITY VALIDATION
   ├─ Pre-Submit Check: requested_qty ≤ available_qty
   ├─ If NO: Show warning, prevent submit
   ├─ If YES: Submit allowed
   └─ Approval also validates again

3. STOCK REDUCTION ON APPROVAL
   ├─ BEFORE any Production Order link
   ├─ Immediate: warehouse stock reduced
   ├─ Exact quantity: approved_qty decremented
   ├─ Create ISSUE Transaction
   └─ If insufficient stock: Error with details

4. PRODUCTION ORDER AUTO-LINK
   ├─ IF MaterialRequest.productionOrderId exists
   ├─ THEN automatically link approved materials
   ├─ Maintain: Exact quantities approved
   └─ Result: PO knows which materials are allocated
```

### 🎯 Output to Other Modules

```
Material Request Module → Warehouse Module
├─ Triggers: Stock Reservation (PENDING)
├─ Triggers: Stock Issue (APPROVED)
├─ Updates: Available & Reserved quantities
└─ Creates: ISSUE & TRANSFER transactions

Material Request Module → Production Module
├─ Links: Materials to Production Order
├─ Enables: Production can START
├─ Provides: Which materials are allocated
└─ On PO Complete: Materials marked as consumed
```

---

## MODULE 4: PRODUCTION

### 📌 Purpose
Manufacturing execution - create production orders, track production, manage raw material consumption, and create finished goods.

### 🔄 Workflow

```
START: Need to Produce Finished Goods
  ↓
[1] MANAGER Creates Production Order
  ├─ Finished Product: Select product to produce (e.g., "Finished Product X")
  ├─ Planned Quantity: 100 units
  ├─ Plant: Select production plant
  ├─ Production Line: (optional) select line
  ├─ Start Date: Today
  ├─ End Date: Tomorrow
  ├─ Priority: HIGH/MEDIUM/LOW
  ├─ BOM (Bill of Materials): Link raw materials needed
  │   ├─ Raw Material A: 10 units per finished product (1000 total for 100)
  │   └─ Raw Material B: 5 units per product (500 total for 100)
  ├─ Status: PLANNED
  └─ Warehouse Allocation: Auto-determine which warehouse
  ↓
[2] Request Materials (Material Request Module - Optional)
  ├─ MANAGER creates Material Request
  ├─ Request raw materials from warehouse
  ├─ Amount: As per BOM (1000 units RM-A, 500 units RM-B)
  ├─ Source: Storage Warehouse
  └─ Link to: This Production Order
  ↓
[3] ADMIN Approves Material Request
  ├─ Action A: Stock Reduced in Warehouse (Warehouse Module)
  │   ├─ Raw Material A: -1000 units
  │   └─ Raw Material B: -500 units
  ├─ Action B: Materials Linked to Production Order
  │   └─ Production Order now has materials allocated
  └─ Status: READY_TO_START
  ↓
[4] PRODUCTION_MANAGER Starts Production
  ├─ Opens Production Order
  ├─ Reviews Materials: All raw materials allocated ✓
  ├─ Clicks: "Start Production"
  ├─ Records: Actual Start Date/Time
  ├─ Status: IN_PRODUCTION
  └─ Production Line Begins
  ↓
[5] Production In Progress
  ├─ Workers produce goods
  ├─ Quality checks at intervals
  ├─ Scrap/waste recorded if any
  ├─ Production continues for planned duration
  └─ System tracks time/resources
  ↓
[6] PRODUCTION_MANAGER Completes Production
  ├─ Enters Completion Details:
  │   ├─ Actual Quantity Produced: 95 units (slightly less due to waste)
  │   ├─ Waste Quantity: 5 units (scrap/defective)
  │   └─ Completion Notes: "Batch completed successfully"
  ├─ Clicks: "Complete Order"
  └─ Status: COMPLETED
  ↓
[7] System Auto-Updates (Multiple Modules Triggered)
  │
  │   UPDATE A: Finished Goods Stock (Warehouse Module)
  │   ├─ Create RECEIPT Transaction
  │   ├─ Update WarehouseStockBalance:
  │   │   ├─ Warehouse: Production Warehouse
  │   │   ├─ Product: Finished Product X
  │   │   ├─ quantity += 95
  │   │   └─ available_quantity += 95
  │   └─ Result: Finished goods now available for sale
  │
  │   UPDATE B: Waste Management (Quality Module)
  │   ├─ Create Waste Record:
  │   │   ├─ Product: Finished Product X
  │   │   ├─ Quantity: 5 units
  │   │   ├─ Type: DEFECTIVE / SCRAP
  │   │   ├─ Reason: Quality check failure / scrap
  │   │   └─ Value: Cost of waste (5 × unit_cost)
  │   └─ Stock Update: Waste removed from production
  │
  │   UPDATE C: Costing & Finance (Finance Module)
  │   ├─ Calculate Production Cost:
  │   │   ├─ Raw Materials: (1000 RM-A + 500 RM-B) cost
  │   │   ├─ Labor: Fixed cost per unit
  │   │   ├─ Overhead: Allocated overhead
  │   │   ├─ Waste: Cost of 5 units waste
  │   │   └─ Total Cost: Sum of all costs
  │   ├─ Calculate Unit Cost:
  │   │   ├─ Unit Cost = Total Cost / 95 units
  │   │   └─ Cost per unit: e.g., $50
  │   └─ Update: Finished Goods Inventory Valuation
  │
  │   UPDATE D: Production Completion Log (Audit Module)
  │   ├─ Record: 95 units produced, 5 units waste
  │   ├─ Timestamp: Auto-recorded
  │   ├─ Approver: Auto-captured
  │   └─ Audit Trail: Complete record
  │
  └─ Status: COMPLETED_AND_RECORDED
  ↓
[8] WAREHOUSE_STAFF or QUALITY_INSPECTOR Receives Finished Goods
  ├─ Inspects quality
  ├─ Counts units (95)
  ├─ Assigns to storage location
  ├─ Status: IN_STOCK
  └─ Ready for sale
  ↓
END: Finished goods now available for sales
```

### 📊 Key Entities

```
ProductionOrder
├─ ID: PROD-2024-001
├─ FinishedProduct: Finished Product X
├─ PlannedQuantity: 100 units
├─ ActualQuantity: 95 units (after completion)
├─ WasteQuantity: 5 units
├─ Status: PLANNED → IN_PRODUCTION → COMPLETED
├─ Plant: Main Factory
├─ ProductionLine: Line A
├─ MaterialRequest: MR-2024-001 (link to materials)
├─ BOM (Bill of Materials):
│   ├─ Raw Material A: 10 units per finished product
│   └─ Raw Material B: 5 units per product
├─ PlannedStartDate: 2026-01-30
├─ ActualStartDate: 2026-01-30 09:00 AM
├─ PlannedEndDate: 2026-01-31
├─ ActualEndDate: 2026-01-31 04:30 PM
├─ Cost:
│   ├─ RawMaterialCost: $4,500 (RM-A: $1000 + RM-B: $3500)
│   ├─ LaborCost: $1,000
│   ├─ OverheadCost: $500
│   ├─ WasteCost: $250 (5 units × $50)
│   └─ TotalCost: $6,250
├─ UnitCost: $65.79 per unit (6250 / 95)
└─ CreatedBy: Manager-001, ApprovedBy: Admin-001

WasteRecord
├─ ID: WASTE-2024-001
├─ ProductionOrder: PROD-2024-001
├─ Product: Finished Product X
├─ Quantity: 5 units
├─ Type: DEFECTIVE / SCRAP / EXCESS
├─ Reason: Quality check failure
├─ Cost: $250 (5 × $50 per unit)
└─ Timestamp: 2026-01-31 04:30 PM
```

### 🎯 Output to Other Modules

```
Production Module → Warehouse Module
├─ On Start: Reserves raw materials
├─ On Complete: Issues raw materials (if not already done)
├─ On Complete: Receives finished goods (+95 units)
├─ Creates: ISSUE & RECEIPT transactions

Production Module → Finance Module
├─ Records: Production Cost (raw materials + labor + overhead)
├─ Calculates: Unit Cost of finished products
├─ Updates: Finished Goods Valuation
├─ Tracks: Waste Cost
└─ Impacts: Overall profit calculation

Production Module → Quality Module
├─ On Complete: Quality checks performed
├─ Creates: QC Records
├─ If Defective: Waste record created
└─ Results logged: Pass/Fail

Production Module → Audit Module
├─ Logs: Production start, complete, quantities
├─ Records: Who started/completed
├─ Timestamp: All actions timestamped
└─ Trail: Immutable record
```

---

## MODULE 5: SALES MANAGEMENT

### 📌 Purpose
Sell finished products to customers, process payments, handle returns, and manage customer relationships.

### 🔄 Workflow

```
START: Customer Wants to Buy
  ↓
[1] SALES_PERSON at POS Terminal
  ├─ Customer Arrives
  ├─ Selects: Existing Customer or Creates New
  │   └─ New Customer: Name, Phone, Address, Email
  └─ Ready to Create Sale
  ↓
[2] SALES_PERSON Creates Sales Order
  ├─ Select: Warehouse Location (which warehouse has stock?)
  ├─ Check: Available Finished Goods
  │   └─ System shows: "Finished Product X - 45 available"
  ├─ Add Items:
  │   ├─ Product: Finished Product X
  │   ├─ Quantity: 50 units (customer wants)
  │   ├─ Unit Price: $150 (selling price)
  │   ├─ Discount: $0 (or apply if applicable)
  │   └─ Tax Rate: 10%
  ├─ Calculate Totals:
  │   ├─ Subtotal: 50 × $150 = $7,500
  │   ├─ Tax: $7,500 × 10% = $750
  │   └─ Total: $8,250
  ├─ Select Payment Method:
  │   ├─ Cash: Pay now, receive all items
  │   ├─ Credit: Invoice created, payment due later
  │   └─ Partial: Part cash + part credit
  ├─ Status: DRAFT
  └─ Pre-Validation: Stock ≥ 50? (45 < 50 → ERROR: "Insufficient stock")
  ↓
[3] SYSTEM VALIDATES STOCK (Warehouse Module)
  ├─ Check WarehouseStockBalance:
  │   ├─ Warehouse: Production Warehouse
  │   ├─ Product: Finished Product X
  │   ├─ Available: 45 units
  │   └─ Required: 50 units
  ├─ Result: INSUFFICIENT
  ├─ Action: SALE REJECTED
  └─ Message: "Only 45 units available, not 50"
  ↓ (Alternative: If sufficient stock)
  ↓
[4] SALES_PERSON Adjusts Order
  ├─ Qty: Change to 45 units (available quantity)
  ├─ Price: Same ($150/unit)
  ├─ New Total: 45 × $150 = $6,750 + tax
  ├─ Customer Agrees
  └─ Ready to Complete
  ↓
[5] Process Payment (Finance Module)
  ├─ Cash Payment: $6,750 + $675 tax = $7,425
  │   ├─ Received: $7,425 in cash
  │   └─ Change: $0 (exact amount)
  ├─ Transaction: CASH RECEIVED
  ├─ Receipt: Generated & Printed
  └─ Status: PAID
  ↓ (OR Credit: Invoice for later payment)
  ├─ Credit Sale: Customer pays later
  ├─ Invoice: Created with due date
  ├─ Customer Ledger: Amount Due: $7,425
  └─ Status: PENDING_PAYMENT
  ↓
[6] SYSTEM Auto-Updates (Multiple Modules)
  │
  │   UPDATE A: Stock Reduction (Warehouse Module)
  │   ├─ Create ISSUE Transaction:
  │   │   ├─ Type: ISSUE (SALE)
  │   │   ├─ Product: Finished Product X
  │   │   ├─ Quantity: -45 units
  │   │   ├─ Reference: SO-2024-001
  │   │   └─ Timestamp: Auto
  │   ├─ Update WarehouseStockBalance:
  │   │   ├─ quantity: 45 - 45 = 0 units remaining
  │   │   ├─ available_quantity: 0
  │   │   └─ reserved_quantity: 0
  │   └─ Result: Stock now empty
  │
  │   UPDATE B: Revenue Recording (Finance Module)
  │   ├─ Record Sale:
  │   │   ├─ Product: Finished Product X
  │   │   ├─ Quantity: 45 units
  │   │   ├─ Unit Price: $150
  │   │   ├─ Revenue: $6,750
  │   │   ├─ Tax: $675
  │   │   └─ Total: $7,425
  │   ├─ Cost of Goods Sold (COGS):
  │   │   ├─ Unit Cost: $65.79 (from Production Order)
  │   │   ├─ COGS: 45 × $65.79 = $2,960.55
  │   │   └─ Finished Goods Inventory: Reduce value
  │   ├─ Profit on This Sale:
  │   │   ├─ Revenue: $7,425
  │   │   ├─ COGS: $2,960.55
  │   │   └─ Gross Profit: $4,464.45
  │   └─ Status: REVENUE RECORDED
  │
  │   UPDATE C: Customer Ledger (Finance Module)
  │   ├─ If Cash:
  │   │   ├─ Amount Received: $7,425
  │   │   ├─ Outstanding: $0
  │   │   └─ Status: SETTLED
  │   ├─ If Credit:
  │   │   ├─ Amount Due: $7,425
  │   │   ├─ Due Date: 30 days from sale
  │   │   ├─ Outstanding: $7,425
  │   │   └─ Status: PENDING
  │   └─ Update: Customer credit limit (if any)
  │
  │   UPDATE D: Receipt Generation (Audit Module)
  │   ├─ Receipt: SO-2024-001
  │   ├─ Date: 2026-01-30 02:30 PM
  │   ├─ Items: [Finished Product X, 45 units, $150/unit]
  │   ├─ Total: $7,425 (incl. tax)
  │   ├─ Payment: Cash / Credit (ref: INV-2024-001)
  │   ├─ Cashier: User-001
  │   └─ Printed: Yes
  │
  │   UPDATE E: Transaction Log (Compliance Module)
  │   ├─ Sale ID: SO-2024-001
  │   ├─ Type: SALES
  │   ├─ Amount: $7,425
  │   ├─ Date/Time: 2026-01-30 02:30 PM
  │   ├─ User: SALES_PERSON-001
  │   ├─ Status: COMPLETED
  │   └─ Audit: Logged for compliance
  │
  └─ Status: SALE_COMPLETED
  ↓
[7] OPTIONAL: Sales Return
  ├─ Customer Returns: 5 units (defective)
  ├─ SALES_PERSON creates: Sales Return Record
  ├─ Approval: ADMIN approves
  ├─ Actions:
  │   ├─ Reverse ISSUE Transaction (add stock back)
  │   ├─ Reduce Revenue: 5 × $150 = $750
  │   ├─ Adjust COGS: 5 × $65.79 = $328.95
  │   ├─ Process Refund: Cash or Credit note
  │   └─ Update: Customer Ledger
  └─ Result: 5 units back in stock, customer refunded $750
  ↓
END: Sale completed, stock moved, profit recorded
```

### 📊 Key Entities

```
SalesOrder
├─ ID: SO-2024-001
├─ Customer: Test Customer ABC
├─ SaleType: POS (Point of Sale)
├─ Warehouse: Production Warehouse
├─ SaleDate: 2026-01-30
├─ Status: DRAFT → COMPLETED → [RETURNED/PARTIAL]
├─ Items:
│   ├─ Product: Finished Product X
│   ├─ Quantity: 45 units
│   ├─ UnitPrice: $150
│   ├─ Discount: $0 (per item)
│   └─ Total: $6,750
├─ Subtotal: $6,750
├─ TaxRate: 10%
├─ TaxAmount: $675
├─ TotalAmount: $7,425
├─ PaymentMethod: CASH / CREDIT
├─ PaymentStatus: PENDING → PAID / PARTIAL / OUTSTANDING
├─ CreatedBy: SALES_PERSON-001
├─ CreatedAt: 2026-01-30 02:30 PM
└─ ApprovedBy: Auto-approved (DRAFT → COMPLETED)

Receipt
├─ ID: REC-2024-001
├─ SalesOrder: SO-2024-001
├─ ReceiptNumber: REC-2024-001 (printed)
├─ Items: [Product, Qty, Price, Total]
├─ Total: $7,425
├─ PaymentMethod: CASH
├─ AmountReceived: $7,425
├─ Change: $0
├─ Timestamp: 2026-01-30 02:30 PM
└─ Status: PRINTED

SalesReturn
├─ ID: SR-2024-001
├─ SalesOrder: SO-2024-001
├─ ReturnDate: 2026-02-05
├─ Reason: DEFECTIVE
├─ Items:
│   ├─ Product: Finished Product X
│   ├─ Quantity: 5 units
│   ├─ OriginalPrice: $150/unit
│   └─ RefundAmount: $750 (+ tax: $825)
├─ Status: PENDING → APPROVED → PROCESSED
├─ RefundMethod: CASH / CREDIT_NOTE
└─ ApprovedBy: ADMIN-001
```

### 🎯 Output to Other Modules

```
Sales Module → Warehouse Module
├─ On Sale: Create ISSUE transaction
├─ Updates: Stock balance (-45 units)
├─ On Return: Create RECEIPT transaction
├─ Updates: Stock balance (+5 units)
└─ Tracking: All movements logged

Sales Module → Finance Module
├─ Revenue: $7,425 recorded
├─ COGS: $2,960.55 deducted
├─ Gross Profit: $4,464.45 calculated
├─ Tax: $675 separated
├─ Customer Ledger: Updated with payment/credit
└─ Cash: If payment received, updated

Sales Module → Audit Module
├─ Receipt: Generated & logged
├─ Transaction: Sale ID, amount, user, timestamp
├─ Payment: Cash received or credit note issued
└─ Returns: Tracked if applicable
```

---

## MODULE 6: FINANCE & COSTING

### 📌 Purpose
Track all financial transactions, calculate costs, manage cash, generate profit reports, and maintain financial audit trail.

### 🔄 Workflow

```
START: Financial Management
  ↓
[1] PURCHASE TRANSACTIONS (From Purchase Module)
  ├─ Purchase Order Created: $10,000
  ├─ Recording: Payable to Supplier
  │   ├─ Supplier Ledger:
  │   │   ├─ Supplier: ABC Materials Ltd
  │   │   ├─ Amount Due: $10,000
  │   │   ├─ Due Date: 30 days from invoice
  │   │   └─ Outstanding: $10,000
  │   └─ Status: PENDING
  ├─ Invoice Received: Matched with PO & GRN
  ├─ Record: Expense / Inventory Asset (depends on type)
  └─ Status: RECORDED
  ↓
[2] INVENTORY VALUATION (From Warehouse + Production)
  ├─ Raw Materials Received:
  │   ├─ Raw Material A: 1000 units @ $10 = $10,000 value
  │   ├─ Raw Material B: 500 units @ $15 = $7,500 value
  │   └─ Total: $17,500 (inventory asset)
  ├─ Inventory Balance Sheet:
  │   ├─ Current Asset: Raw Materials = $17,500
  │   └─ Valuation Method: FIFO / LIFO / Weighted Avg
  └─ Update: Balance Sheet impact
  ↓
[3] PRODUCTION COSTING (From Production Module)
  ├─ When Production Completes:
  │   ├─ Raw Materials Used:
  │   │   ├─ RM-A: 1000 units @ $10 = $10,000 consumed
  │   │   ├─ RM-B: 500 units @ $15 = $7,500 consumed
  │   └─ Total Raw Material Cost: $17,500
  │   ├─ Labor Cost:
  │   │   ├─ Workers: 2 people × 8 hours × $50/hour = $800
  │   │   └─ Supervision: $200
  │   ├─ Overhead Allocated:
  │   │   ├─ Factory Rent: $500 (allocated per unit produced)
  │   │   └─ Utilities: $300 (allocated)
  │   ├─ Total Cost: $17,500 + $1,000 + $800 = $19,300
  │   └─ Waste Cost (5 units defective): $328.95 (5 × $65.79)
  ├─ Unit Cost Calculation:
  │   ├─ Produced Quantity: 95 units (4 waste)
  │   ├─ Total Cost: $19,300 - $328.95 waste cost = $18,971.05
  │   ├─ Unit Cost: $18,971.05 / 95 = $199.69 per unit
  │   └─ NOTE: Waste reduces finished product quantity, not cost reduction
  ├─ Finished Goods Asset:
  │   ├─ Finished Product X: 95 units @ $199.69 = $18,971.05
  │   └─ Inventory Asset: $18,971.05 (on balance sheet)
  └─ Status: COSTED
  ↓
[4] SALES TRANSACTIONS (From Sales Module)
  ├─ Sales Order: 45 units of Finished Product X
  ├─ Revenue Recognition:
  │   ├─ Selling Price: $150/unit
  │   ├─ Revenue: 45 × $150 = $6,750
  │   ├─ Tax: $675 (10%)
  │   └─ Total Sale: $7,425
  ├─ Cost of Goods Sold (COGS):
  │   ├─ Unit Cost: $199.69 (from production)
  │   ├─ Units Sold: 45
  │   ├─ COGS: 45 × $199.69 = $8,986.05
  │   └─ Finished Goods Inventory: Reduced by $8,986.05
  ├─ Gross Profit:
  │   ├─ Revenue: $6,750
  │   ├─ COGS: $8,986.05
  │   ├─ Gross Profit: $6,750 - $8,986.05 = -$2,236.05 (LOSS!)
  │   └─ Reason: Production cost > selling price
  ├─ Tax:
  │   ├─ Tax Collected: $675
  │   ├─ Tax Payable: Recorded as liability
  │   └─ Tax Account: Updated
  ├─ Cash / Credit:
  │   ├─ If Cash: Bank account +$7,425
  │   ├─ If Credit: Account Receivable +$7,425
  │   └─ Status: Payment tracked
  └─ Status: REVENUE_RECORDED
  ↓
[5] DAILY CASH MANAGEMENT (Cashier Role)
  ├─ Opening Cash Register:
  │   ├─ Initial Cash: $500 (float)
  │   ├─ Status: OPENED
  │   └─ Time: 09:00 AM
  ├─ During Day:
  │   ├─ Cash Receipts: Sales, customer payments
  │   │   ├─ Sale 1: $7,425 (cash)
  │   │   ├─ Sale 2: $5,000 (cash)
  │   ├─ Cash Payments: (if any)
  │   │   └─ Miscellaneous: -$100
  │   └─ Net Cash: $500 + $12,425 - $100 = $12,825
  ├─ Closing Cash Register:
  │   ├─ Actual Cash in Drawer: Count = $12,825
  │   ├─ System Count: $12,825
  │   ├─ Variance: $0 (matched!)
  │   ├─ Status: CLOSED
  │   └─ Time: 06:00 PM
  ├─ Cash Report:
  │   ├─ Opening: $500
  │   ├─ Receipts: $12,425
  │   ├─ Payments: -$100
  │   ├─ Closing: $12,825
  │   └─ Reconciliation: OK
  └─ Status: DAILY_RECONCILED
  ↓
[6] SUPPLIER PAYMENTS (Accounts Payable)
  ├─ Payment Schedule:
  │   ├─ Supplier: ABC Materials Ltd
  │   ├─ Amount Due: $10,000
  │   ├─ Due Date: 2026-02-28 (30 days from invoice)
  │   ├─ Days Outstanding: 29 days
  │   └─ Status: DUE_TOMORROW
  ├─ Payment Processing:
  │   ├─ Create Payment Voucher
  │   ├─ Approve Payment (ADMIN/ACCOUNTANT)
  │   ├─ Process Check/Bank Transfer: $10,000
  │   ├─ Mark: Invoice PAID
  │   └─ Update: Supplier Ledger
  ├─ Impact:
  │   ├─ Bank: -$10,000 (cash outflow)
  │   ├─ Payable: -$10,000 (liability reduced)
  │   ├─ Supplier Ledger: Amount Outstanding = $0
  │   └─ Audit: Payment recorded with check #, date, approver
  └─ Status: PAYMENT_COMPLETED
  ↓
[7] EXPENSE MANAGEMENT
  ├─ Operational Expenses:
  │   ├─ Rent: $1,000/month
  │   ├─ Utilities: $500/month
  │   ├─ Salaries: $5,000/month
  │   ├─ Transportation: $200
  │   └─ Miscellaneous: $100
  ├─ Recording:
  │   ├─ Expense Voucher Created
  │   ├─ Category: Operations, Admin, etc.
  │   ├─ Amount: Each expense recorded
  │   ├─ Approval: ADMIN/ACCOUNTANT approves
  │   └─ Payment: Check/Cash processed
  ├─ Impact on P&L:
  │   ├─ Total Expenses: $6,800 (for month)
  │   └─ Affects: Net profit calculation
  └─ Status: EXPENSES_RECORDED
  ↓
[8] PROFIT & LOSS CALCULATION (Daily/Monthly)
  ├─ Revenue:
  │   ├─ Sales Today: $6,750 (+ tax: $675)
  │   ├─ Revenue Only: $6,750
  │   └─ Total Revenue: $6,750
  ├─ Cost of Goods Sold:
  │   ├─ COGS: $8,986.05 (45 units @ $199.69)
  │   └─ Gross Profit: $6,750 - $8,986.05 = -$2,236.05
  ├─ Operating Expenses:
  │   ├─ Allocated Rent: $30 (daily amount)
  │   ├─ Allocated Utilities: $15 (daily amount)
  │   ├─ Allocated Salaries: $150 (daily amount)
  │   ├─ Transportation: $50
  │   └─ Total Expenses: $245
  ├─ Operating Profit:
  │   ├─ Gross Profit: -$2,236.05
  │   ├─ Operating Expenses: -$245
  │   └─ Operating Profit: -$2,481.05
  ├─ Other Income/Expense:
  │   ├─ Interest Income: $0
  │   ├─ Interest Expense: $0
  │   └─ Other: $0
  ├─ Net Profit:
  │   ├─ Operating Profit: -$2,481.05
  │   ├─ Tax (if profitable): $0
  │   └─ Net Profit: -$2,481.05 (LOSS for today)
  │
  │   ⚠️ NOTE: This shows LOSS because production costs > selling price
  │   ⚠️ ACTION: Review pricing or reduce production costs
  │
  └─ Status: PROFIT_CALCULATED
  ↓
[9] FINANCIAL REPORTS (Dashboard/Export)
  ├─ Profit & Loss Statement:
  │   ├─ Revenue: $6,750
  │   ├─ COGS: -$8,986.05
  │   ├─ Gross Profit: -$2,236.05
  │   ├─ Operating Expenses: -$245
  │   ├─ Net Profit: -$2,481.05
  │   ├─ Profit Margin: -36.73%
  │   └─ Period: Today (2026-01-30)
  ├─ Balance Sheet:
  │   ├─ Assets:
  │   │   ├─ Cash: $12,825
  │   │   ├─ Receivables: $5,000 (if any credit sales)
  │   │   ├─ Inventory: $9,985 (Finished Goods: 50 units @ $199.69)
  │   │   └─ Total Assets: $27,810
  │   ├─ Liabilities:
  │   │   ├─ Payables: $0 (if supplier paid)
  │   │   ├─ Tax Payable: $675
  │   │   └─ Total Liabilities: $675
  │   ├─ Equity:
  │   │   ├─ Capital: $50,000
  │   │   ├─ Retained Earnings: -$2,481 (loss)
  │   │   └─ Total Equity: $47,519
  │   └─ Total Liabilities + Equity: $48,194
  ├─ Cash Flow Statement:
  │   ├─ Opening Cash: $500
  │   ├─ Operating Cash: +$12,425 (sales received)
  │   ├─ Investing: $0
  │   ├─ Financing: $0
  │   └─ Closing Cash: $12,925
  ├─ Supplier Ledger:
  │   ├─ ABC Materials Ltd:
  │   │   ├─ Amount Due: $0
  │   │   ├─ Paid Date: 2026-01-30
  │   │   └─ Status: SETTLED
  │   └─ Other suppliers...
  ├─ Customer Ledger:
  │   ├─ Test Customer ABC:
  │   │   ├─ Amount Due: $0
  │   │   ├─ Amount Paid: $7,425
  │   │   └─ Status: SETTLED
  │   └─ Other customers...
  └─ Status: REPORTS_GENERATED
  ↓
END: Complete financial picture recorded & tracked
```

### 📊 Key Entities

```
FinancialTransaction
├─ ID: TXN-2024-001
├─ Type: SALE / PURCHASE / EXPENSE / ADJUSTMENT
├─ Date: 2026-01-30
├─ Amount: $7,425
├─ Reference: SO-2024-001 (Sales Order)
├─ Account: Revenue / COGS / Expense
├─ Description: "Sale of 45 units Finished Product X"
├─ ApprovedBy: ADMIN-001
├─ Status: PENDING → RECORDED
└─ AuditTrail: User, timestamp, approver

SupplierLedger
├─ Supplier: ABC Materials Ltd
├─ Transactions:
│   ├─ Invoice: PO-2024-001, Amount: $10,000, Date: 2026-01-30
│   ├─ Payment: Check #1001, Amount: $10,000, Date: 2026-01-30
│   └─ Balance: $0 (SETTLED)
├─ TermsOfPayment: Net 30 days
├─ TotalLifetime: $10,000 (cumulative)
└─ Status: ACTIVE / INACTIVE

CustomerLedger
├─ Customer: Test Customer ABC
├─ Transactions:
│   ├─ Sale: SO-2024-001, Amount: $7,425, Date: 2026-01-30
│   ├─ Payment: Cash, Amount: $7,425, Date: 2026-01-30
│   └─ Balance: $0 (SETTLED)
├─ CreditLimit: $10,000 (if on credit terms)
├─ TotalLifetime: $7,425 (cumulative)
└─ Status: ACTIVE / INACTIVE

ProfitAndLoss (Daily)
├─ Period: 2026-01-30
├─ Revenue: $6,750
├─ COGS: $8,986.05
├─ GrossProfit: -$2,236.05
├─ OperatingExpenses: $245
├─ OperatingProfit: -$2,481.05
├─ TaxExpense: $0
├─ NetProfit: -$2,481.05
├─ ProfitMargin: -36.73%
└─ Status: CALCULATED

CashRegister (Daily)
├─ Date: 2026-01-30
├─ Status: OPENED (09:00) → CLOSED (18:00)
├─ OpeningBalance: $500
├─ Receipts: $12,425 (from sales)
├─ Payments: $100 (miscellaneous)
├─ SystemCount: $12,825
├─ PhysicalCount: $12,825
├─ Variance: $0
└─ Reconciliation: OK
```

### 🎯 Output to Other Modules

```
Finance Module → All Other Modules
├─ Provides: Costing information (unit costs)
├─ Calculates: Inventory valuations
├─ Records: All financial impacts
├─ Generates: Reports for decision-making
└─ Tracks: Complete audit trail

Finance Module → Management Dashboard
├─ Displays: Profit today, month, year
├─ Shows: Cash position
├─ Reports: Outstanding payments/receivables
├─ Alerts: Payment due soon, low cash, etc.
└─ Trends: Profitability trends
```

---

## MODULE 7: QUALITY CONTROL

### 📌 Purpose
Ensure product quality at every stage, perform inspections, and manage defects/waste.

### 🔄 Workflow

```
START: Quality Assurance
  ↓
[1] INCOMING QUALITY CHECK (Material Receiving)
  ├─ Supplier: Materials Received
  ├─ QC_INSPECTOR: Inspects Goods
  │   ├─ Checks: Visual inspection, quantity, packaging
  │   ├─ Sampling: Random sampling if bulk
  │   ├─ Tests: (depends on product type)
  │   └─ Records: Findings & results
  ├─ Decision:
  │   ├─ PASS: Materials accepted, stock added
  │   ├─ FAIL: Materials rejected, return initiated
  │   └─ CONDITIONAL: Partial acceptance
  ├─ GRN Status: Updated based on QC result
  └─ Result: Quality Record Created
  ↓
[2] IN-PROCESS QUALITY (During Production)
  ├─ Production: In-progress on factory floor
  ├─ QC_INSPECTOR: Monitors production
  │   ├─ Checks: At intervals during production
  │   ├─ Measures: Against product specifications
  │   ├─ Identifies: Defects or deviations
  │   └─ Records: Defect type, quantity, cause
  ├─ Actions:
  │   ├─ PASS: Continue production
  │   ├─ HALT: Stop production, investigate
  │   └─ ADJUST: Modify process parameters
  └─ Result: Production Quality Log Updated
  ↓
[3] FINISHED GOODS QUALITY (After Production)
  ├─ Production: Completes, 95 units produced
  ├─ QC_INSPECTOR: Final inspection
  │   ├─ Inspect: Sample of finished goods
  │   ├─ Measures: Against product specs
  │   ├─ Tests: Performance/durability tests
  │   └─ Records: Findings
  ├─ Decision:
  │   ├─ ACCEPT: All 95 units added to stock
  │   ├─ PARTIAL: e.g., 90 accepted, 5 rejected
  │   └─ REJECT: All units sent to rework/scrap
  ├─ Actions:
  │   ├─ Accepted Units: Stock receipt created (90 units)
  │   ├─ Defective Units: Waste record created (5 units)
  │   ├─ Cost: Waste cost calculated
  │   └─ Status: Production marked COMPLETED
  └─ Result: Quality Record, Stock Updated
  ↓
[4] DEFECT MANAGEMENT
  ├─ Defect Identified: During any stage
  ├─ Record Defect:
  │   ├─ Type: CRITICAL / MAJOR / MINOR
  │   ├─ Product: Which product
  │   ├─ Quantity: How many units
  │   ├─ Cause: Root cause analysis
  │   ├─ Stage: Incoming / In-process / Post-production
  │   └─ Date/Time: When discovered
  ├─ Severity:
  │   ├─ CRITICAL: Stop all production, escalate
  │   ├─ MAJOR: Quarantine affected batch
  │   └─ MINOR: Monitor, continue with caution
  ├─ Actions:
  │   ├─ Investigation: Root cause analysis
  │   ├─ Corrective: Fix the process issue
  │   ├─ Preventive: Prevent recurrence
  │   └─ Audit: Verify correction effectiveness
  └─ Result: Defect record created, status tracked
  ↓
[5] WASTE & SCRAP MANAGEMENT
  ├─ Defective/Scrap Units: Identified in QC
  ├─ Create Waste Record:
  │   ├─ Product: Finished Product X
  │   ├─ Quantity: 5 units (defective)
  │   ├─ Reason: Quality check failure
  │   ├─ Cost: 5 × $199.69 = $998.45
  │   └─ Disposition: Scrap / Rework / Donate
  ├─ Stock Impact:
  │   ├─ Finished Goods: Don't add waste units to stock
  │   ├─ Inventory: Reduce by waste quantity
  │   ├─ Value: Reduce inventory value by waste cost
  │   └─ Example: 95 produced - 5 waste = 90 net stock added
  ├─ Finance Impact:
  │   ├─ Cost: Waste cost ($998.45) expensed/capitalized
  │   ├─ Inventory: Reduced by waste value
  │   ├─ Profit: Reduced by waste cost
  │   └─ Unit Cost: 90 units get higher per-unit cost
  └─ Result: Waste inventory tracked separately
  ↓
[6] RETURNS & COMPLAINTS
  ├─ Customer: Returns product (defective)
  ├─ QC_INSPECTOR: Inspects returned item
  │   ├─ Checks: Confirms defect
  │   ├─ Investigates: When/where defect occurred
  │   ├─ Records: Findings & photos (if available)
  │   └─ Decision: Warranty claim / Goodwill / Manufacturing defect
  ├─ Actions:
  │   ├─ Accept Return: Refund customer, scrap product
  │   ├─ Reject Return: Return to customer with explanation
  │   └─ Rework: Fix and resell if possible
  ├─ Finance Impact:
  │   ├─ Refund: Process refund to customer
  │   ├─ Cost: Loss on defective product
  │   └─ Provision: Reserve for future warranty claims
  └─ Result: Return record linked to sales order
  ↓
[7] QUALITY REPORTS & DASHBOARDS
  ├─ Quality Metrics:
  │   ├─ Defect Rate: 5.26% (5 defects / 95 produced)
  │   ├─ Acceptance Rate: 94.74% (90 accepted / 95 produced)
  │   ├─ Return Rate: (by month/product)
  │   └─ Cost of Quality: Waste cost / Revenue
  ├─ Trends:
  │   ├─ Weekly Defect Trend
  │   ├─ By Product
  │   ├─ By Production Line
  │   ├─ By Supplier (for incoming)
  │   └─ By Cause
  ├─ Reports:
  │   ├─ Daily Quality Report
  │   ├─ Weekly Defect Summary
  │   ├─ Monthly Trend Analysis
  │   ├─ Cost of Quality Report
  │   └─ Root Cause Analysis Report
  └─ Status: Reports available for management review
  ↓
END: Quality maintained, defects managed, records kept
```

### 📊 Key Entities

```
QualityCheckRecord
├─ ID: QC-2024-001
├─ Stage: INCOMING / IN_PROCESS / FINISHED_GOODS
├─ Product: (if applicable)
├─ ProductionOrder: (if finished goods)
├─ InspectionDate: 2026-01-31
├─ Inspector: QC_INSPECTOR-001
├─ Type: VISUAL / SAMPLING / TESTING / FULL
├─ Status: PASS / FAIL / CONDITIONAL
├─ Details:
│   ├─ TotalSamples: 10 (if sampling)
│   ├─ DefectiveFound: 0
│   ├─ Observations: "All samples met specifications"
│   └─ Recommendations: "Continue production"
├─ ApprovedBy: QC_MANAGER
└─ Timestamp: Auto-recorded

DefectRecord
├─ ID: DEFECT-2024-001
├─ Type: CRITICAL / MAJOR / MINOR
├─ Product: Finished Product X
├─ ProductionOrder: PROD-2024-001
├─ Quantity: 5 units
├─ Cause: "Paint adhesion failure"
├─ StageFound: FINISHED_GOODS_QC
├─ DateFound: 2026-01-31
├─ Status: OPEN → INVESTIGATED → CORRECTED → CLOSED
├─ RootCause: "Improper surface preparation"
├─ CorrectiveAction: "Retrain operators on prep process"
├─ PreventiveAction: "Add pre-paint checklist"
├─ FollowUpDate: 2026-02-07
├─ Resolution: "Process improved, no repeat"
└─ ClosedDate: 2026-02-07

WasteRecord
├─ ID: WASTE-2024-001
├─ Product: Finished Product X
├─ ProductionOrder: PROD-2024-001
├─ Quantity: 5 units
├─ Type: DEFECTIVE / SCRAP / EXCESS
├─ Reason: "Paint adhesion failure"
├─ Cost: $998.45 (5 × $199.69)
├─ Disposition: SCRAP (or REWORK / DONATE)
├─ CreatedDate: 2026-01-31
├─ ApprovedBy: QC_MANAGER
└─ Status: RECORDED / DISPOSED

ReturnRecord
├─ ID: RET-2024-001
├─ SalesOrder: SO-2024-001
├─ Customer: Test Customer ABC
├─ Product: Finished Product X
├─ Quantity: 1 unit (returned)
├─ ReturnDate: 2026-02-05
├─ Reason: DEFECTIVE
├─ QCFindings: "Paint peeling after 1 week"
├─ Decision: WARRANTY_CLAIM (accept return)
├─ RefundAmount: $162.75 (1 × $150 + tax)
├─ Status: APPROVED → REFUNDED
├─ InspectedBy: QC_INSPECTOR-001
└─ ClosedDate: 2026-02-05
```

### 🎯 Output to Other Modules

```
Quality Module → Warehouse Module
├─ Incoming QC: Accept/Reject materials
├─ Stock Receipt: Only if QC passes
├─ Finished Goods: Only accepted units added to stock
└─ Waste: Defective units tracked separately

Quality Module → Production Module
├─ In-Process QC: Halt production if critical defects found
├─ Completion: Final QC before stock receipt
├─ Waste: Record waste from production
└─ Status: Production status based on QC results

Quality Module → Sales Module
├─ Return Acceptance: Customer returns processed
├─ Refund Processing: Based on QC findings
└─ Warranty: Track warranty claims

Quality Module → Finance Module
├─ Waste Cost: $998.45 expensed
├─ Cost of Quality: Tracked separately
├─ Inventory Reduction: Due to waste/defects
└─ Profit Impact: Waste reduces profitability
```

---

## MODULE 8: COMPLIANCE & AUDIT

### 📌 Purpose
Maintain regulatory compliance, audit trail, and governance records for all transactions.

### 🔄 Workflow

```
START: Compliance & Audit Management
  ↓
[1] TRANSACTION LOGGING (All Modules)
  ├─ Every Action: Automatically logged
  │   ├─ Purchase Order Created
  │   ├─ Material Receiving Approved
  │   ├─ Production Started/Completed
  │   ├─ Sales Order Created
  │   ├─ Payment Processed
  │   └─ Any other operation
  ├─ Information Captured:
  │   ├─ Transaction Type: PURCHASE / RECEIVING / PRODUCTION / SALES
  │   ├─ Reference ID: PO-2024-001, etc.
  │   ├─ Amount: $10,000
  │   ├─ User: ADMIN-001 (who performed action)
  │   ├─ Timestamp: 2026-01-30 10:30:45 AM
  │   ├─ IP Address: 192.168.1.100
  │   ├─ Status: SUCCESS / FAILED
  │   ├─ Details: What changed
  │   └─ Approver: If approval needed, who approved
  └─ Status: LOGGED (Immutable record)
  ↓
[2] AUTHORIZATION & APPROVAL WORKFLOWS
  ├─ Approval Rules:
  │   ├─ PO < $5,000: MANAGER can approve
  │   ├─ PO $5,000 - $50,000: ADMIN must approve
  │   ├─ PO > $50,000: SUPER_ADMIN must approve
  │   ├─ Material Request: MANAGER/ADMIN approval
  │   ├─ Production Order: Any MANAGER can start
  │   ├─ Sales Return > $1,000: ADMIN approval needed
  │   └─ Expense > $10,000: ADMIN approval needed
  ├─ Tracking:
  │   ├─ Submitted By: User-001
  │   ├─ Submitted Date: 2026-01-30 10:00 AM
  │   ├─ Approved By: Admin-001
  │   ├─ Approval Date: 2026-01-30 10:30 AM
  │   ├─ Approval Comment: "Verified supplier & quantity"
  │   └─ Status: APPROVED / REJECTED
  ├─ Rejections:
  │   ├─ Reason: "Quantity exceeds budget allocation"
  │   ├─ Rejected By: ADMIN-001
  │   ├─ Rejection Date: 2026-01-30 10:15 AM
  │   └─ Resubmission: User can resubmit after correction
  └─ Result: Complete approval audit trail
  ↓
[3] USER ACCESS & ROLE-BASED CONTROL
  ├─ User Permissions:
  │   ├─ SUPER_ADMIN: Full access to all modules/tenants
  │   ├─ ADMIN: Full access within tenant
  │   ├─ MANAGER: Specific modules only
  │   ├─ SALES_PERSON: POS & Customers only
  │   ├─ WAREHOUSE_STAFF: Stock transactions only
  │   ├─ ACCOUNTANT: Finance & Reports only
  │   ├─ CASHIER: Cash management only
  │   └─ VIEWER: Read-only access
  ├─ Access Control:
  │   ├─ Data Isolation: Multi-tenant, users see only their data
  │   ├─ Function Restrictions: Can only perform allowed actions
  │   ├─ Module Access: Dashboard shows only accessible modules
  │   └─ Report Access: Can only view reports for their area
  ├─ Login Records:
  │   ├─ User: ADMIN-001
  │   ├─ LoginTime: 2026-01-30 09:00 AM
  │   ├─ LogoutTime: 2026-01-30 06:00 PM
  │   ├─ IPAddress: 192.168.1.100
  │   ├─ DeviceInfo: Chrome Browser, Windows 10
  │   ├─ Status: SUCCESSFUL / FAILED
  │   └─ SessionDuration: 9 hours
  └─ Result: User activity fully tracked
  ↓
[4] DATA INTEGRITY & VALIDATION
  ├─ Input Validation:
  │   ├─ Purchase Price: Must be > 0, numeric
  │   ├─ Quantity: Must be > 0, integer
  │   ├─ Warehouse: Must exist in system
  │   ├─ Supplier: Must be approved supplier
  │   └─ Reject: If validation fails, show error
  ├─ Business Logic Validation:
  │   ├─ Stock Check: Sales qty ≤ available stock?
  │   ├─ Budget Check: Purchase within budget?
  │   ├─ Duplicate Check: Is this a duplicate transaction?
  │   ├─ Workflow Check: Is transaction in correct status?
  │   └─ Reject: If validation fails
  ├─ Reconciliation:
  │   ├─ Stock Reconciliation: Physical count vs. System
  │   ├─ Cash Reconciliation: Bank balance vs. System
  │   ├─ Invoice Reconciliation: PO vs. GRN vs. Invoice (3-way)
  │   ├─ Variance: Identify discrepancies
  │   └─ Adjustment: Record adjustments with approval
  └─ Result: Data integrity maintained
  ↓
[5] IMMUTABLE TRANSACTION RECORDS
  ├─ Stock Transactions: Never deleted, only viewed/reported
  ├─ Finance Transactions: Never deleted, only reversed
  ├─ Audit Trail: Complete history of changes
  ├─ Who Changed: User ID captured
  ├─ When Changed: Timestamp captured
  ├─ What Changed: Old value → New value
  ├─ Why Changed: Reason/approval captured
  ├─ Example:
  │   ├─ Original: Sale created as DRAFT
  │   ├─ Change 1: Quantity updated from 50 to 45 (Modified By: User-001)
  │   ├─ Change 2: Status changed to COMPLETED (Approved By: Admin-001)
  │   └─ Audit shows all changes with who/when/why
  └─ Result: Complete audit trail for compliance
  ↓
[6] REGULATORY COMPLIANCE REPORTS
  ├─ Sales Tax/VAT Compliance:
  │   ├─ Sales with Tax: 10% VAT on each sale
  │   ├─ Tax Collected: $675 (from $7,425 sale)
  │   ├─ Tax Payable: Recorded as liability
  │   ├─ Tax Report (Monthly):
  │   │   ├─ Total Sales: $6,750 (excluding tax)
  │   │   ├─ Tax Collected: $675
  │   │   ├─ Tax Paid on Purchases: (input tax)
  │   │   ├─ Net Tax Due: Calculate
  │   │   └─ Payment: Due to government
  │   └─ Audit: Ready for tax authority inspection
  ├─ Inventory Compliance:
  │   ├─ Stock Verification: Physical vs. System
  │   ├─ Batch Tracking: Batch numbers, expiry dates
  │   ├─ Traceability: Full history from supplier to customer
  │   ├─ Compliance: Meets regulatory requirements
  │   └─ Report: Stock reconciliation report
  ├─ Financial Compliance:
  │   ├─ Accounting Standards: GAAP/IFRS compliance
  │   ├─ Document Retention: All receipts, invoices kept
  │   ├─ Segregation of Duties: Different users for different functions
  │   ├─ Authorization: All transactions approved per policy
  │   └─ Audit: Ready for external auditor review
  └─ Result: Compliance records maintained
  ↓
[7] AUDIT TRAILS & REPORTS
  ├─ Transaction Audit Trail:
  │   ├─ List of all transactions (date range, type, amount)
  │   ├─ User who performed action
  │   ├─ Approval trail (who approved when)
  │   ├─ Status history (DRAFT → COMPLETED)
  │   ├─ Any modifications (what changed, when, by whom)
  │   └─ Filter: By transaction type, user, date, status
  ├─ Stock Audit Trail:
  │   ├─ All stock movements: Receipt, Issue, Transfer, Adjustment
  │   ├─ Source and destination
  │   ├─ Quantity and batch
  │   ├─ User and timestamp
  │   ├─ Approval/reason
  │   └─ Complete traceability from supplier to customer
  ├─ Financial Audit Trail:
  │   ├─ All journal entries: Debit, credit, account
  │   ├─ Supporting documents: Receipts, invoices
  │   ├─ Approval authority
  │   ├─ Settlement status
  │   └─ Reconciliation status
  ├─ User Activity Audit:
  │   ├─ Login/logout times
  │   ├─ Actions performed
  │   ├─ Changes made
  │   ├─ Reports accessed
  │   └─ Data access log
  └─ Result: Complete audit log available for review
  ↓
[8] COMPLIANCE ALERTS & MONITORING
  ├─ Alerts Triggered:
  │   ├─ High Value Transaction: PO > $50,000 → Alert finance team
  │   ├─ Unusual Activity: User access outside normal hours
  │   ├─ Stock Discrepancy: Variance > 5% in stocktake
  │   ├─ Overdue Payment: Invoice due date passed
  │   ├─ Refund Request: High-value return request
  │   └─ Approval Pending: Transactions awaiting approval
  ├─ Monitoring:
  │   ├─ Real-time Alerts: Dashboard notifications
  │   ├─ Daily Report: Summary of alerts
  │   ├─ Weekly Report: Compliance summary
  │   ├─ Monthly Report: Full compliance audit
  │   └─ Escalation: Critical alerts to management
  └─ Result: Compliance issues detected & managed
  ↓
[9] DOCUMENTATION & RECORD KEEPING
  ├─ Documents Stored:
  │   ├─ Purchase Orders: All POs archived
  │   ├─ GRNs (Goods Receipt Notes): All receiving records
  │   ├─ Invoices: From suppliers and to customers
  │   ├─ Receipts: Sales receipts & payment receipts
  │   ├─ QC Reports: Quality inspection records
  │   ├─ Production Records: Manufacturing batch records
  │   ├─ Financial Statements: P&L, Balance Sheet, Cash Flow
  │   └─ Audit Records: All audit trails & logs
  ├─ Retention Policy:
  │   ├─ Keep All: Financial records for 7 years
  │   ├─ Keep All: Tax records for 7 years
  │   ├─ Keep All: Stock movement records indefinitely
  │   ├─ Keep All: Quality/Compliance records per regulation
  │   └─ Archive: Old records to long-term storage
  ├─ Access Rights:
  │   ├─ Internal Audit: Can access all records
  │   ├─ External Auditor: Can access with approval
  │   ├─ Tax Authority: Can access with legal authority
  │   ├─ Users: Can access records they created/approved
  │   └─ Confidentiality: Passwords & sensitive data protected
  └─ Result: Complete documentation archive
  ↓
END: Full compliance & audit trail maintained
```

### 📊 Key Entities

```
AuditLog
├─ ID: LOG-2024-001
├─ TransactionType: PURCHASE_ORDER
├─ TransactionID: PO-2024-001
├─ Action: CREATED
├─ User: MANAGER-001
├─ Timestamp: 2026-01-30 09:30:45 AM
├─ IPAddress: 192.168.1.100
├─ Status: SUCCESS
├─ Details: "PO created for supplier ABC, amount $10,000"
├─ Change: {
│   ├─ Field: status
│   ├─ OldValue: null
│   ├─ NewValue: PENDING
│ }
└─ Immutable: YES (cannot be modified)

ApprovalRecord
├─ ID: APR-2024-001
├─ TransactionType: PURCHASE_ORDER
├─ TransactionID: PO-2024-001
├─ SubmittedBy: MANAGER-001
├─ SubmittedDate: 2026-01-30 09:30:45 AM
├─ ApprovedBy: ADMIN-001
├─ ApprovalDate: 2026-01-30 10:00:00 AM
├─ ApprovalComment: "Verified supplier & quantity approved"
├─ Status: APPROVED
├─ Amount: $10,000 (within ADMIN approval limit)
├─ AuthorizationLevel: ADMIN_APPROVAL_REQUIRED
└─ Immutable: YES

UserLoginRecord
├─ ID: LOGIN-2024-001
├─ User: ADMIN-001
├─ LoginTime: 2026-01-30 09:00:00 AM
├─ LogoutTime: 2026-01-30 06:00:00 PM
├─ IPAddress: 192.168.1.100
├─ DeviceInfo: "Chrome, Windows 10"
├─ Status: SUCCESSFUL
├─ SessionDuration: 9 hours
├─ ActionsPerformed: 25
└─ LastActivity: 2026-01-30 05:59:00 PM

ComplianceViolation
├─ ID: VIOLATION-2024-001
├─ Type: STOCKTAKE_VARIANCE
├─ Severity: MAJOR
├─ WarehouseID: WH-001
├─ Product: Raw Material A
├─ ExpectedQty: 1000 units
├─ ActualQty: 950 units
├─ Variance: 50 units (5%)
├─ Threshold: 2% (flagged as variance > threshold)
├─ DetectedDate: 2026-01-30
├─ DetectedBy: WAREHOUSE_STAFF-001
├─ Investigation: Pending
├─ Status: OPEN / INVESTIGATED / RESOLVED
└─ Resolution: "Inventory adjustment for damaged goods"
```

### 🎯 Output to Other Modules

```
Compliance Module ← All Modules
├─ Receives: All transaction data for logging
├─ Tracks: Every action, user, timestamp
├─ Maintains: Immutable audit trail
└─ Ensures: Complete accountability

Compliance Module → Management
├─ Provides: Audit trails on demand
├─ Generates: Compliance reports
├─ Alerts: Violations & discrepancies
└─ Supports: Internal/external audits
```

---

## CROSS-MODULE INTEGRATION

### 🔗 Data Flow Diagram

```
                          ┌──────────────────┐
                          │  PURCHASE MODULE │
                          └────────┬─────────┘
                                   │
                    ┌──────────────┘└───────────────┐
                    ↓                                ↓
          ┌─────────────────────┐        ┌────────────────────┐
          │ WAREHOUSE MODULE    │        │ FINANCE MODULE     │
          │ (Stock Receipt)     │        │ (Record Payable)   │
          └────────┬────────────┘        └────────────────────┘
                   │
        ┌──────────┴──────────┐
        ↓                     ↓
   ┌─────────────────┐  ┌──────────────────────┐
   │ MATERIAL REQUEST│  │ PRODUCTION MODULE    │
   │ MODULE          │  │ (Create PO)          │
   └────────┬────────┘  └──────────────────────┘
            │
   ┌────────┘
   ↓
┌─────────────────────────────────┐
│ PRODUCTION (Material Allocation)│
└────────────┬────────────────────┘
             │
   ┌─────────┴──────────┐
   ↓                    ↓
┌──────────────┐   ┌─────────────────────────┐
│ WAREHOUSE    │   │ QUALITY CONTROL MODULE  │
│ (Issue Stock)│   │ (Inspect production)    │
└──────┬───────┘   └────────┬────────────────┘
       │                    │
       └────────┬───────────┘
                ↓
        ┌──────────────────────┐
        │ FINANCE MODULE       │
        │ (Calculate Cost)     │
        └──────────┬───────────┘
                   │
        ┌──────────┴──────────┐
        ↓                     ↓
   ┌─────────────┐    ┌──────────────┐
   │ SALES MODULE│    │ WAREHOUSE    │
   └────────┬────┘    │ (Stock Now   │
            │         │  Available)  │
   ┌────────┘         └──────────────┘
   ↓
┌─────────────────────────────┐
│ WAREHOUSE (Issue Stock)     │
└────────┬────────────────────┘
         │
   ┌─────┴─────┐
   ↓           ↓
┌─────────┐  ┌────────────────────┐
│ FINANCE │  │ COMPLIANCE & AUDIT  │
│ (Record │  │ (Log All Actions)   │
│ Revenue)│  └────────────────────┘
└─────────┘
   │
   └───→ PROFIT DASHBOARD (All data aggregated)
```

### 🔄 End-to-End Transaction Flow

```
┌─────────────────────────────────────────────────────────────────┐
│ Complete Transaction From Purchase to Profit                    │
└─────────────────────────────────────────────────────────────────┘

DAY 1: PURCHASE
├─ MANAGER creates PO
├─ ADMIN approves
├─ [Purchase Module Status: APPROVED]
├─ [Compliance: Transaction logged]
└─ [Finance: Payable recorded]

DAY 2: RECEIVE
├─ WAREHOUSE_STAFF receives goods
├─ QC_INSPECTOR inspects
├─ ADMIN approves
├─ [Warehouse: Stock added]
├─ [Finance: Inventory asset updated]
├─ [Compliance: Receipt transaction logged]
└─ [Purchase: Status → COMPLETED]

DAY 3: PRODUCE
├─ MANAGER creates Production Order
├─ MANAGER requests materials (Material Request)
├─ ADMIN approves (Stock reserved, then issued)
├─ PRODUCTION_MANAGER starts production
├─ QC_INSPECTOR monitors
├─ PRODUCTION_MANAGER completes
├─ [Warehouse: Raw materials issued, finished goods added]
├─ [Finance: Costing calculated, unit cost determined]
├─ [Quality: Final inspection done, waste recorded]
├─ [Compliance: Production logged]
└─ [Production: Status → COMPLETED]

DAY 4: SELL
├─ SALES_PERSON creates sale
├─ Payment received (cash)
├─ [Warehouse: Stock issued (sold)]
├─ [Finance: Revenue recorded, COGS deducted, profit calculated]
├─ [Compliance: Sale transaction logged]
└─ [Sales: Status → COMPLETED]

DAY 5: REPORT
├─ ACCOUNTANT views profit
├─ Profit calculated:
│  ├─ Revenue: $6,750 (from sale)
│  ├─ COGS: $8,986.05 (cost of goods sold)
│  ├─ Gross Profit: -$2,236.05
│  ├─ Expenses: -$245
│  └─ Net Profit: -$2,481.05 (LOSS!)
├─ Action: Review pricing or reduce costs
└─ Report complete
```

### ✅ Key Cross-Module Features

```
1. STOCK VISIBILITY
   ├─ Purchase → Stock added by warehouse
   ├─ Material Request → Stock reserved/issued by warehouse
   ├─ Production → Finished goods added by warehouse
   ├─ Sales → Stock issued by warehouse
   └─ Result: Real-time stock availability known

2. COST TRACKING
   ├─ Purchase → Cost of raw materials recorded
   ├─ Production → Unit cost calculated
   ├─ Sales → COGS computed, profit determined
   ├─ Finance → All costs aggregated
   └─ Result: Complete costing visibility

3. COMPLIANCE ACROSS ALL
   ├─ Every module records: Who, What, When, Why
   ├─ Approval trail: All approvals tracked
   ├─ Audit trail: All changes logged immutably
   ├─ Reports: Available for external audits
   └─ Result: Complete accountability & compliance

4. FINANCIAL INTEGRITY
   ├─ Purchase adds payable & inventory asset
   ├─ Production adds finished goods asset & cost
   ├─ Sales records revenue & cost of goods sold
   ├─ Finance reconciles all transactions
   └─ Result: Accurate financial statements

5. QUALITY THROUGHOUT
   ├─ Incoming QC: Materials inspected on receipt
   ├─ In-process QC: Production monitored
   ├─ Final QC: Finished goods inspected
   ├─ Sales Returns: Defective goods tracked
   └─ Result: Quality maintained at every stage
```

---

## 📊 System Interaction Summary Table

| Module | Receives From | Sends To | Key Actions |
|--------|--------------|----------|------------|
| **Purchase** | Finance | Warehouse, Finance, Compliance | Create PO, Approve, Receive |
| **Warehouse** | Purchase, Material Requests, Production, Sales | Finance, Production, Sales, Compliance | Add stock, Issue stock, Transfer |
| **Material Request** | Production | Warehouse, Production, Compliance | Request, Approve, Reserve, Issue |
| **Production** | Material Requests | Warehouse, Finance, Quality, Compliance | Create Order, Start, Complete |
| **Sales** | Customers | Warehouse, Finance, Compliance | Create Sale, Process Payment, Return |
| **Finance** | All modules | All modules (Reports), Management | Calculate Costs, Track Revenue, Generate Reports |
| **Quality** | All modules | Warehouse, Production, Sales, Finance, Compliance | Inspect, Accept/Reject, Track Defects |
| **Compliance** | All modules | Management, Auditors | Log Transactions, Track Approvals, Generate Audit Trail |

---

## 🎯 Summary

The FDMS system is a **closed-loop, fully integrated ERP** where:

1. **Every transaction is tracked** from Purchase → Production → Sales → Profit
2. **Every action is logged** with user, timestamp, and approval trail for compliance
3. **Stock is real-time** updated across all modules ensuring accuracy
4. **Costs are calculated** at every stage enabling profit analysis
5. **Quality is maintained** through inspections at receipt, production, and delivery
6. **Approvals are enforced** ensuring proper authorization and segregation of duties
7. **Reports are generated** automatically for management decision-making

This integration ensures **data consistency**, **financial accuracy**, **operational efficiency**, and **regulatory compliance** across the entire organization.

