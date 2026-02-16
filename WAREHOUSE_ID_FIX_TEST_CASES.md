# POS Sales Warehouse ID Fix - Test Cases

## Test Case 1: Create Sale with Explicit WarehouseId
**Scenario:** User selects a specific DISPATCH warehouse and creates a sale

**Frontend Request:**
```json
{
  "saleType": "RETAIL",
  "locationId": "location-uuid",
  "warehouseId": "dispatch-warehouse-uuid",
  "customerId": "customer-uuid",
  "items": [
    {
      "itemType": "PRODUCT",
      "productId": "product-uuid",
      "itemName": "Product A",
      "quantity": 5,
      "unitPrice": 100
    }
  ],
  "taxRate": 15,
  "payments": [...]
}
```

**Expected Backend Behavior:**
1. ✅ Call `validateStock(prisma, items, warehouseId, locationId)` with 4 parameters
2. ✅ Query `warehouseStockBalance` filtered by `productId AND warehouseId`
3. ✅ Check if `warehouseStockBalance.quantity >= 5`
4. ✅ If insufficient: Throw error "Insufficient stock in DISPATCH warehouse for product Product A. Available: X, Required: 5"
5. ✅ If sufficient: Create stock transaction with `transactionData.warehouseId = dispatch-warehouse-uuid`
6. ✅ Stock Transaction Service deducts from that specific warehouse
7. ✅ Sale created successfully with stock deducted from selected warehouse only

**Expected Result:** ✅ Success if warehouse has sufficient stock; Error if insufficient stock in that warehouse

---

## Test Case 2: Create Sale Without WarehouseId (Fallback)
**Scenario:** Frontend omits warehouseId (legacy behavior)

**Frontend Request:**
```json
{
  "saleType": "RETAIL",
  "locationId": "location-uuid",
  "customerId": "customer-uuid",
  "items": [...]
  // NOTE: warehouseId is omitted
}
```

**Expected Backend Behavior:**
1. ✅ Call `validateStock(prisma, items, undefined, locationId)` with locationId only
2. ✅ Query `stockBalance` filtered by `productId_locationId` (location-based)
3. ✅ Check available stock across all DISPATCH warehouses at that location
4. ✅ If insufficient: Throw error "Insufficient stock in location for product Product A..."
5. ✅ If sufficient: Create stock transaction with location-based deduction
6. ✅ Stock Transaction Service deducts across location's warehouses

**Expected Result:** ✅ Success with location-based stock deduction (backward compatible)

---

## Test Case 3: Stock Validation Error with Specific Warehouse
**Scenario:** Selected DISPATCH warehouse has insufficient stock

**Request:**
```json
{
  "saleType": "RETAIL",
  "locationId": "location-uuid",
  "warehouseId": "dispatch-warehouse-uuid",
  "items": [
    {
      "itemType": "PRODUCT",
      "productId": "product-a",
      "quantity": 10
    }
  ]
}
```

**Database State:**
- `warehouseStockBalance` where `productId=product-a AND warehouseId=dispatch-warehouse-uuid`: `quantity = 5`
- Other warehouses at location have stock, but we must NOT use them

**Expected Error Response:**
```json
{
  "statusCode": 400,
  "message": "Insufficient stock in DISPATCH warehouse for product Product A. Available: 5, Required: 10",
  "error": "Bad Request"
}
```

**Expected Result:** ✅ Error thrown; Sale NOT created; Stock from other warehouses NOT used

---

## Test Case 4: Neither WarehouseId nor LocationId Provided
**Scenario:** Both optional parameters are missing

**Request:**
```json
{
  "saleType": "RETAIL",
  "items": [...]
  // Both warehouseId and locationId are missing
}
```

**Expected Backend Behavior:**
1. ✅ In `validateStock()`: Check `if (!warehouseId && !locationId)`
2. ✅ Throw: "Either warehouseId or locationId must be provided for stock validation"
3. ✅ In `createStockTransactions()`: Check `if (!locationId && !warehouseId)`
4. ✅ Throw: "Either warehouseId or locationId must be provided for stock transactions"

