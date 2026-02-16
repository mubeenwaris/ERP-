# Sales Create Flow - Frontend to Backend Analysis

## 🔍 Quick Verification Checklist

**When you get the error, check these in order:**

1. ✅ **Frontend sends correct data** (check browser console)
   - `locationId`: `9e2a2b75-9289-4542-a7b2-ff8f9e8201bc`
   - `items[0].productId`: `0f071ea6-6b8d-4874-b630-e630d19d3935`
   - `items[0].quantity`: `1`

2. ✅ **Backend receives data** (check backend logs)
   - Look for: `[CREATE-SALE] Starting sale creation`
   - Verify location and items are logged

3. ✅ **DISPATCH warehouses exist** (run Query 1 below)
   - At least 1 DISPATCH warehouse for the location

4. ✅ **Product stock exists in DISPATCH warehouse** (run Query 2 below)
   - `available_quantity >= 1` OR `quantity >= 1`

5. ✅ **Stock is not in STORAGE warehouse** (run Query 3 below)
   - If stock is in STORAGE, you need to transfer it

---

## 📋 Complete Data Flow Trace

### 1️⃣ Frontend Data Structure (What Frontend Sends)

**File:** `frontend/app/dashboard/sales/create/page.tsx` (lines 330-355)

```typescript
const apiData = {
  saleType: 'RETAIL',
  customerId: 'b0795765-7634-4bd9-a2c3-ecab4264b0f1',
  locationId: '9e2a2b75-9289-4542-a7b2-ff8f9e8201bc',
  items: [
    {
      productId: '0f071ea6-6b8d-4874-b630-e630d19d3935',
      itemType: 'PRODUCT',
      itemName: 'Sample Product A',
      sku: 'PROD-1768456299513-3GQH29',
      quantity: 1,
      unitPrice: 150
    }
  ],
  payments: [],
  taxRate: 0,
  isCreditSale: false,
  amountPaid: 150,
  totalAmount: 150
}
```

**API Call:** `POST /api/pos/sales`
- **Hook:** `frontend/hooks/useSalesOrders.ts` (line 125)
- **Endpoint:** `apiClient.post('/pos/sales', data)`

---

### 2️⃣ Backend Controller (Entry Point)

**File:** `backend/src/pos/pos.controller.ts` (lines 32-44)

```typescript
@Post('sales')
@RequirePermission('pos.create_sale')
createSale(
  @TenantClient() tenantClient: PrismaClient,
  @Body() createSaleDto: CreateSaleDto,  // ← DTO validation happens here
  @Request() req,
) {
  return this.posService.createSale(tenantClient, createSaleDto, req.user.id);
}
```

**DTO Structure:** `backend/src/pos/dto/create-sale.dto.ts`
```typescript
{
  saleType: SaleType,           // 'RETAIL'
  customerId?: string,           // Optional UUID
  locationId: string,           // Required UUID
  items: CreateSaleItemDto[],   // Array of items
  payments?: CreatePaymentDto[],
  taxRate?: number,
  discountType?: DiscountType,
  discountValue?: number,
  notes?: string,
  customerNotes?: string,
  isCreditSale?: boolean,
  amountPaid?: number,
  totalAmount?: number
}
```

---

### 3️⃣ Backend Service - createSale Method

**File:** `backend/src/pos/pos.service.ts` (lines 62-93)

**Step-by-Step Processing:**

#### Step 1: Extract Data
```typescript
const { items, payments, ...saleData } = createSaleDto;
// items = [{ productId, itemType, itemName, sku, quantity, unitPrice }]
// saleData = { saleType, customerId, locationId, taxRate, ... }
```

#### Step 2: Validate Location
```typescript
const location = await prisma.location.findUnique({
  where: { id: saleData.locationId }
});
// Location ID: '9e2a2b75-9289-4542-a7b2-ff8f9e8201bc'
```

#### Step 3: Validate Customer (if provided)
```typescript
if (saleData.customerId) {
  const customer = await prisma.customer.findUnique({
    where: { id: saleData.customerId }
  });
}
```

#### Step 4: ⚠️ STOCK VALIDATION (Where Error Occurs)
```typescript
await this.validateStock(prisma, items, saleData.locationId);
```

---

### 4️⃣ Stock Validation Flow - validateStock Method

**File:** `backend/src/pos/pos.service.ts` (lines 3576-3720)

#### Step 4.1: Find DISPATCH Warehouses
```typescript
const dispatchWarehouses = await prisma.warehouse.findMany({
  where: {
    locationId: '9e2a2b75-9289-4542-a7b2-ff8f9e8201bc',
    warehouseType: 'DISPATCH',  // ← Only DISPATCH warehouses
    isActive: true,
    status: 'ACTIVE',
  },
  select: { id: true, name: true, code: true },
});
```

