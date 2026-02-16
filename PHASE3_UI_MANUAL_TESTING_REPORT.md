# Phase 3 - UI Manual Testing Report

## 📋 Testing Overview

This document provides comprehensive manual testing steps for Phase 3 - Core Transactions implementation. Test all features systematically to ensure stock movements, financial events, and business rules are working correctly.

---

## 🎯 Pre-Testing Checklist

Before starting, ensure:
- [ ] Backend is running and accessible
- [ ] Frontend is connected to backend
- [ ] You have admin/supervisor login credentials
- [ ] At least one location/warehouse exists
- [ ] At least one supplier exists
- [ ] At least one customer exists
- [ ] At least 3-5 products exist with:
  - [ ] Cost price set
  - [ ] Selling price set
  - [ ] Stock quantity = 0 (to test purchase receive)

---

## 📦 MODULE 1: PURCHASES

### Test Case 1.1: Create Purchase Order

**Steps:**
1. Navigate to Purchases → Create New Purchase
2. Select a supplier
3. Add 2-3 products with quantities (e.g., Product A: 10 units, Product B: 5 units)
4. Set cost prices for each item
5. Set order date and expected date
6. Add remarks (optional)
7. Click "Create Purchase Order"

**Expected Results:**
- ✅ Purchase order created successfully
- ✅ Status = DRAFT or PENDING
- ✅ Order number generated (format: PO-XXXXXX)
- ✅ Total amount calculated correctly
- ✅ Success message displayed
- ✅ Redirected to purchase list or detail page

**API Endpoint:** `POST /api/purchases`

**Verify in Backend:**
- Check `purchase_orders` table
- Check `purchase_items` table
- No stock changes yet (status not RECEIVED)

---

### Test Case 1.2: Receive Purchase Order (Full Receive)

**Prerequisites:** Purchase order created in Test 1.1

**Steps:**
1. Navigate to Purchase Orders list
2. Find the purchase order from Test 1.1
3. Click "Receive" or "Mark as Received"
4. For each item:
   - Accepted Quantity = Ordered Quantity
   - Rejected Quantity = 0
5. Set received date (today)
6. Click "Mark as Received"

**Expected Results:**
- ✅ Purchase order status changes to RECEIVED
- ✅ Success message: "Purchase order marked as received"
- ✅ Stock quantities increased for all products
- ✅ Stock balance updated correctly
- ✅ Financial event (COST_PURCHASE) recorded

**API Endpoint:** `POST /api/purchases/:id/receive`

**Verify in Backend:**
- Check `purchase_orders` table: status = 'RECEIVED'
- Check `stock_balances` table: quantities increased
- Check `stock_transactions` table: entries with type = 'PURCHASE'
- Check `financial_events` table: entries with type = 'COST_PURCHASE'

**Verify in Frontend:**
- Go to Products → Stock
- Verify stock quantities increased
- Go to Purchases → View Purchase Order
- Status should show "RECEIVED"

---

### Test Case 1.3: Receive Purchase Order (Partial Receive)

**Prerequisites:** Purchase order created in Test 1.1 (if not already received)

**Steps:**
1. Create a new purchase order with Product A: 20 units
2. Click "Receive"
3. For Product A:
   - Accepted Quantity = 10 (partial)
   - Rejected Quantity = 0
4. Set "Next Expected Date" (required for partial)
5. Click "Mark as Received"

**Expected Results:**
- ✅ Purchase order status = PARTIAL
- ✅ Stock increased by 10 units only
- ✅ Next expected date saved
- ✅ Can receive remaining 10 units later

**Verify:**
- Purchase order shows PARTIAL status
- Stock increased by 10, not 20
- Can receive again with remaining 10 units

---

### Test Case 1.4: Receive Purchase Order (With Rejections)

**Steps:**
1. Create purchase order: Product A: 15 units
2. Click "Receive"
3. For Product A:
   - Accepted Quantity = 12
   - Rejected Quantity = 3
   - Reason = "DAMAGED"
4. Add remarks: "3 units damaged during transport"
5. Click "Mark as Received"

**Expected Results:**
- ✅ Only 12 units added to stock
- ✅ Rejection reason recorded
- ✅ Remarks saved
- ✅ Status = RECEIVED (if all ordered received) or PARTIAL

