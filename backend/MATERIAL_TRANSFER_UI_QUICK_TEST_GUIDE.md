# Material Transfer Module - Quick UI Test Guide

## Prerequisites
- Backend running on `http://localhost:5000`
- Frontend running on `http://localhost:3000`
- Logged in as Admin or Staff user
- At least 2 warehouses created
- At least 1 product with stock in source warehouse

---

## Test 1: Create Material Transfer

### Steps:
1. Navigate to: `http://localhost:3000/dashboard/factory/material-transfers`
2. Click **"+ Create Transfer"** button
3. Fill in the form:
   - **Title**: "Test Transfer - Warehouse to Warehouse"
   - **Description**: "Testing material transfer functionality"
   - **Transfer Type**: Select "WAREHOUSE_TO_WAREHOUSE"
   - **Priority**: Select "MEDIUM"
   - **Scheduled Date**: Select today's date
   - **Source Location**: Select a warehouse (must have stock)
   - **Destination Location**: Select a different warehouse
4. **Add Items**:
   - Click **"+ Add Item"**
   - Select a product that has stock in source warehouse
   - Enter quantity (e.g., 10)
   - Add notes if needed
5. Click **"Create Transfer"**

### Expected Result:
- ✅ Transfer created successfully
- ✅ Toast notification: "Material transfer created successfully"
- ✅ Redirected to transfers list page
- ✅ New transfer appears in list with status "PENDING"

---

## Test 2: View Transfer List

### Steps:
1. Navigate to: `http://localhost:3000/dashboard/factory/material-transfers`
2. Verify the list displays:
   - Transfer Number
   - From Location (source warehouse)
   - To Location (destination warehouse)
   - Items count
   - Total quantity
   - Scheduled date
   - Status badge

### Expected Result:
- ✅ All transfers are displayed
- ✅ Status badges show correct colors:
  - PENDING: Yellow
  - APPROVED: Blue
  - IN_TRANSIT: Blue
  - RECEIVED: Green
  - CANCELLED: Red
- ✅ Search and filter work correctly

---

## Test 3: View Transfer Details

### Steps:
1. From the transfers list, click the **eye icon** (View) on any transfer
2. Verify all sections display correctly:
   - Header with transfer number and locations
   - Status card
   - Overview tab (location details, dates, users)
   - Items tab (product list with quantities)

### Expected Result:
- ✅ All transfer information displays correctly
- ✅ Location names show properly (not "undefined")
- ✅ Dates format correctly
- ✅ Items table shows all products
- ✅ Action buttons appear based on status

---

## Test 4: Approve Transfer (PENDING → APPROVED)

### Steps:
1. Open a transfer with status **PENDING**
2. Click **"Approve"** button (blue button)
3. In the dialog:
   - Optionally add approval comments
   - Click **"Approve"**
4. Verify the status changes

### Expected Result:
- ✅ Approval dialog opens
- ✅ Transfer status changes to **APPROVED**
- ✅ Toast notification: "Transfer approved successfully"
- ✅ "Approved By" section shows in Overview tab
- ✅ Action buttons update: Now shows "Start Transfer" and "Cancel"

---

## Test 5: Start Transfer (APPROVED → IN_TRANSIT)

### Steps:
1. Open a transfer with status **APPROVED**
2. Click **"Start Transfer"** button (blue button with truck icon)
3. In the dialog:
   - Optionally add transport details
   - Click **"Start Transfer"**
4. Verify stock is deducted from source warehouse

### Expected Result:
- ✅ Start dialog opens
- ✅ Transfer status changes to **IN_TRANSIT**
- ✅ Toast notification: "Transfer started successfully"
- ✅ Stock is deducted from source warehouse (check warehouse stock)
- ✅ Action buttons update: Now shows "Receive Transfer" and "Cancel"

---

## Test 6: Receive Transfer (IN_TRANSIT → RECEIVED)

### Steps:
1. Open a transfer with status **IN_TRANSIT**
2. Click **"Receive Transfer"** button (green button)
3. In the dialog:
   - Verify expected quantities for each item
   - Update **Actual Quantity** if different (defaults to expected)
   - Enter **Damaged Quantity** if any (defaults to 0)
   - Optionally add receiving comments
   - Click **"Confirm Receive"**
4. Verify stock is added to destination warehouse

### Expected Result:
- ✅ Receive dialog opens with all items
- ✅ Can update actual and damaged quantities
- ✅ Transfer status changes to **RECEIVED**
- ✅ Toast notification: "Transfer received successfully"
- ✅ Stock is added to destination warehouse (check warehouse stock)
- ✅ Action buttons update: Shows "Transfer completed" message
- ✅ Items table shows actual quantities received