**Expected Result:**
- Array of DISPATCH warehouses for the location
- If empty → Error: "No active DISPATCH warehouses found"

#### Step 4.2: For Each Product Item
```typescript
for (const item of items) {
  if (item.itemType === ItemType.PRODUCT && item.productId) {
    // item.productId = '0f071ea6-6b8d-4874-b630-e630d19d3935'
    // item.quantity = 1
```

#### Step 4.3: Query Warehouse Stock Balance
```typescript
const warehouseStockBalances = await prisma.warehouseStockBalance.findMany({
  where: {
    productId: '0f071ea6-6b8d-4874-b630-e630d19d3935',
    warehouseId: { in: dispatchWarehouseIds },  // ← Only DISPATCH warehouses
  },
  select: {
    availableQuantity: true,
    quantity: true,
    reservedQuantity: true,
    warehouseId: true,
    batchId: true,
  },
});
```

**Database Query (SQL Equivalent):**
```sql
SELECT 
  available_quantity,
  quantity,
  reserved_quantity,
  warehouse_id,
  batch_id
FROM warehouse_stock_balances
WHERE product_id = '0f071ea6-6b8d-4874-b630-e630d19d3935'
  AND warehouse_id IN (
    SELECT id FROM warehouses
    WHERE location_id = '9e2a2b75-9289-4542-a7b2-ff8f9e8201bc'
      AND warehouse_type = 'DISPATCH'
      AND is_active = true
      AND status = 'ACTIVE'
  );
```

#### Step 4.4: Calculate Total Available Stock
```typescript
const totalAvailable = warehouseStockBalances.reduce(
  (sum, balance) => {
    let available = 0;
    if (balance.availableQuantity != null && balance.availableQuantity > 0) {
      available = Number(balance.availableQuantity);
    } else if (balance.quantity != null && balance.quantity > 0) {
      available = Number(balance.quantity);  // Fallback
    }
    return sum + available;
  },
  0,
);
```

#### Step 4.5: Validate Stock Availability
```typescript
if (totalAvailable < item.quantity) {
  // totalAvailable = 0
  // item.quantity = 1
  // 0 < 1 → TRUE → Throw Error
  throw new BadRequestException(
    `Insufficient stock for product "${productName}". Available: ${totalAvailable}, Required: ${item.quantity}`
  );
}
```

---

### 5️⃣ Database Tables Involved

#### Table 1: `warehouses`
```sql
SELECT id, name, code, warehouse_type, location_id, status, is_active
FROM warehouses
WHERE location_id = '9e2a2b75-9289-4542-a7b2-ff8f9e8201bc'
  AND warehouse_type = 'DISPATCH'
  AND is_active = true
  AND status = 'ACTIVE';
```

**Expected:** At least 1 DISPATCH warehouse

#### Table 2: `warehouse_stock_balances`
```sql
SELECT 
  wsb.id,
  wsb.warehouse_id,
  wsb.product_id,
  wsb.quantity,
  wsb.available_quantity,
  wsb.reserved_quantity,
  wsb.batch_id,
  w.name as warehouse_name,
  w.warehouse_type
FROM warehouse_stock_balances wsb
JOIN warehouses w ON wsb.warehouse_id = w.id
WHERE wsb.product_id = '0f071ea6-6b8d-4874-b630-e630d19d3935'
  AND w.warehouse_type = 'DISPATCH'
  AND w.location_id = '9e2a2b75-9289-4542-a7b2-ff8f9e8201bc';
```

**Expected:** At least 1 record with `available_quantity >= 1` or `quantity >= 1`

---

### 6️⃣ Error Scenarios & Solutions

#### ❌ Error 1: No DISPATCH Warehouses
**Error Message:**
```
"No active DISPATCH warehouses found for this location. Found warehouses with types: STORAGE. Finished goods must be stored in DISPATCH warehouses."
```

**Solution:**
1. Go to Factory → Warehouses
2. Create a DISPATCH warehouse for location `9e2a2b75-9289-4542-a7b2-ff8f9e8201bc`
3. Ensure it's ACTIVE and isActive = true

#### ❌ Error 2: Product Not in DISPATCH Warehouse
**Error Message:**
```
"Insufficient stock for product Sample Product A. Available: 0, Required: 1. Found 5 units in STORAGE warehouses (Warehouse A). Finished goods must be transferred to DISPATCH warehouses before sale."
```

