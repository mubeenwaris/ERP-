# End-to-End UI Test – Purchase → Warehouse → Production → Warehouse Stock → Sales → Profit

**Role:** Senior ERP QA / UAT Tester (ADMIN access)  
**Scope:** Validate end-to-end ERP business cycle via UI only – no backend tools

---

## 0. PREREQUISITES & TEST DATA

- **User**
  - ADMIN user with full permissions
- **Master Data**
  - At least 1 **Supplier**
  - At least 1 **Customer**
  - Products:
    - `Raw Material A` (costed, active)
    - `Raw Material B` (costed, active)
    - `Finished Product X` (active)
  - At least 1 **Location** mapped to a warehouse
  - At least 1 **Warehouse** (storage)
  - At least 1 **Plant** and **Production Line**
  - A **BOM** for `Finished Product X` using `Raw Material A/B`

---

## 1. PURCHASE STAGE – PURCHASE ORDER CREATION & APPROVAL

### 1.1 Module Analysis

- **Modules involved**
  - `Purchases → Purchase Orders` (`/dashboard/purchases`)
  - `Material Management → Material Receiving` (used in next stage)
  - `Master Data → Suppliers`, `Products`, `Locations`

- **Required entities**
  - Supplier, raw material products, delivery location/warehouse

- **UI Preconditions**
  - Able to login as ADMIN and reach `/dashboard`
  - Supplier and products exist and are **Active**

### 1.2 UI Test Steps

1. **Login**
   1. Go to `/auth/login`
   2. Enter valid ADMIN email, Tenant ID, password
   3. Click **“Sign In”**
   4. **Expect:** Redirect to `/dashboard` with main dashboard visible

2. **Create Purchase Order**
   1. Navigate: **Sidebar → Purchases → Purchase Orders**
   2. Click **“Create PO”**
   3. In the form:
      - **Supplier:** select existing supplier (e.g. `ABC Raw Materials Ltd`)
      - **Location:** select the receiving location
      - **Items:**
        - Click **“Add Item”**
        - Item 1:
          - **Product:** `Raw Material A`
          - **Quantity:** `1000`
          - **Unit Price:** `10.00`
        - Click **“Add Item”** again
        - Item 2:
          - **Product:** `Raw Material B`
          - **Quantity:** `500`
          - **Unit Price:** `15.00`
      - Verify:
        - **Subtotal** = `10,000 + 7,500 = 17,500`
        - **Tax Rate**: enter e.g. `5`
        - **Tax / Total Amount** auto-calculated
      - **Notes:** “Raw materials for test production batch”
   4. Click **“Save as Draft”** or **“Submit”** (depending on UI)

3. **Approve Purchase Order**
   1. From Purchase Orders list, locate the newly created PO
   2. Click its row to open details
   3. Verify:
      - Supplier, items, totals are correct
      - Status = **DRAFT** or equivalent
   4. Click **“Approve”**
   5. Confirm in any modal dialog

### 1.3 UI Verification Points

- **After creation**
  - PO appears in list with:
    - Correct **PO Number**
    - Correct **Supplier**, **Total Amount**
    - Status = **DRAFT / PENDING**
  - Status filters:
    - PO appears in **Draft** or equivalent view

- **After approval**
  - PO detail shows **Status = APPROVED / SENT**
  - In status-filtered views:
    - Not visible under DRAFT anymore
    - Visible under **Sent / Approved / Open** view
  - No stock change yet:
    - If you check `Warehouse Stock`, quantities for `Raw Material A/B` should **not** have increased yet

### 1.4 PASS / FAIL Criteria

- **PASS**
  - Tester can:
    - Create PO with at least two lines
    - See correct computed totals
    - Change PO from **DRAFT → APPROVED/SENT** via UI buttons only
  - Status transitions immediately visible in both details and list filters

- **FAIL**
  - No **Create PO** button or form fails without clear errors
  - Approve button not available for DRAFT PO while logged in as ADMIN
  - Status does not change or PO displays under wrong filters
  - Need to manually change status via backend/DB to continue flow

---

## 2. RECEIVING STAGE – GOODS RECEIPT & WAREHOUSE STOCK UPDATE

### 2.1 Module Analysis

- **Modules involved**
  - `Material Management → Material Receiving` (`/dashboard/factory/receiving`)
  - `Warehouse Management → Warehouse Stock`
  - `Warehouse Management → Batches`
  - `Purchases → Purchase Orders` (for linkage)