---

## Test 7: Cancel Transfer

### Steps:
1. Open a transfer with status **PENDING**, **APPROVED**, or **IN_TRANSIT**
2. Click **"Cancel"** button (red button with ban icon)
3. In the dialog:
   - Enter cancellation reason (required)
   - Click **"Cancel Transfer"**
4. Verify the status changes

### Expected Result:
- ✅ Cancel dialog opens
- ✅ Transfer status changes to **CANCELLED**
- ✅ Toast notification: "Transfer cancelled successfully"
- ✅ Action buttons update: Shows "Transfer cancelled" message
- ✅ Cannot perform further actions on cancelled transfer

---

## Test 8: Status Filtering

### Steps:
1. Navigate to transfers list
2. Use the status filter dropdown:
   - Select "Pending"
   - Select "Approved"
   - Select "In Transit"
   - Select "Received"
   - Select "Cancelled"
   - Select "All Status"

### Expected Result:
- ✅ List filters correctly by status
- ✅ Only transfers matching selected status are shown
- ✅ Count updates correctly

---

## Test 9: Search Functionality

### Steps:
1. Navigate to transfers list
2. Use the search box:
   - Search by transfer number
   - Search by warehouse name
   - Search by product name

### Expected Result:
- ✅ Search results update as you type
- ✅ Results match search criteria
- ✅ Search is case-insensitive

---

## Test 10: Error Handling

### Steps:
1. Try to start a transfer with insufficient stock:
   - Create a transfer requesting more stock than available
   - Approve it
   - Try to start it

### Expected Result:
- ✅ Error message: "Insufficient stock for material..."
- ✅ Transfer status remains **APPROVED**
- ✅ Transfer can be cancelled or stock can be added

---

## Test 11: Edge Cases

### Steps:
1. **Receive with partial quantities**:
   - Start a transfer
   - Receive with actual quantity less than expected
   - Verify quantities display correctly

2. **Receive with damaged items**:
   - Start a transfer
   - Receive with damaged quantity > 0
   - Verify damaged quantity is recorded

3. **View completed transfer**:
   - Open a **RECEIVED** transfer
   - Verify all information displays
   - Verify no action buttons (only "Transfer completed" message)

### Expected Result:
- ✅ Partial quantities handled correctly
- ✅ Damaged quantities recorded
- ✅ Completed transfers show read-only view

---

## Quick Status Flow Test

### Complete Flow:
1. **Create** → Status: PENDING
2. **Approve** → Status: APPROVED
3. **Start** → Status: IN_TRANSIT (stock deducted from source)
4. **Receive** → Status: RECEIVED (stock added to destination)
5. ✅ **Complete** (no action needed, RECEIVED is final status)

### Alternative Flow (Cancellation):
1. **Create** → Status: PENDING
2. **Cancel** → Status: CANCELLED

---

## UI Elements Checklist

- ✅ Create Transfer button visible
- ✅ Transfer list displays all columns
- ✅ Status badges show correct colors
- ✅ Action buttons appear based on status:
  - PENDING: Approve, Cancel
  - APPROVED: Start Transfer, Cancel
  - IN_TRANSIT: Receive Transfer, Cancel
  - RECEIVED: "Transfer completed" message
  - CANCELLED: "Transfer cancelled" message
- ✅ All dialogs open and close correctly
- ✅ Form validation works
- ✅ Toast notifications appear
- ✅ Loading states show during API calls
- ✅ Error messages display correctly

---

## Common Issues & Solutions

### Issue: "Cannot read properties of undefined"
- **Solution**: Refresh page, ensure backend is running

### Issue: "Insufficient stock" when stock exists
- **Solution**: Check that stock is in batches (not just aggregate balance)
- **Solution**: Restart backend after stock ledger fixes

### Issue: Action buttons not appearing
- **Solution**: Check user permissions
- **Solution**: Verify transfer status matches expected state

### Issue: Location names show as "undefined"
- **Solution**: Ensure `sourceLocationDetails` and `destinationLocationDetails` are set when creating transfer

---

## Test Completion Criteria

✅ All status transitions work correctly
✅ Stock movements are accurate (deducted from source, added to destination)
✅ All action buttons function properly
✅ All dialogs work correctly
✅ Error handling is robust
✅ UI displays all data correctly
✅ Search and filters work
✅ No console errors

---

**Last Updated**: After Material Transfer module implementation
**Test Duration**: ~15-20 minutes for complete flow

