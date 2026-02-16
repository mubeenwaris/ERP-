# Complete Business Flow - Manual UI Test Guide

**Purpose:** End-to-end UI test flow showing the complete business cycle from Purchase to Profit

**User Role:** ADMIN  
**Duration:** ~30-45 minutes  
**Business Scenario:** Purchase raw materials → Receive into warehouse → Produce finished goods → Sell products → View profit

---

## BUSINESS FLOW OVERVIEW

```
1. PURCHASE → 2. RECEIVE → 3. WAREHOUSE → 4. PRODUCTION → 5. SALES → 6. PROFIT
```

---

## STEP 1: PURCHASE RAW MATERIALS

### 1.1 Login to System

**URL:** `/auth/login`

**Steps:**
1. Open browser and navigate to login page
2. Enter ADMIN email
3. Enter Tenant ID (e.g., "8549")
4. Enter password
5. Click "Sign In"
6. **Expected:** Redirected to Dashboard (`/dashboard`)

---

### 1.2 Create Purchase Order

**URL:** `/dashboard/purchases`

**Steps:**
1. From sidebar, click **"Purchases"** → **"Purchase Orders"**
2. Click **"Create PO"** button (green button, top right)
3. Fill in Purchase Order form:
   - **Supplier:** Select a supplier (e.g., "ABC Raw Materials Ltd")
   - **Location:** Select your warehouse location
   - **Add Items:**
     - Click "Add Item" or "+" button
     - **Product:** Select "Raw Material A" (or create one if needed)
     - **Quantity:** Enter `1000`
     - **Unit Price:** Enter `10.00`
     - **Total:** Should auto-calculate to `10,000.00`
     - Add another item:
       - **Product:** "Raw Material B"
       - **Quantity:** `500`
       - **Unit Price:** `15.00`
       - **Total:** `7,500.00`
   - **Subtotal:** Should show `17,500.00`
   - **Tax Rate:** Enter `5` (if applicable)
   - **Tax Amount:** Should calculate automatically
   - **Total Amount:** Should show final total with tax
   - **Notes:** "Raw materials for production batch #001"
4. Click **"Save as Draft"** or **"Submit"**
5. **Expected:** 
   - Success message: "Purchase order created successfully"
   - Redirected to purchase orders list
   - New PO appears in list with status "DRAFT" or "PENDING"

**Note:** Record the Purchase Order Number (e.g., "PO-2024-001") for later reference.

---

### 1.3 Approve Purchase Order

**Steps:**
1. Click on the created Purchase Order from the list
2. Verify all details are correct
3. Click **"Approve"** button (if status is DRAFT)
4. **Expected:** Status changes to "APPROVED" or "SENT"

---

## STEP 2: RECEIVE MATERIALS INTO WAREHOUSE

### 2.1 Create Material Receiving

**URL:** `/dashboard/factory/receiving`

**Steps:**
1. From sidebar, click **"Material Management"** → **"Material Receiving"** → **"All Receiving"**
2. Click **"Create Receiving"** button
3. Fill in Receiving form:
   - **Warehouse:** Select your storage warehouse (e.g., "Main Storage Warehouse")
   - **Supplier:** Select the same supplier from Step 1.2
   - **Purchase Order:** Link to the PO created in Step 1.2 (if option available)
   - **Received Date:** Today's date
   - **Add Received Items:**
     - **Material:** "Raw Material A"
     - **Ordered Quantity:** `1000` (should auto-populate from PO)
     - **Received Quantity:** `1000` (accept full quantity)
     - **Accepted Quantity:** `1000`
     - **Rejected Quantity:** `0`
     - **Batch Number:** Enter "BATCH-A-001" (or leave auto-generated)
     - **Manufacturing Date:** Enter date (e.g., today)
     - **Expiry Date:** Enter future date (e.g., 1 year from now)
     - Add second item:
       - **Material:** "Raw Material B"
       - **Ordered Quantity:** `500`
       - **Received Quantity:** `500`
       - **Accepted Quantity:** `500`
       - **Rejected Quantity:** `0`
       - **Batch Number:** "BATCH-B-001"
       - **Manufacturing Date:** Today
       - **Expiry Date:** Future date
   - **Notes:** "Received from PO-2024-001"