- **Required entities**
  - An **APPROVED/SENT Purchase Order** from Stage 1
  - A **Warehouse** to receive into

- **UI Preconditions**
  - The PO from Stage 1 is visible and status is **APPROVED / SENT**
  - At least one storage warehouse exists

### 2.2 UI Test Steps

1. **Create Material Receiving**
   1. Navigate: **Material Management → Material Receiving → All Receiving**
   2. Click **“Create Receiving”**
   3. In the form:
      - **Warehouse:** select main storage warehouse
      - **Supplier:** same supplier as PO
      - **Purchase Order:** select previously created PO, if field is available
      - **Received Date:** today
      - **Items:**
        - Line 1:
          - **Material:** `Raw Material A`
          - **Ordered Qty:** auto-filled from PO (if linkage works)
          - **Received Qty:** `1000`
          - **Accepted Qty:** `1000`
          - **Rejected Qty:** `0`
          - **Batch Number:** `BATCH-A-001`
          - **Mfg Date / Expiry Date:** set realistic dates
        - Line 2:
          - **Material:** `Raw Material B`
          - **Ordered Qty:** from PO
          - **Received Qty:** `500`
          - **Accepted Qty:** `500`
          - **Rejected Qty:** `0`
          - **Batch Number:** `BATCH-B-001`
          - **Mfg Date / Expiry Date:** set realistic dates
   4. Click **“Save” / “Submit”**
   5. Note the **Receiving Number** for reference

2. **Approve Receiving**
   1. From **All Receiving**, click the new record
   2. Verify status = **PENDING**
   3. Click **“Approve”**
   4. Confirm in dialog

3. **(If applicable) Complete / Finalize Receiving**
   - If UI has explicit **“Complete” / “Finalize”**:
     1. After approval, click **“Complete”**
     2. Confirm finalization
     3. Verify final status = **APPROVED / COMPLETED**

### 2.3 UI Verification Points

- **Receiving UI**
  - New receiving appears in list with:
    - Correct Supplier, Warehouse
    - Status transitions: **PENDING → APPROVED → COMPLETED** (depending on design)
  - PO link (if present) shows the PO number from Stage 1

- **Warehouse stock**
  1. Navigate: **Warehouse Management → Warehouse Stock → Stock by Warehouse**
  2. Select receiving warehouse
  3. Expect:
     - `Raw Material A`: quantity increased by +1000
     - `Raw Material B`: quantity increased by +500
  4. **Batches:**
     - Navigate: **Warehouse Management → Batches → All Batches**
     - Expect:
       - `BATCH-A-001` with quantity 1000, status ACTIVE, correct expiry
       - `BATCH-B-001` with quantity 500, status ACTIVE, correct expiry

- **Error conditions**
  - If you try to approve with missing mandatory batch fields or invalid quantities:
    - UI must show validation errors and **block** approval

### 2.4 PASS / FAIL Criteria

- **PASS**
  - Receiving created and approved through UI
  - Stock for `Raw Material A/B` increases by accepted quantity
  - Batches created and visible with correct information
  - Linked PO shows as at least partially or fully received (if UI provides such status)

- **FAIL**
  - Approval/Completion does not update Warehouse Stock
  - No batch records created despite batch input
  - Quantities in stock do not match accepted quantities
  - Progression requires non-UI intervention

---

## 3. PRODUCTION STAGE – PRODUCTION ORDER & RAW MATERIAL CONSUMPTION

### 3.1 Module Analysis

- **Modules involved**
  - `Production → Production Orders` (`/dashboard/production-orders`)
  - `Production → BOM`
  - `Warehouse Management → Warehouse Stock`
  - `Quality & Control → Waste Management` (optional)

- **Required entities**
  - Finished product `Finished Product X`
  - BOM that defines consumption of `Raw Material A/B` per unit of `Finished Product X`
  - Plant and Production Line
  - Raw material stock available in warehouse (from Stage 2)

- **UI Preconditions**
  - `Finished Product X` and BOM exist
  - Plant and line are active
  - Sufficient `Raw Material A/B` in warehouse

### 3.2 UI Test Steps