**Verify:**
- Stock increased by 12, not 15
- Purchase order shows rejection details

---

### Test Case 1.5: Prevent Double Receive

**Prerequisites:** Purchase order already received (Test 1.2)

**Steps:**
1. Navigate to received purchase order
2. Try to click "Receive" again

**Expected Results:**
- ✅ Error message: "Purchase order already marked as received. Cannot receive again."
- ✅ Receive button disabled or not visible
- ✅ No stock changes

**API Endpoint:** `POST /api/purchases/:id/receive` (should return 400 error)

---

### Test Case 1.6: Create Purchase Return

**Prerequisites:** Purchase order received (Test 1.2)

**Steps:**
1. Navigate to Purchase Orders
2. Find a received purchase order
3. Click "Create Return" or navigate to Purchase Returns
4. Select the purchase order
5. Add return items:
   - Product A: 2 units
   - Reason: "DEFECTIVE"
6. Set return date
7. Add remarks
8. Click "Create Return"

**Expected Results:**
- ✅ Purchase return created
- ✅ Return number generated
- ✅ Stock decreased by 2 units
- ✅ Financial event (COST_ADJUSTMENT) recorded
- ✅ Supplier balance adjusted

**API Endpoint:** `POST /api/purchases/returns`

**Verify:**
- Stock decreased by returned quantity
- Purchase return appears in returns list
- Financial events show cost adjustment

---

### Test Case 1.7: Edit Purchase Order (Before Receive)

**Steps:**
1. Create purchase order (status = DRAFT)
2. Click "Edit"
3. Change quantities or add/remove items
4. Save changes

**Expected Results:**
- ✅ Purchase order updated successfully
- ✅ Total amount recalculated
- ✅ Changes saved

---

### Test Case 1.8: Edit Purchase Order (After Receive) - Should Fail

**Prerequisites:** Purchase order received (Test 1.2)

**Steps:**
1. Navigate to received purchase order
2. Try to edit

**Expected Results:**
- ✅ Error: "Cannot update received purchase order"
- ✅ Edit button disabled or not visible

---

### Test Case 1.9: Delete Purchase Order (Before Receive)

**Steps:**
1. Create purchase order (status = DRAFT)
2. Click "Delete"
3. Confirm deletion

**Expected Results:**
- ✅ Purchase order deleted
- ✅ Success message displayed

---

### Test Case 1.10: Delete Purchase Order (After Receive) - Should Fail

**Prerequisites:** Purchase order received

**Steps:**
1. Navigate to received purchase order
2. Try to delete

**Expected Results:**
- ✅ Error: "Cannot delete a received or partially received purchase order"
- ✅ Delete button disabled

---

## 🛒 MODULE 2: POS SALES

### Test Case 2.1: Create POS Sale (Cash Sale)

**Prerequisites:** 
- Products have stock (from purchase receive)
- Location exists

**Steps:**
1. Navigate to POS → New Sale
2. Select location
3. Add products:
   - Product A: 3 units
   - Product B: 2 units
4. Apply discount (optional): 5% or fixed amount
5. Select payment method: CASH
6. Enter amount paid (equal to or more than total)
7. Click "Complete Sale"

**Expected Results:**
- ✅ Sale created successfully
- ✅ Sale number generated
- ✅ Stock decreased for all products
- ✅ Financial event (REVENUE) recorded
- ✅ Cash in hand increased (if cash payment)
- ✅ Receipt generated (optional)
- ✅ Status = COMPLETED

**API Endpoint:** `POST /api/pos/sales`

**Verify:**
- Stock decreased correctly
- Sale appears in sales list
- Financial events show REVENUE
- Cash in hand balance updated

---

### Test Case 2.2: Create POS Sale (Credit Sale)

**Prerequisites:** Customer exists

**Steps:**
1. Navigate to POS → New Sale
2. Select location
3. Select customer
4. Add products
5. Check "Credit Sale" or select payment method: CREDIT
6. Click "Complete Sale"

**Expected Results:**
- ✅ Sale created
- ✅ Status = CREDIT
- ✅ Customer balance increased
- ✅ Stock decreased
- ✅ REVENUE event recorded
- ✅ Payment status = PENDING

**Verify:**
- Customer ledger shows outstanding balance
- Stock decreased
- Sale shows as credit sale

