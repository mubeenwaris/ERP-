# Quick Test Steps - Products API

## Step 1: Get Authentication Token

### In Swagger UI:

1. **Go to Auth section:**
   - Find `POST /api/auth/login`

2. **Click "Try it out"**

3. **Enter credentials:**
   ```json
   {
     "email": "admin@inventory.com",
     "password": "admin123",
     "tenantId": "8549"
   }
   ```

4. **Click "Execute"**

5. **Copy the `access_token` from response:**
   ```json
   {
     "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
     "user": {...}
   }
   ```

---

## Step 2: Authorize in Swagger

1. **Click the "Authorize" button** (top right, lock icon)

2. **In the "Value" field, enter:**
   ```
   Bearer {paste-your-access-token-here}
   ```
   Example:
   ```
   Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
   ```

3. **Click "Authorize"**

4. **Click "Close"**

---

## Step 3: Test Products Endpoint

### Option A: Using Swagger UI

1. **Go to Products section**
2. **Find `POST /api/products`**
3. **Click "Try it out"**
4. **Enter request body:**
   ```json
   {
     "name": "Product A",
     "sku": "TEST-001",
     "uomId": "your-uom-id-here"
   }
   ```
   **Note:** You need a valid `uomId`. Get it from `GET /api/uoms` first.

5. **Click "Execute"**

### Option B: Using cURL (with proper headers)

```bash
curl -X 'POST' \
  'http://localhost:5000/api/products' \
  -H 'accept: */*' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN_HERE' \
  -H 'X-Tenant-Id: 8549' \
  -H 'Content-Type: application/json' \
  -d '{
  "name": "Product A",
  "sku": "TEST-001",
  "uomId": "your-uom-id-here"
}'
```

---

## Step 4: Get Required IDs First

Before creating a product, you need:

### 1. Get UOM ID:
```
GET /api/uoms
```
Copy an `id` from the response (e.g., `"id": "abc-123-def"`)

### 2. Get Company ID (optional):
```
GET /api/companies
```
Copy an `id` if you want to assign a company

---

## Step 5: Create Product with All Required Fields

```json
{
  "name": "Product A",
  "sku": "TEST-001",
  "uomId": "paste-uom-id-here",
  "companyId": "paste-company-id-here",  // Optional
  "reorderLevel": 10,
  "minStock": 5,
  "isActive": true
}
```

**Required fields:**
- `name` ✅
- `sku` ✅
- `uomId` ✅
- `reorderLevel` (defaults to 0)
- `minStock` (defaults to 0)
- `isActive` (defaults to true)

**Optional fields:**
- `companyId`
- `categoryId`
- `supplierId`
- `description`
- `barcode`
- `costPrice`
- `sellingPrice`
- `maxStock`
- `images`

---

## Common Issues

### Issue: 401 Unauthorized
**Solution:** 
- Make sure you clicked "Authorize" and pasted the token
- Token format: `Bearer {token}` (with space after Bearer)
- Check that token is not expired

### Issue: 400 Bad Request - Invalid UOM ID
**Solution:**
- First get valid UOM IDs: `GET /api/uoms`
- Use one of the IDs from the response

### Issue: 409 Conflict - SKU already exists
**Solution:**
- This is expected if SKU exists for the same company
- Try a different SKU or different companyId

---

## Quick Test Sequence

1. ✅ Login → Get token
2. ✅ Authorize in Swagger
3. ✅ GET `/api/uoms` → Get UOM ID
4. ✅ GET `/api/companies` → Get Company ID (optional)
5. ✅ POST `/api/products` → Create product
6. ✅ GET `/api/products` → Verify product appears
7. ✅ GET `/api/products/bulk-import-history` → Test new endpoint
8. ✅ DELETE `/api/products/{id}` → Soft delete
9. ✅ GET `/api/products/deleted` → Verify deleted product

---

## Expected Results

### Successful Product Creation (201):
```json
{
  "id": "product-id",
  "name": "Product A",
  "sku": "TEST-001",
  "createdBy": "user-id",
  "updatedBy": "user-id",
  "createdAt": "2026-01-14T10:30:00.000Z",
  "updatedAt": "2026-01-14T10:30:00.000Z",
  ...
}
```

### SKU Conflict (409):
```json
{
  "statusCode": 409,
  "message": "Product with this SKU already exists for this company",
  "error": "Conflict"
}
```

