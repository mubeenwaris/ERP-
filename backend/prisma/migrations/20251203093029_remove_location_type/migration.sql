/*
  Warnings:

  - You are about to drop the column `type` on the `locations` table. All the data in the column will be lost.

*/
-- CreateEnum (only if not exists - for tenant databases that may already have these)
DO $$ BEGIN
    CREATE TYPE "WarehouseType" AS ENUM ('STORAGE', 'DISPATCH');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- CreateEnum (only if not exists)
DO $$ BEGIN
    CREATE TYPE "WarehouseStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'MAINTENANCE', 'FULL');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- CreateEnum (only if not exists)
DO $$ BEGIN
    CREATE TYPE "ZoneType" AS ENUM ('RAW_MATERIALS', 'PACKAGING', 'FINISHED_GOODS', 'QUARANTINE', 'REJECTED', 'TEMPORARY');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- CreateEnum (only if not exists)
DO $$ BEGIN
    CREATE TYPE "CapacityAlertLevel" AS ENUM ('NORMAL', 'WARNING', 'CRITICAL', 'FULL');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- DropForeignKey (only if exists)
DO $$ 
BEGIN
    IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'customers_opening_balance_created_by_fkey') THEN
        ALTER TABLE "customers" DROP CONSTRAINT "customers_opening_balance_created_by_fkey";
    END IF;
END $$;

-- DropForeignKey (only if exists)
DO $$ 
BEGIN
    IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'suppliers_opening_balance_created_by_fkey') THEN
        ALTER TABLE "suppliers" DROP CONSTRAINT "suppliers_opening_balance_created_by_fkey";
    END IF;
END $$;

-- DropForeignKey (only if exists)
DO $$ 
BEGIN
    IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'user_permissions_granted_by_fkey') THEN
        ALTER TABLE "user_permissions" DROP CONSTRAINT "user_permissions_granted_by_fkey";
    END IF;
END $$;

-- AlterTable (only if column exists)
DO $$ 
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'locations' AND column_name = 'type'
    ) THEN
        ALTER TABLE "locations" DROP COLUMN "type";
    END IF;
END $$;

-- DropEnum (only if exists)
DO $$ 
BEGIN
    IF EXISTS (SELECT 1 FROM pg_type WHERE typname = 'LocationType') THEN
        DROP TYPE "LocationType";
    END IF;
END $$;

-- CreateTable (only if not exists)
CREATE TABLE IF NOT EXISTS "warehouses" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "warehouse_type" "WarehouseType" NOT NULL,
    "location_id" TEXT NOT NULL,
    "address" TEXT,
    "contact_person" TEXT,
    "contact_phone" TEXT,
    "contact_email" TEXT,
    "total_capacity" DOUBLE PRECISION NOT NULL,
    "used_capacity" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "available_capacity" DOUBLE PRECISION NOT NULL,
    "capacity_unit" TEXT NOT NULL DEFAULT 'CUBIC_METER',
    "status" "WarehouseStatus" NOT NULL DEFAULT 'ACTIVE',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "manager_id" TEXT,
    "description" TEXT,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "warehouses_pkey" PRIMARY KEY ("id")
);

-- CreateTable (only if not exists)
CREATE TABLE IF NOT EXISTS "warehouse_zones" (
    "id" TEXT NOT NULL,
    "warehouse_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "zone_type" "ZoneType" NOT NULL,
    "description" TEXT,
    "total_capacity" DOUBLE PRECISION NOT NULL,
    "used_capacity" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "available_capacity" DOUBLE PRECISION NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "temperature" DOUBLE PRECISION,
    "humidity" DOUBLE PRECISION,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "warehouse_zones_pkey" PRIMARY KEY ("id")
);

-- CreateTable (only if not exists)
CREATE TABLE IF NOT EXISTS "warehouse_stock_balances" (
    "id" TEXT NOT NULL,
    "warehouse_id" TEXT NOT NULL,
    "zone_id" TEXT,
    "product_id" TEXT NOT NULL,
    "batch_id" TEXT,
    "quantity" DOUBLE PRECISION NOT NULL,
    "reserved_quantity" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "available_quantity" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "last_updated" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "warehouse_stock_balances_pkey" PRIMARY KEY ("id")
);

