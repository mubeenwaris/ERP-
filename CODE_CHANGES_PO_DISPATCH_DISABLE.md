# Code Changes - PO Dispatch Warehouse Disable

## File 1: Backend Purchase Service
**Location**: `backend/src/purchases/purchase.service.ts` (Lines 461-476)

### BEFORE:
```typescript
// PHASE 1 RULE 1: WAREHOUSE TYPE SEGREGATION (CRITICAL)
// Purchase receipts can ONLY go into STORAGE warehouses
await this.warehouseValidationService.validateWarehouseTypeForReceiving(
  tenantClient,
  warehouseId,
  'Purchase Receipt',
);
```

### AFTER:
```typescript
// BUSINESS RULE: WAREHOUSE TYPE SEGREGATION (CRITICAL)
// When a purchase order is received:
// - DISPATCH warehouses are DISABLED (rejected)
// - STORAGE warehouses are REQUIRED (only option)
// This ensures all incoming purchases go to storage, not dispatch
await this.warehouseValidationService.validateWarehouseTypeForReceiving(
  tenantClient,
  warehouseId,
  'Purchase Receipt',
);
```

**Change**: Clearer, more explicit comment explaining that DISPATCH is DISABLED and STORAGE is REQUIRED.

---

## File 2: Warehouse Validation Service
**Location**: `backend/src/common/services/warehouse-validation.service.ts`

### BEFORE (JSDoc):
```typescript
/**
 * Validate warehouse exists and is of correct type for RECEIVING purchases
 * RULE 1: Only STORAGE warehouses can receive raw materials
 * 
 * @param tenantClient - Prisma client
 * @param warehouseId - Warehouse ID to validate
 * @param operationName - For error message
 * @throws BadRequestException if warehouse is not STORAGE type
 */
```

### AFTER (JSDoc):
```typescript
/**
 * CRITICAL BUSINESS RULE: Purchase Order Receipt Warehouse Validation
 * 
 * When a purchase order is received:
 * - DISPATCH warehouses are DISABLED - PO cannot be received into dispatch
 * - STORAGE warehouses are REQUIRED - all POs must go to storage only
 * 
 * Rationale: 
 * - Dispatch warehouses serve SALES only (fulfillment)
 * - Storage warehouses receive RAW MATERIALS (purchases)
 * - This segregation prevents cross-contamination of supply flows
 * 
 * @param tenantClient - Prisma client
 * @param warehouseId - Warehouse ID to validate
 * @param operationName - For error message
 * @throws BadRequestException if warehouse is not STORAGE type
 */
```

---

### BEFORE (Error Message):
```typescript
// RULE: Only STORAGE warehouses can receive purchases
if (warehouse.warehouseType !== WarehouseType.STORAGE) {
  throw new BadRequestException(
    `VALIDATION FAILED: ${operationName} can only be received into STORAGE warehouses. ` +
    `Warehouse "${warehouse.name}" is type ${warehouse.warehouseType}. ` +
    `DISPATCH warehouses are reserved for sales only.`,
  );
}
```

### AFTER (Error Message):
```typescript
// CRITICAL RULE: Only STORAGE warehouses can receive purchases
// DISPATCH warehouses are DISABLED for PO receipt
if (warehouse.warehouseType !== WarehouseType.STORAGE) {
  throw new BadRequestException(
    `PURCHASE ORDER RECEIPT BLOCKED - DISPATCH WAREHOUSE NOT ALLOWED\n` +
    `Warehouse "${warehouse.name}" is type ${warehouse.warehouseType}.\n` +
    `DISPATCH warehouses are reserved for SALES/FULFILLMENT only.\n` +
    `STORAGE warehouses are REQUIRED for all purchase order receipts.\n` +
    `Please select a STORAGE warehouse to receive this purchase order.`,
  );
}
```

**Changes**: 
- Title now says "BLOCKED - DISPATCH WAREHOUSE NOT ALLOWED"
- Clearer formatting with newlines for readability
- Explicit mention that DISPATCH is for SALES/FULFILLMENT
- Action-oriented guidance: "Please select a STORAGE warehouse"

