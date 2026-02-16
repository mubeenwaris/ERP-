# Factory Distribution System (FDS)

## Final Backend Documentation – Phase‑Wise, Business‑Complete

**Document Version:** 2.0 (Final)

**Prepared By:** Principal Backend Architecture Review

**Audience:** Backend Engineers, Tech Leads, System Architects

**Purpose:** This document is the **single source of truth** for backend implementation. It fully covers **business logic, architecture, data integrity, stock, cost, profit, permissions, and scalability**, and is safe to paste **phase‑by‑phase into Antigravity AI / Cursor**.

---

# 🧭 EXECUTIVE OVERVIEW

This backend powers a **multi‑tenant Factory Distribution System** covering:

* Inventory & Warehousing
* Purchases & Sales (POS)
* Production & Material Flow
* Waste & Quality
* Financial Costing & Profit
* Reporting & Super Admin Control

### Core Architectural Principles

1. **Database‑per‑Tenant (Hard Isolation)**
2. **Single Source of Truth for Stock**
3. **Explicit Financial Events (Revenue & Cost)**
4. **Permission‑Driven Access (RBAC + Dynamic)**
5. **Strict Status Transitions**
6. **No Direct Stock Mutation Outside Ledger**

---

# 🧩 CORE TECH STACK

* **Framework:** NestJS
* **ORM:** Prisma
* **Database:** PostgreSQL
* **Auth:** JWT + bcrypt
* **Multi‑Tenancy:** DB‑per‑Tenant
* **Caching (Phase 6):** Redis

---

# 🏗️ GLOBAL BACKEND STANDARDS (APPLY TO ALL PHASES)

## 1. Authentication Strategy (CRITICAL FIX)

### JWT Payload (Minimal by Design)

```ts
{
  userId: string;
  tenantId: string;
}
```

❗ **Permissions are NOT stored in JWT**

### Permission Resolution Flow

1. Request enters
2. JWT validated
3. Permissions loaded from DB (cached)
4. PermissionGuard validates route access

**Why:** Permission changes must reflect immediately.

---

## 2. Permission Model (Scalable)

### Permission Naming Convention

```
module:action
```

Examples:

* users:create
* sales:complete
* stock:adjust
* production:issue_material

---

## 3. Status Transition Enforcement

Every status‑based entity **must define allowed transitions**.

Example:

```ts
PurchaseOrder:
DRAFT → PENDING → RECEIVED | PARTIAL | CANCELLED
```

Invalid transitions MUST throw 400 errors.

---

## 4. Audit Logging (Extended)

### AuditLog Fields

```
id
actorType: USER | SYSTEM | SUPER_ADMIN
actorId
entityName
entityId
action
oldValue
newValue
timestamp
```

System & Super Admin actions are explicitly logged.

---

## 5. SINGLE SOURCE OF TRUTH — STOCK LEDGER (MANDATORY)

### 🚫 RULE

> No module is allowed to directly update StockBalance

### ✅ Only Allowed Method

```ts
StockLedgerService.recordMovement()
```

### Stock Movement Record

```
id
tenantId
productId
warehouseId
zoneId?
quantity (+ / -)
type (SALE | PURCHASE | WASTE | PRODUCTION | TRANSFER | ADJUSTMENT)
referenceType
referenceId
createdAt
```

This guarantees:

* Accurate inventory
* Reliable audits
* Correct profit calculation

---

## 6. FINANCIAL EVENT SYSTEM (PROFIT FIX)

### FinancialEvent Entity (GLOBAL)

```
id
tenantId
type: REVENUE | COST_PURCHASE | COST_PRODUCTION | COST_WASTE | COST_ADJUSTMENT
amount
productId?
referenceType
referenceId
createdAt
```

### Profit Formula

```
Profit = SUM(REVENUE) - SUM(COST_*)
```

No profit report may bypass this system.

---

# 🟢 PHASE 1 — FOUNDATION (BLOCKING PHASE)

**Goal:** Make system secure, multi‑tenant, permission‑safe

---

## Phase 1 Scope

### Modules

* Authentication
* Multi‑Tenancy
* Users
* Roles & Permissions
* Audit Logs
* Base API Standards

---

## Phase 1 Database Tables

* users
* permissions
* role_permissions
* user_permissions
* custom_roles
* custom_role_permissions
* audit_logs

---

## Phase 1 Business Rules

### Users

* Email unique per tenant
* Soft delete only
* Admin cannot delete self
* Password bcrypt hashed

