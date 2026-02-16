# Material Request Flow - Quick Reference

**Status**: ✅ IMPLEMENTED  
**Business Flow**: STORAGE Warehouse → Material Request → Production Order

---

## The Flow (In Simple Terms)

```
1. Create Material Request
   ├─ Must select STORAGE warehouse (not DISPATCH) ✅
   ├─ Link to Production Order (optional)
   └─ Add materials to request

2. Approve Material Request
   ├─ If linked to Production Order
   └─ Approved materials automatically appear in Production Order ✅

3. Production Order
   ├─ Now has materials from approved Material Request
   └─ Ready for production
```

---

## Key Rules

| Action | Rule | Result |
|--------|------|--------|
| Create MR with STORAGE WH | ✅ Allowed | MR created |
| Create MR with DISPATCH WH | ❌ Blocked | Error message |
| Approve MR with PO | ✅ Auto-link | Materials in PO |
| Approve MR without PO | ✅ Allowed | Just approved |

---

## API Changes

### Create Material Request

**New Required Field**: `warehouseId`
- Must be a STORAGE warehouse UUID
- Cannot be DISPATCH warehouse
- Must be active

**Example Request**:
```json
{
  "requestNumber": "MR-2024-001",
  "title": "Raw materials",
  "description": "For production",
  "requestType": "PRODUCTION",
  "priority": "HIGH",
  "requiredDate": "2024-01-15T09:00:00Z",
  "plantId": "plant-id",
  "warehouseId": "storage-warehouse-id",
  "productionOrderId": "po-id-optional",
  "materials": [
    {"materialId": "mat-id", "requestedQuantity": 100}
  ]
}
```

### Approve Material Request

**Updated Behavior**:
- When approved, if linked to PO:
  - Adds all approved materials to Production Order
  - Creates ProductionOrderMaterial entries
  - Updates existing materials if already in PO

---

## Error Messages

### DISPATCH Warehouse Error
```
MATERIAL REQUEST ONLY FROM STORAGE WAREHOUSE

Warehouse "Dispatch West" is type DISPATCH.
Material requests can ONLY fetch materials from STORAGE warehouses.
DISPATCH warehouses are reserved for sales fulfillment.
Please select a STORAGE warehouse to create this material request.
```

### Missing Warehouse
```
Warehouse [id] not found
```

### Inactive Warehouse
```
Warehouse [name] is not active
```

---

## Database Changes

**No schema changes needed!** The relationships already exist:
- MaterialRequest → ProductionOrder (productionOrderId)
- ProductionOrderMaterial table to store linked materials

---

## Testing Quick Check

### ✅ Pass Test (STORAGE Warehouse)
1. Create MR with STORAGE warehouse ID
2. Should succeed with 201 Created
3. MR shows warehouseId in response

### ❌ Fail Test (DISPATCH Warehouse)
1. Create MR with DISPATCH warehouse ID
2. Should get 400 error
3. Error message explains STORAGE required

### ✅ Auto-Link Test
1. Create MR with productionOrderId
2. Approve the MR
3. Check Production Order
4. Should see new materials in the PO

---

## Business Logic Benefits

✅ **Prevents Errors**: Can't select dispatch for material requests  
✅ **Auto-Linking**: Materials automatically flow to production order  
✅ **Clean Flow**: One-direction: Storage → MR → PO  
✅ **Easy Tracking**: Know which warehouse materials came from  

---

## Frontend Updates Needed

- [ ] Add warehouse selector to MR creation form
- [ ] Filter to show STORAGE warehouses only
- [ ] Add label "(STORAGE only)" to warehouse field
- [ ] Show error if no STORAGE warehouses available
- [ ] Display materials in PO after MR approval

---

## Files Modified

1. **material-request.dto.ts** - Added warehouseId field
2. **material-requests.service.ts** - Added validation and linking logic

**Total Changes**: 2 files, ~100 lines of code

---

## What's Working

✅ Material Request creation with STORAGE warehouse validation  
✅ DISPATCH warehouse blocking with clear error  
✅ Automatic linking of materials to Production Order on approval  
✅ Updating existing PO materials when quantities increase  

---

## Commands to Test

```bash
# Create MR (STORAGE - should succeed)
curl -X POST http://localhost:3001/api/material-requests \
  -H "Authorization: Bearer TOKEN" \
  -d '{"warehouseId": "storage-wh-id", ...}'

# Create MR (DISPATCH - should fail)
curl -X POST http://localhost:3001/api/material-requests \
  -H "Authorization: Bearer TOKEN" \
  -d '{"warehouseId": "dispatch-wh-id", ...}'

# Approve MR (should link to PO if set)
curl -X POST http://localhost:3001/api/material-requests/{id}/approve \
  -H "Authorization: Bearer TOKEN" \
  -d '{"approverId": "user-id"}'
```

---

## Summary

🎯 **Goal**: Material requests fetch from STORAGE only, auto-link to Production Order  
✅ **Status**: IMPLEMENTED  
📝 **Files Changed**: 2  
🧪 **Ready to Test**: YES  

---

*Material Request → Production Order Flow Implementation*  
*Date: January 30, 2026*