---

## File 3: Frontend Receive Order Modal
**Location**: `frontend/app/dashboard/purchases/components/receive-order-modal.tsx`

### BEFORE (Warehouse Loading):
```typescript
// Fetch warehouses (only active ones)
const { data: warehousesData } = useWarehouses({ 
  isActive: true,
  status: 'ACTIVE',
  limit: 100 
})
const warehouses = warehousesData?.data || []
```

### AFTER (Warehouse Loading with Filtering):
```typescript
// Fetch warehouses (only STORAGE type and active ones)
// BUSINESS RULE: Purchase orders can ONLY be received into STORAGE warehouses
// DISPATCH warehouses are disabled for PO receipt (used for sales only)
const { data: warehousesData } = useWarehouses({ 
  isActive: true,
  status: 'ACTIVE',
  limit: 100 
})

// Filter warehouses to only show STORAGE type
const warehouses = useMemo(() => {
  const allWarehouses = warehousesData?.data || []
  return allWarehouses.filter(w => w.warehouseType === 'STORAGE')
}, [warehousesData])
```

**Changes**:
- Added comment explaining business rule
- Added `useMemo` hook to filter warehouses
- Only STORAGE warehouses passed to dropdown

---

### BEFORE (Warehouse Label & UI):
```typescript
<Label className="text-gray-300">
  Warehouse <span className="text-red-400">*</span>
</Label>
<Controller
  control={form.control}
  name="warehouseId"
  render={({ field, fieldState }) => (
    <div>
      <Select ...>
        {/* warehouse dropdown */}
      </Select>
```

### AFTER (Warehouse Label with Instructions):
```typescript
<Label className="text-gray-300">
  Warehouse <span className="text-red-400">*</span>
  <span className="text-xs text-yellow-400 ml-2">(STORAGE only)</span>
</Label>
<p className="text-xs text-gray-400 mb-2">
  Purchase orders can only be received into STORAGE warehouses.
  DISPATCH warehouses are reserved for sales fulfillment.
</p>
{warehouses.length === 0 && (
  <div className="bg-red-900/30 border border-red-700 text-red-300 text-xs p-2 rounded mb-2">
    No STORAGE warehouses available. Please create a STORAGE warehouse first.
  </div>
)}
<Controller
  control={form.control}
  name="warehouseId"
  render={({ field, fieldState }) => (
    <div>
      <Select ...>
        {/* warehouse dropdown - now only STORAGE */}
      </Select>
```

**Changes**:
- Added "(STORAGE only)" label indicator
- Added explanatory paragraph about warehouse types
- Added error message when no STORAGE warehouses available
- Better user feedback and guidance

---

## Summary of Changes

| File | Type | Change | Impact |
|------|------|--------|--------|
| `purchase.service.ts` | Backend | Enhanced comment | Code clarity |
| `warehouse-validation.service.ts` | Backend | Better JSDoc + Error message | User feedback |
| `receive-order-modal.tsx` | Frontend | Filter + UI instructions | Prevents errors |

**Overall Impact**: 
- DISPATCH warehouses completely disabled for PO receipt
- Clear error messages if attempted
- Frontend prevents wrong selection
- Backend validates regardless
- Users get helpful guidance

---

## Testing the Changes

### To verify DISPATCH is disabled:

```bash
# Try to receive PO into a DISPATCH warehouse via API:
curl -X POST http://localhost:3001/api/purchases/{id}/receive \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{"warehouseId": "dispatch-warehouse-id", ...}'

# Expected Response (400 Bad Request):
{
  "statusCode": 400,
  "message": "PURCHASE ORDER RECEIPT BLOCKED - DISPATCH WAREHOUSE NOT ALLOWED\n..." 
}
```

### To verify STORAGE works:

```bash
# Receive PO into a STORAGE warehouse via API:
curl -X POST http://localhost:3001/api/purchases/{id}/receive \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{"warehouseId": "storage-warehouse-id", ...}'

# Expected Response (200 OK):
{
  "success": true,
  "data": { "status": "RECEIVED", ... }
}
```

---

*All changes implemented and documented: January 30, 2026*
