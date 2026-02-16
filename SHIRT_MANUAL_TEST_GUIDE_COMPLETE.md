# 👕 Complete FDMS ERP Manual UI Test Guide: Shirt Manufacturing Scenario

This guide provides a comprehensive manual test for the entire "Premium Cotton Shirt" manufacturing and sales lifecycle. It includes the exact fields and values required on each page.

---

## 🛠 Phase 1: Master Data Setup
*Ensure you have logical categories and UOMs (Units of Measure) before starting.*

### 1.1 Add Unit of Measure (UOM)
**Path**: Dashboard → Products → UOMs
- **Name**: `Meters` | **Code**: `m`
- **Name**: `Pieces` | **Code**: `pcs`
- **Name**: `Units` | **Code**: `unt`

### 1.2 Add Product Categories
**Path**: Dashboard → Products → Categories
- **Category Name**: `Raw Materials` | **Code**: `RM-01`
- **Category Name**: `Apparel` | **Code**: `FG-01`

### 1.3 Add Master Products
**Path**: Dashboard → Products → Add Product

| Field Name | Value (Material 1) | Value (Material 2) | Value (Finished Good) |
| :--- | :--- | :--- | :--- |
| **Product Name** | `White Cotton Fabric` | `Pearl Buttons` | `Premium White Shirt` |
| **Product Code** | `FAB-WHT-01` | `BTN-PRL-01` | `SHIRT-WHT-PREM` |
| **Category** | `Raw Materials` | `Raw Materials` | `Apparel` |
| **Unit of Measure** | `Meters (m)` | `Pieces (pcs)` | `Units (unt)` |
| **Cost Price ($)** | `5.00` | `0.10` | `0.00` (Calculated later) |
| **Selling Price ($)** | `0.00` | `0.00` | `45.00` |
| **Reorder Level** | `20` | `100` | `10` |

### 1.4 Add Supplier
**Path**: Dashboard → Suppliers → Add Supplier
- **Supplier Name**: `Malind Cotton Mills`
- **Contact Person**: `John Weaver`
- **Phone Number**: `+92-300-1234567`
- **Email**: `sales@malindcotton.com`
- **Billing Address**: `123 Textile Ave, Industrial Zone`

### 1.5 Add Customer
**Path**: Dashboard → Customers → Add Customer
- **Customer Code**: `CUST-LEVI`
- **Customer Name**: `Levi's Retail Outlet`
- **Email**: `procurement@levis.com`
- **Territory / Area**: `North Region`

### 1.6 Add Broker
**Path**: Dashboard → Brokers → Create Broker
- **Broker Name**: `Kamran Akram`
- **Commission Rate (%)**: `5`
- **Zone**: `Central City`

---

## 🏗 Phase 2: Bill of Materials (BOM)
**Goal**: Define how one shirt is made.

**Step 1: Create BOM**
**Path**: Dashboard → BOM → Create BOM
- **BOM Name**: `Standard White Shirt BOM`
- **Product**: `Premium White Shirt`
- **Version**: `1.0`
- **Status**: `ACTIVE`

**Step 2: Add Components (On the BOM Details page after creation)**
Click **Add Component**:
1. **Component**: `White Cotton Fabric` | **Quantity**: `2.5` | **Unit**: `m`
2. **Component**: `Pearl Buttons` | **Quantity**: `8` | **Unit**: `pcs`

---

## 📦 Phase 3: Procurement (Getting Stock)
**Goal**: Buy materials from the supplier.

### 3.1 Create Purchase Order
**Path**: Dashboard → Purchases → Purchase Order → Create New
- **Branch**: `Main Branch`
- **Store**: `Raw Material Store`
- **Business Account Name**: `Malind Cotton Mills` (Select from dropdown)
- **Add Items**:
    1. **Product**: `White Cotton Fabric` | **QTY**: `100` | **Booking Rate**: `5.00`
    2. **Product**: `Pearl Buttons` | **QTY**: `500` | **Booking Rate**: `0.10`
- **Action**: Click **Submit Purchase Order**.

### 3.2 Material Receiving (Warehouse)
**Path**: Dashboard → Factory → Receiving → Create Material Receiving
- **Supplier**: `Malind Cotton Mills`
- **Warehouse**: `Main Factory Warehouse`
- **Received Date**: (Current Date)
- **Add Items**:
    1. **Product**: `White Cotton Fabric` | **Quantity**: `100` | **Batch Number**: `BATCH-FAB-001`
    2. **Product**: `Pearl Buttons` | **Quantity**: `500` | **Batch Number**: `BATCH-BTN-001`
- **Action**: Click **Create Receiving**.
- *Verification*: Go to Dashboard Home. Check "Recent Stock Updates". Fabric should be 100m.

---

## 🏭 Phase 4: Production (Manufacturing)
**Goal**: Convert fabric/buttons into shirts.

### 4.1 Create Production Order
**Path**: Dashboard → Production Orders → Create Production Order
- **Product**: `Premium White Shirt`
- **Planned Quantity**: `20`
- **Plant**: `Plant A` (Select from dropdown)
- **Production Line**: `Line 1`
- **Priority**: `HIGH`
- **Planned Start/End Date**: (Set as tomorrow and +7 days)
- **Action**: Click **Create Order**.

### 4.2 Start Production (Execution)
**Path**: Dashboard → Production Orders → (Click your order)
- Click **Start Production**.
- *Logic*: System "Reserves" 50m fabric (20 * 2.5) and 160 buttons (20 * 8).

### 4.3 Complete Production
**Path**: Dashboard → Production Orders → (Click your order)
- Click **Complete Production**.
- Record Finished Goods into `Main Factory Warehouse`.
- *Verification*: Go to **Products** → `Premium White Shirt`. Balance should be `20`. Fabric Balance should be `50`.

---

## 💰 Phase 5: Sales & Broker Tracking
**Goal**: Sell shirts and see the money move.

### 5.1 Create Sales Order
**Path**: Dashboard → Sales → New Sales Order
- **Customer**: `Levi's Retail Outlet`
- **Warehouse**: `Main Factory Warehouse`
- **Broker**: `Kamran Akram` (Important for commission tracking!)
- **Payment Terms**: `net30`
- **Add Item**:
    - **Product**: `Premium White Shirt`
    - **Quantity**: `10`
    - **Selling Price**: `45.00`
- **Action**: Click **Submit Sales Order**.

---

## 📈 Phase 6: Automated Verification (Reports)
*Verify the system worked correctly.*

1. **Broker Commission**:
   - Go to **Dashboard → Brokers → [Kamran Akram]**
   - Click **Commissions** tab.
   - *Verification*: You should see a pending commission of **$22.50** (5% of $450).

2. **Profit Analysis**:
   - Go to **Dashboard → Factory → Profit Analysis**
   - *Verification*: You should see revenue of **$450.00**. Cost should be **$133.00** (($5 * 2.5 + $0.10 * 8) * 10). Gross Profit: **$317.00**.

3. **Stock Levels**:
   - Go to **Dashboard → Stock Balance**
   - *Verification*: `Premium White Shirt` = 10 units. `White Cotton Fabric` = 50m. `Pearl Buttons` = 340pcs.