4. Click **"Save"** or **"Submit"**
5. **Expected:**
   - Success message: "Material receiving created successfully"
   - Receiving record created with status "PENDING"

**Note:** Record the Receiving Number (e.g., "REC-2024-001")

---

### 2.2 Approve Material Receiving

**Steps:**
1. Click on the created Receiving record
2. Review all received items and quantities
3. Click **"Approve"** button
4. **Expected:**
   - Status changes to "APPROVED"
   - Success message appears
   - **IMPORTANT:** Stock should now be updated in warehouse

---

## STEP 3: VERIFY WAREHOUSE STOCK

### 3.1 Check Warehouse Stock

**URL:** `/dashboard/warehouse-stock`

**Steps:**
1. From sidebar, click **"Warehouse Management"** → **"Warehouse Stock"** → **"Stock Overview"**
2. Verify stock cards show updated quantities:
   - Total Stock Value should reflect new materials
   - Stock Quantity should show the received items
3. Click **"Stock by Warehouse"**
4. Select your warehouse from the list
5. **Expected:** 
   - "Raw Material A": Quantity `1000` units
   - "Raw Material B": Quantity `500` units
   - Stock values are correct
6. Click **"Batches"** from sidebar
7. **Expected:**
   - New batches appear:
     - "BATCH-A-001" - Active, Quantity: 1000
     - "BATCH-B-001" - Active, Quantity: 500
   - Expiry dates are correct

**Verification Point:** ✅ Stock is now available in warehouse for production use.

---

## STEP 4: CREATE PRODUCTION ORDER

### 4.1 Create Production Order

**URL:** `/dashboard/production-orders`

**Steps:**
1. From sidebar, click **"Production"** → **"Production Orders"** → **"All Orders"**
2. Click **"Create Order"** button
3. Fill in Production Order form:
   - **Product:** Select a finished product (e.g., "Finished Product X")
     - *Note: If product doesn't exist, create it first in Products module*
   - **Planned Quantity:** Enter `100` units
   - **Plant:** Select your production plant (e.g., "Main Production Plant")
   - **Production Line:** Select a production line (if available)
   - **Planned Start Date:** Today's date
   - **Planned End Date:** Tomorrow's date (or 2 days from now)
   - **Priority:** Select "HIGH"
   - **Notes:** "Production batch using raw materials from REC-2024-001"
4. Click **"Create Order"**
5. **Expected:**
   - Success message: "Production order created successfully"
   - Order appears in list with status "PLANNED"
   - Order Number is generated (e.g., "PROD-2024-001")

**Note:** Record the Production Order Number.

---

### 4.2 Start Production

**Steps:**
1. Click on the created Production Order
2. Review order details:
   - Product name
   - Planned quantity: 100
   - Plant name
   - Status: PLANNED
3. Click **"Start Production"** button
4. **Expected:**
   - Status changes to "IN_PROGRESS"
   - Actual Start Date is recorded (today)
   - Button changes to "Complete Order"

**Note:** In a real scenario, production would take time. For testing, proceed to completion.

---

### 4.3 Complete Production

**Steps:**
1. On the Production Order details page (status: IN_PROGRESS)
2. Click **"Complete Order"** button
3. Fill in completion details (if form appears):
   - **Actual Quantity Produced:** Enter `95` (slightly less than planned)
   - **Waste Quantity:** Enter `5` (if field available)
   - **Completion Notes:** "Production completed successfully"
4. Click **"Complete"** or **"Confirm"**
5. **Expected:**
   - Status changes to "COMPLETED"
   - Actual End Date is recorded
   - **IMPORTANT:** Finished goods stock should be updated
   - Raw material stock should be consumed (reduced)

---

### 4.4 Verify Stock After Production

**Steps:**
1. Navigate to **"Warehouse Stock"** → **"Stock Overview"**
2. Check finished goods stock:
   - **Expected:** "Finished Product X" shows quantity `95` units
