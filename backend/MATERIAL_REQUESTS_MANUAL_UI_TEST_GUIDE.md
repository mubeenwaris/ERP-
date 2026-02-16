# Material Requests - Manual UI Test Guide

## Overview
This guide provides step-by-step instructions for manually testing the Material Requests module in the factory management system. The module handles requests for materials needed for production, maintenance, quality control, research, and general operations.

## Prerequisites

### Required Setup
1. **Active User Account**: Ensure you're logged in with appropriate permissions:
   - `material-requests.create` - To create requests
   - `material-requests.view` - To view requests
   - `material-requests.approve` - To approve/reject requests
   - `material-requests.fulfill` - To release/complete requests

2. **Required Data**:
   - At least **one active Plant** (for production requests)
   - At least **one active Warehouse** with zones
   - At least **one active Product** with stock
   - At least **one Production Order** (optional, for linking production requests)

3. **Test Data Preparation**:
   - Create a test product: `TEST-MAT-001` (e.g., "Test Material A")
   - Ensure the product has stock in at least one warehouse/zone
   - Note the warehouse and zone IDs for testing

---

## Test 1: Create a Draft Material Request

**Objective**: Verify that users can create and save draft material requests.

### Steps:
1. Navigate to: `Dashboard → Factory → Material Requests → Create Request`
2. Fill in the form:
   - **Request Type**: Select `GENERAL` (or any available type)
   - **Priority**: Select `MEDIUM`
   - **Plant**: Select an active plant (if required)
   - **Required Date**: Set a future date (e.g., 7 days from today)
   - **Notes**: Enter "Test draft request"
3. **Add Items**:
   - Click **"Add Item"** or **"Search Products"**
   - Search for `TEST-MAT-001` (or any product)
   - Select the product
   - Enter **Quantity**: `10`
   - Enter **Unit**: Match the product's unit (e.g., `KG`)
   - Add **Notes** (optional): "For testing purposes"
   - Click **"Add"** or **"Save Item"**
4. **Save as Draft**:
   - Click **"Save as Draft"** button (if available)
   - OR leave the form without submitting and navigate away
5. **Verify Draft**:
   - Navigate to: `Material Requests → Drafts`
   - Confirm your draft request appears in the list
   - Verify it shows status: **DRAFT**
   - Click on the request to view details

**Expected Result**: 
- Draft request is saved successfully
- Request appears in "Drafts" view
- Request can be edited later
- Request has status **DRAFT**

---

## Test 2: Create and Submit a Material Request

**Objective**: Verify the complete creation and submission workflow.

### Steps:
1. Navigate to: `Dashboard → Factory → Material Requests → Create Request`
2. Fill in the form:
   - **Request Type**: Select `PRODUCTION`
   - **Priority**: Select `HIGH`
   - **Plant**: Select an active plant
   - **Production Order**: Select an existing production order (if available)
   - **Required Date**: Set a date 5 days from today
   - **Notes**: Enter "Urgent production material request"
3. **Add Multiple Items**:
   - **Item 1**:
     - Product: `TEST-MAT-001`
     - Quantity: `50`
     - Unit: `KG`
   - **Item 2**:
     - Product: Any other product
     - Quantity: `20`
     - Unit: Match product unit
4. **Submit Request**:
   - Click **"Submit Request"** or **"Create Request"**
   - Confirm submission (if confirmation dialog appears)
5. **Verify Submission**:
   - You should see a success message: "Material request created successfully"
   - Navigate to: `Material Requests → All Requests`
   - Find your request in the list
   - Verify it shows status: **PENDING**
   - Verify it shows priority: **HIGH**
   - Click on the request to view full details

**Expected Result**:
- Request is created and submitted successfully
- Request appears in "All Requests" with status **PENDING**
- Request appears in "Pending Approval" view
- Request details show all entered information correctly
- Request number is auto-generated (e.g., `MR-2024-001`)

---

## Test 3: View All Requests

**Objective**: Verify the "All Requests" view displays all material requests correctly.

### Steps:
1. Navigate to: `Dashboard → Factory → Material Requests → All Requests`
2. **Verify Filters**:
   - Use **Search**: Type a request number or product name
   - Use **Status Filter**: Select different statuses (PENDING, APPROVED, etc.)
   - Use **Priority Filter**: Select different priorities (LOW, MEDIUM, HIGH, URGENT)
   - Click **"Clear Filters"** to reset
