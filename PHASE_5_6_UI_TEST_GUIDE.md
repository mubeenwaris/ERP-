# Phase 5 & 6 Modules - Manual UI Testing Guide

## 🎯 Test Objective
Comprehensive manual testing guide for Phase 5 & 6 modules:
- **Production Orders** (Phase 5)
- **Work Orders** (Phase 5)
- **BOM (Bill of Materials)** (Phase 5)
- **Quality Control Inspections** (Phase 6)
- **Waste Management** (Phase 6)

---

## ✅ Prerequisites

Before starting tests, ensure:

1. **Backend Running**: `http://localhost:5000` (Docker container running)
2. **Frontend Running**: `http://localhost:3000`
3. **User Logged In**: Admin or Staff role with proper permissions
4. **Master Data Created**:
   - At least 1 Product
   - At least 1 Plant
   - At least 1 Production Line (optional)
   - At least 1 Warehouse
   - At least 1 Supplier (for production orders)

---

## 📦 Module 1: Production Orders

### **Test 1.1: View Production Orders List**

**Steps:**
1. Navigate to: **Factory Management** → **Production Orders** (`/dashboard/production-orders`)
2. Verify the page loads without errors
3. Check if production orders table is displayed
4. Verify filters are working:
   - Status filter (DRAFT, PLANNED, IN_PROGRESS, COMPLETED, CANCELLED)
   - Date range filter
   - Search by order number/product name

**✅ Expected Results:**
- Page loads successfully
- Production orders table displays with columns: Order Number, Product, Quantity, Status, Dates
- Filters are functional
- Pagination works (if multiple pages)

**❌ Failure Indicators:**
- Page shows error or blank screen
- Table doesn't load
- Filters don't work
- Console errors

---

### **Test 1.2: Create Production Order**

**Steps:**
1. Navigate to: **Production Orders** → **Create Order** (`/dashboard/production-orders/create`)
2. Fill in the form:
   - **Product**: Select a product from dropdown
   - **Planned Quantity**: Enter a number (e.g., 100)
   - **Plant**: Select a plant
   - **Production Line**: Select (optional)
   - **Planned Start Date**: Select future date
   - **Planned End Date**: Select date after start date
   - **Priority**: Select (LOW, MEDIUM, HIGH, URGENT)
   - **Status**: Select DRAFT or PLANNED
   - **Notes**: Add optional notes
3. Click **"Create Production Order"** or **"Save as Draft"**

**✅ Expected Results:**
- Form validates required fields
- Success notification appears
- Redirects to production order detail page
- Order appears in the list with correct status
- Order number is auto-generated

**❌ Failure Indicators:**
- Form validation errors (when fields are valid)
- API error on submit
- No success notification
- Order doesn't appear in list

---

### **Test 1.3: View Production Order Details**

**Steps:**
1. From Production Orders list, click on an order number
2. Verify detail page loads (`/dashboard/production-orders/[id]`)
3. Check all sections:
   - Order Information (number, status, dates, priority)
   - Product Details
   - Plant/Production Line Info
   - Progress Tracking (if IN_PROGRESS or COMPLETED)
   - Material Issues (if any)
   - Finished Goods Batches (if completed)
   - Notes

**✅ Expected Results:**
- Detail page loads without errors
- All information displays correctly
- Status badge shows correct color
- Progress bar/percentage shows (if applicable)
- Related data (product, plant) links work

**❌ Failure Indicators:**
- Page doesn't load
- Missing information
- Broken links
- Incorrect status display

---

### **Test 1.4: Update Production Order Status**

**Steps:**
1. Open a production order detail page
2. For DRAFT orders:
   - Click **"Start Production"** or **"Mark as Planned"**
   - Verify status changes
3. For PLANNED orders:
   - Click **"Start Production"**
   - Verify status changes to IN_PROGRESS
