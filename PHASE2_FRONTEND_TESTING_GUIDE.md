# Phase 2 - Complete Frontend Manual Testing Guide

## 🚀 **PRE-TESTING CHECKLIST**

### Step 1: Clear Browser Data (IMPORTANT!)
1. Open browser DevTools (F12)
2. Go to **Application** tab → **Local Storage**
3. Clear all keys, especially:
   - `authBypass` (if exists) - **DELETE THIS**
   - `token` (keep this if logged in)
   - `tenantId` (keep this if logged in)
4. Refresh the page

### Step 2: Verify Backend & Frontend Running
```bash
# Check containers
docker-compose ps

# Check backend logs
docker logs inventory_backend --tail 20

# Backend should be: http://localhost:5000
# Frontend should be: http://localhost:3000
```

### Step 3: Verify API Endpoints
Open Swagger UI: `http://localhost:5000/api/docs`
- Verify you can see all Phase 2 endpoints:
  - `/api/products`
  - `/api/categories`
  - `/api/companies`
  - `/api/uoms`
  - `/api/suppliers`
  - `/api/customers`
  - `/api/locations`
  - `/api/plants`
  - `/api/production-lines`
  - `/api/machines`

---

## 🔐 **AUTHENTICATION TEST**

### Test 0: Login
1. Navigate to: `http://localhost:3000/auth/login`
2. Enter:
   - **Email:** `admin@inventory.com`
   - **Password:** `admin123`
   - **Tenant ID:** `8549`
3. Click **"Sign In"**
4. ✅ **Expected:** Redirect to `/dashboard`, success message
5. **Verify:** Check browser DevTools → Network tab → Should see API calls with:
   - `Authorization: Bearer <token>`
   - `X-Tenant-Id: 8549`

---

## 📦 **MODULE 1: UOMs (Units of Measure)** ⭐ START HERE

**Route:** `/dashboard/products/uoms`

### Test 1.1: Create First UOM
1. Navigate to **Dashboard → Master Data → Products → UOMs**
2. Click **"Add UOM"** button
3. Fill form:
   - **Name:** `Kilograms`
   - **Code:** `kg`
   - **Description:** `Weight measurement in kilograms` (optional)
4. Click **"Create"**
5. ✅ **Expected:** 
   - Success toast: "UOM created successfully"
   - UOM appears in list
   - No console errors

### Test 1.2: Create Second UOM
1. Click **"Add UOM"** again
2. Fill:
   - **Name:** `Pieces`
   - **Code:** `pcs`
3. Click **"Create"**
4. ✅ **Expected:** Success, both UOMs visible

### Test 1.3: Duplicate Symbol (Negative Test) ⚠️
1. Click **"Add UOM"**
2. Try to create:
   - **Name:** `Kilograms Duplicate`
   - **Code:** `kg` (same as Test 1.1)
3. Click **"Create"**
4. ❌ **Expected:** 
   - Error toast/message: "UOM with this symbol already exists"
   - UOM NOT added to list
   - Check browser console for 409 Conflict error

### Test 1.4: Search UOMs
1. Type in search box: `kg`
2. ✅ **Expected:** Filters to show only matching UOMs

### Test 1.5: Delete UOM (if not used)
1. Find a UOM (create one first if needed)
2. Click **"..."** menu → **Delete**
3. Confirm deletion
4. ✅ **Expected:** Success, UOM removed from list

---

## 🏷️ **MODULE 2: Categories**

**Route:** `/dashboard/products/categories`

### Test 2.1: Create Category
1. Navigate to **Dashboard → Master Data → Products → Categories**
2. Click **"Add Category"**
3. Fill:
   - **Name:** `Electronics`
   - **Code:** `ELEC` (if form has code field)
4. Click **"Create"**
5. ✅ **Expected:** Success, category appears

### Test 2.2: Create Another Category
1. Add: **Name:** `Raw Materials`, **Code:** `RAW`
2. ✅ **Expected:** Success

### Test 2.3: Duplicate Category Name (Negative Test) ⚠️
1. Try to create: **Name:** `Electronics` (duplicate)
2. ❌ **Expected:** Error: "A category with this name already exists"

### Test 2.4: Search Categories
1. Type: `Elect`
2. ✅ **Expected:** Filters to show matching categories

### Test 2.5: Delete Category with Products (Negative Test)
1. First, create a product using `Electronics` category (see Product tests)
2. Then try to delete `Electronics` category
3. ❌ **Expected:** Error: "Cannot delete category with products"

---

## 🏢 **MODULE 3: Companies**

**Route:** `/dashboard/products/companies`

### Test 3.1: Create Company
1. Navigate to **Dashboard → Master Data → Products → Companies**
2. Click **"Add Company"**
3. Fill:
   - **Name:** `Tech Solutions Inc.`
   - **Code:** `TECH001` (optional)
4. Click **"Create"**
5. ✅ **Expected:** Success, company appears

### Test 3.2: Create Second Company
1. Add: **Name:** `Apple Inc.`, **Code:** `AAPL`
2. ✅ **Expected:** Success

### Test 3.3: Duplicate Company Name (Negative Test) ⚠️
1. Try to create: **Name:** `Tech Solutions Inc.` (duplicate)
2. ❌ **Expected:** Error: "Company with this name already exists"

### Test 3.4: Delete Company with Products (Negative Test)
1. Create a product with `Tech Solutions Inc.` as company (see Product tests)
2. Try to delete that company
3. ❌ **Expected:** Error: "Cannot delete company with associated products"

---

## 📦 **MODULE 4: Products** ⭐ CORE MODULE

**Route:** `/dashboard/products`

### Test 4.1: Create Product (Required Setup First)
**Prerequisites:** Complete Tests 1.1, 1.2, 2.1, 3.1 first

