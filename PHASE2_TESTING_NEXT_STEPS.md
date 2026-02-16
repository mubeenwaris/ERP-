# Phase 2 Products Testing - Next Steps

## ✅ Product Created Successfully!

Your product was created with ID: `e80e5625-0bd0-4dbb-b712-157fedd65e23`

---

## 🧪 Test Phase 2 Features

### Test 1: Verify Auditing Fields (createdBy/updatedBy)

The response doesn't show `createdBy`/`updatedBy` by default. Let's verify they were set:

**Option A: Check via Database Query**
```sql
SELECT id, name, sku, created_by, updated_by, created_at, updated_at 
FROM products 
WHERE id = 'e80e5625-0bd0-4dbb-b712-157fedd65e23';
```

**Option B: Get Product by ID (should include auditing fields)**
```
GET /api/products/e80e5625-0bd0-4dbb-b712-157fedd65e23
```

**Expected:** `createdBy` and `updatedBy` should be set to your user ID (`b8664155-9cf7-4842-ab2d-4909fe1f072e`)

---

### Test 2: SKU Uniqueness Per Company ✅

#### Test 2.1: Same SKU, No Company (Should Fail)
Try to create another product with the same SKU and no company:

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

#### Test 2.2: Same SKU, Different Company (Should Work)
First, get a company ID:
```
GET /api/companies
```

Then create product with different company:
```json
{
  "name": "Product C",
  "sku": "TEST-001",
  "uomId": "61a2fa6b-7e8c-43d1-8d83-4750c25fa88d",
  "companyId": "different-company-id-from-companies-list",
  "reorderLevel": 10,
  "minStock": 5,
  "isActive": true
}
```

**Expected:** ✅ **201 Created** - Should work because different company

---

### Test 3: Bulk Import History Endpoint ✅

Test the new endpoint:
```
GET /api/products/bulk-import-history
```

**Expected:** ✅ **200 OK** - Returns list of import records (may be empty if no imports yet)

**With Pagination:**
```
GET /api/products/bulk-import-history?page=1&limit=10
```

**Expected Response Structure:**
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
    "limit": 10
  }
}
```

---

### Test 4: Deleted Products Endpoint ✅

#### Test 4.1: Get Deleted Products (Should be Empty)
```
GET /api/products/deleted
```

**Expected:** ✅ **200 OK** - Empty array `[]` (no deleted products yet)

#### Test 4.2: Soft Delete a Product
Delete the product you just created:
```
DELETE /api/products/e80e5625-0bd0-4dbb-b712-157fedd65e23
```

**Expected:** ✅ **200 OK** - Product marked as deleted

#### Test 4.3: Verify Deleted Product Appears
```
GET /api/products/deleted
```

**Expected:** ✅ **200 OK** - Your deleted product should appear in the list

#### Test 4.4: Verify Deleted Product NOT in Regular List
```
GET /api/products
```

**Expected:** ✅ **200 OK** - Deleted product should NOT appear in regular list

---

### Test 5: Update Product - Verify updatedBy ✅

Update the product (if not deleted):
```
PATCH /api/products/e80e5625-0bd0-4dbb-b712-157fedd65e23
```

Request body:
```json
{
  "name": "Updated Product A",
  "description": "Updated description"
}
```

**Expected:** ✅ **200 OK** - Product updated

Then check:
```
GET /api/products/e80e5625-0bd0-4dbb-b712-157fedd65e23
```

**Expected:** `updatedBy` should be set to your user ID

---

## 📋 Quick Test Checklist

- [ ] ✅ Product created successfully
- [ ] Test 1: Verify `createdBy`/`updatedBy` are set
- [ ] Test 2.1: Same SKU, no company → Should fail (409)
- [ ] Test 2.2: Same SKU, different company → Should work (201)
- [ ] Test 3: GET `/bulk-import-history` → Should return list
- [ ] Test 4.1: GET `/deleted` → Should return empty array
- [ ] Test 4.2: DELETE product → Should succeed
- [ ] Test 4.3: GET `/deleted` → Should show deleted product
- [ ] Test 4.4: GET `/products` → Deleted product should NOT appear
- [ ] Test 5: Update product → Verify `updatedBy` is updated

---

## 🎯 What to Test Next

### Priority 1: SKU Uniqueness (Critical)
This is the main Phase 2 feature - verify it works correctly:
- ✅ Same SKU, same company → Should fail
- ✅ Same SKU, different company → Should work

### Priority 2: Auditing Fields
Verify `createdBy` and `updatedBy` are being tracked

### Priority 3: New Endpoints
- Bulk import history
- Deleted products

---

## 🐛 If Tests Fail

### SKU Uniqueness Not Working
- Check backend logs for errors
- Verify database constraint exists: `@@unique([sku, companyId])`
- Check that service is checking per companyId

### Auditing Fields Null
- Verify JWT token includes user ID
- Check `req.user.id` is available
- Verify service is setting `createdBy`/`updatedBy`

### Endpoints Return 404
- Verify routes are registered
- Check Swagger shows the endpoints
- Verify permissions are correct

---

## ✅ Success Criteria

Phase 2 Products module is working when:
1. ✅ SKU uniqueness works per company (not globally)
2. ✅ `createdBy` and `updatedBy` are populated
3. ✅ Bulk import history endpoint works
4. ✅ Deleted products endpoint works
5. ✅ Soft delete works correctly

---

## 🚀 Ready to Continue?

Once all tests pass, we can:
1. Continue with other modules (Categories, Companies, Suppliers, etc.)
2. Add missing endpoints
3. Implement validations
4. Complete Swagger documentation

Let me know the test results! 🎯

