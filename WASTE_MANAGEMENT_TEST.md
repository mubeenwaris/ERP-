# Waste Management Module - Comprehensive Test Plan

## Overview
This document outlines the programmatic testing approach for the Waste Management module to ensure all functionality works correctly, especially warehouse-based stock validation.

## Test Scenarios

### 1. Record Waste - Warehouse Source Type

#### Test Case 1.1: Record Waste with Valid Warehouse Stock
**Prerequisites:**
- Product exists in database
- Warehouse exists in database
- Product has stock in the selected warehouse (quantity >= requested)

**Steps:**
1. Navigate to `/dashboard/waste-management/create`
2. Select a product from dropdown
3. Select Waste Type: `QUALITY_REJECT`
4. Select Source Type: `WAREHOUSE`
5. Select Warehouse from dropdown (should show available warehouses)
6. Enter Quantity: `10`
7. Enter Reason: `"Quality inspection failed"`
8. Click "Record Entry"

**Expected Results:**
- ✅ Warehouse dropdown appears when Source Type is "WAREHOUSE"
- ✅ Warehouse dropdown is populated with active warehouses
- ✅ Form validates warehouse selection is required
- ✅ Backend receives `warehouseId` in request
- ✅ Backend checks stock in the specified warehouse
- ✅ If stock is sufficient, waste record is created
- ✅ Stock is decreased in the specified warehouse
- ✅ User is redirected to waste management list page
- ✅ Success toast message is displayed

**Backend Validation:**
```typescript
// Expected payload:
{
  productId: "uuid",
  wasteType: "QUALITY_REJECT",
  sourceType: "WAREHOUSE",
  warehouseId: "uuid",  // ✅ Must be present
  quantity: 10,
  reason: "Quality inspection failed"
}

// Stock check should query:
SELECT SUM(available_quantity) 
FROM warehouse_stock_balances
WHERE product_id = ? AND warehouse_id = ?  // ✅ Uses warehouseId
```

#### Test Case 1.2: Record Waste with Insufficient Stock
**Prerequisites:**
- Product exists in database
- Warehouse exists in database
- Product has stock in warehouse but less than requested (e.g., 5 available, requesting 10)

**Steps:**
1. Follow steps 1-7 from Test Case 1.1
2. Enter Quantity greater than available stock

**Expected Results:**
- ✅ Backend validates stock availability
- ✅ Error message: "Insufficient stock. Current: 5, Requested: 10 (Product: ..., Warehouse: ...)"
- ✅ Warehouse ID is included in error message (not "none")
- ✅ Waste record is NOT created
- ✅ Stock is NOT decreased
- ✅ Error toast is displayed to user

#### Test Case 1.3: Record Waste without Warehouse Selection
**Steps:**
1. Select Source Type: `WAREHOUSE`
2. Leave Warehouse field empty
3. Fill other required fields
4. Submit form

**Expected Results:**
- ✅ Frontend validation prevents submission
- ✅ Alert: "Please select a warehouse when source type is Warehouse"
- ✅ Form does not submit

### 2. Record Waste - Other Source Types

#### Test Case 2.1: Production Order Source Type
**Steps:**
1. Select Source Type: `PRODUCTION_ORDER`
2. Production Order dropdown appears
3. Select a production order (optional)
4. Fill other required fields
5. Submit

**Expected Results:**
- ✅ Production Order dropdown appears
- ✅ Dropdown shows available production orders
- ✅ Can select "None" option
- ✅ Waste record created successfully
- ✅ `sourceId` is set if production order selected

#### Test Case 2.2: Quality Inspection Source Type
**Steps:**
1. Select Source Type: `QUALITY_INSPECTION`
2. Quality Inspection dropdown appears
3. Select an inspection (optional)
4. Fill other required fields
5. Submit

**Expected Results:**
- ✅ Quality Inspection dropdown appears
- ✅ Dropdown shows available inspections
- ✅ Can select "None" option
- ✅ Waste record created successfully
- ✅ `sourceId` is set if inspection selected

#### Test Case 2.3: Manual Source Type
**Steps:**
1. Select Source Type: `MANUAL`
2. No additional dropdowns appear
3. Fill required fields
4. Submit