3. **Verify Table Columns**:
   - Request Number
   - Request Type
   - Priority
   - Status
   - Requested By
   - Request Date
   - Required Date
   - Items Count
   - Actions (View, Edit, etc.)
4. **Verify Pagination**:
   - If more than 20 requests exist, verify pagination controls work
   - Navigate to next/previous pages
5. **Verify Actions**:
   - Click **"View"** (eye icon) on a request
   - Verify request details page opens correctly
   - Go back to list

**Expected Result**:
- All requests are displayed in a table
- Filters work correctly
- Pagination works if needed
- View action opens request details
- Table is sortable (if sorting is implemented)

---

## Test 4: Pending Approval View

**Objective**: Verify that requests awaiting approval are displayed correctly.

### Steps:
1. Navigate to: `Dashboard → Factory → Material Requests → Pending Approval`
2. **Verify Display**:
   - Only requests with status **PENDING** should appear
   - Verify the request from Test 2 appears here
3. **Verify Request Details**:
   - Click on a pending request
   - Verify all details are visible:
     - Request number
     - Request type
     - Priority
     - Requested by
     - Required date
     - Items list with quantities
     - Notes
4. **Verify Approval Actions** (if you have approval permission):
   - Look for **"Approve"** and **"Reject"** buttons
   - These should be visible if you have `material-requests.approve` permission

**Expected Result**:
- Only PENDING requests are shown
- Request details are complete and accurate
- Approval/rejection actions are visible (if permissions allow)

---

## Test 5: Approve a Material Request

**Objective**: Verify the approval workflow.

### Prerequisites:
- You must have `material-requests.approve` permission
- At least one request with status **PENDING** exists

### Steps:
1. Navigate to: `Material Requests → Pending Approval`
2. **Select Request**:
   - Click on a pending request to view details
   - OR use the **"Approve"** action button from the list
3. **Approve Request**:
   - Click **"Approve"** button
   - If approval comments are required, enter: "Approved for production use"
   - Click **"Confirm Approval"** (if confirmation dialog appears)
4. **Verify Approval**:
   - You should see a success message: "Material request approved successfully"
   - Navigate to: `Material Requests → Approved`
   - Verify the request now appears in "Approved" view
   - Verify status changed to **APPROVED**
   - Verify approval details:
     - Approved by: Your name
     - Approved at: Current date/time
     - Approval comments (if entered)
5. **Verify Status Change**:
   - Go back to `All Requests`
   - Find the same request
   - Verify status badge shows **APPROVED** (green badge)
   - Verify it no longer appears in "Pending Approval"

**Expected Result**:
- Request is approved successfully
- Status changes from **PENDING** to **APPROVED**
- Request moves from "Pending Approval" to "Approved" view
- Approval metadata (who, when, comments) is recorded
- Request can no longer be edited (if business rules enforce this)

---

## Test 6: Reject a Material Request

**Objective**: Verify the rejection workflow.

### Prerequisites:
- You must have `material-requests.approve` permission
- At least one request with status **PENDING** exists

### Steps:
1. Navigate to: `Material Requests → Pending Approval`
2. **Select Request**:
   - Click on a pending request
   - OR use the **"Reject"** action button from the list
3. **Reject Request**:
   - Click **"Reject"** button
   - Enter **Rejection Reason**: "Insufficient stock available" (or any reason)
   - Click **"Confirm Rejection"** (if confirmation dialog appears)
4. **Verify Rejection**:
   - You should see a success message: "Material request rejected successfully"
   - Navigate to: `Material Requests → Rejected`
   - Verify the request now appears in "Rejected" view
   - Verify status changed to **REJECTED**
   - Verify rejection details:
     - Rejected by: Your name
     - Rejected at: Current date/time
     - Rejection reason: The reason you entered
5. **Verify Status Change**:
   - Go back to `All Requests`
   - Find the same request
   - Verify status badge shows **REJECTED** (red badge)
   - Verify it no longer appears in "Pending Approval"

**Expected Result**:
- Request is rejected successfully
- Status changes from **PENDING** to **REJECTED**
- Request moves from "Pending Approval" to "Rejected" view
- Rejection metadata (who, when, reason) is recorded
- Request cannot be approved after rejection (unless business rules allow)

---

## Test 7: Release an Approved Request

**Objective**: Verify the release workflow (fulfilling an approved request).