1. **Create Production Order**
   1. Navigate: **Production → Production Orders → All Orders**
   2. Click **“Create Order”**
   3. Fill:
      - **Product:** `Finished Product X`
      - **Planned Quantity:** `100`
      - **Plant:** main plant
      - **Production Line:** valid line
      - **Planned Start Date:** today
      - **Planned End Date:** tomorrow
      - **Priority:** `HIGH`
      - **Notes:** reference receiving number from Stage 2
   4. Click **“Create Order”**
   5. Verify new production order appears in list as **PLANNED / DRAFT**

2. **Start Production**
   1. Click the production order row to open details
   2. Verify:
      - Product, quantity, plant, line, dates correct
      - Status = **PLANNED**
   3. Click **“Start Production”**
   4. Confirm
   5. Expect:
      - Status = **IN_PROGRESS**
      - Actual Start Date set to today

3. **Complete Production**
   1. On the same order detail (status = IN_PROGRESS)
   2. Click **“Complete Order”**
   3. In completion dialog (if any):
      - **Actual Quantity Produced:** `95`
      - **Waste Quantity:** `5` (if field exists)
      - Completion notes
   4. Confirm completion

### 3.3 UI Verification Points

- **Status transitions**
  - Production Order detail shows:
    - **PLANNED → IN_PROGRESS → COMPLETED**
  - Only valid actions visible at each status (Start only for PLANNED, Complete only for IN_PROGRESS)

- **Finished goods stock**
  1. Navigate: **Warehouse Stock → Stock by Warehouse**
  2. Select production output/dispatch warehouse
  3. Expect:
     - `Finished Product X` quantity increased by **+95**

- **Raw material consumption**
  1. Before completion, note `Raw Material A/B` balances
  2. After completion:
     - `Raw Material A/B` quantities reduced by amounts consistent with BOM × 95 units
  3. Navigate: **Warehouse Stock → Stock Transactions**
     - Filter by `Raw Material A/B`
     - Expect **OUT / PRODUCTION** or equivalent reference linked to the production order

- **Waste record (if applicable)**
  - Navigate: **Quality & Control → Waste Management → All Records**
  - Expect new waste entry for 5 units, mapped to `Finished Product X` or raw materials as per UI design

### 3.4 PASS / FAIL Criteria

- **PASS**
  - Production order can be created, started, completed from UI
  - Completing production:
    - Increases finished goods stock by produced quantity
    - Decreases raw materials in line with BOM
  - Waste (if recorded in UI) appears correctly

- **FAIL**
  - No **Start Production** or **Complete Order** buttons at valid states
  - Stock for `Finished Product X` does not change after completion
  - Raw materials remain unchanged despite completion
  - Tester must correct stock by manual adjustments

---

## 4. WAREHOUSE STOCK STAGE – POST‑PRODUCTION STOCK AVAILABILITY

### 4.1 Module Analysis

- **Modules involved**
  - `Warehouse Management → Warehouse Stock` (Overview, By Warehouse, Transactions)
  - `Warehouse Management → Batches`
  - `Distribution Management Dashboard` (optional, for summary checks)

- **Required entities**
  - Completed receiving (Stage 2)
  - Completed production order (Stage 3)

- **UI Preconditions**
  - All previous steps completed successfully

### 4.2 UI Test Steps

1. **Check Overall Stock**
   1. Navigate: **Warehouse Management → Warehouse Stock → Stock Overview**
   2. Verify:
      - Total stock value and quantity > 0
      - Cards or summary reflect presence of raw and finished goods

2. **Check Stock by Warehouse**
   1. Click **“Stock by Warehouse”**
   2. Select relevant warehouse
   3. Confirm:
      - `Raw Material A/B` show reduced balances
      - `Finished Product X` shows 95 units (before sale)

3. **Review Stock Transactions**
   1. Navigate: **Warehouse Stock → Stock Transactions**
   2. Filter by:
      - **Product:** `Raw Material A`
      - **Date:** today
   3. Expect:
      - IN from **Receiving** (Stage 2)
      - OUT from **Production** (Stage 3)
   4. Repeat filter for:
      - `Finished Product X` to see IN from Production

4. **Review Batches**
   1. Navigate: **Warehouse Management → Batches → All Batches**
   2. Confirm:
      - Raw material batch quantities reduced vs receiving stage
      - Finished good batches (if created) exist and match production completion

### 4.3 UI Verification Points

- **Data consistency**
  - For each product:  
    `Opening Stock + Receipts − Consumption − Sales = Current Stock`
  - Transactions list fully explains each change (no unexplained jumps)

