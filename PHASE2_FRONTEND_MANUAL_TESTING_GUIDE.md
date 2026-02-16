# Phase 2 - Frontend Manual Testing Guide

## 📋 **PRE-TESTING SETUP**

### Step 1: Verify Backend is Running
```bash
# Check if containers are running
docker-compose ps

# Check backend logs
docker logs inventory_backend --tail 50

# Backend should be running on: http://localhost:5000
# Frontend should be running on: http://localhost:3000
```

### Step 2: Verify Authentication
1. Open frontend: `http://localhost:3000`
2. Navigate to `/auth/login`
3. Login with:
   - **Email:** `admin@inventory.com`
   - **Password:** `admin123`
   - **Tenant ID:** `8549`
4. ✅ **Expected:** Redirect to dashboard, JWT token stored in localStorage

---

## 🧪 **TESTING PLAN**

### **MODULE 1: UOMs (Units of Measure)** ⭐ Start Here (Required for Products)

#### Test 1.1: Create UOM
1. Navigate to: **Dashboard → Master Data → Products → UOMs**
2. Click **"Add UOM"** button
3. Fill in:
   - **Name:** `Kilograms`
   - **Symbol:** `kg`
4. Click **"Create"**
5. ✅ **Expected:** Success toast, UOM appears in list

#### Test 1.2: Create Another UOM
1. Click **"Add UOM"** again
2. Fill in:
   - **Name:** `Pieces`
   - **Symbol:** `pcs`
3. Click **"Create"**
4. ✅ **Expected:** Success, new UOM added

#### Test 1.3: Duplicate Symbol (Negative Test)
1. Click **"Add UOM"**
2. Try to create with:
   - **Name:** `Kilograms 2`
   - **Symbol:** `kg` (duplicate)
3. Click **"Create"**
4. ❌ **Expected:** Error message: "UOM with this symbol already exists"
5. ✅ **Verify:** UOM NOT created

#### Test 1.4: Delete UOM (if not used)
1. Find a UOM that's not used by products
2. Click **"..."** menu → **Delete**
3. Confirm deletion
4. ✅ **Expected:** Success, UOM removed

#### Test 1.5: Delete UOM Used by Products (Negative Test)
1. Try to delete a UOM that has products
2. ❌ **Expected:** Error: "Cannot delete UOM that is being used by products"

---

### **MODULE 2: Categories**

#### Test 2.1: Create Category
1. Navigate to: **Dashboard → Master Data → Products → Categories**
2. Click **"Add Category"**
3. Fill in:
   - **Name:** `Electronics`
   - **Code:** `ELEC` (if required)
4. Click **"Create"**
5. ✅ **Expected:** Success, category appears

#### Test 2.2: Duplicate Category Name (Negative Test)
1. Click **"Add Category"**
2. Try to create with same name:
   - **Name:** `Electronics` (duplicate)
3. ❌ **Expected:** Error: "A category with this name already exists"

#### Test 2.3: Search Categories
1. Type in search box: `Elect`
2. ✅ **Expected:** Filters to show matching categories

#### Test 2.4: Delete Category (if no products)
1. Find category with no products
2. Click **"..."** → **Delete**
3. ✅ **Expected:** Success

#### Test 2.5: Delete Category with Products (Negative Test)
1. Try to delete category that has products
2. ❌ **Expected:** Error: "Cannot delete category with products"

---

### **MODULE 3: Companies**

#### Test 3.1: Create Company
1. Navigate to: **Dashboard → Master Data → Products → Companies**
2. Click **"Add Company"**
3. Fill in:
   - **Name:** `Tech Solutions Inc.`
   - **Code:** `TECH001` (optional)
4. Click **"Create"**
5. ✅ **Expected:** Success, company appears

#### Test 3.2: Create Another Company
1. Add: **Name:** `Apple Inc.`, **Code:** `AAPL`
2. ✅ **Expected:** Success

#### Test 3.3: Duplicate Company Name (Negative Test)
1. Try to create: **Name:** `Tech Solutions Inc.` (duplicate)
2. ❌ **Expected:** Error: "Company with this name already exists"

#### Test 3.4: Delete Company (if no products)
1. Delete company with no products
2. ✅ **Expected:** Success

#### Test 3.5: Delete Company with Products (Negative Test)
1. Create a product with `Tech Solutions Inc.` as company
2. Try to delete that company
3. ❌ **Expected:** Error: "Cannot delete company with associated products"