### Prerequisites:
- At least one request with status **APPROVED** exists
- You must have `material-requests.fulfill` permission
- The requested materials must be available in stock

### Steps:
1. Navigate to: `Material Requests → Approved`
2. **Select Request**:
   - Click on an approved request to view details
   - Verify all items and quantities are listed
3. **Release Request**:
   - Click **"Release"** or **"Fulfill"** button
   - If warehouse/zone selection is required:
     - Select **Source Warehouse**: Choose warehouse with available stock
     - Select **Source Zone**: Choose zone (if applicable)
   - Review the items and quantities
   - Click **"Confirm Release"** (if confirmation dialog appears)
4. **Verify Release**:
   - You should see a success message: "Material request released successfully"
   - Navigate to: `Material Requests → Released`
   - Verify the request now appears in "Released" view
   - Verify status changed to **RELEASED** (or **FULFILLED**)
   - Verify release details:
     - Released by: Your name
     - Released at: Current date/time
5. **Verify Stock Impact**:
   - Navigate to: `Warehouse Stock → Stock Transactions`
   - Filter by the warehouse used
   - Verify **OUT** transactions were created for each item
   - Verify quantities match the requested amounts
   - Verify reference type is **MATERIAL_REQUEST**
6. **Verify Status Change**:
   - Go back to `All Requests`
   - Find the same request
   - Verify status badge shows **RELEASED** (blue badge)
   - Verify it no longer appears in "Approved"

**Expected Result**:
- Request is released successfully
- Status changes from **APPROVED** to **RELEASED** (or **FULFILLED**)
- Request moves from "Approved" to "Released" view
- Stock transactions are created (OUT movements)
- Stock levels decrease by requested quantities
- Release metadata is recorded

---

## Test 8: Complete a Released Request

**Objective**: Verify the completion workflow.

### Prerequisites:
- At least one request with status **RELEASED** (or **FULFILLED**) exists
- You must have `material-requests.fulfill` permission

### Steps:
1. Navigate to: `Material Requests → Released`
2. **Select Request**:
   - Click on a released request to view details
   - Verify all items were fulfilled
3. **Complete Request** (if separate action exists):
   - Click **"Mark as Completed"** or **"Complete"** button
   - Enter completion notes (optional): "All materials delivered to production line"
   - Click **"Confirm"** (if confirmation dialog appears)
4. **Verify Completion**:
   - You should see a success message: "Material request completed successfully"
   - Navigate to: `Material Requests → Completed`
   - Verify the request now appears in "Completed" view
   - Verify status changed to **COMPLETED**
   - Verify completion details:
     - Completed at: Current date/time
     - Completion notes (if entered)
5. **Verify Status Change**:
   - Go back to `All Requests`
   - Find the same request
   - Verify status badge shows **COMPLETED** (gray badge)
   - Verify it no longer appears in "Released"

**Expected Result**:
- Request is completed successfully
- Status changes from **RELEASED** to **COMPLETED**
- Request moves from "Released" to "Completed" view
- Completion metadata is recorded
- Request is archived and no longer active

---

## Test 9: Edit a Draft Request

**Objective**: Verify that draft requests can be edited.

### Steps:
1. Navigate to: `Material Requests → Drafts`
2. **Select Draft**:
   - Click on a draft request from Test 1
   - OR click **"Edit"** action button
3. **Modify Request**:
   - Change **Priority**: From `MEDIUM` to `HIGH`
   - Change **Required Date**: Update to a different date
   - **Modify Items**:
     - Change quantity of an existing item
     - Add a new item
     - Remove an item (if remove button exists)
   - Update **Notes**: "Updated draft request"
4. **Save Changes**:
   - Click **"Save as Draft"** (to keep as draft)
   - OR click **"Submit Request"** (to submit after editing)
5. **Verify Changes**:
   - If saved as draft: Verify changes are reflected in the draft
   - If submitted: Verify request appears in "Pending Approval" with updated data

**Expected Result**:
- Draft can be edited successfully
- Changes are saved correctly
- Draft can be submitted after editing
- All modifications are reflected in the request

---

## Test 10: View Request Details

**Objective**: Verify the request details page displays all information correctly.

### Steps:
1. Navigate to: `Material Requests → All Requests`
2. **Open Request**:
   - Click on any request (or click **"View"** action)
