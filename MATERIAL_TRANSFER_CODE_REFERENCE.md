# Material Transfer - Code Reference & Implementation Guide

**Purpose:** Quick reference for developers implementing or maintaining the material transfer module

---

## 📂 File Structure

```
backend/
├── src/material-transfers/
│   ├── dto/
│   │   └── material-transfer.dto.ts          (Data validation & types)
│   ├── material-transfers.controller.ts      (API endpoints)
│   ├── material-transfers.service.ts         (Business logic) ✅ WORKING
│   ├── material-transfers.repository.ts      (Database queries) ✅ WORKING
│   └── material-transfers.module.ts          (Module definition)
│
└── src/common/services/
    └── stock-ledger.service.ts               (Stock movements) ✅ WORKING

frontend/
└── app/dashboard/factory/material-transfers/
    ├── create/
    │   └── page.tsx                          (CREATE page) ✅ FIXED
    ├── [id]/
    │   └── page.tsx                          (DETAIL page)
    ├── page.tsx                              (LIST page)
    └── hooks/
        └── useMaterialTransfers.ts           (API hooks)
```

---

## 🔑 Key Code Sections

### 1. Frontend Helper Functions (NEW)

**Location:** `frontend/app/dashboard/factory/material-transfers/create/page.tsx`

**Function 1: Get Location Types**
```typescript
function getLocationTypes(transferType: string) {
  const typeMap: Record<string, { source: string; destination: string }> = {
    'WAREHOUSE_TO_WAREHOUSE': { source: 'WAREHOUSE', destination: 'WAREHOUSE' },
    'WAREHOUSE_TO_PLANT': { source: 'WAREHOUSE', destination: 'PLANT' },
    'PLANT_TO_WAREHOUSE': { source: 'PLANT', destination: 'WAREHOUSE' },
    'PLANT_TO_PLANT': { source: 'PLANT', destination: 'PLANT' },
    'DEPARTMENT_TO_DEPARTMENT': { source: 'DEPARTMENT', destination: 'DEPARTMENT' },
  }
  return typeMap[transferType] || { source: 'WAREHOUSE', destination: 'WAREHOUSE' }
}
```

**Function 2: Get Location Type Label**
```typescript
function getLocationTypeLabel(locationType: string): string {
  const labels: Record<string, string> = {
    'WAREHOUSE': 'Warehouse',
    'PLANT': 'Plant',
    'DEPARTMENT': 'Department',
  }
  return labels[locationType] || locationType
}
```

### 2. React Component Setup

**In the component:**
```typescript
export default function CreateMaterialTransferPage() {
  const router = useRouter()
  
  // ... setup code ...
  
  // Watch transfer type for changes
  const transferType = watch('transferType')
  
  // Get location types based on transfer type
  const { source: sourceLocationType, destination: destinationLocationType } = 
    getLocationTypes(transferType)
  
  // ... rest of component ...
}
```

### 3. Dynamic Form Labels

**Before (Hardcoded):**
```jsx
<Label htmlFor="fromWarehouseId" className="text-gray-700">From Warehouse *</Label>
<Label htmlFor="toWarehouseId" className="text-gray-700">To Warehouse *</Label>
```

**After (Dynamic):**
```jsx
<Label htmlFor="fromWarehouseId" className="text-gray-700">
  From {getLocationTypeLabel(sourceLocationType)} *
</Label>
<Label htmlFor="toWarehouseId" className="text-gray-700">
  To {getLocationTypeLabel(destinationLocationType)} *
</Label>
```

### 4. Form Submission with Correct Location Types

**Before (Hardcoded):**
```typescript
const transferData: CreateMaterialTransferDto = {
  title: data.title,
  description: data.description,
  transferType: data.transferType,
  priority: data.priority,
  scheduledDate: new Date(data.scheduledDate).toISOString(),
  sourceLocationType: 'WAREHOUSE',         // ❌ HARDCODED
  sourceLocationId: data.fromWarehouseId,
  destinationLocationType: 'WAREHOUSE',    // ❌ HARDCODED
  destinationLocationId: data.toWarehouseId,
  // ... other fields ...
}
```

**After (Dynamic):**
```typescript
const transferData: CreateMaterialTransferDto = {
  title: data.title,
  description: data.description,
  transferType: data.transferType,
  priority: data.priority,
  scheduledDate: new Date(data.scheduledDate).toISOString(),
  sourceLocationType: sourceLocationType,          // ✅ DYNAMIC
  sourceLocationId: data.fromWarehouseId,
  destinationLocationType: destinationLocationType, // ✅ DYNAMIC
  destinationLocationId: data.toWarehouseId,
  // ... other fields ...
}
```

---

## 🔀 API Flow

### Create Transfer Endpoint