1. Navigate to **Dashboard → Master Data → Products → Products**
2. Click **"Add Product"** (or go to `/dashboard/products/add`)
3. Fill required fields:
   - **Product Code:** `TEST-001`
   - **Product Name:** `Test Product A`
   - **Category:** Select `Electronics` (from Test 2.1)
   - **UOM:** Select `pcs` (from Test 1.2)
   - **Company:** Select `Tech Solutions Inc.` (from Test 3.1)
   - **Unit Cost:** `50.00`
   - **Unit Price:** `75.00`
   - **Reorder Level:** `10`
   - **Min Stock:** `5`
   - **Max Stock:** `100` (optional)
4. Click **"Save"** or **"Create Product"**
5. ✅ **Expected:** 
   - Success toast
   - Redirect to products list or product appears in list
   - Product shows with all entered data

### Test 4.2: Verify Product Created
1. Go to Products list (`/dashboard/products`)
2. Search for `Test Product A` or `TEST-001`
3. ✅ **Expected:** 
   - Product appears in list
   - Shows category, UOM, company correctly
   - Shows prices, stock levels

### Test 4.3: SKU Uniqueness - Same Company (CRITICAL TEST) ⭐⭐⭐
1. Click **"Add Product"** again
2. Fill form:
   - **Product Code:** `TEST-001` (SAME SKU as Test 4.1)
   - **Product Name:** `Test Product B` (different name)
   - **Category:** Select any category
   - **UOM:** Select any UOM
   - **Company:** `Tech Solutions Inc.` (SAME COMPANY as Test 4.1)
   - Fill other required fields
3. Click **"Save"**
4. ❌ **Expected:** 
   - **Error message:** "Product with this SKU already exists for this company"
   - Product NOT created
   - Check Network tab: Should show 409 Conflict
5. ✅ **Verify:** Only one product with SKU `TEST-001` exists for `Tech Solutions Inc.`

### Test 4.4: SKU Uniqueness - Different Company (SHOULD WORK) ⭐⭐⭐
1. Click **"Add Product"** again
2. Fill form:
   - **Product Code:** `TEST-001` (SAME SKU)
   - **Product Name:** `Test Product C`
   - **Category:** Select any
   - **UOM:** Select any
   - **Company:** `Apple Inc.` (DIFFERENT COMPANY from Test 4.1)
   - Fill other fields
3. Click **"Save"**
4. ✅ **Expected:** 
   - **SUCCESS!** Same SKU but different company = allowed
   - Product created successfully
   - Both products exist with SKU `TEST-001` but different companies

### Test 4.5: Product Without Company (null companyId)
1. Click **"Add Product"**
2. Fill form:
   - **Product Code:** `TEST-NULL-001`
   - **Product Name:** `Product Without Company`
   - **Category:** Select any
   - **UOM:** Select any
   - **Company:** Leave empty/None (if option available)
   - Fill other fields
3. Click **"Save"**
4. ✅ **Expected:** Success, product created with `companyId: null`

### Test 4.6: Duplicate SKU with null companyId (Negative Test)
1. Click **"Add Product"**
2. Try to create:
   - **Product Code:** `TEST-NULL-001` (same as Test 4.5)
   - **Company:** Leave empty
   - Other fields any
3. Click **"Save"**
4. ❌ **Expected:** Error: "Product with this SKU already exists" (both null = same group)

### Test 4.7: Search Products
1. In Products list, use search box
2. Type: `Test`
3. ✅ **Expected:** Shows all products with "Test" in name/code

### Test 4.8: Filter by Category
1. Use category dropdown filter
2. Select `Electronics`
3. ✅ **Expected:** Shows only Electronics products

### Test 4.9: Filter by Status
1. Use status filter: **Active** / **Inactive** / **All**
2. ✅ **Expected:** Filters correctly

### Test 4.10: Update Product
1. Find `Test Product A` in list
2. Click **Edit** button (or click on product if clickable)
3. Change **Product Name:** `Updated Test Product A`
4. Change **Unit Price:** `80.00`
5. Click **"Save"** or **"Update"**
6. ✅ **Expected:** 
   - Success toast
   - Changes reflected in list
   - `updatedBy` field updated (check in API response)

### Test 4.11: View Product Details
1. Click on a product (if clickable)
2. ✅ **Expected:** Shows full product details including:
   - All fields
   - Created/Updated timestamps
   - Created by/Updated by (if displayed)

### Test 4.12: Soft Delete Product
1. Find a product
2. Click **"..."** menu → **Delete** (or delete button)
3. Confirm deletion
4. ✅ **Expected:** 
   - Success toast
   - Product removed from active list

### Test 4.13: View Deleted Products
1. Navigate to: **Dashboard → Master Data → Products → Deleted Products**
2. ✅ **Expected:** Shows soft-deleted products (including from Test 4.12)

### Test 4.14: Restore Deleted Product
1. In Deleted Products page
2. Find deleted product from Test 4.12
3. Click **Restore** button (if available)
4. ✅ **Expected:** 
   - Product restored
   - Appears in active products list again

### Test 4.15: Bulk Import History
1. Navigate to: **Dashboard → Master Data → Products → Import History**
2. ✅ **Expected:** 
   - Shows list of bulk import records
   - May be empty if no imports yet
   - Shows import status, counts, errors if any

---

## 📍 **MODULE 5: Locations**

**Route:** `/dashboard/locations`

### Test 5.1: Create Location
1. Navigate to **Dashboard → Master Data → Locations**
2. Click **"Add Location"** or create button
3. Fill:
   - **Name:** `Main Warehouse`
   - **Address:** `123 Factory Street, City, State` (optional)
4. Click **"Create"** or **"Save"**
5. ✅ **Expected:** Success, location appears in list