---

### **MODULE 4: Products** ⭐ Core Module

#### Test 4.1: Create Product (Basic)
1. Navigate to: **Dashboard → Master Data → Products → Products**
2. Click **"Add Product"** (or go to `/dashboard/products/add`)
3. Fill in required fields:
   - **Product Code:** `TEST-001`
   - **Product Name:** `Test Product A`
   - **Category:** Select `Electronics`
   - **UOM:** Select `pcs` (from Test 1.2)
   - **Company:** Select `Tech Solutions Inc.` (from Test 3.1)
   - **Unit Cost:** `50.00`
   - **Unit Price:** `75.00`
   - **Reorder Level:** `10`
   - **Min Stock:** `5`
4. Click **"Save"**
5. ✅ **Expected:** Success toast, product appears in list

#### Test 4.2: View Product Details
1. Go to Products list
2. Find `Test Product A`
3. Click on it (if clickable) or check details in list
4. ✅ **Expected:** Shows all product details including `createdBy`, `updatedBy` fields

#### Test 4.3: SKU Uniqueness - Same Company (Negative Test) ⭐ Critical
1. Click **"Add Product"** again
2. Try to create:
   - **Product Code:** `TEST-001` (same SKU)
   - **Product Name:** `Test Product B`
   - **Company:** `Tech Solutions Inc.` (same company)
   - Fill other required fields
3. Click **"Save"**
4. ❌ **Expected:** Error: "Product with this SKU already exists for this company"
5. ✅ **Verify:** Product NOT created

#### Test 4.4: SKU Uniqueness - Different Company (Should Work) ⭐ Critical
1. Click **"Add Product"**
2. Create with:
   - **Product Code:** `TEST-001` (same SKU as Test 4.1)
   - **Product Name:** `Test Product C`
   - **Company:** `Apple Inc.` (different company from Test 4.1)
   - Fill other required fields
3. Click **"Save"**
4. ✅ **Expected:** Success! Same SKU but different company = allowed

#### Test 4.5: Search Products
1. In Products list, type in search: `Test`
2. ✅ **Expected:** Shows all products with "Test" in name

#### Test 4.6: Filter by Category
1. Use category filter dropdown
2. Select `Electronics`
3. ✅ **Expected:** Shows only Electronics products

#### Test 4.7: Filter by Status
1. Use status filter: **Active** / **Inactive** / **All**
2. ✅ **Expected:** Filters products correctly

#### Test 4.8: Update Product
1. Find `Test Product A`
2. Click **Edit** (or update button)
3. Change **Product Name:** `Updated Test Product A`
4. Save
5. ✅ **Expected:** Success, name updated, `updatedBy` field populated

#### Test 4.9: Soft Delete Product
1. Find a product
2. Click **"..."** → **Delete** (or delete button)
3. Confirm
4. ✅ **Expected:** Success, product removed from active list

#### Test 4.10: View Deleted Products
1. Navigate to: **Dashboard → Master Data → Products → Deleted Products**
2. ✅ **Expected:** Shows soft-deleted products

#### Test 4.11: Restore Deleted Product
1. In Deleted Products page
2. Find deleted product
3. Click **Restore** (if available)
4. ✅ **Expected:** Product restored, appears in active list

#### Test 4.12: Bulk Import History
1. Navigate to: **Dashboard → Master Data → Products → Import History**
2. ✅ **Expected:** Shows list of bulk import records (may be empty if no imports yet)

---

### **MODULE 5: Locations**

#### Test 5.1: Create Location
1. Navigate to: **Dashboard → Master Data → Locations**
2. Click **"Add Location"** (or create button)
3. Fill in:
   - **Name:** `Main Warehouse`
   - **Address:** `123 Factory St, City` (optional)
4. Click **"Create"**
5. ✅ **Expected:** Success, location appears

#### Test 5.2: Duplicate Location Name (Negative Test)
1. Try to create: **Name:** `Main Warehouse` (duplicate)
2. ❌ **Expected:** Error: "Location with this name already exists"

#### Test 5.3: View Locations List
1. Check locations list
2. ✅ **Expected:** Shows all locations with search functionality

#### Test 5.4: Delete Location (if no stock)
1. Delete location with no stock balances
2. ✅ **Expected:** Success

#### Test 5.5: Delete Location with Stock (Negative Test)
1. Add stock to a location (via stock transactions if available)
2. Try to delete that location
3. ❌ **Expected:** Error: "Cannot delete location with existing stock balances"