4. For IN_PROGRESS orders:
   - Update **Completed Quantity**
   - Click **"Update Progress"**
   - Verify progress percentage updates
5. For IN_PROGRESS orders:
   - Click **"Complete Order"**
   - Verify status changes to COMPLETED

**✅ Expected Results:**
- Status updates successfully
- Success notification appears
- Status badge updates immediately
- Progress tracking updates correctly
- Stock ledger entries created (for completed orders)

**❌ Failure Indicators:**
- Status doesn't update
- API errors
- Stock not updated
- Progress not tracked

---

### **Test 1.5: Edit Production Order**

**Steps:**
1. Open a DRAFT or PLANNED production order
2. Click **"Edit"** button
3. Modify fields:
   - Change quantity
   - Change dates
   - Change priority
   - Update notes
4. Click **"Save Changes"**

**✅ Expected Results:**
- Edit form loads with current values
- Changes save successfully
- Success notification appears
- Updated values reflect on detail page

**❌ Failure Indicators:**
- Edit form doesn't load
- Changes don't save
- Validation errors on valid data

---

### **Test 1.6: Cancel Production Order**

**Steps:**
1. Open a production order (DRAFT, PLANNED, or IN_PROGRESS)
2. Click **"Cancel Order"** button
3. Confirm cancellation in dialog
4. Verify status changes to CANCELLED

**✅ Expected Results:**
- Cancellation dialog appears
- Order status updates to CANCELLED
- Order appears in cancelled filter
- Success notification

**❌ Failure Indicators:**
- Cancellation doesn't work
- Status doesn't update
- No confirmation dialog

---

## 🔧 Module 2: Work Orders

### **Test 2.1: View Work Orders List**

**Steps:**
1. Navigate to: **Factory Management** → **Work Orders** (`/dashboard/work-orders`)
2. Verify page loads
3. Check filters:
   - Status (DRAFT, SCHEDULED, IN_PROGRESS, COMPLETED, CANCELLED)
   - Production Order filter
   - Date range

**✅ Expected Results:**
- List page loads
- Work orders table displays
- Filters work correctly
- Status badges show correct colors

---

### **Test 2.2: Create Work Order**

**Steps:**
1. Navigate to: **Work Orders** → **Create Order** (`/dashboard/work-orders/create`)
2. Fill form:
   - **Production Order**: Select from dropdown (optional)
   - **Title**: Enter title
   - **Description**: Enter description
   - **Status**: Select DRAFT or SCHEDULED
   - **Priority**: Select priority level
3. Click **"Create Work Order"**

**✅ Expected Results:**
- Form validates correctly
- Work order created successfully
- Redirects to detail page
- Work order number auto-generated

---

### **Test 2.3: View Work Order Details**

**Steps:**
1. Click on a work order from the list
2. Verify detail page (`/dashboard/work-orders/[id]`)
3. Check sections:
   - Work Order Info
   - Linked Production Order (if any)
   - Status and Priority
   - Dates
   - Description

**✅ Expected Results:**
- Detail page loads
- All information displays
- Links to production order work (if linked)

---

### **Test 2.4: Update Work Order Status**

**Steps:**
1. Open a work order
2. For DRAFT: Click **"Schedule"** → Status becomes SCHEDULED
3. For SCHEDULED: Click **"Start Work"** → Status becomes IN_PROGRESS
4. For IN_PROGRESS: Click **"Complete"** → Status becomes COMPLETED

**✅ Expected Results:**
- Status updates successfully
- Success notifications appear
- Status badge updates

---

### **Test 2.5: View Work Order Schedule**

**Steps:**
1. Navigate to: **Work Orders** → **Schedule** (`/dashboard/work-orders/schedule`)
2. Verify schedule view loads
3. Check calendar/timeline view
4. Verify work orders appear on correct dates

**✅ Expected Results:**
- Schedule page loads
- Work orders displayed on calendar
- Can filter by status/priority
- Can navigate between dates

---