3. **Verify Details Display**:
   - **Header Information**:
     - Request Number
     - Status badge
     - Priority badge
     - Request Type
   - **Request Information**:
     - Requested By: User name and email
     - Request Date
     - Required Date
     - Plant (if applicable)
     - Production Order (if linked)
     - Warehouse (if specified)
   - **Items Table**:
     - Product name and code
     - Quantity requested
     - Unit
     - Available stock (if shown)
     - Notes per item
   - **Status History** (if available):
     - Status changes with timestamps
     - User who made changes
     - Comments/reasons
   - **Approval Information** (if approved):
     - Approved by
     - Approved at
     - Approval comments
   - **Rejection Information** (if rejected):
     - Rejected by
     - Rejected at
     - Rejection reason
   - **Release Information** (if released):
     - Released by
     - Released at
     - Source warehouse/zone
   - **Completion Information** (if completed):
     - Completed at
     - Completion notes
4. **Verify Actions**:
   - Check which action buttons are visible based on status:
     - Draft: Edit, Delete, Submit
     - Pending: Approve, Reject (if you have permission)
     - Approved: Release, Cancel
     - Released: Complete, View Stock Transactions
     - Completed: View only (no actions)
     - Rejected: View only (no actions)

**Expected Result**:
- All request information is displayed correctly
- Status history is accurate (if implemented)
- Action buttons are contextually appropriate
- Details match the data entered during creation

---

## Test 11: Filter and Search Functionality

**Objective**: Verify filtering and search work correctly across all views.

### Steps:
1. Navigate to: `Material Requests → All Requests`
2. **Test Search**:
   - Enter a request number in search box
   - Verify only matching requests appear
   - Enter a product name
   - Verify requests containing that product appear
   - Clear search
3. **Test Status Filter**:
   - Select **PENDING** from status dropdown
   - Verify only pending requests appear
   - Select **APPROVED**
   - Verify only approved requests appear
   - Select **ALL**
   - Verify all requests appear
4. **Test Priority Filter**:
   - Select **HIGH** from priority dropdown
   - Verify only high-priority requests appear
   - Select **URGENT**
   - Verify only urgent requests appear
   - Select **ALL**
   - Verify all requests appear
5. **Test Combined Filters**:
   - Set Status: **PENDING**
   - Set Priority: **HIGH**
   - Enter Search: Product name
   - Verify results match all criteria
   - Click **"Clear Filters"**
   - Verify all filters reset
6. **Test in Different Views**:
   - Repeat filter tests in:
     - Drafts view
     - Pending Approval view
     - Approved view
     - Rejected view
     - Released view
     - Completed view

**Expected Result**:
- Search works correctly in all views
- Status filter works correctly
- Priority filter works correctly
- Combined filters work together
- Clear filters button resets all filters
- Results update in real-time (or after debounce)

---

## Test 12: Integration with Stock Management

**Objective**: Verify material requests integrate correctly with stock management.

### Steps:
1. **Create and Release Request**:
   - Create a material request with items
   - Approve it (if needed)
   - Release it (fulfill the request)
2. **Verify Stock Transactions**:
   - Navigate to: `Warehouse Stock → Stock Transactions`
   - Filter by:
     - Warehouse: The warehouse used in release
     - Reference Type: **MATERIAL_REQUEST**
   - Verify transactions appear:
     - Transaction Type: **OUT**
     - Quantity: Matches requested quantity
     - Reference: Material request number
     - Product: Matches requested product
3. **Verify Stock Balance**:
   - Navigate to: `Warehouse Stock → Stock by Warehouse`
   - Select the warehouse used
   - Find the product that was requested
   - Verify **Available Quantity** decreased by the requested amount
4. **Verify Stock Overview**:
   - Navigate to: `Warehouse Stock → Stock Overview`
   - Verify total quantities reflect the stock decrease
   - Verify value calculations are updated

**Expected Result**:
- Stock transactions are created when request is released
- Stock balances decrease correctly
- Stock overview reflects changes
- Transactions are linked to material request
- All stock movements are traceable

---

## Test 13: Integration with Production Orders

**Objective**: Verify material requests can be linked to production orders.

### Prerequisites:
- At least one Production Order exists

### Steps:
1. **Create Request Linked to Production Order**:
   - Navigate to: `Material Requests → Create Request`
   - Select **Request Type**: `PRODUCTION`
   - Select **Production Order**: Choose an existing production order
   - Fill in other required fields
   - Add items
   - Submit request