- **Usability**
  - Filters and pagination work
  - No negative or obviously invalid quantities

### 4.4 PASS / FAIL Criteria

- **PASS**
  - Tester can:
    - See stock per warehouse and per product
    - Trace each change via stock transactions
  - Balances logically match receiving + production steps

- **FAIL**
  - No way to view stock by warehouse or by product in UI
  - Transactions view missing or incomplete so that movements cannot be traced
  - Balances clearly incorrect vs previous steps

---

## 5. SALES STAGE – SALES ORDER, DISPATCH & STOCK CONSUMPTION

### 5.1 Module Analysis

- **Modules involved**
  - `Sales → Sales Orders` (`/dashboard/sales`)
  - `Sales → Customers`
  - `Warehouse Management → Warehouse Stock`, `Transactions`
  - (Optional) Receipt/Invoice / POS modules

- **Required entities**
  - Active customer
  - `Finished Product X` with available stock (≥ 50 units)
  - Pricing configured

- **UI Preconditions**
  - Customer exists or can be created
  - Warehouse stock for `Finished Product X` is 95 units (or known quantity)

### 5.2 UI Test Steps

1. **Create Customer (if needed)**
   1. Navigate: **Sales → Customers**
   2. Click **“Add Customer”**
   3. Fill:
      - Name: `Test Customer ABC`
      - Contact, Email, Phone, Address
      - Status: **Active**
   4. Click **“Save”**

2. **Create Sales Order**
   1. Navigate: **Sales → Sales Orders → Sales Orders**
   2. Click **“Create Sale”**
   3. Fill:
      - **Customer:** `Test Customer ABC`
      - **Location:** sales location mapped to warehouse
      - **Sale Date:** today
      - **Items:**  
        - Product: `Finished Product X`  
        - Quantity: `50`  
        - Unit Price: `150.00`
      - Verify **Subtotal**, **Discount** (if any), **Tax**, **Total**
      - Select payment method, add notes
   4. Click **“Create Sale / Submit”**

3. **(If applicable) Complete / Dispatch / Invoice**
   - If the flow separates order creation and completion:
     1. Open the new sale detail
     2. Click **“Complete” / “Dispatch / Invoice”**
     3. Confirm
   - If sale is completed on creation, no extra action required

### 5.3 UI Verification Points

- **Sales Order data**
  - In list:
    - New row with order number, customer, total, date
    - Status = **COMPLETED / CONFIRMED / PAID** depending on design
  - In detail:
    - 1 line for `Finished Product X`, quantity 50, correct pricing

- **Stock reduction**
  1. Before sale, note stock for `Finished Product X` in **Stock by Warehouse**
  2. After sale:
     - Quantity = previous value − 50 (e.g., 95 → 45)
  3. Stock Transactions:
     - Filter by product: `Finished Product X`
     - Expect OUT transaction:
       - Quantity = `-50`
       - Reference Type = SALE / POS
       - Reference ID = sale number

- **Over-selling validation**
  - Attempt to create a sale with quantity **greater** than available stock
  - Expect:
    - Validation / error message “Insufficient stock”
    - Submission blocked

- **Batches (if visible in UI)**
  - Confirm sale consumption applied to batch(es) used (FIFO or manually chosen)
  - Batches list shows reduced quantities

### 5.4 PASS / FAIL Criteria

- **PASS**
  - Sales order can be created and (if applicable) completed entirely via UI
  - Sale decreases warehouse stock for `Finished Product X` by sold quantity
  - System prevents selling more than available stock
  - Transactions clearly trace sale-driven stock OUT

- **FAIL**
  - Sale creation does not reduce stock
  - System allows overselling without error
  - No link between sales and warehouse stock in visible UI
  - Manual stock adjustments required to keep inventory correct

---

## 6. PROFIT, COGS & INVENTORY VALUATION STAGE

### 6.1 Module Analysis

- **Modules involved**
  - `Profit → Profit Overview / Daily Profit / Product Profit` (`/dashboard/profit`)
  - `Costing & Reports → Factory Reports / Costing`
  - Main `Dashboard` financial metrics
  - `System → Audit Logs` (for traceability)

- **Required entities**
  - At least one:
    - Completed **Purchase + Receiving**
    - Completed **Production Order**
    - Completed **Sales Order**
  - All within same date or known date range

- **UI Preconditions**
  - All previous stages completed
  - Date filters for reports include today