## 📋 Module 3: BOM (Bill of Materials)

### **Test 3.1: View BOM List**

**Steps:**
1. Navigate to: **Factory Management** → **BOM** (`/dashboard/bom`)
2. Verify page loads
3. Check filters:
   - Status (DRAFT, ACTIVE, ARCHIVED)
   - Product filter
   - Version filter

**✅ Expected Results:**
- BOM list displays
- Filters work
- Status badges show correctly
- Can see product, version, status

---

### **Test 3.2: Create BOM**

**Steps:**
1. Navigate to: **BOM** → **Create BOM** (`/dashboard/bom/create`)
2. Fill form:
   - **Product**: Select product
   - **Version**: Enter version (e.g., "1.0")
   - **Status**: Select DRAFT or ACTIVE
   - **Components**: Add components:
     - Click **"Add Component"**
     - Select material/product
     - Enter quantity
     - Enter unit of measure
     - Add more components as needed
   - **Notes**: Optional notes
3. Click **"Create BOM"**

**✅ Expected Results:**
- Form validates
- BOM created successfully
- Components saved correctly
- Redirects to detail page
- BOM appears in list

**❌ Failure Indicators:**
- Components don't save
- Validation errors on valid data
- BOM doesn't appear in list

---

### **Test 3.3: View BOM Details**

**Steps:**
1. Click on a BOM from the list
2. Verify detail page (`/dashboard/bom/[id]`)
3. Check sections:
   - BOM Information (product, version, status)
   - Components List (with quantities)
   - Version History (if multiple versions)
   - Notes

**✅ Expected Results:**
- Detail page loads
- All components display
- Quantities correct
- Product links work

---

### **Test 3.4: Edit BOM**

**Steps:**
1. Open a BOM (DRAFT status)
2. Click **"Edit"**
3. Modify:
   - Add/remove components
   - Update quantities
   - Change version
   - Update notes
4. Click **"Save Changes"**

**✅ Expected Results:**
- Edit form loads with current data
- Changes save successfully
- Components update correctly

---

### **Test 3.5: Archive/Activate BOM**

**Steps:**
1. Open an ACTIVE BOM
2. Click **"Archive"** or **"Mark as Obsolete"**
3. Verify status changes to ARCHIVED
4. Open an ARCHIVED BOM
5. Click **"Activate"** (if available)
6. Verify status changes to ACTIVE

**✅ Expected Results:**
- Status updates correctly
- Archived BOMs appear in archived filter
- Active BOMs appear in active filter

---

## 🛡️ Module 4: Quality Control Inspections

### **Test 4.1: View Inspections List**

**Steps:**
1. Navigate to: **Quality & Control** → **Quality Control** → **Inspections** (`/dashboard/quality-control/inspections`)
2. Verify page loads
3. Check filters:
   - Status (PENDING, PASSED, FAILED, CONDITIONAL)
   - Inspection Type (INCOMING, IN_PROCESS, FINAL)
   - Date range
   - Product filter

**✅ Expected Results:**
- Inspections list displays
- Filters work
- Status badges show correct colors
- Can see inspection number, product, status, date

---

### **Test 4.2: Create Quality Inspection**

**Steps:**
1. Navigate to: **Quality Control** → **Create Inspection** (`/dashboard/quality-control/inspections/create`)
2. Fill form:
   - **Product**: Select product
   - **Batch** (optional): Select batch if available
   - **Inspection Number**: Auto-generated or enter manually
   - **Inspection Type**: Select (INCOMING, IN_PROCESS, FINAL)
   - **Quality Status**: Select (PENDING, PASSED, FAILED, CONDITIONAL)
   - **Results**: Enter inspection results
   - **Notes**: Optional notes
   - **Observations**: Add observations (array)
3. Click **"Create Inspection"**

**✅ Expected Results:**
- Form validates
- Inspection created successfully
- Success notification
- Redirects to detail page
- Stock ledger updated (if status affects stock)
- Financial events created (if applicable)

