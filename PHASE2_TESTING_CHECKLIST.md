# Phase 2 Products Testing Checklist

## ✅ Available Endpoints in Swagger

Based on your Swagger UI, here are the endpoints you can test:

---

## 🧪 Phase 2 Feature Tests

### Test 1: SKU Uniqueness Per Company ✅

**Endpoint:** `POST /api/products`

#### Test 1.1: Duplicate SKU (Same Company/No Company) - Should FAIL
```json
{
  "name": "Product B",
  "sku": "TEST-001",
  "uomId": "61a2fa6b-7e8c-43d1-8d83-4750c25fa88d",
  "reorderLevel": 10,
  "minStock": 5,
  "isActive": true
}
```
**Expected:** ❌ **409 Conflict** - "Product with this SKU already exists for this company"

#### Test 1.2: Same SKU, Different Company - Should WORK
First, get a company ID:
- **Endpoint:** `GET /api/companies` (if available)
- Or create a company first

Then:
```json
{
  "name": "Product C",
  "sku": "TEST-001",
  "uomId": "61a2fa6b-7e8c-43d1-8d83-4750c25fa88d",
  "companyId": "different-company-id",
  "reorderLevel": 10,
  "minStock": 5,
  "isActive": true
}
```
**Expected:** ✅ **201 Created** - Should work because different company

---

### Test 2: Auditing Fields (createdBy/updatedBy) ✅

**Endpoint:** `GET /api/products/{id}`

Use your product ID: `e80e5625-0bd0-4dbb-b712-157fedd65e23`

**Expected Response Should Include:**
```json
{
  "id": "e80e5625-0bd0-4dbb-b712-157fedd65e23",
  "name": "Product A",
  "sku": "TEST-001",
  "createdBy": "b8664155-9cf7-4842-ab2d-4909fe1f072e",  // Your user ID
  "updatedBy": "b8664155-9cf7-4842-ab2d-4909fe1f072e",  // Your user ID
  "createdAt": "2026-01-14T10:52:28.289Z",
  "updatedAt": "2026-01-14T10:52:28.289Z",
  ...
}
```

**If `createdBy`/`updatedBy` are missing:**
- They might not be included in the response by default
- Check the database directly or update the service to include them

---

### Test 3: Update Product - Verify updatedBy ✅

**Endpoint:** `PATCH /api/products/{id}`

Request body:
```json
{
  "name": "Updated Product A",
  "description": "Updated description for testing"
}
```

**Expected:** ✅ **200 OK** - Product updated

Then check again:
**Endpoint:** `GET /api/products/{id}`

**Expected:** `updatedBy` should be updated to your user ID

---

### Test 4: Deleted Products Endpoint ✅

**Endpoint:** `GET /api/products/deleted`

#### Test 4.1: Get Deleted Products (Should be Empty Initially)
**Expected:** ✅ **200 OK** - Empty array `[]`

#### Test 4.2: Soft Delete Product
**Endpoint:** `DELETE /api/products/{id}`

Use your product ID: `e80e5625-0bd0-4dbb-b712-157fedd65e23`

**Expected:** ✅ **200 OK** - Product marked as deleted

#### Test 4.3: Verify Deleted Product Appears
**Endpoint:** `GET /api/products/deleted`

**Expected:** ✅ **200 OK** - Your deleted product should appear in the list

#### Test 4.4: Verify Deleted Product NOT in Regular List
**Endpoint:** `GET /api/products`

**Expected:** ✅ **200 OK** - Deleted product should NOT appear

#### Test 4.5: Restore Product (Optional)
**Endpoint:** `PATCH /api/products/{id}/restore`

**Expected:** ✅ **200 OK** - Product restored

Then verify:
- `GET /api/products` → Should appear again
- `GET /api/products/deleted` → Should NOT appear

---

### Test 5: Bulk Import History ✅

**Endpoint:** `GET /api/products/bulk-import-history`

**Note:** This endpoint might not appear in Swagger yet (route ordering issue). If it doesn't appear, you can test it directly via URL:

```
GET http://localhost:5000/api/products/bulk-import-history
```

Or with pagination:
```
GET http://localhost:5000/api/products/bulk-import-history?page=1&limit=10
```

**Expected:** ✅ **200 OK** - Returns import history (may be empty if no imports yet)

**Expected Response:**
```json
{
  "data": [
    {
      "id": "...",
      "fileName": "...",
      "status": "completed",
      "totalRecords": 100,
      "successfulRecords": 95,
      "failedRecords": 5,
      "errors": [...],
      "user": {
        "id": "...",
        "name": "...",
        "email": "..."
      },
      "createdAt": "...",
      "completedAt": "..."
    }
  ],
  "meta": {
    "total": 1,
    "page": 1,
    "limit": 20
  }
}
```

---

## 📋 Complete Test Checklist

### SKU Uniqueness
- [ ] Test 1.1: Duplicate SKU (same company) → Should fail (409)
- [ ] Test 1.2: Same SKU (different company) → Should work (201)

### Auditing Fields
- [ ] Test 2: GET product by ID → Check `createdBy`/`updatedBy` exist
- [ ] Test 3: Update product → Verify `updatedBy` is updated

### Deleted Products
- [ ] Test 4.1: GET `/deleted` → Empty array initially
- [ ] Test 4.2: DELETE product → Should succeed
- [ ] Test 4.3: GET `/deleted` → Deleted product appears
- [ ] Test 4.4: GET `/products` → Deleted product NOT in list
- [ ] Test 4.5: Restore product → Product appears again

### Bulk Import History
- [ ] Test 5: GET `/bulk-import-history` → Returns list (may be empty)

---

## 🎯 Quick Test Order

1. **SKU Uniqueness** (Most Important)
   - Try creating duplicate SKU → Should fail
   
2. **Auditing Fields**
   - GET product by ID → Check fields
   - Update product → Check `updatedBy` changes

3. **Deleted Products**
   - DELETE product
   - GET `/deleted` → Should appear
   - GET `/products` → Should NOT appear

4. **Bulk Import History**
   - GET endpoint (may need to test via direct URL)

---

## ✅ Success Criteria

Phase 2 Products module is working when:
1. ✅ SKU uniqueness works per company (not globally)
2. ✅ `createdBy` and `updatedBy` are populated
3. ✅ Bulk import history endpoint works
4. ✅ Deleted products endpoint works
5. ✅ Soft delete works correctly

---

## 🚀 After Testing

Once all tests pass, we can:
1. Continue with other modules (Categories, Companies, Suppliers, etc.)
2. Add missing endpoints
3. Implement validations
4. Complete Swagger documentation

Let me know the test results! 🎯

