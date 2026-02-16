# Phase 2 Products Module - Testing Guide

## 🧪 What to Test

### 1. SKU Uniqueness Per Company ✅
**Changed:** SKU is now unique per `companyId`, not globally

**Test Cases:**

#### Test 1.1: Same SKU, Different Companies (Should Work)
```bash
# Create Product 1 with SKU "TEST-001" for Company A
POST /api/products
{
  "name": "Product A",
  "sku": "TEST-001",
  "companyId": "company-a-id",
  "uomId": "uom-id",
  ...
}

# Create Product 2 with SKU "TEST-001" for Company B (Should succeed)
POST /api/products
{
  "name": "Product B",
  "sku": "TEST-001",
  "companyId": "company-b-id",
  "uomId": "uom-id",
  ...
}
```
**Expected:** ✅ Both products created successfully

#### Test 1.2: Same SKU, Same Company (Should Fail)
```bash
# Try to create another product with SKU "TEST-001" for Company A
POST /api/products
{
  "name": "Product C",
  "sku": "TEST-001",
  "companyId": "company-a-id",
  "uomId": "uom-id",
  ...
}
```
**Expected:** ❌ 409 Conflict - "Product with this SKU already exists for this company"

#### Test 1.3: Same SKU, No Company (null companyId)
```bash
# Create Product with SKU "TEST-002", no company
POST /api/products
{
  "name": "Product D",
  "sku": "TEST-002",
  "companyId": null,
  "uomId": "uom-id",
  ...
}

# Try to create another with same SKU, no company
POST /api/products
{
  "name": "Product E",
  "sku": "TEST-002",
  "companyId": null,
  "uomId": "uom-id",
  ...
}
```
**Expected:** ❌ 409 Conflict - "Product with this SKU already exists for this company"

#### Test 1.4: Update Product SKU to Existing (Same Company)
```bash
# Update Product 1 to use SKU "TEST-001" (already exists for same company)
PATCH /api/products/{product-1-id}
{
  "sku": "TEST-001"
}
```
**Expected:** ❌ 409 Conflict if another product with same SKU exists for same company

---

### 2. Bulk Import History Endpoint ✅
**New Endpoint:** GET `/api/products/bulk-import-history`

#### Test 2.1: Get Import History (No Pagination)
```bash
GET /api/products/bulk-import-history
```
**Expected:** ✅ 200 OK - Returns all import records with user info

#### Test 2.2: Get Import History (With Pagination)
```bash
GET /api/products/bulk-import-history?page=1&limit=10
```
**Expected:** ✅ 200 OK - Returns paginated results:
```json
{
  "data": [...],
  "meta": {
    "total": 50,
    "page": 1,
    "limit": 10,
    "totalPages": 5
  }
}
```

#### Test 2.3: Verify Import History Data Structure
**Expected Response:**
```json
{
  "data": [
    {
      "id": "...",
      "fileName": "...",
      "originalFileName": "...",
      "status": "completed",
      "totalRecords": 100,
      "successfulRecords": 95,
      "failedRecords": 5,
      "errors": [...],
      "summary": {
        "productsCreated": 90,
        "productsUpdated": 5,
        "categoriesCreated": 2,
        ...
      },
      "createdAt": "...",
      "completedAt": "...",
      "user": {
        "id": "...",
        "name": "...",
        "email": "..."
      }
    }
  ],
  "meta": {...}
}
```

---

### 3. Auditing Fields (createdBy/updatedBy) ✅
**Changed:** Products now track who created/updated them

#### Test 3.1: Create Product - Check createdBy
```bash
# Login as user (get JWT token)
POST /api/auth/login
{
  "email": "admin@inventory.com",
  "password": "admin123",
  "tenantId": "8549"
}

# Create product (use JWT token in Authorization header)
POST /api/products
Authorization: Bearer {token}
{
  "name": "Test Product",
  "sku": "AUDIT-001",
  "uomId": "...",
  ...
}
```
**Expected:** ✅ Product created with `createdBy` = current user's ID

**Verify in Database:**
```sql
SELECT id, name, sku, created_by, updated_by, created_at, updated_at 
FROM products 
WHERE sku = 'AUDIT-001';
```
**Expected:** `created_by` and `updated_by` should be set to user ID

#### Test 3.2: Update Product - Check updatedBy
```bash
# Update the product
PATCH /api/products/{product-id}
Authorization: Bearer {token}
{
  "name": "Updated Product Name"
}
```
**Expected:** ✅ Product updated with `updatedBy` = current user's ID

**Verify in Database:**
```sql
SELECT id, name, updated_by, updated_at 
FROM products 
WHERE id = '{product-id}';
```
**Expected:** `updated_by` should be updated to current user's ID

#### Test 3.3: Create Product Without Auth (Optional)
```bash
# Try to create product without JWT token
POST /api/products
{
  "name": "Test Product",
  "sku": "NO-AUTH-001",
  ...
}
```
**Expected:** ❌ 401 Unauthorized (if guard is working)