---

### **MODULE 6: Suppliers**

#### Test 6.1: Create Supplier
1. Navigate to: **Dashboard → Master Data → Suppliers**
2. Click **"Add Supplier"**
3. Fill in:
   - **Name:** `ABC Suppliers Ltd.`
   - **Contact Person:** `John Doe`
   - **Email:** `john@abcsuppliers.com`
   - **Phone:** `+1234567890`
   - **Address:** `123 Supplier St`
4. Click **"Save"**
5. ✅ **Expected:** Success, supplier appears

#### Test 6.2: Duplicate Supplier Name (Negative Test)
1. Try to create: **Name:** `ABC Suppliers Ltd.` (duplicate)
2. ❌ **Expected:** Error: "Supplier with this name already exists"

#### Test 6.3: View Supplier Ledger
1. Go to supplier list
2. Click on a supplier (or **"..."** → **View Ledger**)
3. Or navigate to: **Dashboard → Master Data → Suppliers → Supplier Ledger**
4. ✅ **Expected:** Shows supplier ledger with transactions

#### Test 6.4: Search Suppliers
1. Use search box
2. Type: `ABC`
3. ✅ **Expected:** Filters suppliers

---

### **MODULE 7: Customers**

#### Test 7.1: Create Customer
1. Navigate to: **Dashboard → Customers** (or Master Data → Customers)
2. Click **"Add Customer"**
3. Fill in:
   - **Name:** `Jane Smith`
   - **Email:** `jane@example.com`
   - **Phone:** `+9876543210`
4. Click **"Save"**
5. ✅ **Expected:** Success, customer appears

#### Test 7.2: View Deleted Customers
1. Navigate to: **Dashboard → Customers → Deleted Customers**
2. ✅ **Expected:** Shows soft-deleted customers (may be empty)

#### Test 7.3: Soft Delete Customer
1. Find a customer
2. Click **Delete**
3. Confirm
4. ✅ **Expected:** Customer soft-deleted, appears in deleted list

#### Test 7.4: View Customer Ledger
1. Click on customer or navigate to ledger
2. ✅ **Expected:** Shows customer ledger with balance

---

### **MODULE 8: Plants**

#### Test 8.1: Create Plant
1. Navigate to: **Dashboard → Plants** (or Factory → Plants)
2. Click **"Add Plant"** or **"Create Plant"**
3. Fill in:
   - **Name:** `Manufacturing Plant 1`
   - **Code:** `MP-001`
   - **Location:** Select `Main Warehouse` (from Test 5.1)
   - **Plant Type:** `MANUFACTURING`
   - **Capacity:** `LARGE`
   - **Address:** `456 Plant Ave`
4. Click **"Save"**
5. ✅ **Expected:** Success, plant appears

#### Test 8.2: Duplicate Plant Code (Negative Test)
1. Try to create: **Code:** `MP-001` (duplicate)
2. ❌ **Expected:** Error: "Plant with code MP-001 already exists"

#### Test 8.3: Invalid Location (Negative Test)
1. Try to create plant with non-existent location ID
2. ❌ **Expected:** Error: "Location with ID ... not found"

#### Test 8.4: View Plants List
1. Check plants list
2. ✅ **Expected:** Shows all plants with filters

#### Test 8.5: Delete Plant (Negative Test - Critical)
1. Create a production line for a plant (if Production Lines page exists)
2. Try to delete that plant
3. ❌ **Expected:** Error: "Cannot delete plant with associated production lines"

---

### **MODULE 9: Production Lines**

#### Test 9.1: Create Production Line
1. Navigate to: **Dashboard → Plants → Production Lines** (or Factory → Plants)
2. Click **"Add Production Line"**
3. Fill in:
   - **Plant:** Select a plant
   - **Name:** `Line A`
   - **Code:** `LINE-A-001`
   - Other required fields
4. Click **"Save"**
5. ✅ **Expected:** Success

#### Test 9.2: View Production Lines
1. Check production lines list
2. ✅ **Expected:** Shows all lines, filtered by plant if applicable

---

### **MODULE 10: Machines**

#### Test 10.1: Create Machine
1. Navigate to: **Dashboard → Plants → Machines** (or Factory → Plants → Machines)
2. Click **"Add Machine"**
3. Fill in:
   - **Production Line:** Select a line
   - **Name:** `Machine 1`
   - **Code:** `MACH-001`
   - **Status:** `OPERATIONAL`