**Expected Result:** ✅ Validation error; Sale creation fails

---

## Test Case 5: Stock Transaction Creation with WarehouseId
**Scenario:** Sale created with warehouseId; verify stock transaction uses correct warehouse

**Database State Before Sale:**
- `warehouseStockBalance` where `productId=product-a AND warehouseId=dispatch-warehouse-1`: `quantity = 100`

**Sale Request:**
```json
{
  "saleType": "RETAIL",
  "warehouseId": "dispatch-warehouse-1",
  "items": [
    {
      "itemType": "PRODUCT",
      "productId": "product-a",
      "quantity": 25
    }
  ]
}
```

**Expected Backend Behavior:**
1. ✅ `validateStock()` checks `warehouseStockBalance` where `warehouseId=dispatch-warehouse-1`
2. ✅ Validation passes (100 >= 25)
3. ✅ `createStockTransactions()` builds transaction data with `warehouseId: dispatch-warehouse-1`
4. ✅ Stock Transaction Service receives: `{ productId, warehouseId, type: 'ISSUE', quantity: 25, ... }`
5. ✅ Service deducts from `warehouseStockBalance.quantity` for that warehouse
6. ✅ Creates ledger entry showing "OUT" from warehouse-1

**Database State After Sale:**
- `warehouseStockBalance` where `productId=product-a AND warehouseId=dispatch-warehouse-1`: `quantity = 75` ✅
- Other warehouses: Unchanged ✅

**Expected Result:** ✅ Stock deducted only from specified warehouse

---

## Implementation Verification Checklist

### Method Signatures
- [x] `validateStock()` accepts `warehouseId?: string, locationId?: string`
- [x] `createStockTransactions()` accepts `warehouseId?: string, locationId?: string`
- [x] Call sites at lines 82 and 241 pass both parameters

### Stock Validation Logic
- [x] When `warehouseId` provided: Query `warehouseStockBalance` with `warehouseId` filter
- [x] When only `locationId`: Query `stockBalance` with location filter
- [x] Error message indicates source: "DISPATCH warehouse" vs "location"

### Stock Deduction Logic
- [x] When `warehouseId` provided: Set `transactionData.warehouseId`
- [x] When only `locationId`: Set `transactionData.fromLocationId`
- [x] Stock Transaction Service receives correct warehouse/location identifier

### Error Handling
- [x] Error if neither warehouseId nor locationId provided
- [x] Error if selected warehouse has insufficient stock
- [x] Fallback to location-based when warehouseId not provided

### Build Status
- [x] TypeScript compilation successful
- [x] No TS2554 errors at lines 82, 241 (signature mismatch resolved)
- [x] Pre-existing audit service errors unchanged (not in scope)

---

## Code Location Reference

| Component | File | Lines | Status |
|-----------|------|-------|--------|
| validateStock() method | pos.service.ts | 3493-3535 | ✅ Updated |
| createStockTransactions() method | pos.service.ts | 3573-3627 | ✅ Updated |
| validateStock() call site | pos.service.ts | 82 | ✅ Updated |
| createStockTransactions() call site | pos.service.ts | 241 | ✅ Updated |
| CreateSaleDto | create-sale.dto.ts | 26 | ✅ Defined |
| WarehouseStockBalance model | schema.prisma | 1031-1050 | ✅ Available |

---

## Summary
The backend now validates and deducts stock from the **specific warehouse** provided by the frontend, ensuring that:
1. User-selected DISPATCH warehouse is honored for stock operations
2. Stock is checked and deducted from that warehouse only (not across all warehouses at location)
3. Clear error messages indicate whether issue is with warehouse or location
4. Backward compatibility maintained when warehouseId is not provided

This fix aligns the backend behavior with frontend expectations and prevents the "No active DISPATCH warehouses found" error when stock is available in the selected warehouse.