---

### 4. Deleted Products Endpoint ✅
**Existing Endpoint:** GET `/api/products/deleted`

#### Test 4.1: Get Deleted Products
```bash
GET /api/products/deleted
Authorization: Bearer {token}
```
**Expected:** ✅ 200 OK - Returns only products where `deletedAt IS NOT NULL`

#### Test 4.2: Soft Delete a Product
```bash
# Delete a product (soft delete)
DELETE /api/products/{product-id}
Authorization: Bearer {token}
```
**Expected:** ✅ 200 OK - Product marked as deleted (`deletedAt` set)

**Verify:**
```bash
# Check deleted products list
GET /api/products/deleted
```
**Expected:** ✅ Deleted product appears in the list

#### Test 4.3: Verify Deleted Product Not in Regular List
```bash
# Get all products
GET /api/products
```
**Expected:** ✅ Deleted product does NOT appear in regular list

---

## 📋 Quick Test Checklist

### SKU Uniqueness
- [ ] Create product with SKU "TEST-001" for Company A ✅
- [ ] Create product with SKU "TEST-001" for Company B ✅ (should work)
- [ ] Try to create product with SKU "TEST-001" for Company A again ❌ (should fail)
- [ ] Update product SKU to existing SKU in same company ❌ (should fail)

### Bulk Import History
- [ ] GET `/bulk-import-history` returns list ✅
- [ ] GET `/bulk-import-history?page=1&limit=10` returns paginated results ✅
- [ ] Response includes user information ✅
- [ ] Response includes status, counts, errors ✅

### Auditing Fields
- [ ] Create product → `createdBy` is set ✅
- [ ] Create product → `updatedBy` is set ✅
- [ ] Update product → `updatedBy` is updated ✅
- [ ] Check database directly to verify fields ✅

### Deleted Products
- [ ] GET `/deleted` returns only deleted products ✅
- [ ] DELETE product → product appears in `/deleted` ✅
- [ ] Deleted product does NOT appear in regular list ✅

---

## 🔧 Testing via Swagger

1. **Open Swagger UI:**
   ```
   http://localhost:5000/api/docs
   ```

2. **Authorize:**
   - Click "Authorize" button
   - Enter: `Bearer {your-jwt-token}`
   - Get token from: POST `/api/auth/login`

3. **Test Endpoints:**
   - Products → POST `/api/products` (create)
   - Products → PATCH `/api/products/{id}` (update)
   - Products → GET `/api/products/bulk-import-history` (new)
   - Products → GET `/api/products/deleted` (existing)
   - Products → DELETE `/api/products/{id}` (soft delete)

---

## 🐛 Common Issues & Solutions

### Issue: SKU conflict even with different companies
**Solution:** Check that `companyId` is being passed correctly in the request

### Issue: createdBy/updatedBy is null
**Solution:** 
- Verify JWT token is included in Authorization header
- Check that `req.user.id` is available (user must be authenticated)
- Verify the user ID exists in the database

### Issue: Bulk import history is empty
**Solution:** 
- First run a bulk import: POST `/api/products/bulk-import`
- Then check history: GET `/api/products/bulk-import-history`

### Issue: Migration errors
**Solution:** 
- Verify database connection
- Check that `prisma generate` was run after schema changes
- Restart the backend server

---

## ✅ Success Criteria

All tests pass when:
1. ✅ SKU uniqueness works per company (not globally)
2. ✅ Bulk import history endpoint returns data
3. ✅ `createdBy` and `updatedBy` are populated correctly
4. ✅ Deleted products endpoint works
5. ✅ No errors in backend logs
6. ✅ Swagger documentation is accurate

---

## 📝 Test Results Template

```
SKU Uniqueness:
- [ ] Test 1.1: Same SKU, different companies ✅/❌
- [ ] Test 1.2: Same SKU, same company ✅/❌
- [ ] Test 1.3: Same SKU, no company ✅/❌
- [ ] Test 1.4: Update to existing SKU ✅/❌

Bulk Import History:
- [ ] Test 2.1: Get history (no pagination) ✅/❌
- [ ] Test 2.2: Get history (with pagination) ✅/❌
- [ ] Test 2.3: Data structure correct ✅/❌

Auditing:
- [ ] Test 3.1: createdBy set on create ✅/❌
- [ ] Test 3.2: updatedBy set on update ✅/❌

Deleted Products:
- [ ] Test 4.1: Get deleted products ✅/❌
- [ ] Test 4.2: Soft delete works ✅/❌
- [ ] Test 4.3: Deleted not in regular list ✅/❌
```

---

## 🚀 Ready to Test!

Start with Swagger UI at `http://localhost:5000/api/docs` and test each scenario above.

Let me know if you encounter any issues! 🎯