-- CreateTable (only if not exists)
CREATE TABLE IF NOT EXISTS "warehouse_capacity_alerts" (
    "id" TEXT NOT NULL,
    "warehouse_id" TEXT NOT NULL,
    "zone_id" TEXT,
    "alert_level" "CapacityAlertLevel" NOT NULL,
    "current_capacity" DOUBLE PRECISION NOT NULL,
    "current_used" DOUBLE PRECISION NOT NULL,
    "current_available" DOUBLE PRECISION NOT NULL,
    "threshold" DOUBLE PRECISION NOT NULL,
    "message" TEXT,
    "is_resolved" BOOLEAN NOT NULL DEFAULT false,
    "resolved_by" TEXT,
    "resolved_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "warehouse_capacity_alerts_pkey" PRIMARY KEY ("id")
);

-- CreateTable (only if not exists)
CREATE TABLE IF NOT EXISTS "plants" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "location_id" TEXT NOT NULL,
    "address" TEXT,
    "contact_person" TEXT,
    "contact_phone" TEXT,
    "contact_email" TEXT,
    "manager_id" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "description" TEXT,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "plants_pkey" PRIMARY KEY ("id")
);

-- CreateTable (only if not exists)
CREATE TABLE IF NOT EXISTS "batches" (
    "id" TEXT NOT NULL,
    "batch_number" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "warehouse_id" TEXT,
    "zone_id" TEXT,
    "quantity" DOUBLE PRECISION NOT NULL,
    "received_quantity" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "available_quantity" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "consumed_quantity" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "manufacturing_date" TIMESTAMP(3),
    "expiry_date" TIMESTAMP(3),
    "received_date" TIMESTAMP(3) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "batches_pkey" PRIMARY KEY ("id")
);

-- CreateIndex (only if not exists)
CREATE UNIQUE INDEX IF NOT EXISTS "warehouses_code_key" ON "warehouses"("code");