**Expected Results:**
- ✅ No source-specific dropdowns appear
- ✅ Waste record created successfully
- ✅ `sourceId` is null/undefined

### 3. Waste Management List Page

#### Test Case 3.1: View All Records
**Steps:**
1. Navigate to `/dashboard/waste-management`
2. View the list of waste records

**Expected Results:**
- ✅ All waste records are displayed
- ✅ Records show: Waste Number, Type, Product, Quantity, Cost, Plant, Reason, Date
- ✅ Waste type badges are correctly colored
- ✅ Pagination works if records > limit

#### Test Case 3.2: Filter by Waste Type
**Steps:**
1. Select filter: "Production"
2. Verify filtered results

**Expected Results:**
- ✅ Only records with `wasteType: 'PRODUCTION'` are shown
- ✅ Filter persists in URL
- ✅ Count updates correctly

**Test all waste types:**
- PRODUCTION
- QUALITY_REJECT
- EXPIRY
- DAMAGE
- SPOILAGE
- OTHER

#### Test Case 3.3: Search Functionality
**Steps:**
1. Enter search term in search box
2. Verify results

**Expected Results:**
- ✅ Searches waste number, product name, reason
- ✅ Results update as you type (debounced)
- ✅ Search is case-insensitive

### 4. Waste Record Detail Page

#### Test Case 4.1: View Waste Record
**Steps:**
1. Click "View Details" on a waste record
2. Navigate to detail page

**Expected Results:**
- ✅ All record details are displayed
- ✅ Product information shown
- ✅ Warehouse information shown (if applicable)
- ✅ Source type and source ID shown
- ✅ Edit and Delete buttons visible

#### Test Case 4.2: Edit Waste Record
**Steps:**
1. Click "Edit" button
2. Modify waste type, quantity, cost, or reason
3. Save changes

**Expected Results:**
- ✅ Form fields are pre-populated
- ✅ Can update: wasteType, quantity, cost, reason
- ✅ Changes are saved successfully
- ✅ Stock is adjusted if quantity changed
- ✅ Success toast displayed

#### Test Case 4.3: Delete Waste Record
**Steps:**
1. Click "Delete" button
2. Confirm deletion

**Expected Results:**
- ✅ Confirmation dialog appears
- ✅ Record is soft-deleted (deletedAt set)
- ✅ Record no longer appears in list
- ✅ Success toast displayed

### 5. By Type Analytics Page

#### Test Case 5.1: View Waste by Type
**Steps:**
1. Navigate to `/dashboard/waste-management/by-type`
2. View statistics

**Expected Results:**
- ✅ Cards displayed for each waste type
- ✅ Each card shows: Total Records, Total Quantity, Total Cost
- ✅ Summary card shows overall totals
- ✅ Calculations are correct

### 6. Data Flow Validation

#### Test Case 6.1: Frontend to Backend Data Mapping
**Verify payload structure:**
```typescript
// Frontend sends:
{
  productId: string,        // ✅ Required
  wasteType: WasteType,      // ✅ Required (enum)
  sourceType: SourceType,    // ✅ Required (enum)
  quantity: number,          // ✅ Required (> 0)
  reason: string,            // ✅ Required
  warehouseId?: string,      // ✅ Optional, required if sourceType === 'WAREHOUSE'
  batchId?: string,         // ✅ Optional
  cost?: number,             // ✅ Optional
  sourceId?: string,         // ✅ Optional
  plantId?: string,          // ✅ Optional
}

// Backend receives and validates:
- ✅ All required fields present
- ✅ Enums match expected values
- ✅ UUIDs are valid
- ✅ Quantity > 0
```

#### Test Case 6.2: Backend Stock Validation
**Verify stock check logic:**
```typescript
// When warehouseId is provided:
1. ✅ Query: SELECT SUM(available_quantity) 
   FROM warehouse_stock_balances
   WHERE product_id = ? AND warehouse_id = ?

2. ✅ Compare: currentBalance >= quantityToConsume

3. ✅ If insufficient: Throw error with warehouse ID in message

4. ✅ If sufficient: Proceed with stock decrease
```