---

### Test Case 2.3: Create POS Sale (Partial Payment)

**Steps:**
1. Create sale with total = 1000
2. Select payment method: CASH
3. Enter amount paid = 600
4. Complete sale

**Expected Results:**
- ✅ Status = PARTIAL
- ✅ Payment status = PARTIAL
- ✅ Amount paid = 600
- ✅ Remaining balance = 400
- ✅ Stock decreased
- ✅ REVENUE recorded

---

### Test Case 2.4: Prevent Negative Stock Sale

**Prerequisites:** Product with stock = 5 units

**Steps:**
1. Create POS sale
2. Try to add Product with quantity = 10 (more than available)

**Expected Results:**
- ✅ Error: "Insufficient stock. Current: 5, Requested: 10"
- ✅ Sale cannot be completed
- ✅ Stock validation prevents sale

**API Endpoint:** `POST /api/pos/sales` (should return 400 error)

---

### Test Case 2.5: Edit Sale (Draft Status)

**Prerequisites:** Sale created but not completed (status = DRAFT)

**Steps:**
1. Navigate to sales list
2. Find draft sale
3. Click "Edit"
4. Change quantities or add/remove items
5. Save changes

**Expected Results:**
- ✅ Sale updated successfully
- ✅ Total recalculated
- ✅ Changes saved

---

### Test Case 2.6: Edit Sale (Completed Status) - Should Fail

**Prerequisites:** Completed sale (Test 2.1)

**Steps:**
1. Navigate to completed sale
2. Try to edit

**Expected Results:**
- ✅ Error: "Cannot edit a completed sale. Use returns or refunds to adjust."
- ✅ Edit button disabled

---

### Test Case 2.7: Add Payment to Credit Sale

**Prerequisites:** Credit sale created (Test 2.2)

**Steps:**
1. Navigate to Credit Sales list
2. Find credit sale
3. Click "Add Payment" or "Process Payment"
4. Enter payment amount
5. Select payment method
6. Click "Add Payment"

**Expected Results:**
- ✅ Payment added
- ✅ Customer balance decreased
- ✅ Sale payment status updated (PARTIAL or PAID)
- ✅ Sale status may change to COMPLETED if fully paid

**API Endpoint:** `POST /api/pos/sales/:id/payments`

**Verify:**
- Customer ledger shows payment
- Sale shows updated payment status

---

### Test Case 2.8: Create Sale Return

**Prerequisites:** Completed sale (Test 2.1)

**Steps:**
1. Navigate to Sales → Returns or find completed sale
2. Click "Create Return"
3. Select items to return:
   - Product A: 1 unit (from original 3)
4. Enter reason: "DEFECTIVE"
5. Select refund method: CASH
6. Click "Create Return"

**Expected Results:**
- ✅ Return created with status = PENDING
- ✅ Return number generated
- ✅ Can be processed later

**API Endpoint:** `POST /api/pos/returns`

---

### Test Case 2.9: Process Sale Return

**Prerequisites:** Sale return created (Test 2.8)

**Steps:**
1. Navigate to Sale Returns list
2. Find pending return
3. Click "Process Return" or "Approve"
4. Confirm processing

**Expected Results:**
- ✅ Return status = PROCESSED
- ✅ Stock increased (items returned to inventory)
- ✅ Financial event (COST_ADJUSTMENT) to reverse revenue
- ✅ Refund processed
- ✅ Customer balance adjusted (if credit sale)

**API Endpoint:** `POST /api/pos/returns/:id/process`

**Verify:**
- Stock increased by returned quantity
- Financial events show adjustment
- Return status = PROCESSED

---

### Test Case 2.10: Cancel Sale

**Prerequisites:** Completed sale (Test 2.1)

**Steps:**
1. Navigate to completed sale
2. Click "Cancel Sale"
3. Enter cancellation reason
4. Confirm cancellation

**Expected Results:**
- ✅ Sale status = CANCELLED
- ✅ Stock restored (if products were sold)
- ✅ Customer balance adjusted (if credit)
- ✅ Cash refunded (if cash payment)
- ✅ Financial events reversed

**API Endpoint:** `POST /api/pos/sales/:id/cancel`

**Verify:**
- Stock restored
- Sale shows CANCELLED status
- Financial events show reversals

