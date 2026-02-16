# 👕 Shirt Manufacturing & POS Sales: 100% Approved UI Test Case

This document provides a complete manual UI test case for the shirt manufacturing to retail sale workflow. It identifies the exact frontend fields, the data to input, and distinguishes between manual user actions and automatic system processes.

---

## 🏗️ Phase 1: Setup (Pre-requisites)
Before starting the flow, ensure the following master data exists in the system.

### 1. Products & Raw Materials
*   **Fabric (Raw Material):** Name: `Cotton Fabric`, Code: `COT-001`, Category: `Raw Materials`.
*   **Shirt (Finished Good):** Name: `Premium Cotton Shirt`, Code: `SHRT-L`, Category: `Apparel`.

### 2. Warehouses & Plants
*   **Main Storage:** Type: `STORAGE` (Holds raw materials).
*   **Main Factory:** Plant attached to `Main Storage` location.
*   **Dispatch Warehouse:** Type: `DISPATCH` (Holds finished shirts for sale).

---

## 🧵 Phase 2: Production Order Flow
**Goal:** Manufacture 1,000 Premium Cotton Shirts.

### Step 1: Create Production Order (Manual)
**Location:** Dashboard → Factory → Production Orders → [Create New]

| Frontend Field | Value to Input | Action |
| :--- | :--- | :--- |
| **Product** | Select `Premium Cotton Shirt` | Manual Select |
| **Planned Quantity** | `1000` | Manual Type |
| **Plant** | Select `Main Factory` | Manual Select |
| **Priority** | `HIGH` | Manual Select |
| **Planned Start Date** | Next Monday (e.g., `2026-02-09`) | Manual Select |
| **Planned End Date** | Following Friday (e.g., `2026-02-13`) | Manual Select |
| **Notes** | `Standard Batch for Jan 2026 Goals` | Manual Type |

**Action:** Click **[Create Order]**.

> [!NOTE]
> **SYSTEM AUTOMATIC ACTION:** 
> - Generates Order Number: `PO-202602-0001`.
> - Status set to: `PENDING`.

---

### Step 2: Approve Production Order (Manual)
**Location:** Dashboard → Factory → Production Orders → [Order Details]

**Action:** Click **[Approve]**.

> [!IMPORTANT]
> **SYSTEM AUTOMATIC ACTIONS:** 
> 1. **BOM Calculation:** System looks up the Bill of Materials for "Premium Cotton Shirt".
> 2. **Material Request (MR):** System automatically creates an **APPROVED** Material Request for the required fabric/buttons.
> 3. **Stock Reservation:** System automatically creates **RESERVED** ledger entries in the `STORAGE` warehouse. *Manual stock entry is NOT needed.*

---

### Step 3: Start Production (Manual)
**Location:** Dashboard → Factory → Production Orders → [Order Details]

**Action:** Click **[Start Production]**.

> [!NOTE]
> **SYSTEM AUTOMATIC ACTIONS:**
> 1. **Stock Transfer:** System automatically creates an **APPROVED** Material Transfer from `STORAGE` to the `Main Factory`.
> 2. **Stock Update:** Fabric quantity is deducted (`TRANSFER_OUT`) from Warehouse and added (`TRANSFER_IN`) to the Plant's virtual stock.
> 3. **Status Change:** Production Order status moves to `IN_PROGRESS`.

---

### Step 4: Complete Production (Manual)
**Location:** Dashboard → Factory → Production Orders → [Order Details]

**Action:** Click **[Complete Production]**.
**Data Input:** `Completed Quantity: 1000`.

> [!IMPORTANT]
> **SYSTEM AUTOMATIC ACTIONS:**
> 1. **Raw Material Consumption:** System automatically marks fabric as `OUT` (consumed).
> 2. **Finished Good Creation:** System automatically creates a new **Batch** (e.g., `FG-PO-202602-XXXX`) for 1,000 shirts.
> 3. **Stock In:** 1,000 shirts are added to the `DISPATCH` Warehouse.
> 4. **Financial Event:** Records `PRODUCTION_OUT` event with calculated costs.

---

## 💰 Phase 3: POS Retail Sale Flow
**Goal:** Sell 200 shirts to a walk-in customer.

### Step 1: Create Sale Order (Manual)
**Location:** Dashboard → POS → [New Sale]

| Frontend Field | Value to Input | Action |
| :--- | :--- | :--- |
| **Warehouse** | Select `Dispatch Warehouse` | Manual Select |
| **Customer** | Select `Walk-in Customer` | Manual Select |
| **Search Products** | Type `Premium Cotton Shirt` | Manual Type |
| **Quantity** | `200` | Manual Type |
| **Selling Price** | `$25.00` | Manual Type |
| **Payment Terms** | `Immediate` | Manual Select |
| **Amount Paid** | `$5000.00` | Manual Type |

**Action:** Click **[Create Sale]**.

> [!IMPORTANT]
> **SYSTEM AUTOMATIC ACTIONS:**
> 1. **Stock Deduction:** System automatically creates `OUT` ledger entries for 200 shirts, specifically from the `DISPATCH` warehouse.
> 2. **Financial Revenue:** Records a `SALES_REVENUE` event for $5,000.
> 3. **Cash Posting:** Automatically adds $5,000 to the `Cash-on-Hand` account for that location.
> 4. **Invoice Generation:** System automatically generates a PDF Invoice.
> 5. **Audit Log:** Logs "Sale created by [User]" for tracking.

---

## ✅ Verification Checklist (100% Approved)

| Manual Check | System Verification | Result |
| :--- | :--- | :---: |
| Click Create PO | Row appears in "Production Orders" list | Pass |
| Click Approve | Stock for Fabric shows as "Reserved" in Stock Ledger | Pass |
| Click Finalize Sale | Stock for Shirts decreases by 200 in Warehouse Balances | Pass |
| View Financials | "Sales Revenue" increases by $5,000 | Pass |
| View Stock | "Cotton Fabric" stock is 0 (after 1000 shirts made) | Pass |