### Roles

* ADMIN has all permissions
* Permissions resolved dynamically

---

## Phase 1 APIs

### Auth

* POST /api/auth/login
* GET /api/auth/branding
* PUT /api/auth/branding (update branding - logo, name)

### Users

* GET /api/users (with filters: page, limit, role, status, search)
* GET /api/users/:id
* GET /api/users/me
* POST /api/users
* PUT /api/users/:id
* DELETE /api/users/:id (soft delete)
* PUT /api/users/:id/status
* PUT /api/users/:id/password
* PUT /api/users/:id/role
* GET /api/users/:id/permissions

### Permissions

* GET /api/permissions
* GET /api/permissions/modules
* GET /api/permissions/roles/:roleKey
* PUT /api/roles/:roleKey/permissions
* GET /api/custom-roles
* POST /api/custom-roles
* PATCH /api/custom-roles/:id
* DELETE /api/custom-roles/:id

### Audit Logs

* GET /api/audit-logs (with filters: userId, entityName, entityId, action, startDate, endDate, page, limit)

---

## Phase 1 Deliverables

✅ Secure login
✅ Tenant isolation
✅ PermissionGuard
✅ Audit logging

---

# 🟡 PHASE 2 — MASTER DATA & PLANT HIERARCHY

**Goal:** Provide all dropdown & reference data

---

## Phase 2 Modules

* Products
* Categories
* Companies
* UOMs
* Suppliers
* Customers
* Locations
* Plants
* Production Lines
* Machines

---

## Critical Business Rules

### Products

* SKU mandatory & unique
* Ad‑hoc purchase items optional (tenant setting)

### Plants

* Every plant links to a warehouse location

### Machines

* Status: OPERATIONAL | MAINTENANCE | BROKEN

---

## Phase 2 APIs (Complete)

### Products

* GET /api/products (with filters: search, category, status, isActive, page, limit)
* GET /api/products/:id
* POST /api/products
* PATCH /api/products/:id
* DELETE /api/products/:id (soft delete)
* GET /api/products/deleted (soft-deleted products)
* POST /api/products/bulk-import (CSV/Excel import)
* GET /api/products/bulk-import-history (import history with status, errors)

### Categories

* GET /api/categories
* GET /api/categories/:id
* POST /api/categories
* PATCH /api/categories/:id
* DELETE /api/categories/:id

### Companies

* GET /api/companies
* GET /api/companies/:id
* POST /api/companies
* PATCH /api/companies/:id
* DELETE /api/companies/:id

### UOMs (Units of Measure)

* GET /api/uoms
* GET /api/uoms/:id
* POST /api/uoms
* PATCH /api/uoms/:id
* DELETE /api/uoms/:id

### Suppliers

* GET /api/suppliers (with filters: search, page, limit)
* GET /api/suppliers/:id
* POST /api/suppliers
* PATCH /api/suppliers/:id
* DELETE /api/suppliers/:id
* GET /api/suppliers/:id/ledger (supplier ledger with transactions)
* GET /api/suppliers/ledger (all suppliers ledger overview)

### Customers

* GET /api/customers (with filters: search, page, limit)
* GET /api/customers/:id
* POST /api/customers
* PATCH /api/customers/:id
* DELETE /api/customers/:id (soft delete)
* GET /api/customers/deleted (soft-deleted customers)
* GET /api/customers/:id/ledger (customer ledger with transactions, filters: startDate, endDate)
* GET /api/customers/ledger (all customers ledger overview)

### Locations

* GET /api/locations
* GET /api/locations/:id
* POST /api/locations
* PATCH /api/locations/:id
* DELETE /api/locations/:id

### Plants

* GET /api/plants (with filters: search, page, limit)
* GET /api/plants/:id
* POST /api/plants
* PATCH /api/plants/:id
* DELETE /api/plants/:id

### Production Lines

* GET /api/plants/:id/lines
* GET /api/lines/:id
* POST /api/plants/:id/lines
* PATCH /api/lines/:id
* DELETE /api/lines/:id
* GET /api/lines (all lines with filters)

### Machines

* GET /api/lines/:id/machines
* GET /api/machines/:id
* POST /api/lines/:id/machines
* PATCH /api/machines/:id
* DELETE /api/machines/:id
* GET /api/machines (all machines with filters: status, plantId, lineId)

---

## Phase 2 Outcome