-- CreateIndex (only if not exists)
CREATE INDEX IF NOT EXISTS "warehouses_location_id_idx" ON "warehouses"("location_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "warehouses_warehouse_type_idx" ON "warehouses"("warehouse_type");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "warehouses_status_idx" ON "warehouses"("status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "warehouses_manager_id_idx" ON "warehouses"("manager_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "warehouses_is_active_idx" ON "warehouses"("is_active");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "warehouse_zones_warehouse_id_idx" ON "warehouse_zones"("warehouse_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "warehouse_zones_zone_type_idx" ON "warehouse_zones"("zone_type");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "warehouse_zones_is_active_idx" ON "warehouse_zones"("is_active");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "warehouse_zones_warehouse_id_code_key" ON "warehouse_zones"("warehouse_id", "code");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "warehouse_stock_balances_warehouse_id_idx" ON "warehouse_stock_balances"("warehouse_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "warehouse_stock_balances_zone_id_idx" ON "warehouse_stock_balances"("zone_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "warehouse_stock_balances_product_id_idx" ON "warehouse_stock_balances"("product_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "warehouse_stock_balances_batch_id_idx" ON "warehouse_stock_balances"("batch_id");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "warehouse_stock_balances_warehouse_id_zone_id_product_id_ba_key" ON "warehouse_stock_balances"("warehouse_id", "zone_id", "product_id", "batch_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "warehouse_capacity_alerts_warehouse_id_idx" ON "warehouse_capacity_alerts"("warehouse_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "warehouse_capacity_alerts_zone_id_idx" ON "warehouse_capacity_alerts"("zone_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "warehouse_capacity_alerts_alert_level_idx" ON "warehouse_capacity_alerts"("alert_level");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "warehouse_capacity_alerts_is_resolved_idx" ON "warehouse_capacity_alerts"("is_resolved");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "warehouse_capacity_alerts_created_at_idx" ON "warehouse_capacity_alerts"("created_at");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "plants_code_key" ON "plants"("code");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "plants_location_id_idx" ON "plants"("location_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "plants_manager_id_idx" ON "plants"("manager_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "plants_is_active_idx" ON "plants"("is_active");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "batches_batch_number_key" ON "batches"("batch_number");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "batches_product_id_idx" ON "batches"("product_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "batches_warehouse_id_idx" ON "batches"("warehouse_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "batches_zone_id_idx" ON "batches"("zone_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "batches_batch_number_idx" ON "batches"("batch_number");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "batches_status_idx" ON "batches"("status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "batches_expiry_date_idx" ON "batches"("expiry_date");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "users_email_idx" ON "users"("email");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "users_role_idx" ON "users"("role");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "users_status_idx" ON "users"("status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "users_created_by_idx" ON "users"("created_by");

-- AddForeignKey (only if not exists)
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'warehouses_location_id_fkey'
    ) THEN
        ALTER TABLE "warehouses" ADD CONSTRAINT "warehouses_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey (only if not exists)
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'warehouses_manager_id_fkey') THEN
        ALTER TABLE "warehouses" ADD CONSTRAINT "warehouses_manager_id_fkey" FOREIGN KEY ("manager_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey (only if not exists)
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'warehouse_zones_warehouse_id_fkey') THEN
        ALTER TABLE "warehouse_zones" ADD CONSTRAINT "warehouse_zones_warehouse_id_fkey" FOREIGN KEY ("warehouse_id") REFERENCES "warehouses"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey (only if not exists)
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'warehouse_stock_balances_warehouse_id_fkey') THEN
        ALTER TABLE "warehouse_stock_balances" ADD CONSTRAINT "warehouse_stock_balances_warehouse_id_fkey" FOREIGN KEY ("warehouse_id") REFERENCES "warehouses"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey (only if not exists)
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'warehouse_stock_balances_zone_id_fkey') THEN
        ALTER TABLE "warehouse_stock_balances" ADD CONSTRAINT "warehouse_stock_balances_zone_id_fkey" FOREIGN KEY ("zone_id") REFERENCES "warehouse_zones"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey (only if not exists)
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'warehouse_stock_balances_product_id_fkey') THEN
        ALTER TABLE "warehouse_stock_balances" ADD CONSTRAINT "warehouse_stock_balances_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey (only if not exists)
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'warehouse_stock_balances_batch_id_fkey') THEN
        ALTER TABLE "warehouse_stock_balances" ADD CONSTRAINT "warehouse_stock_balances_batch_id_fkey" FOREIGN KEY ("batch_id") REFERENCES "batches"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey (only if not exists)
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'warehouse_capacity_alerts_warehouse_id_fkey') THEN
        ALTER TABLE "warehouse_capacity_alerts" ADD CONSTRAINT "warehouse_capacity_alerts_warehouse_id_fkey" FOREIGN KEY ("warehouse_id") REFERENCES "warehouses"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey (only if not exists)
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'warehouse_capacity_alerts_zone_id_fkey') THEN
        ALTER TABLE "warehouse_capacity_alerts" ADD CONSTRAINT "warehouse_capacity_alerts_zone_id_fkey" FOREIGN KEY ("zone_id") REFERENCES "warehouse_zones"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey (only if not exists)
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'warehouse_capacity_alerts_resolved_by_fkey') THEN
        ALTER TABLE "warehouse_capacity_alerts" ADD CONSTRAINT "warehouse_capacity_alerts_resolved_by_fkey" FOREIGN KEY ("resolved_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey (only if not exists)
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'plants_location_id_fkey') THEN
        ALTER TABLE "plants" ADD CONSTRAINT "plants_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey (only if not exists)
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'plants_manager_id_fkey') THEN
        ALTER TABLE "plants" ADD CONSTRAINT "plants_manager_id_fkey" FOREIGN KEY ("manager_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey (only if not exists)
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'batches_product_id_fkey') THEN
        ALTER TABLE "batches" ADD CONSTRAINT "batches_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey (only if not exists)
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'batches_warehouse_id_fkey') THEN
        ALTER TABLE "batches" ADD CONSTRAINT "batches_warehouse_id_fkey" FOREIGN KEY ("warehouse_id") REFERENCES "warehouses"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey (only if not exists)
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'batches_zone_id_fkey') THEN
        ALTER TABLE "batches" ADD CONSTRAINT "batches_zone_id_fkey" FOREIGN KEY ("zone_id") REFERENCES "warehouse_zones"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;
