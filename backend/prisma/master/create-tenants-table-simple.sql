-- Simple SQL to create just the tenants table (fixes login error)
-- Run this first, then run the full create-tenants-table.sql if needed

CREATE TABLE IF NOT EXISTS "tenants" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "address" TEXT,
    "subdomain" TEXT,
    "short_tenant_id" TEXT,
    "database_name" TEXT NOT NULL,
    "database_url" TEXT NOT NULL,
    "branding_name" TEXT,
    "branding_logo_url" TEXT,
    "branding_logo_id" TEXT,
    "branding_updated_at" TIMESTAMP(3),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_suspended" BOOLEAN NOT NULL DEFAULT false,
    "suspension_reason" TEXT,
    "subscription_type" TEXT,
    "subscription_start_date" TIMESTAMP(3) NOT NULL,
    "subscription_end_date" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),
    CONSTRAINT "tenants_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "tenants_email_key" ON "tenants"("email");
CREATE UNIQUE INDEX IF NOT EXISTS "tenants_subdomain_key" ON "tenants"("subdomain");
CREATE UNIQUE INDEX IF NOT EXISTS "tenants_short_tenant_id_key" ON "tenants"("short_tenant_id");
CREATE UNIQUE INDEX IF NOT EXISTS "tenants_database_name_key" ON "tenants"("database_name");
CREATE INDEX IF NOT EXISTS "tenants_email_idx" ON "tenants"("email");
CREATE INDEX IF NOT EXISTS "tenants_database_name_idx" ON "tenants"("database_name");
CREATE INDEX IF NOT EXISTS "tenants_is_active_idx" ON "tenants"("is_active");
CREATE INDEX IF NOT EXISTS "tenants_subscription_type_idx" ON "tenants"("subscription_type");
CREATE INDEX IF NOT EXISTS "tenants_is_suspended_idx" ON "tenants"("is_suspended");
CREATE INDEX IF NOT EXISTS "tenants_subdomain_idx" ON "tenants"("subdomain");
CREATE INDEX IF NOT EXISTS "tenants_short_tenant_id_idx" ON "tenants"("short_tenant_id");