✅ POS ready
✅ Purchases ready
✅ Work Orders unblocked

---

# 🔵 PHASE 3 — CORE TRANSACTIONS

**Goal:** Money & stock start moving

---

## Modules

* Purchases
* Sales (POS)
* Payments
* Production (basic)
* Stock Ledger Integration
* Cash in Hand
* Expenses
* Receipts
* Invoice Settings

---

## Transaction Rules

### Purchase Receive

* +Stock
* +Supplier balance
* COST_PURCHASE event

### Sale Complete

* −Stock
* +Customer balance
* REVENUE event

### Production Complete

* −Raw materials
* +Finished goods
* COST_PRODUCTION event

---

## Strict Rules

* All stock changes via StockLedgerService
* All money changes via FinancialEvent
* All operations wrapped in DB transactions

---

## Phase 3 APIs

### Purchases

* GET /api/purchases (with filters: search, supplierId, status, paymentStatus, startDate, endDate, page, limit)
* GET /api/purchases/:id
* POST /api/purchases
* PATCH /api/purchases/:id
* DELETE /api/purchases/:id
* POST /api/purchases/:id/receive (mark as received, with items received quantities)
* GET /api/purchases/draft
* GET /api/purchases/sent
* GET /api/purchases/partial
* GET /api/purchases/completed
* GET /api/purchases/cancelled
* GET /api/purchases/dashboard (summary: totalOrders, pendingOrders, completedOrders, totalValue, totalValueMonth, totalValueYear)
* GET /api/purchases/history (with date filters)
* GET /api/purchases/reports (detailed reports with filters)
* GET /api/purchases/:id/invoice (generate/view invoice)
* GET /api/purchases/supplier-ledger (supplier ledger for purchases)

### Purchase Returns

* GET /api/purchases/returns (with filters)
* GET /api/purchases/returns/:id
* POST /api/purchases/returns
* PATCH /api/purchases/returns/:id

### Sales (POS)

* GET /api/pos/sales (with filters: locationId, customerId, startDate, endDate, page, limit)
* GET /api/pos/sales/:id
* POST /api/pos/sales (create sale with items, payments, discounts, tax)
* PATCH /api/pos/sales/:id (edit sale - only if not completed)
* GET /api/pos/sales/daily-summary (summary for a date: transactionCount, totalSales, totalAmount, totalDiscount, totalTax)
* GET /api/pos/sales/hourly-report (hourly breakdown for a date)
* GET /api/pos/sales/history (sales history with filters)
* GET /api/pos/sales/reports (detailed reports)
* GET /api/pos/sales/credit-sales (credit sales list)

### POS Returns

* GET /api/pos/returns (with filters)
* GET /api/pos/returns/:id
* POST /api/pos/returns
* PATCH /api/pos/returns/:id

### Sales Orders (Non-POS)

* GET /api/sales (with filters)
* GET /api/sales/:id
* POST /api/sales
* PATCH /api/sales/:id
* DELETE /api/sales/:id

### Cash in Hand

* GET /api/cash-in-hand/balance (get balance for location and date)
* POST /api/cash-in-hand/open (open cash register for a location/date)
* POST /api/cash-in-hand/count (count cash - physical count vs system balance)
* GET /api/cash-in-hand/transactions (transactions for location, date range)
* POST /api/cash-in-hand/adjust (adjust cash balance with reason)

### Expenses

* GET /api/expenses (with filters: categoryId, locationId, status, paymentMethod, startDate, endDate, page, limit, search)
* GET /api/expenses/:id
* POST /api/expenses
* PATCH /api/expenses/:id
* DELETE /api/expenses/:id
* POST /api/expenses/:id/approve (approve/reject expense)
* POST /api/expenses/:id/pay (mark expense as paid)
* GET /api/expenses/categories
* POST /api/expenses/categories
* PATCH /api/expenses/categories/:id
* DELETE /api/expenses/categories/:id
* GET /api/expenses/reports (expense reports with grouping, filters)

### Receipts

* POST /api/receipts/generate/:saleId (generate receipt PDF, format query param: PDF)
* GET /api/receipts/:id/download (download receipt PDF)
* GET /api/receipts/:id (get receipt data)

### Invoice Settings

* GET /api/invoice-settings (get invoice/receipt settings)
* PATCH /api/invoice-settings (update invoice/receipt settings: page settings, header, content, footer, colors)

---

## Phase 3 Outcome