---

## 🏭 MODULE 3: PRODUCTION

### Test Case 3.1: Create Production Order

**Prerequisites:**
- Plant exists
- Product exists (finished good)
- Raw materials exist

**Steps:**
1. Navigate to Production → Create Production Order
2. Select plant
3. Select finished product
4. Enter quantity to produce: 100 units
5. Add materials (raw materials needed):
   - Material A: 50 units
   - Material B: 30 units
6. Set scheduled dates
7. Set priority
8. Click "Create"

**Expected Results:**
- ✅ Production order created
- ✅ Order number generated
- ✅ Status = PENDING
- ✅ No stock changes yet

**API Endpoint:** `POST /api/production-orders`

---

### Test Case 3.2: Start Production

**Prerequisites:** Production order created (Test 3.1)

**Steps:**
1. Navigate to Production Orders
2. Find pending order
3. Click "Start Production"

**Expected Results:**
- ✅ Status = IN_PROGRESS
- ✅ Actual start date recorded
- ✅ No stock changes yet

**API Endpoint:** `POST /api/production-orders/:id/start`

---

### Test Case 3.3: Complete Production

**Prerequisites:** Production order in progress (Test 3.2)

**Steps:**
1. Navigate to production order
2. Click "Complete Production"
3. Enter:
   - Completed Quantity: 95 units
   - Scrap Quantity: 5 units
4. Click "Complete"

**Expected Results:**
- ✅ Status = COMPLETED
- ✅ Raw materials stock decreased
- ✅ Finished goods stock increased
- ✅ Financial event (COST_PRODUCTION) recorded
- ✅ Efficiency calculated

**API Endpoint:** `POST /api/production-orders/:id/complete`

**Verify:**
- Raw materials decreased (Material A: -50, Material B: -30)
- Finished product increased (+95)
- Financial events show COST_PRODUCTION
- Production order shows completed status

---

### Test Case 3.4: Prevent Insufficient Materials

**Prerequisites:** 
- Material A has stock = 10 units
- Production order requires Material A: 50 units

**Steps:**
1. Try to complete production order

**Expected Results:**
- ✅ Error: "Insufficient stock" for Material A
- ✅ Production cannot be completed
- ✅ Stock validation prevents completion

---

## 💰 MODULE 4: EXPENSES

### Test Case 4.1: Create Expense

**Prerequisites:** Expense category exists

**Steps:**
1. Navigate to Expenses → Create Expense
2. Select category
3. Select location
4. Enter amount: 500
5. Select payment method: CASH
6. Set expense date
7. Add description
8. Click "Create"

**Expected Results:**
- ✅ Expense created
- ✅ Expense number generated (EXP-YYYY-NNNN)
- ✅ Status = PENDING
- ✅ No financial event yet (not paid)

**API Endpoint:** `POST /api/expenses`

---

### Test Case 4.2: Approve Expense

**Prerequisites:** Expense created (Test 4.1)

**Steps:**
1. Navigate to Expenses list
2. Find pending expense
3. Click "Approve"
4. Confirm approval

**Expected Results:**
- ✅ Status = APPROVED
- ✅ Approved by user recorded
- ✅ Approval date recorded

**API Endpoint:** `POST /api/expenses/:id/approve`

---

### Test Case 4.3: Mark Expense as Paid

**Prerequisites:** Approved expense (Test 4.2)

**Steps:**
1. Navigate to approved expense
2. Click "Mark as Paid"

**Expected Results:**
- ✅ Status = PAID
- ✅ Financial event (COST_ADJUSTMENT) recorded
- ✅ Cash in hand decreased (if cash payment)
- ✅ Expense included in profit calculations

**API Endpoint:** `POST /api/expenses/:id/pay`

**Verify:**
- Financial events show COST_ADJUSTMENT
- Expense status = PAID
- Cash in hand balance updated (if cash)

---

## 💵 MODULE 5: CASH IN HAND

### Test Case 5.1: Open Cash Register

**Prerequisites:** Location exists

**Steps:**
1. Navigate to Cash in Hand → Open Register
2. Select location
3. Enter opening balance: 1000
4. Select date (today)
5. Click "Open"

**Expected Results:**
- ✅ Cash register opened
- ✅ Opening balance recorded
- ✅ Status = OPEN
- ✅ Can process cash transactions