### Test 5.2: Create Second Location
1. Add: **Name:** `Production Floor`, **Address:** `456 Plant Ave`
2. ✅ **Expected:** Success

### Test 5.3: Duplicate Location Name (Negative Test) ⚠️
1. Try to create: **Name:** `Main Warehouse` (duplicate)
2. ❌ **Expected:** Error: "Location with this name already exists"

### Test 5.4: Search Locations
1. Use search box, type: `Main`
2. ✅ **Expected:** Filters to matching locations

### Test 5.5: Delete Location (if no stock)
1. Delete a location that has no stock balances
2. ✅ **Expected:** Success, location removed

### Test 5.6: Delete Location with Stock (Negative Test)
**Note:** This requires stock transactions. Skip if stock module not ready.
1. Add stock to a location (via stock module if available)
2. Try to delete that location
3. ❌ **Expected:** Error: "Cannot delete location with existing stock balances"

---

## 🏭 **MODULE 6: Plants**

**Route:** `/dashboard/plants` or `/dashboard/factory/plants`

**Prerequisites:** Complete Test 5.1 (need at least one Location)

### Test 6.1: Create Plant
1. Navigate to **Dashboard → Plants** (or Factory → Plants)
2. Click **"Add Plant"** or **"Create Plant"**
3. Fill required fields:
   - **Name:** `Manufacturing Plant 1`
   - **Code:** `MP-001`
   - **Location:** Select `Main Warehouse` (from Test 5.1)
   - **Plant Type:** Select `MANUFACTURING`
   - **Capacity:** Select `LARGE`
   - **Address:** `456 Plant Avenue`
   - **Contact Phone:** `+1234567890` (optional)
   - **Contact Email:** `plant1@company.com` (optional)
4. Click **"Save"** or **"Create"**
5. ✅ **Expected:** Success, plant appears in list/grid

### Test 6.2: Duplicate Plant Code (Negative Test) ⚠️
1. Try to create: **Code:** `MP-001` (duplicate)
2. ❌ **Expected:** Error: "Plant with code MP-001 already exists"

### Test 6.3: Invalid Location (Negative Test)
1. Try to create plant with invalid/non-existent location ID
2. ❌ **Expected:** Error: "Location with ID ... not found"

### Test 6.4: View Plants List
1. Check plants list/grid view
2. ✅ **Expected:** 
   - Shows all plants
   - Can switch between grid/table view
   - Shows plant details, location, status

### Test 6.5: Search Plants
1. Use search box
2. Type: `Manufacturing`
3. ✅ **Expected:** Filters to matching plants

### Test 6.6: Delete Plant - No Dependencies (Success)
1. Create a plant without production lines/machines
2. Delete it
3. ✅ **Expected:** Success, plant deleted

### Test 6.7: Delete Plant with Production Lines (Negative Test) ⚠️
**Prerequisites:** Need to create a production line first (Test 7.1)
1. Create a production line for a plant
2. Try to delete that plant
3. ❌ **Expected:** Error: "Cannot delete plant with associated production lines"

---

## ⚙️ **MODULE 7: Production Lines**

**Route:** `/dashboard/plants/lines` or via Plant details

**Prerequisites:** Complete Test 6.1 (need at least one Plant)

### Test 7.1: Create Production Line
1. Navigate to **Dashboard → Plants → Production Lines** 
   OR
   Go to a plant detail page → Create Production Line
2. Click **"Add Production Line"** or **"Create Line"**
3. Fill:
   - **Plant:** Select `Manufacturing Plant 1` (from Test 6.1)
   - **Name:** `Line A`
   - **Code:** `LINE-A-001`
   - Other required fields (status, type, etc.)
4. Click **"Save"**
5. ✅ **Expected:** Success, line appears in list

### Test 7.2: View Production Lines
1. Check production lines list
2. ✅ **Expected:** Shows all lines, can filter by plant

---

## 🔧 **MODULE 8: Machines**

**Route:** `/dashboard/plants/machines`

**Prerequisites:** Complete Test 7.1 (need at least one Production Line)

### Test 8.1: Create Machine
1. Navigate to **Dashboard → Plants → Machines**
2. Click **"Add Machine"**
3. Fill:
   - **Production Line:** Select `Line A` (from Test 7.1)
   - **Name:** `Machine 1`
   - **Code:** `MACH-001`
   - **Status:** `OPERATIONAL`
   - Other required fields
4. Click **"Save"**
5. ✅ **Expected:** Success, machine appears

### Test 8.2: Update Machine Status
1. Find a machine
2. Update status to `MAINTENANCE`
3. ✅ **Expected:** Status updated successfully

---

## 🚚 **MODULE 9: Suppliers** ⭐ COMPREHENSIVE TESTING

**Routes:**
- **Supplier List:** `/dashboard/suppliers`
- **Supplier Detail (with Transactions):** `/dashboard/suppliers/[id]` ⭐ **Transaction module is here!**
- **Supplier Ledger:** `/dashboard/suppliers/ledger/[supplierId]`
- **Create Supplier:** `/dashboard/suppliers/create`
- **Edit Supplier:** `/dashboard/suppliers/[id]/edit`

**📍 WHERE TO FIND TRANSACTION MODULE:**
The transaction management (Create/Edit/Delete transactions) is located on the **Supplier Detail Page**, NOT a separate route. 
- Navigate to: `/dashboard/suppliers/[supplier-id]`
- Look for: **"Manage Transactions"** section
- Click: **"Add Transaction"** button to create new transactions

### Test 9.1: Create Supplier (Basic)
1. Navigate to **Dashboard → Suppliers** or `/dashboard/suppliers`
2. Click **"Add Supplier"** or go to `/dashboard/suppliers/create`
3. Fill required fields:
   - **Name:** `ABC Suppliers Ltd.` ⚠️ **REQUIRED**
   - **Active Supplier:** ✅ (checkbox, default checked)