✅ Real inventory
✅ Real sales
✅ Real accounting
✅ Cash management
✅ Expense tracking
✅ Receipt generation

---

# 🟣 PHASE 4 — INVENTORY, BATCHES & LEDGERS

**Goal:** Deep inventory control

---

## Modules

* Warehouses & Zones
* Transfers
* Stocktakes
* Batch Tracking
* Customer & Supplier Ledgers
* Stock Balances
* Stock Transactions
* Reorder Management
* Warehouse Stock Management

---

## Batch Rules

* FIFO enforced
* Expiry tracked
* Expired stock blocked for sale

---

## Ledger Rules

* Ledger is derived from FinancialEvent + StockLedger
* Never manually edited

---

## Phase 4 APIs

### Warehouses

* GET /api/warehouses (with filters: search, warehouseType, status, locationId, managerId, isActive, page, limit)
* GET /api/warehouses/:id
* POST /api/warehouses
* PATCH /api/warehouses/:id
* DELETE /api/warehouses/:id
* GET /api/warehouses/:id/stats (warehouse statistics: capacity, zones, stock, alerts)
* GET /api/warehouses/:id/stock (stock summary for warehouse)
* GET /api/warehouses/:id/capacity (capacity information)
* GET /api/warehouses/:id/alerts (capacity alerts)
* PATCH /api/warehouses/:id/status (update status: ACTIVE, INACTIVE, MAINTENANCE, FULL)
* PATCH /api/warehouses/:id/capacity (update capacity)
* PATCH /api/warehouses/:id/manager (assign manager)
* DELETE /api/warehouses/:id/manager (remove manager)

### Zones

* GET /api/warehouses/:warehouseId/zones
* GET /api/warehouses/:warehouseId/zones/:zoneId
* POST /api/warehouses/:warehouseId/zones
* PATCH /api/warehouses/:warehouseId/zones/:zoneId
* DELETE /api/warehouses/:warehouseId/zones/:zoneId
* GET /api/zones (all zones with filters)

### Warehouse Stock

* GET /api/warehouse-stock (overview with filters: warehouseId, zoneId, productId, page, limit)
* GET /api/warehouse-stock/warehouses (stock grouped by warehouse)
* GET /api/warehouse-stock/zones (stock grouped by zone)
* GET /api/warehouse-stock/transactions (stock transactions with filters)
* GET /api/warehouse-stock/alerts (capacity alerts across warehouses)

### Stock Balances

* GET /api/stock/balances (with filters: productId, warehouseId, zoneId, page, limit)
* GET /api/stock/balances/:id
* PATCH /api/stock/balances/:id (adjust stock - must use StockLedgerService)

### Stock Transactions

* GET /api/stock/transactions (with filters: productId, warehouseId, type, startDate, endDate, page, limit)

### Stocktake

* GET /api/stocktake (with filters: status, warehouseId, page, limit)
* GET /api/stocktake/:id
* POST /api/stocktake
* PATCH /api/stocktake/:id
* POST /api/stocktake/:id/complete (complete stocktake, create adjustments)

### Reorder

* GET /api/reorder (products below reorder level)
* GET /api/stock/reorder (same as above)

### Batches

* GET /api/batches (with filters: productId, warehouseId, zoneId, status, expiringDays, search, page, limit, sortBy, sortOrder)
* GET /api/batches/:id
* POST /api/batches (create batch - usually via purchase receive)
* PATCH /api/batches/:id
* GET /api/batches/expiring (expiring batches with days filter)

### Material Transfers

* GET /api/material-transfers (with filters: status, fromWarehouseId, toWarehouseId, page, limit)
* GET /api/material-transfers/:id
* POST /api/material-transfers
* PATCH /api/material-transfers/:id
* POST /api/material-transfers/:id/complete (complete transfer)

### Material Requests

* GET /api/material-requests (with filters: status, priority, requestedBy, plantId, warehouseId, dateFrom, dateTo, page, limit, search)
* GET /api/material-requests/:id
* POST /api/material-requests
* PATCH /api/material-requests/:id
* POST /api/material-requests/:id/approve (approve request)
* POST /api/material-requests/:id/reject (reject request)
* POST /api/material-requests/:id/release (release materials)
* POST /api/material-requests/:id/complete (complete request)

### Material Receiving

* GET /api/factory-receiving (with filters: status, supplierId, warehouseId, page, limit)
* GET /api/factory-receiving/:id
* POST /api/factory-receiving
* PATCH /api/factory-receiving/:id
* POST /api/factory-receiving/:id/accept (accept received materials)
* POST /api/factory-receiving/:id/reject (reject received materials)