3. Check raw materials stock:
   - **Expected:** 
     - "Raw Material A" quantity reduced (consumed during production)
     - "Raw Material B" quantity reduced
4. Navigate to **"Waste Management"** → **"All Records"**
5. **Expected:** Waste record created showing 5 units waste (if recorded)

**Verification Point:** ✅ Finished goods are ready for sale.

---

## STEP 5: CREATE SALES ORDER

### 5.1 Create Customer (if needed)

**URL:** `/dashboard/customers`

**Steps:**
1. From sidebar, click **"Sales"** → **"Customers"**
2. If customer doesn't exist, click **"Add Customer"**
3. Fill in customer form:
   - **Customer Name:** "Test Customer ABC"
   - **Contact Person:** "John Doe"
   - **Email:** "john@testcustomer.com"
   - **Phone:** "+1234567890"
   - **Address:** "123 Test Street"
   - **Status:** Active
4. Click **"Save"**
5. **Expected:** Customer created successfully

---

### 5.2 Create Sales Order

**URL:** `/dashboard/sales`

**Steps:**
1. From sidebar, click **"Sales"** → **"Sales Orders"** → **"Sales Orders"**
2. Click **"Create Sale"** button
3. Fill in Sales Order form:
   - **Customer:** Select "Test Customer ABC" (from Step 5.1)
   - **Location:** Select your sales location
   - **Sale Date:** Today's date
   - **Add Items:**
     - Click "Add Item" or "+"
     - **Product:** Select "Finished Product X"
     - **Quantity:** Enter `50` units
     - **Unit Price:** Enter `150.00` (selling price)
     - **Total:** Should auto-calculate to `7,500.00`
     - Add more items if needed (optional)
   - **Subtotal:** Should show `7,500.00`
   - **Discount:** Enter `0` (or test with discount)
   - **Tax Rate:** Enter applicable tax (e.g., `10`)
   - **Tax Amount:** Should calculate automatically
   - **Total Amount:** Final total with tax
   - **Payment Method:** Select (e.g., "Cash" or "Credit")
   - **Notes:** "Sale of finished goods from production PROD-2024-001"
4. Click **"Create Sale"** or **"Submit"**
5. **Expected:**
   - Success message: "Sales order created successfully"
   - Sales order appears in list
   - Order Number generated (e.g., "SO-2024-001")
   - **IMPORTANT:** Stock should be reduced by 50 units

---

### 5.3 Verify Stock After Sale

**Steps:**
1. Navigate to **"Warehouse Stock"** → **"Stock Overview"**
2. Check "Finished Product X" stock:
   - **Expected:** Quantity reduced from `95` to `45` units (95 - 50 = 45)
3. Navigate to **"Stock"** → **"Transactions"**
4. **Expected:** 
   - Transaction record showing:
     - Type: OUT (or SALE)
     - Product: Finished Product X
     - Quantity: -50
     - Reference: SO-2024-001

**Verification Point:** ✅ Sale completed, stock updated correctly.

---

## STEP 6: VIEW PROFIT & REPORTS

### 6.1 View Profit Overview

**URL:** `/dashboard/profit`

**Steps:**
1. From sidebar, click **"Profit"** → **"Profit Overview"** → **"Overview"**
2. Verify profit dashboard displays:
   - **Total Revenue:** Should show sales revenue (e.g., $7,500.00)
   - **Total Cost:** Should show production costs (raw materials + overhead)
   - **Net Profit:** Revenue - Cost
   - **Profit Margin:** Percentage calculation
3. Check profit breakdown cards
4. **Expected:** All profit metrics are calculated and displayed

---

### 6.2 View Daily Profit Report

**Steps:**
1. Click **"Daily Profit"** from Profit submenu
2. Select today's date (or date range)
3. **Expected:**
   - Daily profit report shows:
     - Today's sales: $7,500.00
     - Today's costs: (raw materials + production costs)
     - Net profit for today
   - Breakdown by product (if available)

---

### 6.3 View Product Profit