### 6.2 UI Test Steps

1. **Profit Overview**
   1. Navigate: **Profit → Profit Overview → Overview**
   2. Verify cards:
      - **Total Revenue**
      - **Total Cost**
      - **Net Profit**
      - **Profit Margin**
   3. Confirm values are non-zero and reflect recent sale and costs (approximate)

2. **Daily Profit**
   1. Navigate: **Profit → Daily Profit**
   2. Select today’s date
   3. Expect:
      - Sales total ≈ revenue from your test sale (e.g. 7,500)
      - Costs include purchases/production
      - Net profit is computed

3. **Product Profit**
   1. Navigate: **Profit → Product Profit**
   2. Search for `Finished Product X`
   3. Verify:
      - Revenue = sold quantity × selling price
      - COGS / Cost = based on system costing (FIFO or similar)
      - Profit & Margin shown

4. **Inventory Valuation / Costing Reports**
   1. Navigate: **Factory Reports → Inventory / Costing / Stock valuation** (as available)
   2. Filter by:
      - Product, Warehouse, Date
   3. Verify:
      - Remaining stock valuation = current quantity × per-unit cost
      - Totals consistent with profit and stock reports

5. **Audit Logs**
   1. Navigate: **System → Audit Logs**
   2. Filter by today’s date
   3. Confirm:
      - Entries for:
        - Purchase Order creation & approval
        - Material Receiving creation & approval
        - Production Order creation, start, complete
        - Sales Order creation (and completion if separate)
        - Stock movements where applicable

### 6.3 UI Verification Points

- **Financial consistency**
  - Revenue in Profit reports ≈ total of sales orders for same date range
  - Costs reflect at least some combination of:
    - Purchase cost
    - Production cost
  - Net profit and margins are calculated and visible

- **Inventory valuation**
  - Inventory value equals sum of (quantity × cost) for all products
  - Not obviously disconnected from actual stock balances

- **Cross-module alignment**
  - Dashboard numeric cards for revenue/cost/profit align with Profit Overview for same period
  - No contradictory numbers between:
    - Profit Overview
    - Daily / Monthly Profit
    - Product Profit
    - Inventory valuation

### 6.4 PASS / FAIL Criteria

- **PASS**
  - Tester can view:
    - Revenue, costs, net profit, margin
    - Product-wise profit for `Finished Product X`
    - Inventory valuation for remaining stock
  - Numbers change appropriately when re-running flows or changing date ranges

- **FAIL**
  - Profit screens show no data or only revenue without any cost
  - No inventory valuation / costing UI exposed
  - Figures clearly incorrect vs recorded purchases, production, and sales
  - Tester cannot verify profitability from UI alone

---

## 7. FINAL BUSINESS CYCLE VERDICT

### 7.1 Cycle Coverage Checklist

- **Purchase**
  - [ ] PO creation & approval work
  - [ ] Purchase statuses visible and filterable

- **Receiving & Warehouse**
  - [ ] Receiving from PO can be created and approved
  - [ ] Warehouse stock updated on approval
  - [ ] Batches created and visible

- **Production**
  - [ ] Production order creation, start, complete functions via UI
  - [ ] Raw materials consumed (stock decreased)
  - [ ] Finished goods produced (stock increased)

- **Post-Production Warehouse**
  - [ ] Stock balances & transactions explain all movements
  - [ ] Batches correctly updated

- **Sales**
  - [ ] Sales orders can be created and (if applicable) completed
  - [ ] Sales reduce finished goods stock
  - [ ] Overselling prevented by UI

- **Profit & Reporting**
  - [ ] Profit overview reflects transactions
  - [ ] Daily / Product profit views show realistic values
  - [ ] Inventory valuation visible and consistent

### 7.2 Final Verdict – UI-Only Feasibility

- **PASS – System can complete full business cycle via UI** if:
  - All above **PASS** conditions hold for each stage
  - Tester can:
    - Create and move documents through statuses
    - Observe stock and batch changes without backend tools
    - Validate revenue, cost, profit and inventory valuation visually

- **FAIL – Cycle considered broken** if any of the following occur:
  - Receiving, Production, or Sales do **not** update Warehouse Stock
  - Profit or valuation screens do not reflect executed transactions
  - Critical transitions (Approve/Complete/Start) are missing from UI
  - Manual backend/DB actions are required to move from one business stage to the next

---