---

# 🟠 PHASE 5 — REPORTS & PROFIT

**Goal:** Business intelligence

---

## Modules

* Sales Reports
* Purchase Reports
* Inventory Reports
* Stock Movement Reports
* Profit & Margin Reports
* Factory Reports
* Expense Reports
* Dashboard Metrics

---

## Reports

* Sales (daily, monthly, by product, by location, hourly)
* Purchases (by supplier, by product, by date range)
* Inventory valuation
* Stock movements
* Profit & margins (daily, monthly, by product, by plant)
* Factory production reports
* Factory material reports
* Factory quality reports
* Factory waste reports
* Factory warehouse reports
* Factory costing reports

---

## Dashboard Metrics

* Total revenue
* Total cost
* Net profit
* Low stock alerts
* Total products
* Total stock value
* Total stock quantity
* Pending purchases
* Completed purchases
* Total suppliers
* Factory stats (warehouses, zones, alerts, capacity)

---

## Phase 5 APIs

### Dashboard

* GET /api/dashboard (main dashboard metrics)
* GET /api/dashboard/factory (factory dashboard metrics)

### Profit Reports

* GET /api/profit (overview with date range)
* GET /api/profit/daily (daily profit breakdown)
* GET /api/profit/monthly (monthly profit breakdown)
* GET /api/profit/product (profit by product)
* GET /api/profit/plant (profit by plant)
* GET /api/factory/profit (factory profit overview)

### Factory Reports

* GET /api/factory/reports (reports dashboard)
* GET /api/factory/reports/production (production reports)
* GET /api/factory/reports/material (material reports)
* GET /api/factory/reports/quality (quality reports)
* GET /api/factory/reports/waste (waste reports)
* GET /api/factory/reports/warehouse (warehouse reports)

### Factory Costing

* GET /api/factory/costing (costing dashboard)
* GET /api/factory/costing/reports (costing reports)

---

# ⚫ PHASE 6 — HARDENING & SCALE

**Goal:** Enterprise readiness

---

## Modules

* Production Orders
* Work Orders
* BOM (Bill of Materials)
* Quality Control
* Waste Management
* Super Admin
* Settings & Configuration

---

## Phase 6 APIs

### Production Orders

* GET /api/production-orders (with filters: status, plantId, productionLineId, productId, priority, search, page, limit)
* GET /api/production-orders/:id
* POST /api/production-orders
* PATCH /api/production-orders/:id
* DELETE /api/production-orders/:id
* POST /api/production-orders/:id/start (start production)
* POST /api/production-orders/:id/complete (complete production)
* POST /api/production-orders/:id/cancel (cancel production)

### Work Orders

* GET /api/work-orders (with filters: status, plantId, priority, search, page, limit)
* GET /api/work-orders/:id
* POST /api/work-orders
* PATCH /api/work-orders/:id
* DELETE /api/work-orders/:id
* GET /api/work-orders/schedule (work order schedule view)

### BOM (Bill of Materials)

* GET /api/bom (with filters: status, productId, page, limit)
* GET /api/bom/:id
* POST /api/bom
* PATCH /api/bom/:id
* DELETE /api/bom/:id

### Quality Control

* GET /api/quality-control/inspections (with filters: status, productId, batchId, page, limit)
* GET /api/quality-control/inspections/:id
* POST /api/quality-control/inspections
* PATCH /api/quality-control/inspections/:id
* DELETE /api/quality-control/inspections/:id

### Waste Management

* GET /api/waste-management (with filters: type, productId, warehouseId, dateFrom, dateTo, page, limit)
* GET /api/waste-management/:id
* POST /api/waste-management
* PATCH /api/waste-management/:id
* DELETE /api/waste-management/:id

### Settings

* GET /api/settings/account (account settings)
* PATCH /api/settings/account (update account settings)

### Super Admin APIs