4. Fill optional fields:
   - **Contact Person:** `John Doe`
   - **Email:** `john@abcsuppliers.com`
   - **Phone:** `+1234567890`
   - **Address:** `123 Supplier Street`
5. Click **"Save"**
6. ✅ **Expected:** 
   - Success toast: "Supplier created successfully"
   - Supplier appears in list
   - No redirect to login page
   - No console errors

### Test 9.2: Create Supplier with Opening Balance
1. Click **"Add Supplier"** again
2. Fill:
   - **Name:** `XYZ Trading Co.`
   - **Contact Person:** `Jane Smith`
   - **Email:** `jane@xyztrading.com`
   - **Opening Balance Amount:** `5000.00`
   - **Opening Balance Type:** Select `PAYABLE` (or `RECEIVABLE`)
   - **Opening Balance Date:** `2025-01-01` (optional)
   - **Opening Balance Note:** `Initial balance from migration` (optional)
3. Click **"Save"**
4. ✅ **Expected:** 
   - Success
   - Opening balance appears in supplier ledger
   - Balance calculated correctly

### Test 9.3: Duplicate Supplier Name (Negative Test) ⚠️ CRITICAL
1. Try to create: **Name:** `ABC Suppliers Ltd.` (same as Test 9.1)
2. Fill other fields (any values)
3. Click **"Save"**
4. ❌ **Expected:** 
   - **Error toast:** "Supplier with this name already exists"
   - **HTTP Status:** 409 Conflict (check Network tab)
   - Supplier NOT created
   - Form remains with entered data (not cleared)

### Test 9.4: Invalid Email Format (Negative Test)
1. Click **"Add Supplier"**
2. Fill:
   - **Name:** `Test Supplier Email`
   - **Email:** `invalid-email-format` (no @ symbol)
3. Click **"Save"**
4. ❌ **Expected:** 
   - Validation error: "Please provide a valid email address"
   - Form does not submit

### Test 9.5: View Supplier List
1. Navigate to `/dashboard/suppliers`
2. ✅ **Expected:** 
   - Shows all suppliers in table/list
   - Shows: Name, Contact Person, Email, Phone, Status, Balance
   - Can search by name, email, contact person
   - Pagination works (if more than 10 suppliers)

### Test 9.6: Search Suppliers
1. In suppliers list, use search box
2. Type: `ABC`
3. ✅ **Expected:** 
   - Filters to show only suppliers matching "ABC"
   - Search is case-insensitive
   - Searches in: name, contact person, email

### Test 9.7: Click Supplier Name (Navigate to Detail)
1. In suppliers list, click on a supplier name (e.g., "ABC Suppliers Ltd.")
2. ✅ **Expected:** 
   - Navigates to `/dashboard/suppliers/[id]`
   - Shows supplier detail page with:
     - Supplier information card
     - Transactions management section
     - "Create Purchase Order" button
     - "View Ledger" button

### Test 9.8: Update Supplier
1. Navigate to `/dashboard/suppliers/[id]/edit` (or click Edit from list)
2. Change:
   - **Contact Person:** `John Updated`
   - **Email:** `john.updated@abcsuppliers.com`
   - **Phone:** `+9876543210`
3. Click **"Save"** or **"Update"**
4. ✅ **Expected:** 
   - Success toast
   - Changes reflected in supplier detail page
   - Changes reflected in supplier list

### Test 9.9: Toggle Supplier Active Status
1. In supplier list, find a supplier
2. Click **"..."** menu → **Toggle Active** (or similar)
3. ✅ **Expected:** 
   - Status changes (Active ↔ Inactive)
   - Success toast
   - Status badge updates

### Test 9.10: View Supplier Detail Page (Transaction Module Location) ⭐
**IMPORTANT:** The transaction module is located on the supplier detail page, NOT a separate route.

1. Navigate to supplier detail page:
   - **Method 1:** Click on supplier name in suppliers list (`/dashboard/suppliers`)
   - **Method 2:** Direct URL: `/dashboard/suppliers/[supplier-id]`
   - **Method 3:** From supplier list → Click "..." menu → (if available)

2. ✅ **Expected:** Page shows:
   - **Header Section:**
     - Supplier name as title
     - "Back" button (to suppliers list)
     - "Create Purchase Order" button (green)
     - "View Ledger" button
   
   - **Supplier Information Card:**
     - Name, Contact Person, Email, Phone, Address
   
   - **Manage Transactions Section:** ⭐ THIS IS WHERE TRANSACTIONS ARE MANAGED
     - Section title: "Manage Transactions"
     - Description: "Add, edit, or delete manual transactions for this supplier"
     - **"Add Transaction" button** (green button, top right of section)
     - **Transactions Table** (if transactions exist):
       - Columns: Date, Type, Reference, Description, Debit, Credit, Actions
       - Each row has Edit (blue icon) and Delete (red icon) buttons
     - **Empty State** (if no transactions):
       - Message: "No transactions found"
       - Instruction: "Click 'Add Transaction' to create a new transaction"

### Test 9.11: Create Manual Transaction (PURCHASE) ⭐
**Location:** Supplier Detail Page → "Manage Transactions" Section → "Add Transaction" Button

1. Navigate to supplier detail page: `/dashboard/suppliers/[id]`
   - You should see "Manage Transactions" section
2. Click **"Add Transaction"** button (green button in top right of "Manage Transactions" section)
3. ✅ **Expected:** Dialog/Modal opens with form
4. Fill form fields:
   - **Date:** `2025-01-15`
   - **Type:** Select `PURCHASE`
   - **Reference:** `INV-2025-001`
   - **Description:** `Purchase of raw materials`
   - **Amount (Debit):** `10000.00` (for PURCHASE, this is debit)
   - **Amount (Credit):** `0` (leave empty or 0)
   - **Notes:** `Initial purchase order` (optional)