2. **Verify Link**:
   - View the created request details
   - Verify **Production Order** field shows the linked order
   - Verify production order number is displayed
   - Click on production order link (if clickable)
   - Verify it navigates to production order details
3. **Verify in Production Order**:
   - Navigate to the linked production order details
   - Verify material requests section shows this request
   - Verify request status is visible

**Expected Result**:
- Material request can be linked to production order
- Link is displayed in request details
- Production order shows linked material requests
- Navigation between request and order works

---

## Test 14: Priority Handling

**Objective**: Verify priority levels work correctly.

### Steps:
1. **Create Requests with Different Priorities**:
   - Create request with **LOW** priority
   - Create request with **MEDIUM** priority
   - Create request with **HIGH** priority
   - Create request with **URGENT** priority
2. **Verify Priority Display**:
   - Navigate to: `All Requests`
   - Verify priority badges display correctly:
     - LOW: Gray badge
     - MEDIUM: Blue badge
     - HIGH: Orange badge
     - URGENT: Red badge
3. **Verify Priority Sorting** (if implemented):
   - Check if requests can be sorted by priority
   - Verify URGENT requests appear first (if default sort)
4. **Verify Priority Filtering**:
   - Filter by each priority level
   - Verify only requests with that priority appear

**Expected Result**:
- Priority badges display correctly
- Priority filtering works
- Priority sorting works (if implemented)
- Priority is visible in all views

---

## Test 15: Request Type Handling

**Objective**: Verify different request types work correctly.

### Steps:
1. **Create Requests with Different Types**:
   - Create request with type **PRODUCTION**
   - Create request with type **MAINTENANCE**
   - Create request with type **QUALITY_CONTROL**
   - Create request with type **RESEARCH**
   - Create request with type **GENERAL**
2. **Verify Type Display**:
   - Navigate to: `All Requests`
   - Verify request type is displayed for each request
   - Verify type is visible in request details
3. **Verify Type Filtering** (if implemented):
   - Filter by request type
   - Verify only requests of that type appear

**Expected Result**:
- All request types can be created
- Request type is displayed correctly
- Type filtering works (if implemented)
- Type is visible in all relevant views

---

## Test 16: Error Handling and Validation

**Objective**: Verify form validation and error handling.

### Steps:
1. **Test Required Fields**:
   - Navigate to: `Create Request`
   - Try to submit without filling required fields
   - Verify error messages appear:
     - Request Type is required
     - Priority is required
     - At least one item is required
   - Verify form does not submit
2. **Test Invalid Quantities**:
   - Add an item with quantity `0`
   - Try to submit
   - Verify error: "Quantity must be greater than 0"
   - Add an item with negative quantity
   - Verify error message
3. **Test Invalid Dates**:
   - Set Required Date to a past date
   - Try to submit
   - Verify error message (if validation exists)
4. **Test Stock Availability** (if implemented):
   - Create request for quantity greater than available stock
   - Verify warning message appears
   - Verify request can still be created (or blocked, depending on business rules)
5. **Test Network Errors**:
   - Disconnect internet (or stop backend)
   - Try to submit request
   - Verify error message: "Failed to create material request"
   - Verify form data is not lost (if possible)

**Expected Result**:
- Required field validation works
- Quantity validation works
- Date validation works (if implemented)
- Stock availability warnings appear (if implemented)
- Error messages are user-friendly
- Form does not submit with invalid data

---

## Test 17: Permissions and Access Control

**Objective**: Verify permissions work correctly.

### Steps:
1. **Test Create Permission**:
   - Log in as user without `material-requests.create`
   - Navigate to: `Material Requests`
   - Verify "Create Request" button is hidden or disabled
   - Try to access create page directly via URL
   - Verify access is denied or redirected
2. **Test View Permission**:
   - Log in as user without `material-requests.view`
   - Try to access material requests page
   - Verify access is denied
3. **Test Approve Permission**:
   - Log in as user without `material-requests.approve`
   - Navigate to: `Pending Approval`
   - Verify "Approve" and "Reject" buttons are hidden
   - Verify approval actions are not available
4. **Test Fulfill Permission**:
   - Log in as user without `material-requests.fulfill`
   - Navigate to: `Approved`
   - Verify "Release" button is hidden
   - Verify release actions are not available