**API Endpoint:** `POST /api/cash-in-hand/open`

---

### Test Case 5.2: View Cash Balance

**Steps:**
1. Navigate to Cash in Hand → Balance
2. Select location
3. Select date

**Expected Results:**
- ✅ Current balance displayed
- ✅ Opening balance shown
- ✅ Transactions listed
- ✅ Calculated balance matches

**API Endpoint:** `GET /api/cash-in-hand/balance`

---

### Test Case 5.3: Count Cash

**Prerequisites:** Cash register opened (Test 5.1)

**Steps:**
1. Navigate to Cash in Hand
2. Click "Count Cash"
3. Enter actual count: 1050
4. Add notes (optional)
5. Click "Submit Count"

**Expected Results:**
- ✅ Count recorded
- ✅ Variance calculated (if different from expected)
- ✅ Status = COUNTED
- ✅ Can be approved

**API Endpoint:** `POST /api/cash-in-hand/count`

---

## 📄 MODULE 6: RECEIPTS & INVOICES

### Test Case 6.1: Generate Receipt (PDF)

**Prerequisites:** Completed sale (Test 2.1)

**Steps:**
1. Navigate to completed sale
2. Click "Generate Receipt" or "Print Receipt"
3. Select format: PDF
4. Click "Generate"

**Expected Results:**
- ✅ Receipt PDF generated
- ✅ Receipt number assigned
- ✅ PDF downloadable
- ✅ Receipt saved in system

**API Endpoint:** `POST /api/receipts/generate/:saleId?format=PDF`

**Verify:**
- PDF opens correctly
- All sale details visible
- Company branding shown
- Receipt number unique

---

### Test Case 6.2: View Invoice Settings

**Steps:**
1. Navigate to Settings → Invoice Settings

**Expected Results:**
- ✅ Current settings displayed
- ✅ All customization options visible
- ✅ Can edit settings

**API Endpoint:** `GET /api/invoice-settings`

---

### Test Case 6.3: Update Invoice Settings

**Steps:**
1. Navigate to Invoice Settings
2. Change settings:
   - Brand name font size
   - Logo position
   - Footer text
   - Colors
3. Click "Save"

**Expected Results:**
- ✅ Settings saved
- ✅ Changes applied to new receipts
- ✅ Success message displayed

**API Endpoint:** `PATCH /api/invoice-settings`

**Verify:**
- Generate new receipt
- Settings reflected in receipt

---

## 📊 MODULE 7: REPORTS & DASHBOARDS

### Test Case 7.1: Purchase Dashboard

**Steps:**
1. Navigate to Purchases → Dashboard

**Expected Results:**
- ✅ Total orders count
- ✅ Pending orders count
- ✅ Completed orders count
- ✅ Total value
- ✅ Monthly/yearly totals

**API Endpoint:** `GET /api/purchases/dashboard`

---

### Test Case 7.2: Sales Reports

**Steps:**
1. Navigate to Sales → Reports
2. Select date range
3. Select filters (location, customer, etc.)
4. Click "Generate Report"

**Expected Results:**
- ✅ Sales data displayed
- ✅ Totals calculated
- ✅ Filters applied correctly
- ✅ Data exportable (if available)

**API Endpoint:** `GET /api/pos/sales/reports`

---

### Test Case 7.3: Daily Sales Summary

**Steps:**
1. Navigate to POS → Daily Summary
2. Select date (today)

**Expected Results:**
- ✅ Transaction count
- ✅ Total sales amount
- ✅ Total discount
- ✅ Total tax
- ✅ Breakdown by hour (if available)

**API Endpoint:** `GET /api/pos/sales/daily-summary`

---

## 🔍 INTEGRATION TESTS

### Test Case 8.1: End-to-End Purchase to Sale Flow

**Steps:**
1. Create purchase order (Product A: 100 units)
2. Receive purchase order
3. Verify stock = 100
4. Create POS sale (Product A: 10 units)
5. Verify stock = 90
6. Check financial events:
   - COST_PURCHASE for purchase
   - REVENUE for sale

**Expected Results:**
- ✅ Stock movements correct
- ✅ Financial events recorded
- ✅ Profit calculation accurate

---

### Test Case 8.2: Stock Consistency Check