4. Click **"Save"** or **"Create"**
5. ✅ **Expected:** 
   - Success toast
   - Transaction appears in transactions table
   - Supplier ledger balance updates
   - Transaction shows in supplier ledger page

### Test 9.12: Create Manual Transaction (PAYMENT)
1. Click **"Add Transaction"** again
2. Fill:
   - **Date:** `2025-01-20`
   - **Type:** Select `PAYMENT`
   - **Reference:** `PAY-2025-001`
   - **Description:** `Payment to supplier`
   - **Amount (Credit):** `5000.00` (for PAYMENT, this is credit)
   - **Amount (Debit):** `0`
3. Click **"Save"**
4. ✅ **Expected:** 
   - Success
   - Transaction appears with credit amount
   - Balance decreases (if supplier owes money)

### Test 9.13: Create Manual Transaction (RETURN)
1. Click **"Add Transaction"**
2. Fill:
   - **Type:** Select `RETURN`
   - **Reference:** `RET-2025-001`
   - **Description:** `Return of defective goods`
   - **Amount (Credit):** `2000.00`
3. Click **"Save"**
4. ✅ **Expected:** Success, transaction created

### Test 9.14: Edit Transaction
1. In transactions table, click **"Edit"** button on a transaction
2. Change:
   - **Description:** `Updated description`
   - **Amount:** Change debit/credit amount
3. Click **"Save"**
4. ✅ **Expected:** 
   - Success toast
   - Transaction updated in table
   - Ledger balance recalculated

### Test 9.15: Delete Transaction
1. In transactions table, click **"Delete"** button on a transaction
2. Confirm deletion
3. ✅ **Expected:** 
   - Success toast
   - Transaction removed from table
   - Ledger balance recalculated

### Test 9.16: View Supplier Ledger (Overview Page)
1. Navigate to `/dashboard/suppliers/ledger` OR
2. Click **"View Ledger"** from supplier detail page
3. ✅ **Expected:** 
   - Shows supplier ledger overview page
   - Lists all suppliers with balances
   - Can search suppliers
   - Summary cards: Total Suppliers, Total Purchases, Total Paid, Outstanding Balance

### Test 9.17: View Specific Supplier Ledger
1. From ledger overview, click on a supplier OR
2. Navigate to `/dashboard/suppliers/ledger/[supplierId]`
3. ✅ **Expected:** 
   - Shows detailed ledger for that supplier
   - **Summary Section:**
     - Total Purchases
     - Total Paid
     - Total Returns
     - Opening Balance
     - Current Balance
   - **Transactions Table:**
     - All transactions (manual + from purchase orders)
     - Shows: Date, Type, Reference, Description, Debit, Credit, Balance
     - Sorted by date (newest first or oldest first)
   - **Export Buttons:**
     - "Export PDF" button
     - "Export CSV" button

### Test 9.18: Export Supplier Ledger to PDF
1. On supplier ledger detail page
2. Click **"Export PDF"** button
3. ✅ **Expected:** 
   - PDF file downloads
   - PDF contains:
     - Supplier name and information
     - Summary section (totals, balance)
     - Transaction table with all entries
     - Proper formatting and page numbers
   - No "Something went wrong" error

### Test 9.19: Export Supplier Ledger to CSV
1. On supplier ledger detail page
2. Click **"Export CSV"** button
3. ✅ **Expected:** 
   - CSV file downloads
   - CSV contains:
     - Header row: Date, Type, Reference, Description, Debit, Credit, Balance
     - All transaction rows
   - Can open in Excel/Google Sheets

### Test 9.20: Filter Ledger by Date Range
1. On supplier ledger detail page
2. Set **Start Date:** `2025-01-01`
3. Set **End Date:** `2025-01-31`
4. Click **"Apply Filter"** or auto-updates
5. ✅ **Expected:** 
   - Only shows transactions within date range
   - Summary recalculates for filtered period
   - Export includes only filtered transactions

### Test 9.21: Create Purchase Order from Supplier Page
1. On supplier detail page (`/dashboard/suppliers/[id]`)
2. Click **"Create Purchase Order"** button
3. ✅ **Expected:** 
   - Navigates to `/dashboard/purchases/add?supplierId=[id]`
   - Purchase order form opens
   - **Supplier field is pre-filled** with current supplier
   - Can add items and create purchase order

### Test 9.22: Purchase Order Integration with Ledger
1. Create a purchase order for a supplier (from Test 9.21 or from purchases page)
2. Go to supplier ledger page
3. ✅ **Expected:** 
   - Purchase order appears as transaction in ledger
   - Type: `PURCHASE` (or similar)
   - Reference: Purchase order number
   - Debit amount = Purchase order total
   - Balance increases

### Test 9.23: Payment Integration with Ledger
1. Create a purchase order (Test 9.22)
2. Make a payment for that purchase order (via purchase order payment feature)
3. Go to supplier ledger
4. ✅ **Expected:** 
   - Payment appears as transaction
   - Type: `PAYMENT`
   - Credit amount = Payment amount
   - Balance decreases

### Test 9.24: Delete Supplier (No Dependencies)
1. Create a supplier with no transactions or purchase orders
2. Try to delete it (from list or detail page)
3. Confirm deletion
4. ✅ **Expected:** 
   - Success toast
   - Supplier removed from list
   - Cannot access supplier detail page (404)

### Test 9.25: Delete Supplier with Purchase Orders (Negative Test) ⚠️
1. Create a supplier
2. Create a purchase order for that supplier
3. Try to delete the supplier
4. ❌ **Expected:** 
   - **Error:** "Cannot delete supplier with associated purchase orders"
   - Supplier NOT deleted
   - HTTP Status: 409 Conflict (check Network tab)