**Expected Result**:
- Permissions are enforced correctly
- Buttons/actions are hidden based on permissions
- Direct URL access is blocked for unauthorized users
- Error messages are shown for unauthorized actions

---

## Test 18: Bulk Operations (if implemented)

**Objective**: Verify bulk operations work correctly.

### Steps:
1. **Test Bulk Approval** (if implemented):
   - Navigate to: `Pending Approval`
   - Select multiple requests (checkboxes)
   - Click **"Bulk Approve"**
   - Verify all selected requests are approved
2. **Test Bulk Rejection** (if implemented):
   - Select multiple pending requests
   - Click **"Bulk Reject"**
   - Enter rejection reason
   - Verify all selected requests are rejected
3. **Test Bulk Export** (if implemented):
   - Select multiple requests
   - Click **"Export"** or **"Download"**
   - Verify CSV/Excel file is downloaded
   - Verify file contains correct data

**Expected Result**:
- Bulk operations work correctly
- All selected items are processed
- Confirmation dialogs appear for bulk actions
- Export files contain correct data

---

## Test 19: Request Number Generation

**Objective**: Verify request numbers are generated correctly.

### Steps:
1. **Create Multiple Requests**:
   - Create 3-5 material requests
   - Note the request numbers generated
2. **Verify Number Format**:
   - Verify format is consistent (e.g., `MR-2024-001`, `MR-2024-002`)
   - Verify numbers are sequential
   - Verify year/month is correct
3. **Verify Uniqueness**:
   - Verify no duplicate request numbers exist
   - Verify numbers are unique across all requests

**Expected Result**:
- Request numbers are auto-generated
- Format is consistent
- Numbers are sequential
- Numbers are unique

---

## Test 20: Status Transitions

**Objective**: Verify all valid status transitions work correctly.

### Steps:
1. **Test Valid Transitions**:
   - **DRAFT → PENDING**: Submit a draft request
   - **PENDING → APPROVED**: Approve a pending request
   - **PENDING → REJECTED**: Reject a pending request
   - **APPROVED → RELEASED**: Release an approved request
   - **RELEASED → COMPLETED**: Complete a released request
2. **Test Invalid Transitions** (should be blocked):
   - Try to approve a **REJECTED** request
   - Try to reject an **APPROVED** request
   - Try to release a **PENDING** request
   - Verify these actions are blocked or not available
3. **Verify Status Badges**:
   - Verify status badges update correctly after each transition
   - Verify badges have correct colors

**Expected Result**:
- Valid status transitions work
- Invalid transitions are blocked
- Status badges update correctly
- Status history is recorded (if implemented)

---

## Summary Checklist

After completing all tests, verify:

- [ ] Draft requests can be created and saved
- [ ] Requests can be submitted successfully
- [ ] All status views display correctly
- [ ] Approval workflow works
- [ ] Rejection workflow works
- [ ] Release workflow works
- [ ] Completion workflow works
- [ ] Draft requests can be edited
- [ ] Request details display correctly
- [ ] Filtering and search work
- [ ] Stock integration works
- [ ] Production order linking works
- [ ] Priority handling works
- [ ] Request type handling works
- [ ] Validation and error handling work
- [ ] Permissions are enforced
- [ ] Request numbers are generated correctly
- [ ] Status transitions work correctly

---

## Common Issues and Troubleshooting

### Issue: Request not appearing in list
**Solution**: 
- Check filters are not hiding the request
- Verify request was saved successfully
- Refresh the page
- Check browser console for errors

### Issue: Cannot approve/reject request
**Solution**:
- Verify you have `material-requests.approve` permission
- Verify request status is **PENDING**
- Check if request is already approved/rejected

### Issue: Cannot release request
**Solution**:
- Verify you have `material-requests.fulfill` permission
- Verify request status is **APPROVED**
- Verify stock is available in selected warehouse/zone

### Issue: Stock not decreasing after release
**Solution**:
- Check stock transactions page for OUT movements
- Verify warehouse/zone selection was correct
- Check if stock ledger service is working
- Verify batch selection (if applicable)

---

## Notes

- This test guide assumes the Material Requests module is fully implemented
- Some features may not be available yet (e.g., bulk operations, status history)
- Adjust test steps based on actual UI implementation
- Document any deviations or issues found during testing
- Update this guide as new features are added

---

**Last Updated**: January 2026
**Version**: 1.0

