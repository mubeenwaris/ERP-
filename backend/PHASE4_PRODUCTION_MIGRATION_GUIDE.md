# Phase 4 Production Migration Guide

## Overview

This guide provides step-by-step instructions for deploying Phase 4 (Stock Ledger, Batch Status Enum, and Batch Enhancements) to production.

## Pre-Migration Checklist

- [ ] **Backup Database**: Create a full database backup before migration
- [ ] **Review Migration Script**: Review `backend/prisma/migrations/20260119211447_phase4_stock_ledger_batch_enhancements/migration.sql`
- [ ] **Test Environment**: Run migration in test/staging environment first
- [ ] **Downtime Window**: Schedule maintenance window if needed (migration should be quick)
- [ ] **Rollback Plan**: Document rollback procedure (see Rollback section)

## Migration Steps

### Step 1: Backup Database

**PostgreSQL Backup:**
```bash
# Using pg_dump
pg_dump -h localhost -p 5434 -U your_user -d inventory > backup_before_phase4_$(date +%Y%m%d_%H%M%S).sql

# Or using Docker
docker exec -t your_postgres_container pg_dump -U your_user inventory > backup_before_phase4.sql
```

**Verify Backup:**
```bash
# Check backup file size
ls -lh backup_before_phase4_*.sql

# Verify backup integrity (optional)
pg_restore --list backup_before_phase4_*.sql | head -20
```

### Step 2: Review Current State

**Check existing batches:**
```sql
-- Count batches with current TEXT status
SELECT status, COUNT(*) 
FROM batches 
GROUP BY status;

-- Check for any invalid status values
SELECT DISTINCT status 
FROM batches 
WHERE status NOT IN ('ACTIVE', 'EXPIRED', 'BLOCKED', 'CONSUMED', 'QUARANTINE');
```

**Check existing stock_ledgers table (should not exist):**
```sql
SELECT COUNT(*) FROM information_schema.tables 
WHERE table_name = 'stock_ledgers';
-- Should return 0
```

### Step 3: Run Migration

**Option A: Using Prisma Migrate (Recommended)**
```bash
cd backend

# Generate Prisma Client (if not already done)
npx prisma generate

# Run migration
npx prisma migrate deploy

# Or for development
npx prisma migrate dev --name phase4_stock_ledger_batch_enhancements
```

**Option B: Manual SQL Execution**
```bash
# Connect to database
psql -h localhost -p 5434 -U your_user -d inventory

# Or using Docker
docker exec -i your_postgres_container psql -U your_user inventory

# Execute migration
\i backend/prisma/migrations/20260119211447_phase4_stock_ledger_batch_enhancements/migration.sql
```

### Step 4: Verify Migration

**Check BatchStatus enum:**
```sql
SELECT enumlabel 
FROM pg_enum 
WHERE enumtypid = (SELECT oid FROM pg_type WHERE typname = 'BatchStatus')
ORDER BY enumsortorder;
-- Should show: ACTIVE, EXPIRED, BLOCKED, CONSUMED, QUARANTINE
```

**Check Batch table:**
```sql
-- Verify status column is now enum type
SELECT column_name, data_type, udt_name
FROM information_schema.columns
WHERE table_name = 'batches' AND column_name = 'status';
-- Should show: status | USER-DEFINED | BatchStatus

-- Verify deletedAt column exists
SELECT column_name 
FROM information_schema.columns
WHERE table_name = 'batches' AND column_name = 'deleted_at';
-- Should return: deleted_at

-- Check indexes
SELECT indexname 
FROM pg_indexes 
WHERE tablename = 'batches' 
AND indexname LIKE '%expiry%' OR indexname LIKE '%received%' OR indexname LIKE '%deleted%';
-- Should show: batches_expiry_date_idx, batches_received_date_idx, batches_deleted_at_idx
```

**Check StockLedger table:**
```sql
-- Verify table exists
SELECT COUNT(*) FROM information_schema.tables 
WHERE table_name = 'stock_ledgers';
-- Should return: 1

-- Check table structure
\d stock_ledgers

-- Verify indexes
SELECT indexname 
FROM pg_indexes 
WHERE tablename = 'stock_ledgers';
-- Should show 9 indexes

-- Verify foreign keys
SELECT
    tc.constraint_name,
    tc.table_name,
    kcu.column_name,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
    ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage AS ccu
    ON ccu.constraint_name = tc.constraint_name
WHERE tc.table_name = 'stock_ledgers' AND tc.constraint_type = 'FOREIGN KEY';
-- Should show 5 foreign keys
```

**Check data integrity:**
```sql
-- Verify all batches have valid status
SELECT COUNT(*) 
FROM batches 
WHERE status IS NULL;
-- Should return: 0

-- Check for any orphaned batches (if any)
SELECT COUNT(*) 
FROM batches b
LEFT JOIN products p ON b.product_id = p.id
WHERE p.id IS NULL;
-- Should return: 0 (or handle any found)
```

### Step 5: Generate Prisma Client

```bash
cd backend
npx prisma generate
```

**Verify generation:**
```bash
# Check that BatchStatus enum is available
grep -r "BatchStatus" node_modules/.prisma/client/index.d.ts | head -5
```

### Step 6: Test Application

**Run Tests:**
```bash
cd backend

# Unit tests
npm test -- stock-ledger.service.spec.ts

# E2E tests
npm run test:e2e -- stock-ledger.e2e-spec.ts
```