**❌ Failure Indicators:**
- API errors
- Stock not updated
- Financial events not created
- Inspection doesn't appear in list

---

### **Test 4.3: View Inspection Details**

**Steps:**
1. Click on an inspection from the list
2. Verify detail page loads
3. Check sections:
   - Inspection Information
   - Product Details
   - Batch Information (if applicable)
   - Inspection Results
   - Quality Status
   - Observations
   - Inspector Information
   - Dates

**✅ Expected Results:**
- Detail page loads
- All information displays correctly
- Links to product/batch work
- Status badge shows correct color

---

### **Test 4.4: Update Inspection Status**

**Steps:**
1. Open a PENDING inspection
2. Click **"Update Status"** or edit
3. Change status to PASSED, FAILED, or CONDITIONAL
4. Update results/notes if needed
5. Click **"Save Changes"**

**✅ Expected Results:**
- Status updates successfully
- Stock ledger updated (if applicable)
- Financial events updated
- Success notification

---

### **Test 4.5: Filter Inspections by Status**

**Steps:**
1. Go to Inspections list
2. Click filter: **Pending**
3. Verify only PENDING inspections show
4. Click filter: **Passed**
5. Verify only PASSED inspections show
6. Repeat for FAILED and CONDITIONAL

**✅ Expected Results:**
- Filters work correctly
- Correct inspections displayed
- Count matches filtered results

---

## ♻️ Module 5: Waste Management

### **Test 5.1: View Waste Records List**

**Steps:**
1. Navigate to: **Quality & Control** → **Waste Management** (`/dashboard/waste-management`)
2. Verify page loads
3. Check filters:
   - Waste Type (SCRAP, REWORK, HAZARDOUS, OTHER)
   - Date range
   - Product filter
   - Production Order filter

**✅ Expected Results:**
- Waste records list displays
- Filters work
- Can see waste type, quantity, product, date
- Type badges show correct colors

---

### **Test 5.2: Create Waste Record**

**Steps:**
1. Navigate to: **Waste Management** → **Record Waste** (`/dashboard/waste-management/create`)
2. Fill form:
   - **Product**: Select product
   - **Batch** (optional): Select batch
   - **Waste Type**: Select (SCRAP, REWORK, HAZARDOUS, OTHER)
   - **Quantity**: Enter quantity
   - **Unit**: Select unit of measure
   - **Production Order** (optional): Link to production order
   - **Warehouse**: Select warehouse (if applicable)
   - **Zone** (optional): Select zone
   - **Reason**: Enter reason for waste
   - **Notes**: Optional notes
3. Click **"Record Waste"**

**✅ Expected Results:**
- Form validates
- Waste record created successfully
- Success notification
- Stock ledger updated (stock decreased)
- Financial events created (cost recorded)
- Redirects to detail page

**❌ Failure Indicators:**
- API errors
- Stock not updated
- Financial events not created
- Waste record doesn't appear in list

---

### **Test 5.3: View Waste Record Details**

**Steps:**
1. Click on a waste record from the list
2. Verify detail page loads
3. Check sections:
   - Waste Information (type, quantity, date)
   - Product Details
   - Batch Information (if applicable)
   - Production Order Link (if linked)
   - Warehouse/Zone Information
   - Reason and Notes
   - Financial Impact (cost)

**✅ Expected Results:**
- Detail page loads
- All information displays
- Links work (product, production order, warehouse)
- Cost information displays correctly

---

### **Test 5.4: Update Waste Record**

**Steps:**
1. Open a waste record
2. Click **"Edit"**
3. Modify:
   - Update quantity
   - Change waste type
   - Update reason/notes
4. Click **"Save Changes"**

**✅ Expected Results:**
- Edit form loads with current data
- Changes save successfully
- Stock ledger updated (if quantity changed)
- Financial events updated
- Success notification

---

