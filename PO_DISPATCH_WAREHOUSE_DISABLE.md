# Purchase Order Receipt - Dispatch Warehouse Disabled

**Date**: January 30, 2026  
**Status**: ✅ IMPLEMENTED

## Business Rule

When a purchase order is received:
- **DISPATCH warehouses are DISABLED** (not allowed)
- **STORAGE warehouses are REQUIRED** (only option)

This prevents incoming purchases from being routed to dispatch warehouses, ensuring all POs go directly to storage.

### Rationale
- Dispatch warehouses serve SALES/FULFILLMENT only
- Storage warehouses receive RAW MATERIALS and inventory
- This segregation prevents cross-contamination of supply flows
- Maintains clear warehouse type segregation principle

---

## Implementation Details

### 1. Backend Changes

#### File: `backend/src/purchases/purchase.service.ts` (Line ~467-476)
**Change**: Enhanced comment documenting the business rule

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

**Impact**: The validation method already blocks DISPATCH warehouses through the `WarehouseValidationService`.

#### File: `backend/src/common/services/warehouse-validation.service.ts`

**Changes**:
1. Enhanced JSDoc comment for `validateWarehouseTypeForReceiving()` method to explicitly document:
   - DISPATCH warehouses are DISABLED for PO receipt
   - STORAGE warehouses are REQUIRED
   - Rationale and segregation principle

2. Updated error message (Line ~56-61):
```typescript
throw new BadRequestException(
  `PURCHASE ORDER RECEIPT BLOCKED - DISPATCH WAREHOUSE NOT ALLOWED\n` +
  `Warehouse "${warehouse.name}" is type ${warehouse.warehouseType}.\n` +
  `DISPATCH warehouses are reserved for SALES/FULFILLMENT only.\n` +
  `STORAGE warehouses are REQUIRED for all purchase order receipts.\n` +
  `Please select a STORAGE warehouse to receive this purchase order.`
);
```

**Impact**: 
- Clearer error messages when users attempt to receive PO into DISPATCH warehouse
- Explicitly tells users what went wrong and how to fix it

### 2. Frontend Changes

#### File: `frontend/app/dashboard/purchases/components/receive-order-modal.tsx`

**Changes**:

1. **Warehouse Filtering** (Line ~137-145):
   - Added `useMemo` hook to filter warehouses by type
   - Only STORAGE warehouses are shown in the dropdown
   - DISPATCH warehouses are completely hidden from selection

```typescript
// Filter warehouses to only show STORAGE type
const warehouses = useMemo(() => {
  const allWarehouses = warehousesData?.data || []
  return allWarehouses.filter(w => w.warehouseType === 'STORAGE')
}, [warehousesData])
```

2. **UI Feedback** (Line ~377-388):
   - Added "(STORAGE only)" label indicator
   - Added explanatory text: "Purchase orders can only be received into STORAGE warehouses. DISPATCH warehouses are reserved for sales fulfillment."
   - Added error message when no STORAGE warehouses are available
   - Helps users understand the restriction upfront

**Impact**:
- Users can only select STORAGE warehouses
- Clear UI messaging about why DISPATCH is not available
- Better UX - prevents errors before they happen
- Graceful handling if no STORAGE warehouses exist

---

## How It Works

### Flow for PO Receipt:

1. **User opens "Receive Order" modal**
   - Frontend loads warehouses
   - Filters to show only STORAGE type
   - DISPATCH warehouses are hidden

2. **User selects a warehouse**
   - Must be STORAGE type (only options shown)
   - If no STORAGE warehouses available, user sees informative error

3. **Backend validates on receive**
   - Even if frontend filtering is bypassed, backend validates warehouse type
   - Throws clear error: "PURCHASE ORDER RECEIPT BLOCKED - DISPATCH WAREHOUSE NOT ALLOWED"
   - Provides guidance: "Please select a STORAGE warehouse to receive this purchase order"

4. **Stock transaction recorded**
   - Only for STORAGE warehouse
   - Maintains clean stock segregation

---

## Testing Checklist

- [ ] Attempt to receive PO through API with DISPATCH warehouse ID → Should be blocked with clear error
- [ ] Receive PO through UI → Only STORAGE warehouses shown in dropdown
- [ ] Verify no DISPATCH warehouse options in the warehouse selector
- [ ] Check error message is clear and actionable
- [ ] Verify PO can be successfully received into STORAGE warehouse
- [ ] Check warehouse stock is correctly updated only in STORAGE warehouse

---

## Related Documentation

- **Warehouse Type Segregation**: See `WarehouseValidationService` for STORAGE/DISPATCH rules
- **Purchase Order Flow**: See `purchase.service.ts` for full PO lifecycle
- **Stock Management**: See `stock-ledger.service.ts` for stock movement recording

---

## Rollback (if needed)

If this feature needs to be reverted:

1. Remove warehouse type filter from `receive-order-modal.tsx`
2. Revert error message changes in `warehouse-validation.service.ts`
3. Revert JSDoc comments in both files

However, the backend validation will still apply until removed from `purchase.service.ts`.

---

**Implemented By**: AI Assistant  
**Business Owner**: System
**Phase**: Business Logic Enhancement - Warehouse Segregation