**Method:** POST  
**URL:** `/api/material-transfers`  
**Roles:** ADMIN, STAFF

**Request Body:**
```json
{
  "title": "Transfer raw materials",
  "description": "Transfer from Main Storage to Plant A",
  "transferType": "WAREHOUSE_TO_PLANT",
  "priority": "MEDIUM",
  "sourceLocationType": "WAREHOUSE",
  "sourceLocationId": "wh-001",
  "destinationLocationType": "PLANT",
  "destinationLocationId": "plant-001",
  "scheduledDate": "2026-01-30T10:00:00Z",
  "items": [
    {
      "materialId": "raw-mat-001",
      "quantity": 100
    }
  ]
}
```

**Response Success:**
```json
{
  "success": true,
  "message": "Material transfer created successfully",
  "data": {
    "id": "mt-uuid",
    "transferNumber": "MT-202601-0001",
    "status": "PENDING",
    "sourceLocationType": "WAREHOUSE",
    "destinationLocationType": "PLANT",
    "items": [...],
    "createdAt": "2026-01-30T10:00:00Z"
  }
}
```

---

## 🔄 Backend Service Methods

### 1. Create Transfer
```typescript
async create(
  tenantClient: PrismaClient, 
  createDto: CreateMaterialTransferDto, 
  tenantId: string, 
  userId: string
)
```

**What it does:**
- Validates source location (warehouse/plant/department)
- Validates destination location (warehouse/plant/department)
- Validates materials exist
- Creates material transfer record
- Logs audit entry

### 2. Start Transfer
```typescript
async startTransfer(
  tenantClient: PrismaClient, 
  id: string, 
  transporterId: string, 
  transportDetails: string, 
  tenantId: string
)
```

**What it does:**
- Checks transfer is in APPROVED status
- Deducts stock from source using FIFO
- Records TRANSFER_OUT transaction
- Updates warehouse_stock_balances
- Status: APPROVED → IN_TRANSIT
- **KEY:** Correctly handles source location type

### 3. Receive Transfer
```typescript
async receiveTransfer(
  tenantClient: PrismaClient, 
  id: string, 
  receiverId: string, 
  receivingComments: string, 
  items: any[], 
  tenantId: string
)
```

**What it does:**
- Checks transfer is in IN_TRANSIT status
- Adds stock to destination
- Records TRANSFER_IN transaction
- Updates destination warehouse_stock_balances
- Preserves batch information
- Status: IN_TRANSIT → RECEIVED
- **KEY:** Correctly handles destination location type

---

## 💾 Database Schema

### material_transfer table
```sql
CREATE TABLE material_transfer (
  id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL,
  transfer_number VARCHAR(50) UNIQUE,
  transfer_type VARCHAR(50),           -- WAREHOUSE_TO_WAREHOUSE, etc.
  source_location_type VARCHAR(50),    -- WAREHOUSE, PLANT, DEPARTMENT
  source_location_id UUID,             -- Warehouse/Plant/Department ID
  destination_location_type VARCHAR(50), -- WAREHOUSE, PLANT, DEPARTMENT
  destination_location_id UUID,        -- Warehouse/Plant/Department ID
  status VARCHAR(50),                  -- PENDING, APPROVED, IN_TRANSIT, RECEIVED
  priority VARCHAR(20),
  requested_by_id UUID,
  transport_details TEXT,
  created_at TIMESTAMP,
  updated_at TIMESTAMP
);
```

### warehouse_stock_balances table
```sql
CREATE TABLE warehouse_stock_balances (
  id UUID PRIMARY KEY,
  tenant_id UUID,
  warehouse_id UUID,                   -- Can be warehouse OR plant ID
  product_id UUID,
  quantity DECIMAL,
  available_quantity DECIMAL,
  reserved_quantity DECIMAL,
  created_at TIMESTAMP,
  updated_at TIMESTAMP
);
```

### stock_ledger table
```sql
CREATE TABLE stock_ledger (
  id UUID PRIMARY KEY,
  tenant_id UUID,
  product_id UUID,
  warehouse_id UUID,                   -- Can be warehouse OR plant ID
  quantity DECIMAL,                    -- +/- amount
  transaction_type VARCHAR(50),        -- TRANSFER_OUT, TRANSFER_IN, etc.
  reference_type VARCHAR(50),          -- MATERIAL_TRANSFER
  reference_id UUID,                   -- Transfer ID
  created_by UUID,
  created_at TIMESTAMP
);
```

---

## 🧪 Testing Code Examples

### Test: Warehouse to Plant Transfer