### Test 9.26: Delete Supplier with Transactions (Negative Test) ⚠️
1. Create a supplier
2. Add a manual transaction (Test 9.11)
3. Try to delete the supplier
4. ❌ **Expected:** 
   - Error preventing deletion (if implemented)
   - OR supplier deleted but transactions remain (check database)

### Test 9.27: Opening Balance Calculation
1. Create supplier with opening balance:
   - **Amount:** `10000`
   - **Type:** `PAYABLE`
2. View supplier ledger
3. ✅ **Expected:** 
   - Opening balance appears as first transaction
   - Type: `OPENING_BALANCE` (or similar)
   - Credit amount = 10000 (if PAYABLE)
   - Current balance reflects opening balance

### Test 9.28: Balance Calculation Accuracy
1. Create supplier
2. Add transactions:
   - Purchase: Debit 10000
   - Payment: Credit 3000
   - Return: Credit 1000
3. View ledger
4. ✅ **Expected:** 
   - **Current Balance = Opening Balance + Total Debits - Total Credits**
   - Running balance calculated correctly for each transaction
   - Summary totals match transaction totals

### Test 9.29: Empty Transaction State (On Supplier Detail Page)
1. Create a new supplier OR navigate to a supplier with no transactions
2. Go to supplier detail page: `/dashboard/suppliers/[id]`
3. Scroll to "Manage Transactions" section
4. ✅ **Expected:** 
   - Shows empty state message: "No transactions found"
   - Message: "Click 'Add Transaction' to create a new transaction"
   - "Add Transaction" button is visible and clickable
   - Table is not shown (only empty state message)

### Test 9.29b: Empty Ledger State (On Ledger Page)
1. Create a new supplier (no transactions, no purchase orders)
2. Navigate to supplier ledger: `/dashboard/suppliers/ledger/[supplierId]`
3. ✅ **Expected:** 
   - Shows empty state message
   - Explains how transactions are created (from purchase orders, payments, or manual entries)

### Test 9.30: Permissions Test
1. Logout
2. Login as STAFF user (limited permissions)
3. Try to:
   - Create supplier
   - Update supplier
   - Delete supplier
   - Add transaction
4. ❌ **Expected:** 
   - 403 Forbidden errors if user lacks permissions
   - Error message shows required permissions
   - ADMIN user can do all operations

### Test 9.31: Programmatic Validation Check (Backend) 🔍
**Objective:** Verify backend validations work correctly programmatically

**Method 1: Via Swagger UI**
1. Open Swagger: `http://localhost:5000/api/docs`
2. Authorize with JWT token (click "Authorize" button)
3. Test `POST /api/suppliers`:
   - **Valid Request:** 
     ```json
     {
       "name": "Test Supplier API",
       "isActive": true
     }
     ```
     ✅ Should return 201 Created
   - **Duplicate Name:** 
     ```json
     {
       "name": "ABC Suppliers Ltd.",
       "isActive": true
     }
     ```
     ❌ Should return 409 Conflict with message: "Supplier with this name already exists"
   - **Invalid Email:** 
     ```json
     {
       "name": "Test",
       "email": "invalid-email-format",
       "isActive": true
     }
     ```
     ❌ Should return 400 Bad Request with validation error
   - **Missing Name:** 
     ```json
     {
       "isActive": true
     }
     ```
     ❌ Should return 400 Bad Request

**Method 2: Via API Client (curl/Postman)**
```bash
# Test duplicate name (should fail)
curl -X POST http://localhost:5000/api/suppliers \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "X-Tenant-Id: 8549" \
  -H "Content-Type: application/json" \
  -d '{"name": "ABC Suppliers Ltd.", "isActive": true}'
# Expected: 409 Conflict

# Test valid supplier (should succeed)
curl -X POST http://localhost:5000/api/suppliers \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "X-Tenant-Id: 8549" \
  -H "Content-Type: application/json" \
  -d '{"name": "New Supplier Test", "isActive": true}'
# Expected: 201 Created
```

**Method 3: Database Check**
```bash
# Check supplier name uniqueness (should return no duplicates)
docker exec -it inventory_db psql -U postgres -d inventory -c "SELECT name, COUNT(*) FROM suppliers GROUP BY name HAVING COUNT(*) > 1;"
# Expected: No rows (all names unique)

# Check supplier transactions exist
docker exec -it inventory_db psql -U postgres -d inventory -c "SELECT COUNT(*) FROM supplier_transactions;"
# Expected: Number of transactions created
```

### Test 9.32: Transaction Validation (Backend)
1. Via Swagger, test `POST /api/suppliers/{supplierId}/transactions`:
   - **Both debit and credit > 0:** 
     ```json
     {
       "date": "2025-01-15",
       "type": "PURCHASE",
       "reference": "TEST-001",
       "description": "Test",
       "debit": 1000,
       "credit": 500
     }
     ```
     ❌ Should return 400 Bad Request
   - **Both debit and credit = 0:**
     ```json
     {
       "debit": 0,
       "credit": 0
     }
     ```
     ❌ Should return 400 Bad Request
   - **Valid transaction:**
     ```json
     {
       "date": "2025-01-15",
       "type": "PURCHASE",
       "reference": "TEST-001",
       "description": "Test purchase",
       "debit": 1000,
       "credit": 0
     }
     ```
     ✅ Should return 201 Created

---

## 📋 **SUPPLIER MODULE TESTING CHECKLIST**

### ✅ **Basic CRUD:**
- [ ] Create supplier (with/without opening balance)
- [ ] Read/List suppliers (with search)
- [ ] Update supplier
- [ ] Delete supplier (with/without dependencies)
- [ ] Toggle active status

