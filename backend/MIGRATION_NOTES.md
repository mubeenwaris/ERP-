# Migration Notes for Phase 5 & 6

## Issue
The Prisma migration is failing due to shadow database state mismatch. The error indicates that previous migrations haven't been applied to the shadow database.

## Solution Options

### Option 1: Reset Shadow Database (Development Only)
```bash
# WARNING: This will reset your development database
cd backend
npx prisma migrate reset
npx prisma migrate dev --name add_phase_5_6_models
```

### Option 2: Manual Migration SQL
Create a migration file manually:
```bash
cd backend
mkdir -p prisma/migrations/$(date +%Y%m%d%H%M%S)_add_phase_5_6_models
```

Then create the SQL file with the schema changes.

### Option 3: Use `prisma db push` (Development Only)
```bash
cd backend
npx prisma db push
```

This will push the schema changes directly without creating a migration file. **Not recommended for production.**

### Option 4: Fix Shadow Database
```bash
# Set shadow database URL explicitly
export SHADOW_DATABASE_URL="postgresql://user:password@localhost:5434/inventory_shadow"
npx prisma migrate dev --name add_phase_5_6_models
```

## New Models Added

1. **WorkOrder** - Work order management
2. **BOM** - Bill of Materials with versioning
3. **BOMItem** - BOM components
4. **QualityControl** - Quality inspection records
5. **WasteManagement** - Waste tracking
6. **Settings** - Tenant-specific settings
7. **ReportSnapshot** - Cached report data

## Indexes Added

- `tenantId` on all new models
- `date fields` (createdAt, updatedAt) on all models
- `productId` on BOM, BOMItem, QualityControl, WasteManagement
- `plantId` on WorkOrder, QualityControl, WasteManagement
- Composite indexes for common query patterns

## Enums Added

- `WorkOrderStatus`: DRAFT, SCHEDULED, IN_PROGRESS, COMPLETED, CANCELLED
- `BOMStatus`: DRAFT, ACTIVE, ARCHIVED
- `QualityControlStatus`: PENDING, PASSED, FAILED, CONDITIONAL
- `WasteStatus`: RECORDED, PROCESSED, DISPOSED
- `ReportType`: Various report types
- `ProductionState`: DRAFT, PLANNED, IN_PROGRESS, COMPLETED, CANCELLED

## Next Steps

1. Resolve shadow database issue using one of the options above
2. Run migration in development environment
3. Test all new endpoints
4. Deploy to staging
5. Run migration in production (with backup)