### **Test 5.5: Filter by Waste Type**

**Steps:**
1. Go to Waste Management list
2. Click filter: **By Type** or select type filter
3. Select: **SCRAP**
4. Verify only SCRAP records show
5. Repeat for REWORK, HAZARDOUS, OTHER

**✅ Expected Results:**
- Type filter works
- Correct records displayed
- Count matches filtered results

---

### **Test 5.6: View Waste by Production Order**

**Steps:**
1. Go to Waste Management list
2. Filter by a specific Production Order
3. Verify all waste records for that order display
4. Check total waste quantity/cost for the order

**✅ Expected Results:**
- Production order filter works
- Related waste records display
- Aggregated totals show correctly

---

## 🔗 Integration Tests

### **Test 6.1: Production Order → Work Order Flow**

**Steps:**
1. Create a Production Order (status: PLANNED)
2. Create a Work Order linked to that Production Order
3. Start the Work Order (status: IN_PROGRESS)
4. Complete the Work Order (status: COMPLETED)
5. Update Production Order progress
6. Complete Production Order

**✅ Expected Results:**
- Work order links to production order correctly
- Production order shows linked work orders
- Progress tracking works across both
- Completion flows correctly

---

### **Test 6.2: Production Order → Quality Inspection Flow**

**Steps:**
1. Create and complete a Production Order
2. Create a Quality Inspection for the finished product
3. Link inspection to production order (if applicable)
4. Verify inspection appears in production order details

**✅ Expected Results:**
- Inspections can be linked to production orders
- Production order shows quality inspection status
- Stock updated based on inspection results

---

### **Test 6.3: Production Order → Waste Management Flow**

**Steps:**
1. Create a Production Order
2. Start production (status: IN_PROGRESS)
3. Record waste during production
4. Link waste record to production order
5. Complete production order
6. Verify waste totals in production order

**✅ Expected Results:**
- Waste can be linked to production orders
- Production order shows waste records
- Waste costs included in production costing
- Total waste quantity/cost calculated correctly

---

### **Test 6.4: BOM → Production Order Flow**

**Steps:**
1. Create a BOM for a product
2. Create a Production Order for that product
3. Verify BOM components are suggested/used
4. Check material requirements from BOM

**✅ Expected Results:**
- Production order can reference BOM
- BOM components shown in production order
- Material requirements calculated from BOM
- Stock checks against BOM components

---

## 📊 Dashboard & Reports Tests

### **Test 7.1: Factory Dashboard**

**Steps:**
1. Navigate to: **Factory Dashboard** (`/dashboard/factory`)
2. Verify dashboard loads
3. Check metrics:
   - Production Orders (total, in progress, completed)
   - Work Orders status
   - Quality Inspection pass rate
   - Waste totals
   - Production quantity
4. Check charts/graphs display

**✅ Expected Results:**
- Dashboard loads without errors
- All metrics display correctly
- Charts render properly
- Links to detail pages work

---

### **Test 7.2: Quality Reports**

**Steps:**
1. Navigate to: **Factory Reports** → **Quality Reports** (`/dashboard/factory/reports/quality`)
2. Verify report page loads
3. Check filters (date range, product, status)
4. Verify report data displays:
   - Inspection counts by status
   - Pass/fail rates
   - Inspection trends
   - Product quality metrics

**✅ Expected Results:**
- Report page loads
- Filters work
- Data displays correctly
- Charts/graphs render
- Export functions work (if available)

---

### **Test 7.3: Waste Reports**

**Steps:**
1. Navigate to: **Factory Reports** → **Waste Reports** (`/dashboard/factory/reports/waste`)
2. Verify report page loads
3. Check filters
4. Verify data:
   - Waste by type
   - Waste by product
   - Waste by production order
   - Cost analysis
   - Trends over time

**✅ Expected Results:**
- Report loads correctly
- Data accurate
- Filters functional
- Visualizations render

