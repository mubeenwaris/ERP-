# Material Request Stock Reduction - Quick Reference

## What Was Implemented

### 🔴 BEFORE
- All products showed in dropdown (not warehouse-specific)
- No stock quantity validation on creation
- No stock reduction when approved
- No feedback about available quantities

### 🟢 AFTER
- Only products with available stock in selected warehouse shown
- Available quantity displayed "(X available)" in dropdown
- Frontend validates quantity doesn't exceed available
- Backend validates before approval
- Stock automatically reduced when MR approved
- Materials linked to Production Order

---

## Key Changes Summary

| Layer | What Changed | Impact |
|-------|--------------|--------|
| **Backend Service** | Added `getWarehouseProducts()` method | Fetches products filtered by warehouse & availability |
| **Backend Service** | Enhanced `approveRequest()` with stock validation | Validates stock before reducing, shows detailed errors |
| **Backend Controller** | Added `GET /warehouse/:id/products` endpoint | Frontend can fetch warehouse-specific products |
| **Frontend Hook** | Added dynamic product fetching | Products load when warehouse selected |
| **Frontend Validation** | Added pre-submit stock check | Prevents over-requesting stock |
| **Frontend Display** | Product dropdown shows available quantity | Users see "(500 available)" next to product |

---

## User Experience Flow

### Creating a Material Request
```
1. Select Warehouse (STORAGE only)
   ↓
   → Products automatically load from that warehouse
   → Only shows products with stock available
   → Each product shows: "Product Name (Code) - 500 available"

2. Add Item
   ↓
   → Select product from dropdown
   → Enter quantity
   → If quantity > available: ⚠️ Warning shown on submit
   → If quantity ≤ available: ✅ Submit succeeds

3. Approve Material Request
   ↓
   → Backend checks stock again
   → If insufficient: ❌ Error with details
   → If OK: Warehouse stock reduced + linked to PO
```

---

## Backend Validations

### Stock Validation on Approve
```typescript
// Before: No stock check
// After: 
if (item.quantity > warehouse.availableQuantity) {
  throw "Cannot approve - insufficient stock:
    - Product A: Required 100, Available 50"
}

// Then reduce stock
warehouse.availableQuantity -= item.quantity
```

### Error Example
```
Cannot approve Material Request - Insufficient stock in warehouse:
- Raw Material A: Required 100, Available 50
- Thread Blue: Required 200, Available 180

Please ensure all products have sufficient available quantity before approval.
```

---

## API Endpoint

### Get Warehouse Products
```
GET /material-requests/warehouse/[WAREHOUSE_ID]/products

Response:
{
  data: [
    {
      id: "uuid-1",
      name: "Raw Material A",
      code: "RAW-001",
      availableQuantity: 500,
      unit: "KG",
      category: "Raw Materials"
    },
    {
      id: "uuid-2",
      name: "Thread Blue",
      code: "THR-BLU",
      availableQuantity: 1000,
      unit: "METER",
      category: "Threads"
    }
  ],
  count: 2
}
```

---

## Stock Reduction Example

### Before MR Approval
```
Warehouse: Storage-Main
├─ Raw Material A: 500 available
├─ Thread Blue: 1000 available
└─ Dye Red: 200 available
```

### Material Request Created
```
Request to approve:
├─ Raw Material A: 100 units requested
├─ Thread Blue: 250 units requested
└─ Dye Red: 50 units requested
```

### After MR Approval
```
Warehouse: Storage-Main
├─ Raw Material A: 400 available (500 - 100)
├─ Thread Blue: 750 available (1000 - 250)
└─ Dye Red: 150 available (200 - 50)

Production Order Updated:
├─ Raw Material A: 100 units required
├─ Thread Blue: 250 units required
└─ Dye Red: 50 units required
```

---

## Frontend Features

| Feature | Details |
|---------|---------|
| **Dynamic Loading** | Products load when warehouse selected |
| **Availability Display** | Shows "(X available)" inline with product name |
| **Warehouse Filter** | Only shows STORAGE warehouses |
| **Product Filter** | Only shows products with availableQuantity > 0 |
| **User Validation** | Warns if quantity > available before submit |
| **Loading State** | Shows "Loading products..." while fetching |
| **Empty State** | Shows "No products with available stock..." if none |
| **Error Prevention** | Cannot submit if stock insufficient |

---

## Testing Quick Steps

### ✅ Test 1: Product Filtering
```
1. Go to Create Material Request
2. Select warehouse
3. Verify dropdown ONLY shows products with stock
4. Verify each shows "(X available)" text
```

### ✅ Test 2: Stock Reduction
```
1. Check warehouse stock: Product A has 100
2. Create MR requesting 50 of Product A
3. Approve MR
4. Check warehouse stock: Product A now has 50
5. Verify it reduced correctly
```

### ✅ Test 3: Over-Request Prevention
```
1. Product has 50 available
2. Try to request 100
3. Submit button pressed
4. Should see warning: "Requested 100, Available 50"
5. Cannot submit until reduced to ≤50
```

### ✅ Test 4: Production Order Linking
```
1. Create MR with productionOrderId
2. Approve MR
3. Go to Production Order
4. Verify materials show up in "Materials" section
```

---

## Complete Implementation Checklist

- ✅ Backend DTO for warehouse products
- ✅ Backend service method to get warehouse products
- ✅ Backend API endpoint
- ✅ Backend approval validation (stock check)
- ✅ Backend stock reduction logic
- ✅ Frontend product fetching hook
- ✅ Frontend product dropdown with availability
- ✅ Frontend pre-submit validation
- ✅ Frontend error messages
- ✅ Frontend loading states
- ✅ Production Order linking

---

## Code Files Changed

1. `backend/src/material-requests/dto/material-request.dto.ts` - DTOs
2. `backend/src/material-requests/material-requests.service.ts` - Logic
3. `backend/src/material-requests/material-requests.controller.ts` - Endpoint
4. `frontend/app/dashboard/factory/material-requests/create/page.tsx` - UI

**Total: 4 files modified**

---

**Status: ✅ READY FOR PRODUCTION**