**Steps:**
1. Note initial stock for Product A
2. Perform multiple operations:
   - Purchase receive: +50
   - Sale: -20
   - Production: -10 (raw material), +5 (finished)
   - Return: +2
3. Check final stock

**Expected Results:**
- ✅ Final stock = Initial + 50 - 20 - 10 + 5 + 2 = Initial + 27
- ✅ All movements logged in stock transactions
- ✅ Stock balance matches sum of transactions

---

### Test Case 8.3: Financial Event Consistency

**Steps:**
1. Create purchase: 1000 (COST_PURCHASE)
2. Create sale: 1500 (REVENUE)
3. Create expense: 200 (COST_ADJUSTMENT)
4. Check profit calculation

**Expected Results:**
- ✅ Revenue = 1500
- ✅ Costs = 1000 + 200 = 1200
- ✅ Profit = 1500 - 1200 = 300
- ✅ All events recorded correctly

---

## ⚠️ ERROR SCENARIOS TO TEST

### Error Test 1: Invalid Data
- Try to create purchase with negative quantity
- Try to create sale with zero quantity
- Try to enter invalid dates

**Expected:** Validation errors displayed

### Error Test 2: Missing Required Fields
- Try to create purchase without supplier
- Try to create sale without location
- Try to create expense without category

**Expected:** Required field errors

### Error Test 3: Business Rule Violations
- Try to receive purchase twice
- Try to edit completed sale
- Try to complete production with insufficient materials

**Expected:** Business rule error messages

---

## ✅ TESTING CHECKLIST

### Purchases
- [ ] Create purchase order
- [ ] Receive purchase (full)
- [ ] Receive purchase (partial)
- [ ] Receive purchase (with rejections)
- [ ] Prevent double receive
- [ ] Create purchase return
- [ ] Edit purchase (before receive)
- [ ] Prevent edit (after receive)
- [ ] Delete purchase (before receive)
- [ ] Prevent delete (after receive)

### Sales/POS
- [ ] Create cash sale
- [ ] Create credit sale
- [ ] Create partial payment sale
- [ ] Prevent negative stock sale
- [ ] Edit draft sale
- [ ] Prevent edit completed sale
- [ ] Add payment to credit sale
- [ ] Create sale return
- [ ] Process sale return
- [ ] Cancel sale

### Production
- [ ] Create production order
- [ ] Start production
- [ ] Complete production
- [ ] Prevent insufficient materials

### Expenses
- [ ] Create expense
- [ ] Approve expense
- [ ] Mark expense as paid

### Cash in Hand
- [ ] Open cash register
- [ ] View cash balance
- [ ] Count cash

### Receipts & Settings
- [ ] Generate receipt PDF
- [ ] View invoice settings
- [ ] Update invoice settings

### Reports
- [ ] Purchase dashboard
- [ ] Sales reports
- [ ] Daily sales summary

### Integration
- [ ] End-to-end purchase to sale
- [ ] Stock consistency
- [ ] Financial event consistency

---

## 📝 TESTING NOTES

### Stock Verification
After each stock-affecting operation, verify:
1. Stock balance updated correctly
2. Stock transaction logged
3. Opening/closing quantities recorded

### Financial Verification
After each financial operation, verify:
1. Financial event recorded
2. Event type correct
3. Amount correct
4. Reference linked correctly

### Data Integrity
- All operations should be atomic (all or nothing)
- No partial updates
- All related records updated together

---

## 🐛 BUG REPORTING TEMPLATE

If you find issues, report with:
1. **Module:** (Purchases/Sales/Production/etc.)
2. **Test Case:** (Reference number)
3. **Steps to Reproduce:**
4. **Expected Result:**
5. **Actual Result:**
6. **Screenshots:** (if applicable)
7. **Browser/Device:**
8. **API Response:** (check Network tab)

---

## 🎯 SUCCESS CRITERIA

Phase 3 is considered **PASSED** if:
- ✅ All purchase operations work correctly
- ✅ All sales operations work correctly
- ✅ Stock movements are accurate
- ✅ Financial events are recorded
- ✅ No data inconsistencies
- ✅ All validations work
- ✅ All error messages are clear
- ✅ API responses are consistent
- ✅ No runtime errors in console

---

**Happy Testing! 🚀**