---

## 🐛 Common Issues to Check

### **Error Handling:**
- [ ] Invalid form data shows validation errors
- [ ] API errors display user-friendly messages
- [ ] Network errors handled gracefully
- [ ] 404 pages for invalid IDs
- [ ] Permission errors show appropriate messages

### **Performance:**
- [ ] Lists load within 2-3 seconds
- [ ] Filters respond quickly
- [ ] No console errors
- [ ] No memory leaks on navigation

### **UI/UX:**
- [ ] Loading states show during API calls
- [ ] Success/error notifications appear
- [ ] Forms are intuitive
- [ ] Mobile responsive (if applicable)
- [ ] Accessibility (keyboard navigation, screen readers)

### **Data Integrity:**
- [ ] Stock ledger updates correctly
- [ ] Financial events created properly
- [ ] Status transitions are valid
- [ ] Relationships maintained (BOM→Product, Work Order→Production Order)
- [ ] Audit logs created

---

## 📝 Test Checklist Summary

### **Production Orders:**
- [ ] List view works
- [ ] Create production order
- [ ] View details
- [ ] Update status
- [ ] Edit order
- [ ] Cancel order
- [ ] Progress tracking
- [ ] Material issues tracking

### **Work Orders:**
- [ ] List view works
- [ ] Create work order
- [ ] View details
- [ ] Update status
- [ ] Link to production order
- [ ] Schedule view works

### **BOM:**
- [ ] List view works
- [ ] Create BOM
- [ ] View details
- [ ] Edit BOM
- [ ] Add/remove components
- [ ] Archive/activate
- [ ] Version management

### **Quality Inspections:**
- [ ] List view works
- [ ] Create inspection
- [ ] View details
- [ ] Update status
- [ ] Filter by status/type
- [ ] Stock updates on status change
- [ ] Financial events created

### **Waste Management:**
- [ ] List view works
- [ ] Create waste record
- [ ] View details
- [ ] Edit record
- [ ] Filter by type
- [ ] Link to production order
- [ ] Stock updates
- [ ] Cost tracking

### **Integration:**
- [ ] Production Order ↔ Work Order
- [ ] Production Order ↔ Quality Inspection
- [ ] Production Order ↔ Waste Management
- [ ] BOM ↔ Production Order

### **Reports:**
- [ ] Factory dashboard
- [ ] Quality reports
- [ ] Waste reports
- [ ] Production reports

---

## 🎯 Success Criteria

All Phase 5 & 6 modules are considered **PASSED** if:

1. ✅ All CRUD operations work (Create, Read, Update, Delete)
2. ✅ All status transitions work correctly
3. ✅ Stock ledger updates correctly for all operations
4. ✅ Financial events created for cost/revenue tracking
5. ✅ Relationships between modules work (links, references)
6. ✅ Filters and search work on all list pages
7. ✅ Reports display accurate data
8. ✅ No console errors
9. ✅ No API errors (check Network tab)
10. ✅ User experience is smooth (loading states, notifications)

---

## 📞 Reporting Issues

When reporting issues, include:
1. **Module**: Which module (Production Orders, Work Orders, etc.)
2. **Test Case**: Which test number and name
3. **Steps to Reproduce**: Detailed steps
4. **Expected Result**: What should happen
5. **Actual Result**: What actually happened
6. **Screenshots**: If applicable
7. **Console Errors**: Copy any JavaScript errors
8. **Network Errors**: Check Network tab for failed API calls
9. **Browser**: Browser and version
10. **User Role**: Admin, Staff, etc.

---

## 🔄 Regression Testing

After fixes, re-run:
1. All Create operations
2. All Update operations
3. All Status transitions
4. Integration flows
5. Reports

---

**Last Updated**: 2026-01-23
**Version**: 1.0
**Tested Modules**: Phase 5 & 6 (Production Orders, Work Orders, BOM, Quality Control, Waste Management)

