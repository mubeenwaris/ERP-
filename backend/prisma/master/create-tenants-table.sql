-- Quick SQL script to create tenants table
-- Run this directly on your Railway Postgres database if migrations haven't run

-- Create tenants table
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

-- Create unique constraints
CREATE UNIQUE INDEX IF NOT EXISTS "tenants_email_key" ON "tenants"("email");
CREATE UNIQUE INDEX IF NOT EXISTS "tenants_subdomain_key" ON "tenants"("subdomain");
CREATE UNIQUE INDEX IF NOT EXISTS "tenants_short_tenant_id_key" ON "tenants"("short_tenant_id");
CREATE UNIQUE INDEX IF NOT EXISTS "tenants_database_name_key" ON "tenants"("database_name");

-- Create indexes
CREATE INDEX IF NOT EXISTS "tenants_email_idx" ON "tenants"("email");
CREATE INDEX IF NOT EXISTS "tenants_database_name_idx" ON "tenants"("database_name");
CREATE INDEX IF NOT EXISTS "tenants_is_active_idx" ON "tenants"("is_active");
CREATE INDEX IF NOT EXISTS "tenants_subscription_type_idx" ON "tenants"("subscription_type");
CREATE INDEX IF NOT EXISTS "tenants_is_suspended_idx" ON "tenants"("is_suspended");
CREATE INDEX IF NOT EXISTS "tenants_subdomain_idx" ON "tenants"("subdomain");
CREATE INDEX IF NOT EXISTS "tenants_short_tenant_id_idx" ON "tenants"("short_tenant_id");

-- Create other required tables (subscriptions, payments, etc.)
CREATE TABLE IF NOT EXISTS "subscriptions" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "start_date" TIMESTAMP(3) NOT NULL,
    "end_date" TIMESTAMP(3),
    "amount" DECIMAL(65,30) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "subscriptions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "payments" (
    "id" TEXT NOT NULL,
    "subscription_id" TEXT NOT NULL,
    "amount" DECIMAL(65,30) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "payment_date" TIMESTAMP(3) NOT NULL,
    "payment_method" TEXT NOT NULL,
    "reference_number" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payments_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "super_admin_users" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'SUPER_ADMIN',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "last_login_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "super_admin_users_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "tenant_migrations" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "migration_name" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "started_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "error_message" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tenant_migrations_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "tenant_user_passwords" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "user_email" TEXT NOT NULL,
    "encrypted_password" TEXT NOT NULL,
    "last_updated_by" TEXT NOT NULL,
    "last_updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tenant_user_passwords_pkey" PRIMARY KEY ("id")
);

-- Add foreign keys
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'subscriptions_tenant_id_fkey'
    ) THEN
        ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_tenant_id_fkey" 
        FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'payments_subscription_id_fkey'
    ) THEN
        ALTER TABLE "payments" ADD CONSTRAINT "payments_subscription_id_fkey" 
        FOREIGN KEY ("subscription_id") REFERENCES "subscriptions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'tenant_migrations_tenant_id_fkey'
    ) THEN
        ALTER TABLE "tenant_migrations" ADD CONSTRAINT "tenant_migrations_tenant_id_fkey" 
        FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'tenant_user_passwords_tenant_id_fkey'
    ) THEN
        ALTER TABLE "tenant_user_passwords" ADD CONSTRAINT "tenant_user_passwords_tenant_id_fkey" 
        FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

-- Add unique constraints
CREATE UNIQUE INDEX IF NOT EXISTS "subscriptions_tenant_id_key" ON "subscriptions"("tenant_id");
CREATE UNIQUE INDEX IF NOT EXISTS "payments_reference_number_key" ON "payments"("reference_number");
CREATE UNIQUE INDEX IF NOT EXISTS "super_admin_users_email_key" ON "super_admin_users"("email");
CREATE UNIQUE INDEX IF NOT EXISTS "tenant_user_passwords_tenant_id_user_email_key" ON "tenant_user_passwords"("tenant_id", "user_email");

-- Add indexes
CREATE INDEX IF NOT EXISTS "subscriptions_tenant_id_idx" ON "subscriptions"("tenant_id");
CREATE INDEX IF NOT EXISTS "subscriptions_status_idx" ON "subscriptions"("status");
CREATE INDEX IF NOT EXISTS "subscriptions_start_date_idx" ON "subscriptions"("start_date");
CREATE INDEX IF NOT EXISTS "payments_subscription_id_idx" ON "payments"("subscription_id");
CREATE INDEX IF NOT EXISTS "payments_payment_date_idx" ON "payments"("payment_date");
CREATE INDEX IF NOT EXISTS "payments_status_idx" ON "payments"("status");
CREATE INDEX IF NOT EXISTS "payments_reference_number_idx" ON "payments"("reference_number");
CREATE INDEX IF NOT EXISTS "super_admin_users_email_idx" ON "super_admin_users"("email");
CREATE INDEX IF NOT EXISTS "super_admin_users_is_active_idx" ON "super_admin_users"("is_active");
CREATE INDEX IF NOT EXISTS "tenant_migrations_tenant_id_idx" ON "tenant_migrations"("tenant_id");
CREATE INDEX IF NOT EXISTS "tenant_migrations_status_idx" ON "tenant_migrations"("status");

