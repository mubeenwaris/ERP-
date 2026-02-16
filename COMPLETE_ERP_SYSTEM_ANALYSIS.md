# Factory & Distribution Management System (FDMS) - Complete ERP Analysis

**Version:** 1.0 | **Date:** January 29, 2026 | **Status:** Comprehensive System Documentation

---

## 📑 Table of Contents

1. [System Overview](#system-overview)
2. [Core Architecture](#core-architecture)
3. [User Roles & Actors](#user-roles--actors)
4. [Business Workflows](#business-workflows)
5. [Data Models & Entities](#data-models--entities)
6. [Module-by-Module Breakdown](#module-by-module-breakdown)
7. [Financial Management](#financial-management)
8. [Compliance & Audit](#compliance--audit)
9. [Integration Points](#integration-points)
10. [System Security](#system-security)

---

## 1. System Overview

### What is FDMS?

The **Factory & Distribution Management System (FDMS)** is an enterprise-grade Manufacturing Execution System (MES) and Enterprise Resource Planning (ERP) platform designed to synchronize:

- **Manufacturing Operations** (Factory Floor Management)
- **Inventory & Warehouse Logistics** (Multi-warehouse, Multi-zone Storage)
- **Supply Chain Management** (Procurement & Distribution)
- **Sales & Commerce** (POS, Customer Management)
- **Quality Control & Compliance** (QA/QC, Audit Trails)
- **Financial Management** (Cash, Expenses, Profitability)

### Key Vision

Create a **"Single Source of Truth"** where every transaction, from raw material receipt to finished product sale, is tracked, verified, and auditable.

---

## 2. Core Architecture

### Technology Stack

```
Frontend:          Next.js (React) + TypeScript
Backend API:       NestJS + TypeScript
Database:          PostgreSQL (Multi-tenant)
ORM:              Prisma Client
Authentication:   JWT (JSON Web Tokens)
Containerization: Docker & Docker Compose
```

### System Tiers

```
┌─────────────────────────────────────────────────────┐
│           FRONTEND (Next.js React UI)               │
│  Dashboard | POS | Warehouse | Production | Finance │
└─────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────┐
│         API GATEWAY (NestJS Controllers)            │
│  Auth | POS | Inventory | Production | Finance      │
└─────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────┐
│        BUSINESS LOGIC (Services Layer)              │
│  Stock Ledger | Material Flow | Pricing | Costing   │
└─────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────┐
│      DATABASE LAYER (Prisma + PostgreSQL)           │
│  Master DB | Tenant Databases | Transactions        │
└─────────────────────────────────────────────────────┘
```

### Multi-Tenancy Model

- **Master Database**: Super-admin users, company information, tenant configuration
- **Tenant Database**: Each organization has its own database (isolation, security, scalability)
- **Database URL**: `postgresql://postgres:password@inventory_db:5432/inventory?schema=public`

---

## 3. User Roles & Actors

### Role Hierarchy

```
┌─────────────────────────────────────────────────────────────┐
│                    SUPER_ADMIN                              │
│  (Super Admin manages all tenants, system configuration)    │
└─────────────────────────────────────────────────────────────┘
                         ↓
┌─────────────────────────────────────────────────────────────┐
│                     TENANT ADMIN                            │
│  (Manages users, settings, and all operations for company)  │
└─────────────────────────────────────────────────────────────┘
                         ↓
          ┌──────────────┬──────────────┬──────────────┐
          ↓              ↓              ↓              ↓
      MANAGER      ACCOUNTANT     SALES_PERSON    WAREHOUSE_STAFF
```

### Detailed Actor Profiles

#### 1. **SUPER_ADMIN**
- **Authority Level:** Highest
- **Access:** All tenants, system configuration, user management
- **Responsibilities:**
  - Create/delete companies (tenants)
  - Configure master data (UOM, Categories, Suppliers, Customers)
  - Monitor system health and performance
  - View consolidated reports across all companies
- **Permissions:**
  - Full read/write on all modules
  - User role assignment and permission management
  - System settings and configuration

#### 2. **ADMIN** (Tenant Admin)
- **Authority Level:** High (within tenant)
- **Access:** All data within their organization
- **Responsibilities:**
  - Onboard and manage company users
  - Configure company settings and policies
  - Approve high-value transactions (sales refunds, returns)
  - Set up warehouse structure and zones
  - Configure tax rates, discounts, and pricing rules
- **Permissions:**
  - All modules (Manufacturing, Warehouse, Sales, Finance)
  - User management within tenant
  - Settings and configuration
  - Approval workflows for critical operations

#### 3. **MANAGER** (Operations Manager)
- **Authority Level:** Medium-High
- **Access:** Primary modules (Warehouse, Manufacturing, Sales)
- **Responsibilities:**
  - Oversee daily operations
  - Manage purchase orders and supplier relationships
  - Monitor production schedules
  - Review inventory levels and reorder points
  - Approve material requests and transfers
- **Modules:**
  - POS Sales (view & create)
  - Purchase Management
  - Material Requests & Transfers
  - Production Orders
  - Warehouse Management
  - Reports & Analytics
- **Limitations:**
  - Cannot delete records
  - Cannot override financial decisions
  - Cannot change system settings

#### 4. **SALES_PERSON**
- **Authority Level:** Medium
- **Access:** POS, Customers, Sales Reports
- **Responsibilities:**
  - Create and process customer sales
  - Handle POS transactions (Cash & Credit)
  - Process sales returns
  - Manage customer relationships
  - Generate daily sales reports
- **Key Operations:**
  - Create new sales orders
  - Accept customer payments
  - Issue receipts
  - Process customer refunds (awaiting approval)
  - View customer payment history
- **Limitations:**
  - Cannot approve refunds (Admin only)
  - Cannot access manufacturing or warehouse modules
  - Cannot modify prices or discounts (except per transaction)

#### 5. **CASHIER** (Finance Officer)
- **Authority Level:** Medium
- **Access:** Cash Management, Payments, Financial Reports
- **Responsibilities:**
  - Manage cash-in-hand records
  - Process opening and closing cash counts
  - Record cash transactions
  - Monitor payment reconciliation
  - Generate cash reconciliation reports
- **Key Operations:**
  - Open/close daily cash register
  - Count cash at day start and end
  - Record adjustments and discrepancies
  - Process refunds and returns
  - Generate daily/monthly cash reports
- **Limitations:**
  - Cannot approve refunds exceeding authority level
  - Cannot access inventory or production modules
  - Cannot modify historical transactions

#### 6. **WAREHOUSE_STAFF**
- **Authority Level:** Medium-Low
- **Access:** Warehouse Management, Stock Transactions
- **Responsibilities:**
  - Manage warehouse stock (receipt, issue, transfer)
  - Receive incoming purchases and materials
  - Pack orders for shipment
  - Perform stocktakes and cycle counts
  - Manage warehouse zones and locations
- **Key Operations:**
  - Receive purchase orders
  - Issue materials for production or sales
  - Transfer stock between warehouses/zones
  - Conduct stocktakes
  - Update stock balances
- **Limitations:**
  - Cannot create purchase orders
  - Cannot approve material transfers
  - Cannot access sales or finance modules

#### 7. **ACCOUNTANT**
- **Authority Level:** Medium
- **Access:** Finance, Reports, Costing, Profitability Analysis
- **Responsibilities:**
  - Monitor financial transactions
  - Reconcile payments and invoices
  - Calculate product costing
  - Generate profitability reports
  - Track expenses
  - Maintain financial audit trail
- **Modules:**
  - Costing Dashboard
  - Profit & Loss Analysis
  - Expense Management
  - Financial Reports
  - Supplier & Customer Ledgers
- **Limitations:**
  - Cannot approve large transactions
  - Cannot delete records
  - View-only on operational modules

#### 8. **VIEWER** (Read-Only User)
- **Authority Level:** Low
- **Access:** View-only on assigned modules
- **Responsibilities:**
  - Monitor operations
  - Generate and review reports
  - Track KPIs and metrics
- **Limitations:**
  - No create/update/delete permissions
  - Can only view assigned modules

#### 9. **STAFF** (General Employee)
- **Authority Level:** Lowest
- **Access:** Limited, department-specific
- **Default Permissions:** Minimal
- **Role Usage:** Entry-level position for onboarded employees

---

## 4. Business Workflows

### 4.1 **SALES WORKFLOW** (POS & Orders)

```
┌─────────────────────────────────────────────────────────────┐
│                    CUSTOMER ARRIVES                         │
└──────────────────────────┬──────────────────────────────────┘
                           ↓
        ┌──────────────────────────────────────┐
        │  SALES_PERSON at POS Terminal        │
        │  - Selects customer (existing/new)   │
        │  - Chooses warehouse for stock       │
        └──────────┬───────────────────────────┘
                   ↓
        ┌──────────────────────────────────────┐
        │  SYSTEM VALIDATES STOCK              │
        │  - Checks selected warehouse         │
        │  - Verifies quantity availability    │
        │  - Confirms pricing & tax            │
        └──────────┬───────────────────────────┘
                   ↓ (Stock OK)
        ┌──────────────────────────────────────┐
        │  SALE CREATED (status: DRAFT)        │
        │  - Sale number generated             │
        │  - Line items recorded               │
        │  - Totals calculated                 │
        └──────────┬───────────────────────────┘
                   ↓
        ┌──────────────────────────────────────┐
        │  PAYMENT PROCESSING                  │
        │  - Cash sale → Immediate             │
        │  - Credit sale → Invoice generated   │
        │  - Partial payment → Balance due     │
        └──────────┬───────────────────────────┘
                   ↓
        ┌──────────────────────────────────────┐
        │  SALE COMPLETED (status: COMPLETED)  │
        │  - Stock deducted from warehouse     │
        │  - Receipt issued                    │
        │  - Transaction logged                │
        └──────────┬───────────────────────────┘
                   ↓
        ┌──────────────────────────────────────┐
        │  POST-SALE OPTIONS                   │
        │  ├─ Sale Return (full/partial)       │
        │  ├─ Refund Request (approval needed) │
        │  └─ Customer Ledger Updated          │
        └──────────────────────────────────────┘

Status Progression: DRAFT → COMPLETED → [REFUNDED/PARTIAL]
```

#### Key Operations:

**Create Sale**
- `POST /api/pos/sales`
- **Actor:** SALES_PERSON
- **Input:** `{ saleType, customerId, warehouseId, items[], payments[], taxRate }`
- **Business Logic:**
  1. Validate customer existence
  2. Get warehouse + location
  3. Validate stock from `WarehouseStockBalance` (specific warehouse)
  4. Create sale record
  5. Create stock transactions (ISSUE type)
  6. Process payments
  7. Generate receipt
  8. Update customer ledger
- **Output:** Sale ID, Receipt, Transaction confirmation

**Process Refund**
- `POST /api/pos/sales/{saleId}/refund`
- **Actor:** SALES_PERSON (creates), ADMIN (approves)
- **Status Flow:** PENDING → APPROVED → PROCESSED
- **Business Logic:**
  1. Calculate refund amount
  2. Reverse stock transactions
  3. Process payment reversal
  4. Generate refund receipt
  5. Update customer ledger

### 4.2 **INVENTORY & WAREHOUSE WORKFLOW**

```
┌─────────────────────────────────────────────────────────────┐
│              WAREHOUSE STOCK MANAGEMENT                     │
└──────────────────────────┬──────────────────────────────────┘
                           ↓
    ┌──────────────────────────────────────────┐
    │        RECEIPT (Incoming Stock)          │
    └──────────┬───────────────────────────────┘
               ↓
    ┌──────────────────────────────────────────┐
    │  1. Purchase Order Received               │
    │  2. Goods Inspected (Quality Check)      │
    │  3. Stock Quantity Verified              │
    │  4. Location Assigned                    │
    └──────────┬───────────────────────────────┘
               ↓
    ┌──────────────────────────────────────────┐
    │  WAREHOUSE_STAFF: Record Receipt         │
    │  - Create RECEIPT transaction            │
    │  - Update WarehouseStockBalance          │
    │  - Generate GRN (Goods Receipt Note)     │
    └──────────┬───────────────────────────────┘
               ↓
    ┌──────────────────────────────────────────┐
    │  Stock now available for:                │
    │  - Sales                                 │
    │  - Production (Material Requests)        │
    │  - Transfer (Between Warehouses)         │
    └──────────────────────────────────────────┘

    ┌──────────────────────────────────────────┐
    │        ISSUE (Outgoing Stock)            │
    └──────────┬───────────────────────────────┘
               ↓
    ┌──────────────────────────────────────────┐
    │  From:                                   │
    │  ├─ POS Sales (customer purchase)        │
    │  ├─ Production (raw materials)           │
    │  └─ Waste Management (scrap)             │
    └──────────┬───────────────────────────────┘
               ↓
    ┌──────────────────────────────────────────┐
    │  WAREHOUSE_STAFF: Pick & Pack            │
    │  - Locate stock in warehouse             │
    │  - Update location tracking              │
    │  - Record ISSUE transaction              │
    │  - Deduct from WarehouseStockBalance     │
    └──────────┬───────────────────────────────┘
               ↓
    ┌──────────────────────────────────────────┐
    │  Stock reduced, Transaction recorded     │
    │  Audit trail established                 │
    └──────────────────────────────────────────┘

    ┌──────────────────────────────────────────┐
    │     TRANSFER (Inter-Warehouse)           │
    └──────────┬───────────────────────────────┘
               ↓
    ┌──────────────────────────────────────────┐
    │  WAREHOUSE_STAFF initiates transfer      │
    │  Source warehouse: stock reduced         │
    │  Destination warehouse: stock increased  │
    │  Transfer logged with timestamp          │
    └──────────────────────────────────────────┘

Transaction Types:
  RECEIPT   → Increase inventory (Purchase, Factory Receiving)
  ISSUE     → Decrease inventory (Sales, Production, Waste)
  TRANSFER  → Move between warehouses (no net change)
  ADJUSTMENT→ Correct discrepancies (Stocktake)
```

**Key Entities:**

- **Warehouse:** Physical storage location, belongs to Location
- **WarehouseZone:** Sub-divisions within warehouse (Raw Materials, Finished Goods, QC)
- **WarehouseStockBalance:** Real-time stock level per product per warehouse
  - `quantity`: Current stock
  - `reservedQuantity`: Reserved for pending orders
  - `availableQuantity`: Available for sale/use
- **StockTransaction:** Immutable record of every stock movement
- **StockLedger:** Summary ledger for audit purposes

### 4.3 **PURCHASE WORKFLOW**

```
┌─────────────────────────────────────────────────────────────┐
│             PROCUREMENT CYCLE (Supplier)                    │
└──────────────────────────┬──────────────────────────────────┘
                           ↓
    ┌──────────────────────────────────────────┐
    │  MANAGER Creates Purchase Order          │
    │  - Selects supplier & products           │
    │  - Sets quantity & unit price            │
    │  - Defines delivery location             │
    │  Status: PENDING                         │
    └──────────┬───────────────────────────────┘
               ↓
    ┌──────────────────────────────────────────┐
    │  Purchase Order Transmitted to Supplier  │
    │  Supplier receives, processes order      │
    └──────────┬───────────────────────────────┘
               ↓
    ┌──────────────────────────────────────────┐
    │  WAREHOUSE_STAFF: Goods Arrival          │
    │  - Receive shipment                      │
    │  - Count & verify items                  │
    │  Status: RECEIVED                        │
    └──────────┬───────────────────────────────┘
               ↓
    ┌──────────────────────────────────────────┐
    │  Quality Inspection (QC)                 │
    │  - Inspect samples                       │
    │  - Check for defects                     │
    │  - Pass/Fail decision                    │
    └──────────┬───────────────────────────────┘
               ↓ (Approved)
    ┌──────────────────────────────────────────┐
    │  Stock Receipt Transaction Created       │
    │  - WarehouseStockBalance increased       │
    │  - Goods-Received Note (GRN) issued      │
    └──────────┬───────────────────────────────┘
               ↓
    ┌──────────────────────────────────────────┐
    │  ACCOUNTANT: Invoice Processing          │
    │  - Receive supplier invoice              │
    │  - Validate against PO & GRN             │
    │  - Three-way match check                 │
    └──────────┬───────────────────────────────┘
               ↓
    ┌──────────────────────────────────────────┐
    │  Payment Processing                      │
    │  - Schedule payment                      │
    │  - Process payment (check/transfer)      │
    │  - Record in supplier ledger             │
    │  Status: COMPLETED                       │
    └──────────┬───────────────────────────────┘
               ↓
    ┌──────────────────────────────────────────┐
    │  Optional: Purchase Return               │
    │  If defects discovered post-receipt      │
    │  - Create return authorization           │
    │  - Reduce inventory                      │
    │  - Credit note issued                    │
    └──────────────────────────────────────────┘

Status: PENDING → RECEIVED → [PARTIAL/CANCELLED]
Payment: Not Yet Due → Due → Paid
```

### 4.4 **PRODUCTION WORKFLOW** (MES)

```
┌─────────────────────────────────────────────────────────────┐
│           MANUFACTURING EXECUTION (MES)                     │
└──────────────────────────┬──────────────────────────────────┘
                           ↓
    ┌──────────────────────────────────────────┐
    │  1. PRODUCTION ORDER CREATION            │
    │  - MANAGER schedules batch production    │
    │  - Defines quantity & deadline           │
    │  - Links to finished product BOM         │
    │  Status: DRAFT                           │
    └──────────┬───────────────────────────────┘
               ↓
    ┌──────────────────────────────────────────┐
    │  2. BOM EXPLOSION                        │
    │  - System expands BOM for order qty      │
    │  - Calculates total raw material needed  │
    │  - Creates material requirement list     │
    └──────────┬───────────────────────────────┘
               ↓
    ┌──────────────────────────────────────────┐
    │  3. MATERIAL ALLOCATION                  │
    │  - Warehouse staff issues components     │
    │  - MATERIAL REQUEST workflow triggered   │
    │  - Stock deducted from WarehouseBalance  │
    │  - Materials staged at production area   │
    └──────────┬───────────────────────────────┘
               ↓
    ┌──────────────────────────────────────────┐
    │  4. WORK ORDER SCHEDULING                │
    │  - Assign to production lines            │
    │  - Schedule on machines                  │
    │  - Set shift assignments                 │
    │  Status: LIVE (production running)       │
    └──────────┬───────────────────────────────┘
               ↓
    ┌──────────────────────────────────────────┐
    │  5. PRODUCTION EXECUTION (Shop Floor)    │
    │  - Operator starts machine               │
    │  - Produces components                   │
    │  - Records time & quantities             │
    │  - Quality checks at intervals           │
    └──────────┬───────────────────────────────┘
               ↓
    ┌──────────────────────────────────────────┐
    │  6. QUALITY INSPECTION (QC)              │
    │  - Sample inspection per batch           │
    │  - Defect logging                        │
    │  - Pass/Rework/Scrap decision            │
    │  - Non-conformance report                │
    └──────────┬───────────────────────────────┘
               ↓ (Pass)
    ┌──────────────────────────────────────────┐
    │  7. WORK ORDER COMPLETION                │
    │  - Final quantity recorded               │
    │  - Production time tracked               │
    │  - Finished goods received in warehouse  │
    │  - WarehouseStockBalance increased       │
    │  Status: COMPLETED                       │
    └──────────┬───────────────────────────────┘
               ↓
    ┌──────────────────────────────────────────┐
    │  8. PRODUCTION ORDER CLOSURE             │
    │  - All work orders completed             │
    │  - Costing finalized                     │
    │  - Production report generated           │
    │  Status: COMPLETED                       │
    └──────────────────────────────────────────┘

By-Products:
  ├─ Scrap (waste material → Waste Management)
  ├─ Rework (defective → Re-production queue)
  └─ Output (finished goods → Inventory)
```

### 4.5 **FINANCIAL WORKFLOW**

```
┌─────────────────────────────────────────────────────────────┐
│           CASH & EXPENSE MANAGEMENT                         │
└──────────────────────────┬──────────────────────────────────┘
                           ↓
    ┌──────────────────────────────────────────┐
    │  DAILY CASH MANAGEMENT (CASHIER)         │
    └──────────┬───────────────────────────────┘
               ↓
    ┌─────────────────────────────────────────────────┐
    │  1. OPENING CASH COUNT (Morning)               │
    │  - Count physical cash in register             │
    │  - Record opening balance                      │
    │  - Status: OPEN                                │
    └──────────┬────────────────────────────────────┘
               ↓
    ┌─────────────────────────────────────────────────┐
    │  2. CASH TRANSACTIONS THROUGHOUT DAY           │
    │  ├─ CASH_SALE: Customer pays in cash          │
    │  ├─ PAYMENT_OUT: Pay suppliers/expenses       │
    │  ├─ REFUND: Customer refund processed         │
    │  └─ ADJUSTMENT: Discrepancy correction        │
    │  System: Real-time cash balance tracking      │
    └──────────┬────────────────────────────────────┘
               ↓
    ┌─────────────────────────────────────────────────┐
    │  3. CLOSING CASH COUNT (End of Day)            │
    │  - Count physical cash in register             │
    │  - Record closing balance                      │
    │  - Status: COUNTED                             │
    └──────────┬────────────────────────────────────┘
               ↓
    ┌─────────────────────────────────────────────────┐
    │  4. RECONCILIATION (ADMIN/ACCOUNTANT)          │
    │  - System balance vs. Physical count           │
    │  - Investigate discrepancies                   │
    │  - Approve/Dispute                             │
    │  Status: APPROVED / DISPUTED                   │
    └──────────┬────────────────────────────────────┘
               ↓ (Approved)
    ┌─────────────────────────────────────────────────┐
    │  5. CASH REPORT GENERATION                     │
    │  - Daily cash summary                          │
    │  - Transaction breakdown                       │
    │  - Variance analysis                           │
    │  - Archived for audit                          │
    └──────────────────────────────────────────────────┘

Cash Balance Formula:
  Current Balance = Opening + Sales - Refunds - Payments + Adjustments
```

```
┌─────────────────────────────────────────────────────────────┐
│           EXPENSE MANAGEMENT                                │
└──────────────────────────┬──────────────────────────────────┘
                           ↓
    ┌──────────────────────────────────────────┐
    │  EMPLOYEE Creates Expense Request        │
    │  - Category (Travel, Meals, Office, etc) │
    │  - Amount & description                  │
    │  - Attach receipts/documentation         │
    │  Status: PENDING                         │
    └──────────┬───────────────────────────────┘
               ↓
    ┌──────────────────────────────────────────┐
    │  MANAGER Reviews & Approves              │
    │  - Validate business purpose             │
    │  - Check policy compliance               │
    │  - Approve/Reject decision               │
    │  Status: APPROVED / REJECTED             │
    └──────────┬───────────────────────────────┘
               ↓ (Approved)
    ┌──────────────────────────────────────────┐
    │  ACCOUNTANT Records Payment              │
    │  - Deduct from cash/bank                 │
    │  - Create voucher                        │
    │  - Record in expense ledger              │
    │  Status: APPROVED                        │
    └──────────┬───────────────────────────────┘
               ↓
    ┌──────────────────────────────────────────┐
    │  Monthly Expense Reporting               │
    │  - Aggregate by category                 │
    │  - Budget variance analysis              │
    │  - Department-wise breakdown             │
    │  - Tax implications                      │
    └──────────────────────────────────────────┘

Expense Categories:
  ├─ Travel (fuel, transport, accommodation)
  ├─ Meals & Entertainment
  ├─ Office Supplies & Utilities
  ├─ Maintenance & Repairs
  ├─ Professional Services
  └─ Other
```

---

## 5. Data Models & Entities

### Core Entity Relationship Diagram

```
┌──────────────────────────────────────────────────────────────────┐
│                    SALES DOMAIN                                  │
├──────────────────────────────────────────────────────────────────┤
│
│  Customer ─────────┐
│                    ├──→ Sale ──→ SaleItem (→ Product)
│  Payment ──────────┤
│  Customer Payment ─┘
│
│  Sale Status: DRAFT → COMPLETED → [REFUNDED / PARTIAL / CREDIT]
│  Payment Status: DUE → PAID / PENDING
│
└──────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────┐
│                   INVENTORY DOMAIN                               │
├──────────────────────────────────────────────────────────────────┤
│
│  Warehouse ──────┐
│                  ├──→ WarehouseStockBalance (per Product)
│  WarehouseZone ──┤
│                  └──→ StockTransaction ──→ Product
│
│  Stock States:
│    - quantity: Physical stock count
│    - reservedQuantity: Allocated for pending orders
│    - availableQuantity: Free for use (quantity - reserved)
│
│  Transaction Types:
│    RECEIPT (In)  → Purchase, Factory Receiving, Internal Transfer
│    ISSUE (Out)   → Sales, Production Consumption, Waste
│    ADJUSTMENT    → Stocktake corrections, variance resolution
│    TRANSFER      → Movement between warehouses/zones
│
└──────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────┐
│                  PURCHASE DOMAIN                                 │
├──────────────────────────────────────────────────────────────────┤
│
│  Supplier ────────┐
│                   ├──→ PurchaseOrder ──→ PurchaseItem (→ Product)
│  Supplier Txn ────┤
│                   └──→ PurchasePayment
│
│  Purchase Status: PENDING → RECEIVED → [PARTIAL / CANCELLED]
│  Payment Status: NOT_DUE → DUE → PAID
│
└──────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────┐
│               PRODUCTION DOMAIN                                  │
├──────────────────────────────────────────────────────────────────┤
│
│  BOM (Bill of Materials) ──┐
│                             ├──→ ProductionOrder ──→ WorkOrder
│  ProductionLine ────────────┤
│  Machine ────────────────────│
│  Plant ──────────────────────┘
│
│  WorkOrder Lifecycle:
│    DRAFT → SCHEDULED → LIVE (running) → COMPLETED
│
│  Output Tracking:
│    - Good Output (→ Finished Goods Inventory)
│    - Scrap (→ Waste Management)
│    - Rework (→ Re-production queue)
│
└──────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────┐
│                FINANCE DOMAIN                                    │
├──────────────────────────────────────────────────────────────────┤
│
│  CashInHand ───────┐
│                    ├──→ CashTransaction
│  CashCount ────────┤
│  Expense ──────────┤
│  Receipt ──────────┘
│
│  Cash Transactions:
│    OPENING → CASH_SALE → [PAYMENT_OUT / REFUND] → CLOSING
│
│  Costing Analysis:
│    Product Cost = Material Cost + Labor Cost + Overhead
│    Profit = Selling Price - Product Cost
│
└──────────────────────────────────────────────────────────────────┘
```

### Key Entities Table

| Entity | Purpose | Key Fields | Status Enum |
|--------|---------|-----------|------------|
| **User** | System user accounts | name, email, role, status | ACTIVE, INACTIVE, SUSPENDED |
| **Customer** | Buyers | name, phone, email, credit_limit | ACTIVE, INACTIVE |
| **Supplier** | Vendors | name, phone, email, payment_terms | ACTIVE, INACTIVE |
| **Product** | Catalog items | name, sku, cost_price, selling_price | ACTIVE, DISCONTINUED |
| **Warehouse** | Storage locations | name, location_id, capacity | ACTIVE, INACTIVE |
| **Sale** | Customer transactions | sale_number, total, status | DRAFT, COMPLETED, REFUNDED |
| **SaleItem** | Line items in sale | product_id, qty, unit_price | — |
| **PurchaseOrder** | Supplier orders | po_number, total, status | PENDING, RECEIVED, PARTIAL |
| **WarehouseStockBalance** | Inventory ledger | product_id, warehouse_id, qty | — |
| **StockTransaction** | Stock movements | type, qty, from_location | RECEIPT, ISSUE, TRANSFER |
| **ProductionOrder** | Manufacturing plan | order_number, qty_required, status | DRAFT, LIVE, COMPLETED |
| **WorkOrder** | Shop floor task | work_order_number, machine_id, status | SCHEDULED, LIVE, COMPLETED |
| **CashInHand** | Daily cash balance | opening_balance, closing_balance, status | OPEN, COUNTED, APPROVED |
| **Expense** | Cost records | amount, category, status | PENDING, APPROVED, REJECTED |
| **Batch** | Product lot tracking | batch_number, expiry_date, location | — |
| **AuditLog** | System audit trail | entity, action, user_id, timestamp | — |

---

## 6. Module-by-Module Breakdown

### 📍 **Location Module**
**Purpose:** Geographic hierarchy for warehouses and operations

- Locations represent cities/regions where company operates
- Each warehouse belongs to exactly one location
- Used for stock aggregation and logistics

**Workflows:**
- Create location (ADMIN)
- Assign warehouses to location
- View location-wise inventory summary

---

### 🏢 **Warehouse Module**
**Purpose:** Physical storage and logistics management

**Entities:**
- Warehouse (facility info: capacity, manager, address)
- WarehouseZone (sub-sections: Raw Materials, FG, QC)
- WarehouseStockBalance (real-time inventory per product)

**Workflows:**
- WAREHOUSE_STAFF: Receive goods (RECEIPT transaction)
- WAREHOUSE_STAFF: Issue materials (ISSUE transaction)
- WAREHOUSE_STAFF: Transfer between locations (TRANSFER)
- MANAGER: Monitor stock levels, reorder alerts
- ADMIN: Configure zones and capacity

**Key Operations:**
```
Stock Receipt Flow:
  Purchase Order → Goods Arrive → Inspect → Record Receipt 
  → WarehouseStockBalance +quantity → Available for Sale/Production

Stock Issue Flow:
  Sale/Production Request → Pick from Warehouse → Record Issue 
  → WarehouseStockBalance -quantity → Stock Deducted

Stock Transfer Flow:
  Source Warehouse -qty → Destination Warehouse +qty 
  → Both WarehouseStockBalance updated → Audit trail
```

---

### 🛒 **POS (Point of Sale) Module**
**Purpose:** Retail sales and cash management

**Actors:**
- SALES_PERSON: Creates sales, processes payments
- CASHIER: Manages cash transactions
- ADMIN: Approves refunds

**Workflows:**

1. **Create Sale**
   - Actor: SALES_PERSON
   - Input: Customer, warehouse, items, payments
   - Process:
     - Validate stock from selected warehouse (WarehouseStockBalance)
     - Calculate totals (subtotal, tax, discount)
     - Create Sale record (status: DRAFT)
     - Create SaleItems (line-by-line products)
     - Create StockTransactions (ISSUE type, deduct from warehouse)
     - Process payments (cash, credit, partial)
     - Change status to COMPLETED
     - Generate receipt (PDF/Thermal)
     - Update customer ledger (balance owed/paid)
   - Output: Sale Number, Receipt, Transaction confirmed

2. **Process Refund**
   - Actor: SALES_PERSON (request), ADMIN (approve)
   - Process:
     - Verify sale is eligible for refund
     - Calculate refund amount (full or partial)
     - Create SaleRefund record (status: PENDING)
     - Admin reviews and approves
     - Reverse StockTransactions (restore inventory)
     - Process payment reversal
     - Generate refund receipt
     - Update customer ledger

3. **Sale Return**
   - Similar to refund but customer brings back physical goods
   - Goods received back to warehouse
   - Quality inspection of returned items
   - Stock restored or scrapped (if damaged)

**Data Flow:**
```
POS Terminal Display:
  Customer Selection → Product Search → Add to Cart → Calculate Total
         ↓
  Warehouse Selection (for stock sourcing)
         ↓
  Payment Method (Cash / Credit)
         ↓
  SYSTEM VALIDATION:
    - Check WarehouseStockBalance[warehouse_id][product_id] >= qty
    - Calculate pricing (base price, discount, tax)
         ↓
  TRANSACTION CREATION:
    - Sale record (DRAFT status)
    - SaleItems (line-by-line)
    - StockTransaction ISSUE (deduct from warehouse)
    - Payment record
    - Receipt generation
         ↓
  STATUS UPDATE: DRAFT → COMPLETED
         ↓
  CUSTOMER DISPLAY: Receipt + Change
```

---

### 📦 **Inventory & Stock Management Module**
**Purpose:** Track product quantities across warehouses

**Key Concepts:**

1. **StockBalance (Location-Level)**
   - Aggregated stock per product per location
   - Formula: SUM(WarehouseStockBalance) for all warehouses in location
   - Used for aggregate reporting

2. **WarehouseStockBalance (Warehouse-Level)** ⭐ **[NEW - YOUR REQUIREMENT]**
   - Stock per product per warehouse
   - Fields:
     - `quantity`: Physical count
     - `reservedQuantity`: Allocated for pending orders
     - `availableQuantity`: quantity - reservedQuantity
   - Used for precise stock allocation (e.g., POS sales)

3. **StockTransaction** (Immutable Audit Trail)
   - Every stock movement recorded
   - Type: RECEIPT, ISSUE, TRANSFER, ADJUSTMENT
   - From → To (for transfers)
   - Quantity + Reference (Sale #, PO #, etc.)
   - Timestamp + User ID

4. **StockLedger** (Summary View)
   - Aggregated view of transactions for reporting
   - Used for reconciliation and analysis

**Business Rules:**
- Cannot create ISSUE transaction if quantity unavailable
- TRANSFER moves stock between locations without net change
- ADJUSTMENT corrects discrepancies found during stocktake
- All transactions are immutable (no deletions)

---

### 💳 **Purchase Module**
**Purpose:** Supplier management and procurement

**Workflows:**

1. **Create Purchase Order**
   - Actor: MANAGER
   - Input: Supplier, products, quantities, delivery date
   - Process:
     - Validate supplier exists
     - Calculate total cost
     - Create PurchaseOrder (status: PENDING)
     - Create PurchaseItems (line items)
     - Set delivery schedule
   - Output: PO Number, Supplier notification

2. **Receive Goods**
   - Actor: WAREHOUSE_STAFF
   - Process:
     - Receive shipment at warehouse
     - Count and verify quantities
     - Inspect for damage/quality
     - Update PurchaseOrder status (RECEIVED/PARTIAL)
     - Create StockTransaction RECEIPT (increase WarehouseStockBalance)
     - Generate GRN (Goods Receipt Note)
   - Output: GRN, Stock updated

3. **Purchase Return**
   - Actor: WAREHOUSE_STAFF, MANAGER
   - Process:
     - Create PurchaseReturn (defective goods)
     - Record return shipment
     - Reduce WarehouseStockBalance
     - Create StockTransaction ISSUE (return)
     - Credit memo issued to supplier
   - Output: Return authorization, Stock adjusted

4. **Supplier Payment**
   - Actor: ACCOUNTANT
   - Process:
     - Receive supplier invoice
     - Three-way match: PO + GRN + Invoice
     - Schedule payment
     - Record in Supplier Ledger
     - Create payment record
   - Output: Payment confirmation, Supplier ledger updated

---

### 🏭 **Production Module (MES)**
**Purpose:** Manufacturing execution and planning

**Entities:**
- Plant (factory facility)
- ProductionLine (assembly line/department)
- Machine (equipment)
- BOM (Bill of Materials - recipe for product)
- ProductionOrder (batch manufacturing plan)
- WorkOrder (individual shop floor task)

**Workflows:**

1. **Create Production Order**
   - Actor: MANAGER
   - Input: Product, quantity, deadline
   - Process:
     - Validate product has BOM
     - Calculate total material requirement (BOM explosion)
     - Create MaterialRequest for raw materials
     - Create WorkOrders for each production line
     - Assign to machines and shifts
   - Output: Production Order #, Work Order assignments

2. **Allocate Materials**
   - Actor: WAREHOUSE_STAFF
   - Process:
     - Receive MaterialRequest from production order
     - Pick components from warehouse
     - Create StockTransaction ISSUE (deduct materials)
     - Stage materials at production area
     - Record issue in production order
   - Output: Material issued, Stock deducted

3. **Production Execution** (Shop Floor)
   - Actor: Operators/Technicians
   - Process:
     - Start WorkOrder on assigned machine
     - Record production start time
     - Produce components/products
     - Record quantity completed
     - Log quality samples/inspections
     - Record production end time
   - Data Captured:
     - Start/end times → Calculate labor cost
     - Quantity produced → Calculate material cost
     - Machine used → Calculate overhead
     - Operator → Assign labor

4. **Quality Inspection**
   - Actor: QC Inspector
   - Process:
     - Inspect sample of production
     - Check against specifications
     - Record defects/non-conformances
     - Decision: Pass / Rework / Scrap
   - Output: QC Report, defect tracking

5. **Work Order Completion**
   - Actor: Supervisor/WAREHOUSE_STAFF
   - Process:
     - Finalize production quantities
     - Separate good output from scrap
     - Good output: Receive into Finished Goods warehouse
     - Create StockTransaction RECEIPT (increase FG inventory)
     - Scrap: Create Waste record
   - Output: FG Stock updated, Scrap tracked

6. **Production Order Closure**
   - Actor: MANAGER
   - Process:
     - All work orders completed
     - Total costing calculated
     - Production variance analyzed
     - Status: COMPLETED
   - Output: Production report, Cost data

---

### 💰 **Finance Module**
**Purpose:** Cash, expenses, and financial reporting

**Sub-Modules:**

#### A. **Cash Management** (CASHIER)

Workflows:
1. **Daily Opening Cash Count**
   - Count physical cash at day start
   - Record opening balance
   - Create CashInHand record (status: OPEN)

2. **Record Daily Transactions**
   - CASH_SALE: Customer pays in cash → CashTransaction created
   - PAYMENT_OUT: Operational expense → CashTransaction created
   - REFUND: Customer refund → CashTransaction created
   - ADJUSTMENT: Manual adjustment → CashTransaction created

3. **Daily Closing Cash Count**
   - Count physical cash at day end
   - Record closing balance
   - Update CashInHand (status: COUNTED)

4. **Reconciliation** (ADMIN/ACCOUNTANT)
   - System cash balance vs. Physical count
   - If match: Status = APPROVED
   - If discrepancy: Status = DISPUTED, investigate, adjust
   - Generate cash reconciliation report

**Cash Balance Formula:**
```
Running Balance = Opening + Cash Sales - Refunds - Payments + Adjustments
Expected Closing = Opening + Inflows - Outflows
Variance = Actual Closing - Expected Closing
```

#### B. **Expense Management**

Workflows:
1. **Create Expense Request**
   - Employee submits expense
   - Category: Travel, Meals, Office, Maintenance, etc.
   - Amount + description + receipts
   - Status: PENDING

2. **Manager Approval**
   - MANAGER reviews request
   - Validate business purpose
   - Check policy compliance
   - Approve/Reject (status: APPROVED/REJECTED)

3. **Accountant Processing**
   - ACCOUNTANT records payment
   - Deduct from cash or bank
   - Create voucher
   - Record in Expense Ledger
   - Status: APPROVED

4. **Monthly Expense Report**
   - Aggregate by category
   - Compare to budget
   - Department-wise breakdown
   - Tax implications (if applicable)

#### C. **Costing & Profitability**

**Cost Calculation:**
```
Product Cost = Material Cost + Labor Cost + Overhead

Material Cost = BOM Components' Cost Prices
Labor Cost = (Machine Hours × Hourly Rate) + (Operator Hours × Hourly Rate)
Overhead = Factory Overhead % × (Material + Labor)

Selling Price = User-defined (or Cost + Markup %)
Profit = Selling Price - Product Cost
Profit % = (Profit / Selling Price) × 100
```

**Reports:**
- Daily Profit & Loss
- Product-wise Profitability
- Department-wise Performance
- Waste-related Loss Analysis
- Pricing optimization recommendations

---

### 🔍 **Quality Control Module**
**Purpose:** Ensure product quality at all stages

**Inspection Stages:**
1. **Incoming Inspection** (at purchase receipt)
   - Inspect supplier goods before acceptance
   - Sample inspection or 100% check
   - Accept/Reject decision

2. **In-Process Inspection** (during production)
   - Check intermediate products
   - Ensure specifications met
   - Identify rework/scrap early

3. **Final Inspection** (after production completion)
   - Inspect finished goods
   - Quality sign-off
   - Move to FG warehouse or rework

**Defect Tracking:**
- Defect type, severity, root cause
- Corrective action taken
- Re-inspection after correction
- Cost impact (rework hours, material scrap)

---

### ♻️ **Waste Management Module**
**Purpose:** Track and analyze waste/scrap

**Types:**
1. **Scrap** (material discarded)
   - From production (defective items)
   - From purchased goods (quality rejection)
   - Residual/trim during manufacturing

2. **Rework** (material reprocessed)
   - Defective items returned to production
   - Additional cost recorded
   - Re-inspection required

3. **Hazardous Waste** (special handling)
   - Chemical waste from production
   - Compliant disposal required
   - Regulatory tracking

**Workflows:**
- Record waste occurrence
- Categorize waste type
- Calculate financial impact (loss)
- Track disposal/recycling
- Monthly waste analysis & trends

---

### 📊 **Reporting & Analytics Module**
**Purpose:** Business intelligence and insights

**Report Categories:**

1. **Operational Reports:**
   - Daily sales summary
   - Inventory summary by warehouse
   - Purchase order status
   - Production order status
   - Stocktake variance

2. **Financial Reports:**
   - Daily cash summary
   - Monthly P&L
   - Supplier ledger
   - Customer ledger
   - Expense breakdown

3. **Quality Reports:**
   - Defect trends
   - Quality metrics by line
   - Scrap analysis
   - Rework statistics

4. **Production Reports:**
   - Throughput analysis
   - Cost per unit
   - Machine utilization
   - Labor productivity
   - Waste loss analysis

5. **Compliance Reports:**
   - Audit trail export
   - User activity logs
   - Transaction audit
   - Data integrity reports

---

## 7. Financial Management

### Revenue Cycle

```
┌─────────────────────────────────────────────────────────────┐
│              REVENUE RECOGNITION                            │
└──────────────────────────┬──────────────────────────────────┘
                           ↓
    ┌──────────────────────────────────────────┐
    │  1. SALE CREATED (status: COMPLETED)     │
    │     - Amount recorded in daily sales      │
    │     - Revenue recognized (Cash/Credit)    │
    └──────────┬───────────────────────────────┘
               ↓
    ┌──────────────────────────────────────────┐
    │  2. CASH SALE                             │
    │     - Cash received immediately          │
    │     - CashInHand updated                 │
    │     - Revenue finalized                  │
    └──────────┬───────────────────────────────┘
               ↓
    ┌──────────────────────────────────────────┐
    │  3. CREDIT SALE                          │
    │     - Invoice issued to customer         │
    │     - Customer Ledger: Amount Due        │
    │     - Revenue recognized (accrual basis) │
    │     - Payment: PENDING status            │
    └──────────┬───────────────────────────────┘
               ↓
    ┌──────────────────────────────────────────┐
    │  4. CUSTOMER PAYMENT RECEIVED            │
    │     - Amount logged in CashInHand        │
    │     - Customer Ledger: Paid              │
    │     - Invoice cleared                    │
    │     - Status: COMPLETED                  │
    └──────────────────────────────────────────┘

Discount Impact:
  Sale Amount = (Subtotal × (1 - Discount%)) + Tax
  Revenue Reduced = Discount Amount (cost to company)
```

### Expense Cycle

```
┌─────────────────────────────────────────────────────────────┐
│              EXPENSE RECOGNITION                            │
└──────────────────────────┬──────────────────────────────────┘
                           ↓
    ┌──────────────────────────────────────────┐
    │  1. PURCHASE ORDER CREATED               │
    │     - Liability accrued                  │
    │     - Expected cost recorded             │
    └──────────┬───────────────────────────────┘
               ↓
    ┌──────────────────────────────────────────┐
    │  2. GOODS RECEIVED (GRN Issued)          │
    │     - Inventory asset increased         │
    │     - Supplier Ledger: Amount Due        │
    │     - Expense matched to cost            │
    └──────────┬───────────────────────────────┘
               ↓
    ┌──────────────────────────────────────────┐
    │  3. SUPPLIER INVOICE RECEIVED            │
    │     - Three-way match: PO + GRN + Inv   │
    │     - Payment scheduled                  │
    │     - Supplier Ledger: Payment Due       │
    └──────────┬───────────────────────────────┘
               ↓
    ┌──────────────────────────────────────────┐
    │  4. SUPPLIER PAYMENT MADE                │
    │     - Cash reduced from CashInHand       │
    │     - Supplier Ledger: Paid              │
    │     - Expense finalized                  │
    └──────────────────────────────────────────┘

Cost of Goods Sold (COGS):
  COGS = Opening Inventory + Purchases - Closing Inventory
  
  This is matched to:
  - Production material costs (from material requisitions)
  - Purchased goods sold directly (from purchases)
```

### Profit Calculation

```
Gross Profit = Total Revenue - Cost of Goods Sold (COGS)
Gross Profit % = (Gross Profit / Revenue) × 100

Operating Profit = Gross Profit - Operating Expenses
  (Salaries, Utilities, Maintenance, etc.)

Net Profit = Operating Profit - Taxes
Net Profit % = (Net Profit / Revenue) × 100

Daily P&L:
  ├─ Sales Revenue (Cash + Credit)
  ├─ Less: COGS (materials + labor + overhead)
  ├─ = Gross Profit
  ├─ Less: Operating Expenses
  ├─ Less: Financial Expenses (interest, charges)
  └─ = Net Profit (Loss)
```

---

## 8. Compliance & Audit

### Audit Trail System

**What is Tracked:**
- Every transaction (sale, purchase, payment, stock movement)
- Every user action (create, update, delete, approve, reject)
- Every approval/rejection decision
- Every system change (settings, configurations)

**AuditLog Entity:**
```typescript
{
  id: string,
  entity: string,           // "Sale", "Purchase", "User", etc.
  entityId: string,         // ID of the entity changed
  action: string,           // "CREATE", "UPDATE", "DELETE", "APPROVE"
  userId: string,           // Who made the change
  timestamp: datetime,      // When it happened
  oldValues: JSON,          // Previous state
  newValues: JSON,          // New state
  ipAddress: string,        // Where from
  userAgent: string,        // What device/browser
}
```

**Audit Reports:**
- User activity log (who did what, when)
- Transaction history (complete trail of sale/purchase)
- Approval audit (who approved what, with what authority)
- System change log (configuration modifications)
- Data integrity report (anomalies, unauthorized changes)

### Data Integrity Controls

1. **Immutable Records:**
   - StockTransaction cannot be deleted (only reason can be updated)
   - Sale cannot be deleted, only cancelled
   - Purchase cannot be deleted, only status changed

2. **Approval Workflows:**
   - Refunds must be approved by ADMIN
   - Expenses must be approved by MANAGER then ACCOUNTANT
   - Purchase returns need MANAGER authorization
   - Material transfers need approval

3. **Reconciliation Processes:**
   - Daily cash reconciliation
   - Weekly inventory stocktake
   - Monthly supplier statement reconciliation
   - Quarterly audit review

4. **Exception Handling:**
   - Stock variance investigation (stocktake discrepancies)
   - Payment variance tracking (over/under payments)
   - Unmatched invoices (invoice without PO/GRN)
   - Duplicate transaction detection

---

## 9. Integration Points

### External System Integrations (Potential)

```
┌─────────────────────────────────────────────────────────────┐
│              FDMS INTEGRATION ARCHITECTURE                  │
└──────────────────────────┬──────────────────────────────────┘
                           ↓
    ┌─────────────────────────────────────────────────────────┐
    │  Data Import/Export                                      │
    ├─────────────────────────────────────────────────────────┤
    │  • Bulk Import (Excel CSV)                              │
    │    - Products, Customers, Suppliers, Stock, Prices      │
    │  • Bulk Export (Excel)                                  │
    │    - Sales, Purchases, Inventory, Ledgers              │
    └──────────────┬──────────────────────────────────────────┘
                   ↓
    ┌─────────────────────────────────────────────────────────┐
    │  Banking Integration (Future)                           │
    ├─────────────────────────────────────────────────────────┤
    │  • Bank Statement Feeds                                 │
    │  • Automated Payment Processing                         │
    │  • Reconciliation Automation                            │
    └──────────────┬──────────────────────────────────────────┘
                   ↓
    ┌─────────────────────────────────────────────────────────┐
    │  Government/Regulatory Integration (Future)             │
    ├─────────────────────────────────────────────────────────┤
    │  • Tax Filing (VAT/GST)                                 │
    │  • Customs Declaration (Exports)                        │
    │  • Compliance Reporting                                 │
    └──────────────┬──────────────────────────────────────────┘
                   ↓
    ┌─────────────────────────────────────────────────────────┐
    │  Third-Party Logistics (Future)                         │
    ├─────────────────────────────────────────────────────────┤
    │  • Shipment Tracking                                    │
    │  • Delivery Confirmations                               │
    │  • Cost Integration                                     │
    └──────────────┬──────────────────────────────────────────┘
                   ↓
    ┌─────────────────────────────────────────────────────────┐
    │  E-Commerce Integration (Future)                        │
    ├─────────────────────────────────────────────────────────┤
    │  • Order Synchronization                                │
    │  • Inventory Sync (Real-time Stock Levels)              │
    │  • Order Fulfillment                                    │
    └──────────────────────────────────────────────────────────┘
```

### API Endpoints Summary

| Module | Endpoint | Method | Actor |
|--------|----------|--------|-------|
| **POS Sales** | `/api/pos/sales` | POST | SALES_PERSON |
| | `/api/pos/sales/{id}` | GET | SALES_PERSON, ADMIN |
| | `/api/pos/sales/{id}/refund` | POST | SALES_PERSON → ADMIN |
| **Warehouse** | `/api/stock-transactions` | POST | WAREHOUSE_STAFF |
| | `/api/warehouse-stock-balance` | GET | WAREHOUSE_STAFF, MANAGER |
| **Purchase** | `/api/purchases` | POST | MANAGER |
| | `/api/purchases/{id}/receive` | POST | WAREHOUSE_STAFF |
| | `/api/purchases/{id}/payment` | POST | ACCOUNTANT |
| **Production** | `/api/production-orders` | POST | MANAGER |
| | `/api/work-orders` | POST | PRODUCTION_LINE_MANAGER |
| | `/api/work-orders/{id}/complete` | POST | SUPERVISOR |
| **Finance** | `/api/cash-in-hand` | POST | CASHIER |
| | `/api/cash-in-hand/{id}/approve` | POST | ADMIN |
| | `/api/expenses` | POST | EMPLOYEE |
| | `/api/expenses/{id}/approve` | POST | MANAGER |
| **Reports** | `/api/reports/daily-sales` | GET | SALES_PERSON, ADMIN |
| | `/api/reports/profit-loss` | GET | ACCOUNTANT, ADMIN |
| | `/api/reports/audit-log` | GET | ADMIN |

---

## 10. System Security

### Authentication & Authorization

```
┌─────────────────────────────────────────────────────────────┐
│              AUTHENTICATION FLOW                            │
└──────────────────────────┬──────────────────────────────────┘
                           ↓
    ┌──────────────────────────────────────────┐
    │  1. USER LOGIN                           │
    │  - Email + Password                      │
    │  - Validate against User table           │
    └──────────┬───────────────────────────────┘
               ↓
    ┌──────────────────────────────────────────┐
    │  2. JWT TOKEN GENERATION                 │
    │  - Header: { alg: "HS256", type: "JWT" } │
    │  - Payload:                              │
    │    { email, userId, role, tenantId,     │
    │      iat (issued), exp (expiry) }        │
    │  - Signature: HMAC-SHA256(secret)        │
    │  - Lifetime: 30 minutes (access token)   │
    │           7 days (refresh token)         │
    └──────────┬───────────────────────────────┘
               ↓
    ┌──────────────────────────────────────────┐
    │  3. TOKEN IN HEADERS                     │
    │  Authorization: Bearer <JWT_TOKEN>       │
    │  X-Tenant-Id: <TENANT_ID>                │
    └──────────┬───────────────────────────────┘
               ↓
    ┌──────────────────────────────────────────┐
    │  4. MIDDLEWARE VERIFICATION              │
    │  - Validate JWT signature                │
    │  - Check token expiry                    │
    │  - Extract user info                     │
    │  - Verify tenant context                 │
    └──────────┬───────────────────────────────┘
               ↓
    ┌──────────────────────────────────────────┐
    │  5. ROLE-BASED ACCESS CONTROL (RBAC)     │
    │  - Load user role from User.role         │
    │  - Check permission for requested action │
    │  - Allow/Deny access                     │
    └──────────┬───────────────────────────────┘
               ↓
    ┌──────────────────────────────────────────┐
    │  6. REQUEST EXECUTION                    │
    │  - Authorized → Process request          │
    │  - Unauthorized → 403 Forbidden          │
    │  - Expired token → 401 Unauthorized      │
    └──────────────────────────────────────────┘
```

### Permission Matrix

| Module | ADMIN | MANAGER | SALES_PERSON | CASHIER | WAREHOUSE_STAFF | ACCOUNTANT | VIEWER |
|--------|-------|---------|--------------|---------|-----------------|-----------|--------|
| **POS Sales** | R/W | R | R/W | - | - | R | R |
| **Purchase** | R/W | R/W | - | - | - | R | R |
| **Warehouse** | R/W | R | - | - | R/W | - | R |
| **Production** | R/W | R/W | - | - | R | - | R |
| **Finance** | R/W | R | - | R/W | - | R/W | R |
| **Reports** | R/W | R | R | R | R | R | R |
| **Users** | R/W | - | - | - | - | - | - |
| **Settings** | R/W | - | - | - | - | - | - |

### Data Security Measures

1. **Password Security:**
   - Hashed with bcrypt (salted)
   - Minimum 8 characters
   - Change required on first login
   - Password history (last 5 passwords cannot reuse)

2. **Database Security:**
   - Row-level security (users see only tenant data)
   - Column-level encryption for sensitive data
   - Regular backups with encryption
   - Access logs for database connections

3. **Network Security:**
   - HTTPS/TLS for all API calls
   - CORS (Cross-Origin Resource Sharing) controlled
   - Rate limiting on login attempts (5 failed = lock 15 mins)
   - Request validation (sanitization, parameterized queries)

4. **Audit & Logging:**
   - All changes logged with timestamp + user
   - Sensitive operations require 2-level approval
   - Suspicious activities flagged (multiple failed logins, unusual access times)
   - Monthly security audit reports

---

## 11. Summary: System Consciousness

### The System "Thinks":

1. **Stock Perspective:**
   - "Warehouse A has 100 units of Product X available"
   - "We have insufficient stock in the selected warehouse"
   - "We need to reorder Product Y (stock < min level)"
   - "This warehouse is at 85% capacity - alerts needed"

2. **Financial Perspective:**
   - "Daily sales: $5,000 | COGS: $2,500 | Profit: $2,500 (50%)"
   - "Customer ABC owes $15,000 (30 days overdue)"
   - "Supplier XYZ: Payment due in 5 days for $8,000"
   - "Cash discrepancy: Expected $10,000, Actual $9,950"

3. **Operational Perspective:**
   - "Production Order #PO-123 is 80% complete"
   - "Machine #5 has been running for 4 hours, 2 hours remaining"
   - "Defect rate for Line 2: 2.5% (above 2% target)"
   - "Material shortage for Product Z - 50 units short"

4. **Compliance Perspective:**
   - "User ABC made 15 changes today (unusual)"
   - "Sale #S-1000 refund needs ADMIN approval"
   - "Inventory discrepancy detected - $2,500 variance"
   - "Invoice INV-001 unmatched (no PO received)"

### The System Ensures:

✅ **Traceability:** Every product can be traced back to supplier batch, manufacturing batch, and customer

✅ **Accountability:** Every action logged with user, timestamp, and reason

✅ **Accuracy:** Real-time calculations, multi-step validations, automatic reconciliations

✅ **Compliance:** Audit-ready records, role-based access, approval workflows

✅ **Efficiency:** Automated workflows, one-click approvals, real-time dashboards

---

## Conclusion

The **Factory & Distribution Management System (FDMS)** is a comprehensive ERP platform that brings together:

- **Manufacturing Excellence** (Shop floor to finished goods)
- **Supply Chain Efficiency** (Supplier to customer)
- **Financial Transparency** (Every rupee tracked)
- **Quality Assurance** (Zero-defect commitment)
- **Compliance Readiness** (Audit-trail everything)

By operating as a single integrated system with clear role-based workflows, FDMS eliminates silos, reduces manual errors, and provides real-time visibility into every aspect of operations.

---

**Document Created:** January 29, 2026
**System Version:** 1.0
**Status:** Production Ready
**Last Updated:** January 29, 2026
