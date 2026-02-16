# Phase 2 Implementation Plan - Master Data & Plant Hierarchy

## 📊 Current Status Assessment

### ✅ Already Implemented
- Products: Basic CRUD, bulk import endpoint exists
- Categories: Basic CRUD
- Companies: Basic structure exists
- Suppliers: Basic CRUD, ledger overview exists
- Customers: Basic structure exists
- Locations: Basic structure exists
- Plants: Basic structure exists
- Production Lines: Basic structure exists
- Machines: Basic structure exists
- UOMs: Basic structure exists

### ❌ Missing/Incomplete

#### Schema Issues
1. **Auditing Fields Missing:**
   - Category: Missing `createdBy`, `updatedBy`
   - Company: Missing `createdBy`, `updatedBy`
   - UOM: Missing `createdBy`, `updatedBy`
   - Supplier: Missing `createdBy`, `updatedBy`
   - Customer: Missing `createdBy`, `updatedBy` (has `deletedAt` ✅)
   - Location: Missing `createdBy`, `updatedBy`
   - Plant: Missing `createdBy`, `updatedBy`
   - ProductionLine: Has `createdById` but missing `updatedBy`
   - Machine: Has `createdById` but missing `updatedBy`

2. **Product SKU Uniqueness:**
   - Currently: `sku String @unique` (global)
   - Required: Unique per `companyId`
   - Need: Composite unique constraint `@@unique([sku, companyId])`

#### API Endpoints Missing
1. **Products:**
   - ✅ POST /bulk-import (exists)
   - ❌ GET /bulk-import-history (missing)
   - ❌ GET /deleted (missing)

2. **Suppliers:**
   - ✅ GET /ledger-overview (exists)
   - ❌ GET /:id/ledger (missing - individual supplier ledger)
   - ❌ GET /ledger (missing - all suppliers ledger)

3. **Customers:**
   - ❌ GET /deleted (missing)
   - ❌ GET /:id/ledger (missing)
   - ❌ GET /ledger (missing)

4. **Production Lines:**
   - Need to verify all endpoints exist

5. **Machines:**
   - Need to verify all endpoints exist
   - Need to verify status enum matches requirements (OPERATIONAL, MAINTENANCE, BROKEN)

#### Service Layer Issues
1. **Auditing:**
   - Services not populating `createdBy`/`updatedBy` from request user
   - Need to add `@CurrentUser()` decorator usage

2. **Validations:**
   - Product SKU uniqueness per company not enforced
   - Plant deletion prevention not implemented
   - Machine multi-line assignment prevention not implemented
   - Machine deletion prevention not implemented

3. **Permissions:**
   - Categories missing PermissionsGuard
   - Some modules missing permission decorators

---

## 🎯 Implementation Order

### Phase 2.1: Schema Updates (Foundation)
1. Add auditing fields to all Phase 2 entities
2. Fix Product SKU uniqueness (composite unique per companyId)
3. Create migration
4. Update Prisma client

### Phase 2.2: Core Modules Enhancement
1. **Products:**
   - Add GET /deleted endpoint
   - Add GET /bulk-import-history endpoint
   - Fix SKU uniqueness validation in service
   - Add auditing support

2. **Categories:**
   - Add PermissionsGuard
   - Add auditing fields support
   - Update service to populate createdBy/updatedBy

3. **Companies:**
   - Implement full CRUD with auditing
   - Add proper validations

4. **UOMs:**
   - Implement full CRUD with auditing
   - Add proper validations

### Phase 2.3: Suppliers & Customers
1. **Suppliers:**
   - Add GET /:id/ledger endpoint
   - Add GET /ledger endpoint (if different from overview)
   - Add auditing support

2. **Customers:**
   - Add GET /deleted endpoint
   - Add GET /:id/ledger endpoint
   - Add GET /ledger endpoint
   - Ensure soft delete works properly
   - Add auditing support

### Phase 2.4: Locations
1. Ensure full CRUD with auditing
2. Add proper validations

### Phase 2.5: Plant Hierarchy
1. **Plants:**
   - Add deletion prevention (if has production lines/machines/work orders)
   - Add auditing support
   - Ensure location relationship validation

2. **Production Lines:**
   - Verify all CRUD endpoints
   - Add plant relationship validation
   - Add auditing support

3. **Machines:**
   - Verify status enum (OPERATIONAL, MAINTENANCE, BROKEN)
   - Add multi-line assignment prevention
   - Add deletion prevention (if linked to active work order/maintenance)
   - Add auditing support

### Phase 2.6: Database Indexes
1. Add indexes on:
   - Product: SKU, name, status, companyId
   - Category: name, isActive
   - Company: name, isActive
   - Supplier: name, isActive
   - Customer: name, customerNumber, isActive
   - Location: name
   - Plant: name, code, locationId, status
   - ProductionLine: name, code, plantId, status
   - Machine: name, code, plantId, productionLineId, status

### Phase 2.7: Swagger Documentation
1. Ensure all endpoints have:
   - @ApiOperation
   - @ApiResponse for all status codes
   - DTOs properly documented
   - Enums visible

### Phase 2.8: Testing
1. Unit tests for service logic
2. Validation tests for DTOs
3. Negative test cases

---

## 📝 Implementation Notes

### Auditing Pattern
```typescript
// In service methods:
const userId = req.user?.id; // or from @CurrentUser() decorator

await prisma.entity.create({
  data: {
    ...dto,
    createdBy: userId,
    updatedBy: userId,
  }
});

await prisma.entity.update({
  where: { id },
  data: {
    ...dto,
    updatedBy: userId,
  }
});
```

### SKU Uniqueness Check
```typescript
// In products service:
const existing = await prisma.product.findFirst({
  where: {
    sku: dto.sku,
    companyId: dto.companyId,
    deletedAt: null,
  }
});

if (existing) {
  throw new ConflictException('Product with this SKU already exists for this company');
}
```

### Plant Deletion Prevention
```typescript
// Check before deletion:
const plant = await prisma.plant.findUnique({
  where: { id },
  include: {
    productionLines: true,
    machines: true,
    productionOrders: { where: { status: { not: 'COMPLETED' } } }
  }
});

if (plant.productionLines.length > 0) {
  throw new BadRequestException('Cannot delete plant with production lines');
}
// Similar checks for machines and work orders
```

---

## ✅ Definition of Done Checklist

- [ ] All auditing fields added to schema
- [ ] Product SKU uniqueness per company enforced
- [ ] All missing API endpoints implemented
- [ ] All validations enforced in service layer
- [ ] All relations protected (deletion prevention)
- [ ] All services populate createdBy/updatedBy
- [ ] Database indexes added
- [ ] Swagger documentation complete
- [ ] No hard-coded values
- [ ] No console logs
- [ ] No commented code
- [ ] Code passes lint
- [ ] Tests written and passing