```typescript
// Setup
const createDto: CreateMaterialTransferDto = {
  title: 'Test Transfer',
  description: 'Transfer from warehouse to plant',
  transferType: 'WAREHOUSE_TO_PLANT',
  priority: 'MEDIUM',
  sourceLocationType: 'WAREHOUSE',     // ✅ Correct
  sourceLocationId: 'wh-001',
  destinationLocationType: 'PLANT',     // ✅ Correct
  destinationLocationId: 'plant-001',
  scheduledDate: new Date().toISOString(),
  items: [
    { materialId: 'prod-001', quantity: 100 }
  ],
}

// Create transfer
const transfer = await service.create(
  tenantClient, 
  createDto, 
  'tenant-123', 
  'user-456'
)

// Assert
expect(transfer.sourceLocationType).toBe('WAREHOUSE')
expect(transfer.destinationLocationType).toBe('PLANT')
expect(transfer.status).toBe('PENDING')
```

### Test: Stock Movement on Start Transfer

```typescript
// Approve first
await service.approveTransfer(
  tenantClient,
  transfer.id,
  'approver-789',
  'Approved',
  'tenant-123'
)

// Start transfer
const updated = await service.startTransfer(
  tenantClient,
  transfer.id,
  'transporter-001',
  'Transport details',
  'tenant-123'
)

// Assert status changed
expect(updated.status).toBe('IN_TRANSIT')

// Verify stock movement
const ledgerEntry = await tenantClient.stockLedger.findFirst({
  where: {
    referenceType: 'MATERIAL_TRANSFER',
    referenceId: transfer.id,
    transactionType: 'TRANSFER_OUT',
  }
})

expect(ledgerEntry).toBeDefined()
expect(ledgerEntry.quantity).toBe(-100)
expect(ledgerEntry.warehouseId).toBe('wh-001')
```

---

## 🐛 Common Issues & Solutions

### Issue 1: Labels Not Updating
**Problem:** Selecting "Warehouse to Plant" but labels stay "Warehouse"  
**Cause:** Helper functions not defined or imported  
**Solution:**
```typescript
// Ensure helper functions are in scope BEFORE component function
function getLocationTypes(transferType: string) { ... }
function getLocationTypeLabel(locationType: string) { ... }

// In component, ensure watch is called
const transferType = watch('transferType')
const { source: sourceLocationType, destination: destinationLocationType } = 
  getLocationTypes(transferType)
```

### Issue 2: Backend Rejects Transfer
**Problem:** "Destination location must be WAREHOUSE, but got PLANT"  
**Cause:** Frontend sending wrong location type  
**Solution:**
```typescript
// Check form submission code
sourceLocationType: sourceLocationType,          // Must be dynamic
destinationLocationType: destinationLocationType, // Must be dynamic
// NOT hardcoded to 'WAREHOUSE'
```

### Issue 3: Stock Not Updating
**Problem:** Stock deducted from source but not added to destination  
**Cause:** Location types mismatch (trying to update wrong table)  
**Solution:**
```typescript
// Verify in database:
// 1. Check stock_ledger has both TRANSFER_OUT and TRANSFER_IN
// 2. Check TRANSFER_OUT has source warehouse_id
// 3. Check TRANSFER_IN has destination warehouse_id
// 4. Check warehouse_stock_balances updated correctly
```

---

## 📝 Code Checklist for New Features

If adding new location types:

- [ ] Add entry to `getLocationTypes()` typeMap
- [ ] Add entry to `getLocationTypeLabel()` labels
- [ ] Update backend DTO to validate new type
- [ ] Update backend service to handle new type
- [ ] Update database schema if needed
- [ ] Add tests for new location type
- [ ] Update documentation
- [ ] Test full workflow: Create → Approve → Start → Receive

---

## 🔗 Related Services

### StockLedgerService
**Purpose:** Records all stock movements  
**Key Methods:**
- `checkStockAvailability()` - Verify stock exists
- `recordMovement()` - Create ledger entry
- `getBalance()` - Get current balance

### AuditService
**Purpose:** Logs all changes for compliance  
**Key Methods:**
- `log()` - Create audit entry

### TenantService
**Purpose:** Multi-tenancy support  
**Key Methods:**
- `getTenantClient()` - Get tenant-specific database connection

---

## 📚 Additional Resources

- Backend Material Transfer Flow: [MATERIAL_TRANSFER_FLOW_EXPLANATION.md](../backend/MATERIAL_TRANSFER_FLOW_EXPLANATION.md)
- UI Testing Guide: [MATERIAL_TRANSFER_TESTING_GUIDE.md](MATERIAL_TRANSFER_TESTING_GUIDE.md)
- Before/After Comparison: [MATERIAL_TRANSFER_BEFORE_AFTER.md](MATERIAL_TRANSFER_BEFORE_AFTER.md)

---

**Last Updated:** January 30, 2026  
**Status:** ✅ Verified Working