**Solution:**
1. Check Warehouse Stock → Stock by Warehouse
2. Find product `0f071ea6-6b8d-4874-b630-e630d19d3935`
3. If in STORAGE warehouse, transfer to DISPATCH warehouse
4. Use Material Transfer or Warehouse Stock Management

#### ❌ Error 3: No Stock at All
**Error Message:**
```
"Insufficient stock for product Sample Product A. Available: 0, Required: 1."
```

**Solution:**
1. Verify product was produced
2. Check Production Orders → Completed orders
3. Ensure finished goods were moved to DISPATCH warehouse
4. Check Stock Ledger for stock movements

---

### 7️⃣ Debugging Queries

#### Query 1: Check DISPATCH Warehouses
```sql
SELECT id, name, code, warehouse_type, status, is_active, location_id
FROM warehouses
WHERE location_id = '9e2a2b75-9289-4542-a7b2-ff8f9e8201bc'
  AND warehouse_type = 'DISPATCH';
```

#### Query 2: Check Product Stock in DISPATCH Warehouses
```sql
SELECT 
  wsb.*,
  w.name as warehouse_name,
  w.warehouse_type,
  p.name as product_name
FROM warehouse_stock_balances wsb
JOIN warehouses w ON wsb.warehouse_id = w.id
JOIN products p ON wsb.product_id = p.id
WHERE wsb.product_id = '0f071ea6-6b8d-4874-b630-e630d19d3935'
  AND w.warehouse_type = 'DISPATCH'
  AND w.location_id = '9e2a2b75-9289-4542-a7b2-ff8f9e8201bc';
```

#### Query 3: Check Product Stock in ALL Warehouses (for debugging)
```sql
SELECT 
  wsb.*,
  w.name as warehouse_name,
  w.warehouse_type,
  w.location_id,
  p.name as product_name
FROM warehouse_stock_balances wsb
JOIN warehouses w ON wsb.warehouse_id = w.id
JOIN products p ON wsb.product_id = p.id
WHERE wsb.product_id = '0f071ea6-6b8d-4874-b630-e630d19d3935';
```

#### Query 4: Check Batches (if using batch tracking)
```sql
SELECT 
  b.*,
  w.name as warehouse_name,
  w.warehouse_type
FROM batches b
JOIN warehouses w ON b.warehouse_id = w.id
WHERE b.product_id = '0f071ea6-6b8d-4874-b630-e630d19d3935'
  AND w.warehouse_type = 'DISPATCH'
  AND w.location_id = '9e2a2b75-9289-4542-a7b2-ff8f9e8201bc'
  AND b.status = 'ACTIVE'
  AND b.deleted_at IS NULL;
```

---

### 8️⃣ Backend Logs to Check

When you create a sale, check backend console for these logs:

```
[CREATE-SALE] Starting sale creation - Location: <name> (<id>), Items: 1, Customer: <id>
[CREATE-SALE] Validating stock for 1 product item(s)
[STOCK-VALIDATION] Location: <id>, Found X DISPATCH warehouse(s): <names>
[STOCK-VALIDATION] Checking stock for product: <name> (<id>), Required: 1, Checking in warehouses: <ids>
[STOCK-VALIDATION] Found X stock balance record(s) for product <name>: <details>
[STOCK-VALIDATION] Balance record: warehouse=<id>, quantity=X, availableQuantity=Y, reservedQuantity=Z
[STOCK-VALIDATION] Product <name>: Total available=X, Required=1, Stock records found: Y, DISPATCH warehouses checked: Z
```

---

### 9️⃣ Summary

**Frontend → Backend Flow:**
1. ✅ Frontend sends: `{ locationId, items: [{ productId, quantity }] }`
2. ✅ Backend receives via `POST /pos/sales`
3. ✅ Controller validates DTO
4. ✅ Service extracts `locationId` and `items`
5. ✅ Service finds DISPATCH warehouses for `locationId`
6. ✅ Service queries `warehouse_stock_balances` for `productId` in DISPATCH warehouses
7. ❌ **ERROR:** No stock found → `totalAvailable = 0` < `required = 1`

**Root Cause:**
- Product `0f071ea6-6b8d-4874-b630-e630d19d3935` has **0 stock** in DISPATCH warehouses for location `9e2a2b75-9289-4542-a7b2-ff8f9e8201bc`

**Next Steps:**
1. Run Query 2 above to see where the stock actually is
2. If stock is in STORAGE warehouse → Transfer to DISPATCH
3. If no stock exists → Check production flow and ensure finished goods are moved to DISPATCH warehouse