4. Click **"Save"**
5. ✅ **Expected:** Success

#### Test 10.2: Update Machine Status
1. Find a machine
2. Update status to `MAINTENANCE`
3. ✅ **Expected:** Status updated

---

## 🎯 **CRITICAL VALIDATION TESTS**

### **Test A: SKU Uniqueness Per Company** ⭐ Most Important
1. **Product 1:** SKU `TEST-001`, Company `Tech Solutions Inc.` ✅ Should work
2. **Product 2:** SKU `TEST-001`, Company `Tech Solutions Inc.` ❌ Should FAIL
3. **Product 3:** SKU `TEST-001`, Company `Apple Inc.` ✅ Should work (different company)
4. **Product 4:** SKU `TEST-001`, No Company (null) ✅ Should work
5. **Product 5:** SKU `TEST-001`, No Company (null) ❌ Should FAIL (both null = same group)

### **Test B: Deletion Prevention**
1. ✅ Delete company with products → Should FAIL
2. ✅ Delete category with products → Should FAIL
3. ✅ Delete UOM used by products → Should FAIL
4. ✅ Delete location with stock → Should FAIL
5. ✅ Delete plant with production lines → Should FAIL

### **Test C: Auditing Fields**
1. Create any entity (Product, Category, Company, etc.)
2. Check in database or API response:
   - ✅ `createdBy` should be your user ID
   - ✅ `updatedBy` should be your user ID
3. Update the entity
4. ✅ `updatedBy` should change to your user ID

### **Test D: Permissions**
1. Logout and login as a user with `STAFF` role
2. Try to create a product
3. ❌ **Expected:** 403 Forbidden - "Access denied. Required permissions: products.create"
4. Logout and login as `ADMIN`
5. ✅ Should work

---

## 🔍 **VERIFICATION CHECKLIST**

### ✅ **Phase 2 Requirements Met:**
- [ ] All 10 modules accessible from frontend
- [ ] Create operations work
- [ ] Update operations work
- [ ] Delete operations work (with validations)
- [ ] Search/Filter works
- [ ] SKU uniqueness per company enforced
- [ ] Deletion prevention works
- [ ] Error messages displayed correctly
- [ ] Success messages displayed
- [ ] Loading states work
- [ ] Pagination works (if applicable)

### ✅ **Error Handling:**
- [ ] 400 Bad Request shown correctly
- [ ] 401 Unauthorized redirects to login
- [ ] 403 Forbidden shows permission error
- [ ] 404 Not Found shown correctly
- [ ] 409 Conflict shows business rule violation message

### ✅ **Data Integrity:**
- [ ] Created entities appear in lists
- [ ] Updated entities reflect changes
- [ ] Deleted entities removed from active lists
- [ ] Soft-deleted entities appear in deleted lists
- [ ] Relationships maintained (Product → Category, UOM, Company)

---

## 📝 **TESTING NOTES**

### **Expected Behavior:**
- All API calls should include `Authorization: Bearer <token>` header
- All API calls should include `X-Tenant-Id: 8549` header
- Error messages should be user-friendly
- Loading states should show during API calls
- Success toasts should appear after successful operations

### **Common Issues to Check:**
1. **CORS errors** → Check backend CORS configuration
2. **401 errors** → Token expired, need to re-login
3. **403 errors** → User doesn't have required permissions
4. **Network errors** → Backend not running or wrong URL
5. **Validation errors** → Frontend form validation vs backend validation

---

## 🚨 **REPORTING ISSUES**

If you find issues during testing, note:
1. **Module:** (e.g., Products)
2. **Test Case:** (e.g., Test 4.3 - SKU Uniqueness)
3. **Expected Result:** (what should happen)
4. **Actual Result:** (what actually happened)
5. **Error Message:** (if any)
6. **Browser Console Errors:** (F12 → Console tab)
7. **Network Tab:** (F12 → Network tab, check failed requests)

---

## ✅ **COMPLETION CRITERIA**

Phase 2 frontend testing is complete when:
- ✅ All 10 modules can be accessed and tested
- ✅ SKU uniqueness per company works correctly
- ✅ Deletion prevention works for all entities
- ✅ All CRUD operations work
- ✅ Error handling works correctly
- ✅ Permissions enforced correctly
- ✅ No console errors during normal operations

**Ready to proceed to Phase 3!** 🚀

