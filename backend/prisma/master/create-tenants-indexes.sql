-- Create Indexes for Tenants Table
-- This script creates all necessary indexes for optimal query performance
-- Run this after the tenants table has been created

-- Unique Indexes (for uniqueness constraints and fast lookups)
-- These also serve as regular indexes for query performance

CREATE UNIQUE INDEX IF NOT EXISTS "tenants_email_key" ON "tenants"("email");
CREATE UNIQUE INDEX IF NOT EXISTS "tenants_subdomain_key" ON "tenants"("subdomain") WHERE "subdomain" IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS "tenants_short_tenant_id_key" ON "tenants"("short_tenant_id") WHERE "short_tenant_id" IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS "tenants_database_name_key" ON "tenants"("database_name");

-- Regular Indexes (for query performance)
-- These indexes match the @@index directives in schema.prisma
-- Note: We don't create duplicate indexes for columns that already have unique indexes

CREATE INDEX IF NOT EXISTS "tenants_is_active_idx" ON "tenants"("is_active");
CREATE INDEX IF NOT EXISTS "tenants_subscription_type_idx" ON "tenants"("subscription_type");
CREATE INDEX IF NOT EXISTS "tenants_is_suspended_idx" ON "tenants"("is_suspended");

-- Additional Useful Indexes (for common query patterns)

-- Index for sorting/filtering by creation date
CREATE INDEX IF NOT EXISTS "tenants_created_at_idx" ON "tenants"("created_at");

-- Index for finding tenants with expiring subscriptions
CREATE INDEX IF NOT EXISTS "tenants_subscription_end_date_idx" ON "tenants"("subscription_end_date") WHERE "subscription_end_date" IS NOT NULL;

-- Index for subscription start date queries
CREATE INDEX IF NOT EXISTS "tenants_subscription_start_date_idx" ON "tenants"("subscription_start_date");

-- Composite index for common filtering: active and not suspended tenants
CREATE INDEX IF NOT EXISTS "tenants_is_active_is_suspended_idx" ON "tenants"("is_active", "is_suspended");

-- Index for soft delete queries (finding non-deleted tenants)
CREATE INDEX IF NOT EXISTS "tenants_deleted_at_idx" ON "tenants"("deleted_at") WHERE "deleted_at" IS NULL;

-- Composite index for subscription management queries
CREATE INDEX IF NOT EXISTS "tenants_subscription_type_end_date_idx" ON "tenants"("subscription_type", "subscription_end_date");

-- Verify indexes were created
SELECT 
    indexname, 
    indexdef 
FROM pg_indexes 
WHERE tablename = 'tenants' 
ORDER BY indexname;