**Steps:**
1. Click **"Product Profit"** from Profit submenu
2. Search for "Finished Product X"
3. **Expected:**
   - Product profit breakdown:
     - Revenue: $7,500.00 (50 units × $150)
     - Cost: (raw materials cost + production overhead)
     - Profit: Revenue - Cost
     - Profit Margin: (Profit / Revenue) × 100

---

### 6.4 View Complete Transaction Flow

**Steps:**
1. Navigate to **"Audit Logs"** from sidebar
2. Filter by date: Today
3. **Expected:** See complete audit trail:
   - Purchase Order created
   - Material Receiving created and approved
   - Production Order created, started, completed
   - Sales Order created
   - Stock transactions recorded

---

## FINAL VERIFICATION CHECKLIST

### ✅ Complete Flow Verification

**Purchase:**
- [ ] Purchase Order created successfully
- [ ] Purchase Order approved

**Receiving:**
- [ ] Material Receiving created
- [ ] Material Receiving approved
- [ ] Stock updated in warehouse

**Warehouse:**
- [ ] Raw materials visible in warehouse stock
- [ ] Batches created correctly
- [ ] Stock quantities accurate

**Production:**
- [ ] Production Order created
- [ ] Production started
- [ ] Production completed
- [ ] Finished goods stock updated
- [ ] Raw materials consumed (stock reduced)

**Sales:**
- [ ] Customer created (if needed)
- [ ] Sales Order created
- [ ] Finished goods stock reduced after sale

**Profit:**
- [ ] Revenue calculated correctly
- [ ] Costs calculated correctly
- [ ] Net profit calculated
- [ ] Profit margin accurate

**Data Consistency:**
- [ ] All stock movements reflected correctly
- [ ] All transactions logged in audit trail
- [ ] Financial figures match across modules

---

## EXPECTED FINANCIAL SUMMARY

**Example Calculation (for reference):**

```
PURCHASE COST:
- Raw Material A: 1,000 units × $10 = $10,000
- Raw Material B: 500 units × $15 = $7,500
- Subtotal: $17,500
- Tax (5%): $875
- Total Purchase Cost: $18,375

PRODUCTION:
- Produced: 95 units of Finished Product X
- Cost per unit: $18,375 ÷ 95 = $193.42 (approx)

SALES:
- Sold: 50 units × $150 = $7,500
- Revenue: $7,500

PROFIT:
- Revenue: $7,500
- Cost of Goods Sold: 50 units × $193.42 = $9,671
- Net Profit: $7,500 - $9,671 = -$2,171 (Loss in this example)
- OR if cost allocation is different, profit may be positive

Note: Actual profit depends on cost allocation method used in the system.
```

---

## COMMON ISSUES & TROUBLESHOOTING

### Issue: Stock not updating after receiving
**Solution:** 
- Verify Material Receiving status is "APPROVED" (not just PENDING)
- Check warehouse stock page and refresh
- Verify batch information is correct

### Issue: Production order cannot start
**Solution:**
- Verify raw materials are available in warehouse
- Check production order status is "PLANNED"
- Verify plant and production line are active

### Issue: Sales order shows insufficient stock
**Solution:**
- Verify production order is completed
- Check finished goods stock in warehouse
- Verify product is active and available for sale

### Issue: Profit shows incorrect values
**Solution:**
- Verify all transactions are completed (not in draft)
- Check cost allocation settings
- Ensure all stock movements are recorded
- Refresh profit dashboard

---

## TEST COMPLETION

**When all steps are completed successfully:**

1. ✅ Complete business cycle verified
2. ✅ All stock movements accurate
3. ✅ Financial calculations correct
4. ✅ Audit trail complete
5. ✅ System ready for production use

**Time to Complete:** ~30-45 minutes (depending on data entry speed)

**Next Steps:** 
- Test with different quantities and scenarios
- Test with multiple products
- Test with partial receipts and partial sales
- Test error scenarios (insufficient stock, etc.)

---

**End of Complete Business Flow Test Guide**

*This flow demonstrates the complete ERP cycle from purchase to profit. Use this as a baseline for UAT and system validation.*