#### Test Case 6.3: Stock Decrease Logic
**Verify stock is decreased correctly:**
```typescript
// After waste record creation:
1. ✅ StockLedger entry created with:
   - productId
   - warehouseId (if provided)
   - quantity: -requestedQuantity
   - transactionType: OUT
   - referenceType: 'WASTE'
   - referenceId: wasteRecord.id

2. ✅ Warehouse stock balance updated
3. ✅ Batch quantities updated (if using FIFO)
4. ✅ Financial event recorded (COST_WASTE)
```

## Implementation Checklist

### Frontend ✅
- [x] Create form with all required fields
- [x] Warehouse dropdown appears when sourceType === 'WAREHOUSE'
- [x] Production Order dropdown when sourceType === 'PRODUCTION_ORDER'
- [x] Quality Inspection dropdown when sourceType === 'QUALITY_INSPECTION'
- [x] Form validation (required fields, warehouse when WAREHOUSE source)
- [x] Data transformation (frontend to backend format)
- [x] List page with filters
- [x] Detail/edit page
- [x] Delete functionality
- [x] By Type analytics page

### Backend ✅
- [x] DTO validation (wasteType, sourceType enums)
- [x] warehouseId passed to stockLedgerService
- [x] Stock validation with warehouseId
- [x] Stock decrease logic
- [x] Financial event recording
- [x] CRUD operations
- [x] Soft delete

## Test Execution Commands

### Manual Testing Steps:
1. **Test Warehouse Selection:**
   - Create waste record with Source Type = WAREHOUSE
   - Verify warehouse dropdown appears
   - Select warehouse
   - Verify warehouseId is sent in request

2. **Test Stock Validation:**
   - Select product with stock in warehouse A
   - Select warehouse A
   - Request quantity <= available stock
   - Should succeed

   - Select product with stock in warehouse A
   - Select warehouse A
   - Request quantity > available stock
   - Should fail with proper error message

3. **Test All Source Types:**
   - Test each source type (PRODUCTION_ORDER, QUALITY_INSPECTION, WAREHOUSE, PLANT, MANUAL)
   - Verify appropriate dropdowns appear
   - Verify records are created correctly

4. **Test List & Filters:**
   - View all records
   - Filter by waste type
   - Search records
   - Verify pagination

5. **Test Detail/Edit/Delete:**
   - View record details
   - Edit record
   - Delete record
   - Verify all operations work

6. **Test By Type Page:**
   - Navigate to by-type page
   - Verify statistics are correct
   - Verify totals match list view

## Expected Database State After Tests

### Waste Management Table:
- Records created with correct:
  - wasteType (enum value)
  - sourceType (enum value)
  - warehouseId (when sourceType = WAREHOUSE)
  - productId
  - quantity
  - cost

### Stock Ledger Table:
- Entries created for each waste record:
  - transactionType: OUT
  - referenceType: 'WASTE'
  - warehouseId matches waste record
  - quantity is negative

### Warehouse Stock Balances:
- Stock decreased in correct warehouse
- Available quantity updated
- Total quantity updated

## Error Scenarios to Test

1. **Missing warehouseId when sourceType = WAREHOUSE:**
   - Frontend: Validation prevents submission
   - Backend: Should not reach backend (frontend validation)

2. **Invalid warehouseId:**
   - Backend: Returns 404 "Warehouse not found"

3. **Insufficient stock:**
   - Backend: Returns 400 with detailed error message
   - Error includes: Current stock, Requested quantity, Product ID, Warehouse ID

4. **Invalid wasteType:**
   - Backend: Returns 400 "wasteType must be one of: PRODUCTION, QUALITY_REJECT, ..."

5. **Invalid sourceType:**
   - Backend: Returns 400 "sourceType must be one of: PRODUCTION_ORDER, ..."

## Success Criteria

✅ All test cases pass
✅ Warehouse stock validation works correctly
✅ Stock is decreased in the correct warehouse
✅ All CRUD operations work
✅ Filters and search work
✅ By Type analytics are accurate
✅ Error messages are clear and helpful
✅ Data flow from frontend to backend is correct

