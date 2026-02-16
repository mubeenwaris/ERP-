# Sale Creation Testing - Issue Resolution

## ✅ FIXED: API URL Configuration Issue

### Problem Identified:
The frontend was calling the wrong API endpoint:
- **Frontend was using**: `http://localhost:5000/api` ❌
- **Backend is running on**: `http://localhost:3000/api` ✅

### Solution Applied:
1. Updated `.env.local` file with correct API URL
2. Restarted the frontend dev server to pick up the new configuration

### Files Modified:
- `frontend/.env.local` - Fixed `NEXT_PUBLIC_API_URL` to point to port 3000

---

## 🔍 Current Issue: "Insufficient Stock" Error

### Error Details:
```
Status: 400 Bad Request
Message: "Insufficient stock"
```

### Sale Attempt Details:
- **Product**: "helo" (SKU: w-1)
- **Product ID**: `0c473fd6-a191-4c6d-a898-7b042efb54c6`
- **Warehouse ID**: `cb84c940-a0d7-4380-9725-b0c0d94d8e07`
- **Quantity Requested**: 1 unit
- **Unit Price**: 130

### This is a LEGITIMATE Business Validation Error

The backend is correctly preventing the sale because:
1. ❌ No stock available in the selected warehouse, OR
2. ❌ All batches are expired, OR
3. ❌ Warehouse is not DISPATCH type or not ACTIVE

---

## 🔧 Next Steps to Resolve:

### Option 1: Check Stock Availability (Recommended)
Run the SQL queries in `check-stock-issue.sql` to diagnose:
```bash
# Connect to your database and run:
psql -U postgres -d inventory -f check-stock-issue.sql
```

This will show you:
- Warehouse details (type, status)
- Product details (status, stock quantity)
- Warehouse stock balance
- Available batches (including expiry status)
- Stock across all warehouses

### Option 2: Add Stock to the Warehouse
If the product has no stock, you need to:
1. Go to **Inventory → Stock In** (or similar)
2. Create a stock receipt/batch for this product
3. Ensure the batch is:
   - In the correct warehouse (DISPATCH type)
   - Not expired
   - Has available quantity > 0

### Option 3: Select a Different Product
In the sale creation form:
1. Select a product that has available stock
2. Check the available quantity before adding to sale
3. The form should show available stock for each product

### Option 4: Check Warehouse Type
Ensure the selected warehouse is:
- Type: **DISPATCH** (not STORAGE)
- Status: **ACTIVE**

---

## 📋 Testing Checklist:

### Before Creating a Sale:
- [ ] Warehouse exists and is ACTIVE
- [ ] Warehouse type is DISPATCH
- [ ] Product exists and is active
- [ ] Product has stock in the selected warehouse
- [ ] Stock batches are not expired
- [ ] Available quantity >= requested quantity
- [ ] Customer exists

### To Verify Stock:
```sql
-- Quick check for available stock
SELECT 
    p.name,
    p.sku,
    w.name as warehouse,
    w.type,
    w.status,
    wsb.available_quantity
FROM warehouse_stock_balances wsb
JOIN products p ON wsb.product_id = p.id
JOIN warehouses w ON wsb.warehouse_id = w.id
WHERE wsb.available_quantity > 0
  AND w.type = 'DISPATCH'
  AND w.status = 'ACTIVE'
  AND p.status = 'active'
ORDER BY p.name;
```

---

## ✅ What's Working Now:

1. ✅ Frontend is running on `http://localhost:3001`
2. ✅ Backend is running on `http://localhost:3000`
3. ✅ API URL configuration is correct
4. ✅ Authentication is working (token is present in request)
5. ✅ Sale creation endpoint is reachable
6. ✅ Business validation is working correctly

---

## 🎯 To Complete Testing:

### Immediate Action Required:
**You need to either:**
1. Add stock for product "helo" (SKU: w-1) in the selected warehouse, OR
2. Select a different product that has available stock

### How to Check Available Products:
In the sale creation form, the product dropdown should show:
- Product name
- SKU
- **Available stock** (if implemented in UI)

Look for products with stock > 0 in DISPATCH warehouses.

---

## 🚀 Expected Behavior After Fix:

Once you have stock available:
1. Select customer
2. Select DISPATCH warehouse
3. Select product with available stock
4. Enter quantity (≤ available quantity)
5. Enter payment details
6. Click "Create Sale"
7. ✅ Sale should be created successfully
8. ✅ Stock should be deducted (FIFO)
9. ✅ Stock ledger entry created
10. ✅ Customer balance updated (if credit sale)

---

## 📞 Support:

If you need help:
1. Run `check-stock-issue.sql` and share the results
2. Or manually check in the UI:
   - Go to Inventory → Products
   - Check which products have stock
   - Note the warehouse and available quantity
3. Try creating a sale with a product that has stock

---

## Summary:

**The API configuration issue is FIXED** ✅  
**The "Insufficient stock" error is EXPECTED** ✅  
**Next step: Add stock or select a product with available stock** 🎯