### ✅ **Validations:**
- [ ] Name uniqueness enforced (409 Conflict)
- [ ] Email format validation (400 Bad Request)
- [ ] Required fields validation
- [ ] Opening balance validation (amount >= 0)

### ✅ **Transactions:**
- [ ] Create manual transaction (PURCHASE, PAYMENT, RETURN, ADJUSTMENT)
- [ ] Edit transaction
- [ ] Delete transaction
- [ ] Transaction validation (debit/credit rules)

### ✅ **Ledger:**
- [ ] View ledger overview
- [ ] View specific supplier ledger
- [ ] Balance calculation accuracy
- [ ] Opening balance included in calculations
- [ ] Date range filtering
- [ ] Export PDF (downloads correctly, no errors)
- [ ] Export CSV (downloads correctly, proper format)

### ✅ **Integration:**
- [ ] Purchase orders appear in ledger
- [ ] Payments appear in ledger
- [ ] Returns appear in ledger
- [ ] Create PO from supplier page (pre-fills supplier)
- [ ] Link from PO to supplier detail page

### ✅ **Error Handling:**
- [ ] 401 Unauthorized → Redirect to login
- [ ] 403 Forbidden → Show permission message
- [ ] 404 Not Found → Show "Supplier not found"
- [ ] 409 Conflict → Show "Name already exists"
- [ ] 400 Bad Request → Show validation errors

### ✅ **User Experience:**
- [ ] Loading states during API calls
- [ ] Success toasts after operations
- [ ] Error toasts on failures
- [ ] Empty states for no data
- [ ] No console errors

---

## 👥 **MODULE 10: Customers**

**Route:** `/dashboard/customers`

### Test 10.1: Create Customer
1. Navigate to **Dashboard → Customers**
2. Click **"Add Customer"** or go to `/dashboard/customers/create`
3. Fill:
   - **Name:** `Jane Smith`
   - **Email:** `jane@example.com`
   - **Phone:** `+9876543210`
   - **Address:** `456 Customer Ave`
   - Other fields (if any)
4. Click **"Save"**
5. ✅ **Expected:** Success, customer appears

### Test 10.2: Duplicate Customer Email (Negative Test) ⚠️
1. Try to create: **Email:** `jane@example.com` (duplicate)
2. ❌ **Expected:** Error: "Customer with this email already exists"

### Test 10.3: Soft Delete Customer
1. Find a customer
2. Click **Delete** button
3. Confirm
4. ✅ **Expected:** 
   - Success
   - Customer soft-deleted (not permanently deleted)

### Test 10.4: View Deleted Customers
1. Navigate to: **Dashboard → Customers → Deleted Customers** (if route exists)
   OR
   Use filter/view to show deleted
2. ✅ **Expected:** Shows soft-deleted customers

### Test 10.5: View Customer Ledger
1. Click on customer OR
2. Navigate to customer ledger page
3. ✅ **Expected:** Shows customer ledger with balance, transactions

---

## 🎯 **CRITICAL VALIDATION TESTS** ⭐⭐⭐

### **Test A: SKU Uniqueness Per Company** (MOST IMPORTANT)
**Objective:** Verify SKU uniqueness is enforced per company, not globally

1. **Create Product 1:**
   - SKU: `UNIQUE-TEST-001`
   - Company: `Tech Solutions Inc.`
   - ✅ Should work

2. **Create Product 2 (Duplicate SKU, Same Company):**
   - SKU: `UNIQUE-TEST-001` (same)
   - Company: `Tech Solutions Inc.` (same)
   - ❌ **Should FAIL** with error: "Product with this SKU already exists for this company"

3. **Create Product 3 (Duplicate SKU, Different Company):**
   - SKU: `UNIQUE-TEST-001` (same)
   - Company: `Apple Inc.` (different)
   - ✅ **Should WORK!** Same SKU but different company = allowed

4. **Create Product 4 (No Company):**
   - SKU: `NULL-COMPANY-001`
   - Company: Leave empty/null
   - ✅ Should work

5. **Create Product 5 (Duplicate SKU, No Company):**
   - SKU: `NULL-COMPANY-001` (same)
   - Company: Leave empty/null
   - ❌ **Should FAIL** (both null = same "company group")

### **Test B: Deletion Prevention** ⚠️
**Objective:** Verify entities cannot be deleted when they have dependencies

1. **Delete Company with Products:**
   - Create a product with `Tech Solutions Inc.`
   - Try to delete `Tech Solutions Inc.`
   - ❌ Should show error: "Cannot delete company with associated products"

2. **Delete Category with Products:**
   - Create product with `Electronics` category
   - Try to delete `Electronics` category
   - ❌ Should show error: "Cannot delete category with products"

3. **Delete UOM Used by Products:**
   - Create product with `pcs` UOM
   - Try to delete `pcs` UOM
   - ❌ Should show error: "Cannot delete UOM that is being used by products"

4. **Delete Location with Stock:**
   - Add stock to a location (if stock module available)
   - Try to delete that location
   - ❌ Should show error: "Cannot delete location with existing stock balances"

5. **Delete Plant with Production Lines:**
   - Create production line for a plant
   - Try to delete that plant
   - ❌ Should show error: "Cannot delete plant with associated production lines"

### **Test C: Auditing Fields** 📝
**Objective:** Verify `createdBy` and `updatedBy` are populated

**Method 1: Via API (Swagger)**
1. Create a product via frontend
2. Go to Swagger: `http://localhost:5000/api/docs`
3. Authorize with your JWT token
4. Call `GET /api/products/{product-id}`
5. ✅ Check response includes:
   - `createdBy`: Your user ID
   - `updatedBy`: Your user ID