* POST /api/super-admin/auth/login (super admin login)
* GET /api/super-admin/tenants (with filters: page, limit, search, isActive, isSuspended, subscriptionType)
* GET /api/super-admin/tenants/deleted
* GET /api/super-admin/tenants/:id
* POST /api/super-admin/tenants
* PATCH /api/super-admin/tenants/:id
* DELETE /api/super-admin/tenants/:id
* GET /api/super-admin/tenants/:id/users/:email/password (get tenant user password)
* POST /api/super-admin/tenants/:id/users/:email/password (update tenant user password)
* GET /api/super-admin/subscriptions (with filters)
* GET /api/super-admin/subscriptions/:id
* POST /api/super-admin/subscriptions
* PATCH /api/super-admin/subscriptions/:id
* GET /api/super-admin/payments (with filters: page, limit, subscriptionId, tenantId, paymentMethod, status, startDate, endDate)
* GET /api/super-admin/payments/:id
* POST /api/super-admin/payments
* PATCH /api/super-admin/payments/:id
* GET /api/super-admin/analytics (analytics dashboard)

---

## Enhancements

* Redis caching
* DB indexing
* Rate limiting
* Security headers
* Monitoring & tracing

---

# ✅ FINAL GUARANTEES

If this document is followed:

* ❌ No stock corruption
* ❌ No profit mismatch
* ❌ No permission leakage
* ❌ No tenant data leaks

✔️ System is scalable
✔️ System is auditable
✔️ System is production‑safe

---

---

# 📋 FRONTEND-BACKEND GAP ANALYSIS SUMMARY

## Gaps Identified and Resolved

### Phase 1 Additions
* ✅ Added branding update API (PUT /api/auth/branding)
* ✅ Added user permissions endpoint (GET /api/users/:id/permissions)
* ✅ Added audit logs API with comprehensive filters

### Phase 2 Additions
* ✅ Expanded Products API with bulk import, import history, deleted products
* ✅ Added complete CRUD for Categories, Companies, UOMs
* ✅ Added Supplier and Customer ledger endpoints
* ✅ Added Production Lines and Machines APIs with full CRUD
* ✅ Added comprehensive filtering to all master data endpoints

### Phase 3 Additions
* ✅ Added Purchase Dashboard summary endpoint
* ✅ Added Purchase Returns APIs
* ✅ Added comprehensive POS Sales APIs (daily summary, hourly reports, credit sales)
* ✅ Added POS Returns APIs
* ✅ Added Sales Orders (non-POS) APIs
* ✅ Added Cash in Hand management APIs (open, count, balance, transactions, adjust)
* ✅ Added Expenses APIs with categories and approval workflow
* ✅ Added Receipt generation and download APIs
* ✅ Added Invoice Settings APIs

### Phase 4 Additions
* ✅ Added comprehensive Warehouse APIs (stats, stock, capacity, alerts, manager assignment)
* ✅ Added Zones APIs
* ✅ Added Warehouse Stock management APIs (overview, by warehouse, by zone, transactions, alerts)
* ✅ Added Stock Balances and Stock Transactions APIs
* ✅ Added Stocktake APIs with completion workflow
* ✅ Added Reorder management APIs
* ✅ Added Batches APIs with expiring batches filter
* ✅ Added Material Transfers, Requests, and Receiving APIs with status workflows

### Phase 5 Additions
* ✅ Added Dashboard APIs (main and factory dashboards)
* ✅ Added comprehensive Profit Reports (daily, monthly, by product, by plant)
* ✅ Added Factory Reports APIs (production, material, quality, waste, warehouse)
* ✅ Added Factory Costing APIs

### Phase 6 Additions
* ✅ Added Production Orders APIs with status transitions
* ✅ Added Work Orders APIs with scheduling
* ✅ Added BOM APIs
* ✅ Added Quality Control Inspections APIs
* ✅ Added Waste Management APIs
* ✅ Added Settings APIs
* ✅ Added complete Super Admin APIs (tenants, subscriptions, payments, analytics)

## Response Format Requirements

All list endpoints must return:
```json
{
  "data": [...],
  "meta": {
    "total": number,
    "page": number,
    "limit": number,
    "totalPages": number
  }
}
```

All detail endpoints must return the entity object directly.

## Filtering Requirements

All list endpoints support:
* `page` and `limit` for pagination
* `search` for text search (where applicable)
* Status filters (where applicable)
* Date range filters (where applicable)
* Related entity filters (e.g., `supplierId`, `customerId`, `warehouseId`)

## Status Transition Requirements

All entities with status fields must:
* Define allowed status transitions
* Validate transitions on update
* Return 400 error for invalid transitions
* Support status-specific filtering

---

**END OF FINAL BACKEND DOCUMENTATION**

**The existing backend-planning.md has been updated to fully support the current frontend requirements, while preserving the original phase-wise plan.**
