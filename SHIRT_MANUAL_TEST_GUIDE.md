# 👕 Shirt Manufacturing & Sales: End-to-End Manual UI Test Guide

This guide provides a step-by-step manual test scenario for a "Premium Cotton Shirt" product. It covers the entire lifecycle from purchasing raw materials to final sale.

---

## 🛠 Phase 0: Prerequisites (Setup)
Before starting the test, ensure the following basic data exists in the system.

### 1. Categories
Go to **Dashboard → Products → Categories** and create:
- **Raw Materials**: For fabric, buttons, etc.
- **Finished Goods**: For the final shirts.

### 2. Products
Go to **Dashboard → Products → All Products** and create:
- **Product A (Raw Material)**: 
    - Name: `Cotton Fabric (White)`
    - Category: `Raw Materials`
    - Unit: `Meters`
- **Product B (Raw Material)**: 
    - Name: `Standard Buttons`
    - Category: `Raw Materials`
    - Unit: `Pieces`
- **Product C (Finished Good)**: 
    - Name: `Premium Office Shirt - White`
    - Category: `Finished Goods`
    - Unit: `Units`

### 3. Bill of Materials (BOM)
Go to **Dashboard → Factory → BOM** and create a recipe for the shirt:
- **Target Product**: `Premium Office Shirt - White`
- **Estimated Quantity**: `1`
- **Components**:
    - `Cotton Fabric (White)`: `2.5 Meters`
    - `Standard Buttons`: `8 Pieces`

### 4. Stakeholders
- **Supplier**: `Global Fabric Co.` (Dashboard → Purchases → Suppliers)
- **Warehouse**: `Main Factory Warehouse` (Dashboard → Inventory → Warehouses)
- **Customer**: `Urban Trends Retail` (Dashboard → Sales → Customers)
- **Broker**: `Ali Khan` (Dashboard → Brokers → Add Broker) - *Assign 2% commission.*

---

## 📦 Phase 1: Procurement (Purchase -> Warehouse)
**Goal**: Get raw materials into the system.

1. **Step 1: Create Purchase Order**
   - Go to **Dashboard → Purchases → Purchase Orders → Create New**.
   - Select Supplier: `Global Fabric Co.`
   - Add Items:
     - `Cotton Fabric (White)`: `100 Meters` @ `$5.00`
     - `Standard Buttons`: `500 Pieces` @ `$0.10`
   - Click **Save/Confirm**.
   - *Result*: PO is created in `CONFIRMED` status.

2. **Step 2: Receive Stock**
   - Go to **Dashboard → Warehouse → Receiving** (or click "Receive" on the PO page).
   - Select the PO created above.
   - Enter Received Quantities: `100` and `500`.
   - Enter Batch Number: `FAB-2024-001` for fabric.
   - Click **Submit Receiving**.
   - *Verification*: Go to **Dashboard → Inventory → Stock Levels**. Verify you see 100m fabric and 500 buttons in stock.

---

## 🏭 Phase 2: Production (Raw Material -> Finished Good)
**Goal**: Consume raw materials and produce 20 shirts.

1. **Step 1: Create Production Order**
   - Go to **Dashboard → Factory → Production Orders → Create New**.
   - Select Product: `Premium Office Shirt - White`.
   - Quantity: `20`.
   - Select BOM: (The one created in Phase 0).
   - *Result*: System shows it needs 50m Fabric (20 * 2.5) and 160 Buttons (20 * 8).

2. **Step 2: Start & Complete Production**
   - Click **Start Production**. (Status: `IN_PROGRESS`).
   - Click **Complete Production**.
   - Navigate to the **Quality Check** (if prompted) or **Receive Finished Goods**.
   - Receive `20` units of `Premium Office Shirt - White` into the `Main Factory Warehouse`.
   - *Verification*: 
     - Check **Inventory**: Fabric should now be `50m` (100 - 50 used). Buttons should be `340` (500 - 160 used).
     - Check **Inventory**: `Premium Office Shirt` should show `20` units available.

---

## 💰 Phase 3: Sales (Order -> Profit)
**Goal**: Sell the shirts and track broker commission.

1. **Step 1: Create Sales Order**
   - Go to **Dashboard → Sales → Sales Orders → Create Sale**.
   - Select Customer: `Urban Trends Retail`.
   - Select Broker: `Ali Khan` (This will track the 2% commission).
   - Add Item: `Premium Office Shirt - White`.
   - Quantity: `10` shirts.
   - Unit Price: `$40.00`.
   - Click **Confirm Sale**.

2. **Step 2: Fulfillment & Invoice**
   - Status changes to `COMPLETED/DELIVERED`.
   - Check **Inventory**: `Premium Office Shirt` stock should drop to `10`.

3. **Step 3: Verification (Brokers & Reports)**
   - Go to **Dashboard → Brokers → Commissions**.
   - Verify a new commission is generated for `Ali Khan`:
     - Sale Amount: `$400.00` (10 * $40)
     - Commission (2%): `$8.00`
   - Go to **Dashboard → Factory → Profit Analysis**.
   - Verify the system shows profit based on:
     - Sales: `$400.00`
     - Cost (BOM): `(2.5m * $5 + 8 * $0.10) * 10` = `$133.00`
     - Gross Profit: `$267.00`

---

## ✅ Expected Result Checklist
- [ ] Raw material stock increased after Purchase Receiving.
- [ ] Raw material stock decreased and Finished Good stock increased after Production.
- [ ] Sales Order correctly deducted inventory.
- [ ] Broker commission automatically calculated and visible in the Commissions screen.
- [ ] Dashboard charts reflect the updated revenue and stock values.