**Method 2: Via Browser DevTools**
1. Open DevTools (F12) → Network tab
2. Create a product via frontend
3. Find the POST request to `/api/products`
4. Check response
5. ✅ Verify `createdBy` and `updatedBy` fields present

**Method 3: Database Check**
```bash
docker exec -it inventory_db psql -U postgres -d inventory -c "SELECT id, name, created_by, updated_by FROM products ORDER BY created_at DESC LIMIT 5;"
```
✅ Should show your user ID in `created_by` and `updated_by` columns

### **Test D: Permissions** 🔒
**Objective:** Verify PermissionsGuard works correctly

1. **Test with STAFF Role:**
   - Logout
   - Login with a STAFF user (if you have one)
   - Try to create a product
   - ❌ **Expected:** 403 Forbidden - "Access denied. Required permissions: products.create"

2. **Test with ADMIN Role:**
   - Logout
   - Login as `admin@inventory.com` (ADMIN role)
   - Try to create a product
   - ✅ Should work (ADMIN has all permissions)

---

## 🔍 **ERROR HANDLING TESTS**

### Test E1: Unauthorized (401)
1. Clear localStorage token
2. Try to access any protected page
3. ❌ **Expected:** Redirect to `/auth/login`

### Test E2: Forbidden (403)
1. Login as STAFF user (limited permissions)
2. Try to create/update/delete without permission
3. ❌ **Expected:** Error message showing required permissions

### Test E3: Not Found (404)
1. Try to access: `/dashboard/products/99999999-9999-9999-9999-999999999999`
2. ❌ **Expected:** 404 error or "Product not found" message

### Test E4: Bad Request (400)
1. Try to create product with missing required fields
2. ❌ **Expected:** Validation error messages

### Test E5: Conflict (409)
1. Try to create duplicate SKU (as in Test A.2)
2. ❌ **Expected:** User-friendly error message, not generic 500 error

---

## 📊 **VERIFICATION CHECKLIST**

### ✅ **Functionality:**
- [ ] All 10 modules accessible from frontend
- [ ] Create operations work
- [ ] Read/List operations work
- [ ] Update operations work
- [ ] Delete operations work (with validations)
- [ ] Search works for all modules
- [ ] Filters work (category, status, etc.)
- [ ] Pagination works (if applicable)

### ✅ **Validations:**
- [ ] SKU uniqueness per company enforced ✅
- [ ] Name/symbol uniqueness enforced
- [ ] Deletion prevention works
- [ ] Required field validation works
- [ ] Relationship validation works (UOM, Category, Location)

### ✅ **Error Handling:**
- [ ] 401 errors redirect to login
- [ ] 403 errors show permission message
- [ ] 404 errors show "not found" message
- [ ] 409 errors show conflict message
- [ ] 400 errors show validation messages
- [ ] Error messages are user-friendly

### ✅ **Data Integrity:**
- [ ] Created entities appear in lists
- [ ] Updated entities reflect changes immediately
- [ ] Deleted entities removed from active lists
- [ ] Soft-deleted entities appear in deleted views
- [ ] Relationships maintained (Product → Category, UOM, Company)

### ✅ **User Experience:**
- [ ] Loading states show during API calls
- [ ] Success toasts appear after operations
- [ ] Error toasts appear on failures
- [ ] Forms validate before submission
- [ ] No console errors during normal operations

---

## 🐛 **TROUBLESHOOTING**

### Issue: API calls going to wrong endpoint
**Symptom:** 404 errors, "endpoint not found"
**Fix:** Check frontend hooks - they may be calling `/master-data/categories` instead of `/categories`

**Solution:** Update hooks in `frontend/hooks/useMasterData.ts`:
```typescript
// Change from:
await apiClient.get('/master-data/categories')
// To:
await apiClient.get('/categories')
```

### Issue: Dummy data showing instead of real data
**Symptom:** Seeing hardcoded dummy data
**Fix:** 
1. Clear `localStorage` (especially `authBypass`)
2. Check `NEXT_PUBLIC_USE_DUMMY_DATA` environment variable
3. Ensure you're logged in with valid token

### Issue: 401 Unauthorized errors
**Symptom:** All API calls return 401
**Fix:**
1. Re-login to get fresh token
2. Check token in localStorage: `localStorage.getItem('token')`
3. Verify token is being sent in Authorization header (check Network tab)

### Issue: 403 Forbidden errors
**Symptom:** Can't create/update/delete
**Fix:**
1. Login as ADMIN user (`admin@inventory.com`)
2. Verify user has required permissions
3. Check user role in database

### Issue: CORS errors
**Symptom:** "CORS policy" errors in console
**Fix:**
1. Verify backend CORS allows `http://localhost:3000`
2. Check backend is running
3. Verify `NEXT_PUBLIC_API_URL` is correct

---

## 📝 **TEST RESULTS TEMPLATE**

Use this to track your testing:

```
MODULE: [Module Name]
TEST CASE: [Test Number]
STATUS: [✅ PASS / ❌ FAIL / ⚠️ SKIPPED]
NOTES: [Any issues or observations]
```

**Example:**
```
MODULE: Products
TEST CASE: Test 4.3 - SKU Uniqueness Same Company
STATUS: ✅ PASS
NOTES: Error message displayed correctly, product not created
```

---

## ✅ **COMPLETION CRITERIA**

Phase 2 frontend testing is complete when:
- ✅ All 10 modules can be accessed
- ✅ SKU uniqueness per company works correctly (Test A)
- ✅ Deletion prevention works (Test B)
- ✅ Auditing fields populated (Test C)
- ✅ Permissions enforced (Test D)
- ✅ Error handling works (Test E)
- ✅ No critical bugs found
- ✅ All CRUD operations work

**Once all tests pass, you're ready for Phase 3!** 🚀

