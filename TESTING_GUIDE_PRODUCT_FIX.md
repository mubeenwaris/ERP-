# Quick Testing Guide - Product Fetching Fix

## Issues Fixed ✅

1. **Frontend:** Changed `(window as any).apiClient?.get()` → `apiClient.get()` (proper import)
2. **Backend:** Moved warehouse route BEFORE :id route (correct route order)
3. **Error Handling:** Added console logging for debugging

---

## How to Test

### Step 1: Open Browser DevTools
1. Press `F12` to open DevTools
2. Go to **Console** tab
3. Keep it open while testing

### Step 2: Create Material Request
1. Navigate to: `localhost:3000/dashboard/factory/material-requests/create`
2. You should see the form

### Step 3: Select Warehouse
1. Click on **Location Type** dropdown → Select **"Warehouse"**
2. Click on **Warehouse (STORAGE only)** dropdown → Select a warehouse

### Step 4: Check Console for API Response
Look in the console for:
```
[WAREHOUSE-PRODUCTS] Response: { 
  data: [
    { 
      id: "uuid...", 
      name: "Product Name", 
      code: "PROD-001", 
      availableQuantity: 500, 
      unit: "KG", 
      category: "Raw Materials" 
    }
  ], 
  count: 1 
}
```

✅ If you see this message → **Products are fetching correctly!**

### Step 5: Verify Dropdown
1. Check the **Request Items** section
2. Click on **"Select product"** dropdown
3. You should now see:
   - List of products from the selected warehouse
   - Each with format: `"Product Name (CODE) - 500 available"`

✅ If you see products → **Fix is working!**

---

## If Products Still Don't Show

### Check 1: Browser Console
Look for error messages:
```
[WAREHOUSE-PRODUCTS] Error: ...
```

Copy the full error and check:
- Network tab shows request to `/api/material-requests/warehouse/.../products`
- Response status is 200 OK
- Response has `data` array

### Check 2: Network Tab
1. Open **Network** tab in DevTools
2. Select warehouse
3. Look for request: `GET /api/material-requests/warehouse/.../products`
4. Click on it and check:
   - **Status:** Should be `200`
   - **Response:** Should contain `{ data: [...], count: N }`

If status is 404 or error:
- Backend endpoint not working
- Check that warehouse route is BEFORE :id route in controller

### Check 3: Database Check
Open database terminal and run:
```sql
SELECT product_id, warehouse_id, available_quantity 
FROM warehouse_stock_balances 
WHERE available_quantity > 0 
LIMIT 10;
```

- If no results → No products with stock in any warehouse
- If results exist → Check if they're in the selected warehouse

---

## Expected Behavior

### ✅ Working Correctly
1. Select warehouse → Products load immediately
2. Dropdown shows products with available quantity
3. Console shows `[WAREHOUSE-PRODUCTS] Response: {...}`
4. Network tab shows successful API call (200)
5. Can select products and add items
6. Submit button works

### ❌ Not Working
1. Products don't show in dropdown
2. Console shows error message
3. Network tab shows 404 or error status
4. "No products with available stock" message always shows

---

## Debugging Steps

### If console shows error:

**Step 1:** Copy the full error message from console

**Step 2:** Check if it says:
- `Cannot read property 'get' of undefined`
  → Frontend needs to import apiClient (FIXED)
  
- `404 Not Found`
  → Backend endpoint issue (check route order - FIXED)
  
- `network error`
  → Backend not running or network issue

**Step 3:** Verify both files are updated:
- ✅ `create/page.tsx` has `import { apiClient } from '@/lib/api-client'`
- ✅ Controller has `@Get('warehouse/:warehouseId/products')` BEFORE `@Get(':id')`

---

## Success Indicators

After the fix, you should see:

```
✅ Console Log:
[WAREHOUSE-PRODUCTS] Response: { data: [...], count: 2 }

✅ Network Request:
GET /api/material-requests/warehouse/[uuid]/products
Status: 200

✅ Dropdown Display:
"Raw Material A (RAW-001) - 500 available"
"Thread Blue (THR-001) - 1000 available"

✅ Form Works:
Can select product
Can enter quantity
Can submit request
```

---

## Files That Were Changed

1. **Frontend:** `frontend/app/dashboard/factory/material-requests/create/page.tsx`
   - Added: `import { apiClient } from '@/lib/api-client'`
   - Fixed: Query function to use `apiClient.get()` instead of `(window as any).apiClient?.get()`
   - Added: Error handling and console logging
   - Added: Error state to query

2. **Backend:** `backend/src/material-requests/material-requests.controller.ts`
   - Moved: `@Get('warehouse/:warehouseId/products')` route BEFORE `@Get(':id')` route
   - Why: NestJS matches routes in order, specific routes must come before generic ones

---

## No Compilation Errors ✅

Both files have been verified:
- ✅ No TypeScript errors
- ✅ No build errors
- ✅ No import issues
- ✅ Proper types on all functions

---

## Next Steps After Testing

1. ✅ Verify products show in dropdown with availability
2. ✅ Add a product to the request
3. ✅ Try different quantities
4. ✅ Submit the request
5. ✅ Approve the request (should reduce warehouse stock)

---

**All fixes are in place. Ready for testing! 🚀**