**Manual Testing:**
1. Create a stock ledger entry via API
2. Verify FIFO batch consumption
3. Test batch expiry handling
4. Verify stock balance calculations

## Post-Migration Tasks

### 1. Update Application Code

Ensure all services are using the new StockLedgerService:
- [ ] Material Transfers service
- [ ] Material Requests service
- [ ] Factory Receiving service
- [ ] Stocktake service
- [ ] Purchase service (if applicable)
- [ ] Sales service (if applicable)

### 2. Monitor Application Logs

Watch for any errors related to:
- Batch status enum
- StockLedger operations
- FIFO consumption
- Batch expiry

### 3. Verify Cron Job

Ensure batch expiry cron job is running:
```bash
# Check logs for batch expiry service
# Should see daily runs at 2 AM
```

## Rollback Procedure

### If Migration Fails

**Step 1: Stop Application**
```bash
# Stop the application to prevent further issues
pm2 stop all
# or
systemctl stop your-app
```

**Step 2: Restore Database**
```bash
# Restore from backup
psql -h localhost -p 5434 -U your_user -d inventory < backup_before_phase4_*.sql

# Or using Docker
docker exec -i your_postgres_container psql -U your_user inventory < backup_before_phase4_*.sql
```

**Step 3: Revert Prisma Client**
```bash
cd backend
git checkout HEAD -- node_modules/.prisma/client
# Or regenerate from previous schema
npx prisma generate
```

**Step 4: Restart Application**
```bash
pm2 start all
# or
systemctl start your-app
```

### Manual Rollback SQL (if needed)

```sql
-- Drop StockLedger table
DROP TABLE IF EXISTS stock_ledgers CASCADE;

-- Revert Batch status to TEXT
ALTER TABLE batches DROP COLUMN IF EXISTS status CASCADE;
ALTER TABLE batches ADD COLUMN status TEXT NOT NULL DEFAULT 'ACTIVE';

-- Drop BatchStatus enum
DROP TYPE IF EXISTS BatchStatus CASCADE;

-- Remove deletedAt column
ALTER TABLE batches DROP COLUMN IF EXISTS deleted_at;

-- Remove indexes
DROP INDEX IF EXISTS batches_expiry_date_idx;
DROP INDEX IF EXISTS batches_received_date_idx;
DROP INDEX IF EXISTS batches_deleted_at_idx;
```

## Performance Considerations

### Indexes Created

The migration creates several indexes that may impact write performance:
- `batches_expiry_date_idx` - For expiry queries
- `batches_received_date_idx` - For FIFO sorting
- `batches_deleted_at_idx` - For soft delete queries
- 9 indexes on `stock_ledgers` table

**Monitor:**
- Query performance after migration
- Write performance (should be minimal impact)
- Index usage statistics

### Maintenance

**Vacuum and Analyze:**
```sql
VACUUM ANALYZE batches;
VACUUM ANALYZE stock_ledgers;
```

**Check Index Bloat:**
```sql
SELECT
    schemaname,
    tablename,
    indexname,
    pg_size_pretty(pg_relation_size(indexrelid)) AS index_size
FROM pg_stat_user_indexes
WHERE tablename IN ('batches', 'stock_ledgers')
ORDER BY pg_relation_size(indexrelid) DESC;
```

## Troubleshooting

### Issue: Migration fails with "enum already exists"

**Solution:**
```sql
-- Check if enum exists
SELECT typname FROM pg_type WHERE typname = 'BatchStatus';

-- If exists, migration will skip creation (safe)
-- Continue with migration
```

### Issue: Batch status conversion fails

**Solution:**
```sql
-- Check for invalid status values
SELECT DISTINCT status FROM batches 
WHERE status NOT IN ('ACTIVE', 'EXPIRED', 'BLOCKED', 'CONSUMED', 'QUARANTINE');

-- Update invalid values manually
UPDATE batches SET status = 'ACTIVE' WHERE status = 'INVALID_STATUS';
```

### Issue: Foreign key constraint fails

**Solution:**
```sql
-- Check for orphaned records
SELECT * FROM stock_ledgers sl
LEFT JOIN products p ON sl.product_id = p.id
WHERE p.id IS NULL;

-- Fix orphaned records before migration
DELETE FROM stock_ledgers WHERE product_id NOT IN (SELECT id FROM products);
```

## Support

If you encounter issues during migration:

1. **Check Logs**: Review application and database logs
2. **Verify Schema**: Compare current schema with expected schema
3. **Test Environment**: Reproduce issue in test environment
4. **Documentation**: Refer to `PHASE4_IMPLEMENTATION_STATUS.md` and `PHASE4_COMPLETION_SUMMARY.md`

## Migration Timeline Estimate

- **Database Backup**: 5-10 minutes (depends on database size)
- **Migration Execution**: 1-5 minutes (depends on data volume)
- **Verification**: 5-10 minutes
- **Testing**: 15-30 minutes
- **Total Estimated Time**: 30-60 minutes

## Success Criteria

Migration is successful when:
- ✅ All tables and indexes created
- ✅ BatchStatus enum exists and is used
- ✅ All batches have valid status values
- ✅ StockLedger table is accessible
- ✅ Application starts without errors
- ✅ All tests pass
- ✅ No data loss occurred

---

**Migration Date**: _______________
**Performed By**: _______________
**Verified By**: _______________
**Status**: ☐ Success  ☐ Failed  ☐ Rolled Back

