/*
  Warnings:

  - You are about to drop the column `available_quantity` on the `batches` table. All the data in the column will be lost.
  - The `status` column on the `batches` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - A unique constraint covering the columns `[sku,company_id]` on the table `products` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `actor_id` to the `audit_logs` table without a default value. This is not possible if the table is not empty.
  - Changed the type of `action` on the `audit_logs` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Added the required column `plant_type` to the `plants` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "ActorType" AS ENUM ('USER', 'SYSTEM', 'SUPER_ADMIN');

-- CreateEnum
CREATE TYPE "BatchStatus" AS ENUM ('ACTIVE', 'EXPIRED', 'BLOCKED', 'CONSUMED', 'QUARANTINE');

-- CreateEnum
CREATE TYPE "ProductionOrderStatus" AS ENUM ('PENDING', 'DRAFT', 'APPROVED', 'PLANNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'ON_HOLD');

-- CreateEnum
CREATE TYPE "WorkOrderStatus" AS ENUM ('SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'ON_HOLD');

-- CreateEnum
CREATE TYPE "WasteType" AS ENUM ('PRODUCTION', 'QUALITY_REJECT', 'EXPIRY', 'DAMAGE', 'SPOILAGE', 'OTHER');

-- CreateEnum
CREATE TYPE "WasteSourceType" AS ENUM ('PRODUCTION_ORDER', 'QUALITY_INSPECTION', 'WAREHOUSE', 'PLANT', 'MANUAL');

-- CreateEnum
CREATE TYPE "ReportType" AS ENUM ('SALES_DAILY', 'SALES_MONTHLY', 'SALES_HOURLY', 'PURCHASE_SUPPLIER', 'PURCHASE_PRODUCT', 'INVENTORY_VALUATION', 'INVENTORY_AGING', 'STOCK_MOVEMENT', 'PROFIT_DAILY', 'PROFIT_MONTHLY', 'FACTORY_PRODUCTION', 'FACTORY_MATERIAL', 'FACTORY_QUALITY', 'FACTORY_WASTE', 'FACTORY_WAREHOUSE', 'FACTORY_COSTING', 'EXPENSE_CATEGORY', 'EXPENSE_PLANT');

-- CreateEnum
CREATE TYPE "ProductionPriority" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'URGENT');

-- CreateEnum
CREATE TYPE "ProductionLineStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'MAINTENANCE', 'UNDER_REPAIR', 'DECOMMISSIONED');

-- CreateEnum
CREATE TYPE "ProductionLineType" AS ENUM ('ASSEMBLY', 'PACKAGING', 'MANUFACTURING', 'QUALITY_CONTROL', 'TESTING', 'MIXED');

-- CreateEnum
CREATE TYPE "ProductionLinePriority" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');

-- CreateEnum
CREATE TYPE "MachineStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'MAINTENANCE', 'UNDER_REPAIR', 'OUT_OF_SERVICE', 'DECOMMISSIONED');

-- CreateEnum
CREATE TYPE "MachineType" AS ENUM ('PRODUCTION', 'ASSEMBLY', 'PACKAGING', 'TESTING', 'QUALITY_CONTROL', 'MATERIAL_HANDLING', 'UTILITY', 'CONVEYOR', 'CNC', 'ROBOTIC', 'OTHER');

-- CreateEnum
CREATE TYPE "MachinePriority" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');

-- CreateEnum
CREATE TYPE "MaintenanceType" AS ENUM ('PREVENTIVE', 'CORRECTIVE', 'EMERGENCY', 'PREDICTIVE', 'CALIBRATION');

-- CreateEnum
CREATE TYPE "MaintenanceStatus" AS ENUM ('SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'OVERDUE');

-- CreateEnum
CREATE TYPE "PlantStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'MAINTENANCE', 'UNDER_CONSTRUCTION', 'CLOSED');

-- CreateEnum
CREATE TYPE "PlantType" AS ENUM ('MANUFACTURING', 'ASSEMBLY', 'PACKAGING', 'WAREHOUSE', 'QUALITY_CONTROL', 'RESEARCH_DEVELOPMENT', 'ADMINISTRATION', 'MIXED');

-- CreateEnum
CREATE TYPE "PlantCapacity" AS ENUM ('SMALL', 'MEDIUM', 'LARGE', 'EXTRA_LARGE');

-- CreateEnum
CREATE TYPE "MaterialRequestStatus" AS ENUM ('DRAFT', 'PENDING', 'APPROVED', 'REJECTED', 'FULFILLED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "MaterialRequestPriority" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'URGENT');

-- CreateEnum
CREATE TYPE "MaterialRequestType" AS ENUM ('PRODUCTION', 'MAINTENANCE', 'QUALITY_CONTROL', 'RESEARCH', 'GENERAL');

-- CreateEnum
CREATE TYPE "MaterialTransferStatus" AS ENUM ('PENDING', 'APPROVED', 'IN_TRANSIT', 'RECEIVED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "MaterialTransferPriority" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'URGENT');

-- CreateEnum
CREATE TYPE "MaterialTransferType" AS ENUM ('WAREHOUSE_TO_WAREHOUSE', 'WAREHOUSE_TO_PLANT', 'PLANT_TO_WAREHOUSE', 'PLANT_TO_PLANT', 'DEPARTMENT_TO_DEPARTMENT');

-- CreateEnum
CREATE TYPE "TransferLocationType" AS ENUM ('WAREHOUSE', 'PLANT', 'DEPARTMENT');

-- CreateEnum
CREATE TYPE "ReceivingStatus" AS ENUM ('PENDING', 'INSPECTING', 'APPROVED', 'REJECTED', 'QUARANTINE', 'COMPLETED');

-- CreateEnum
CREATE TYPE "ReceivingType" AS ENUM ('PURCHASE_ORDER', 'MATERIAL_TRANSFER', 'RETURN', 'PRODUCTION_RETURN', 'OTHER');

-- CreateEnum
CREATE TYPE "QualityStatus" AS ENUM ('PENDING', 'PASSED', 'FAILED', 'CONDITIONAL');

-- CreateEnum
CREATE TYPE "InspectionType" AS ENUM ('VISUAL', 'DIMENSIONAL', 'FUNCTIONAL', 'LAB_TEST', 'DOCUMENTATION');

-- CreateEnum
CREATE TYPE "FinancialEventType" AS ENUM ('REVENUE', 'COST_PURCHASE', 'COST_PRODUCTION', 'COST_WASTE', 'COST_ADJUSTMENT', 'SUPPLIER_PAYABLE', 'SALES_REVENUE', 'PRODUCTION_OUT');

-- CreateEnum
CREATE TYPE "InvoiceStatus" AS ENUM ('PENDING', 'SENT', 'PARTIAL', 'PAID', 'OVERDUE', 'CANCELLED');

-- CreateEnum
CREATE TYPE "BrokerStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'SUSPENDED');

-- CreateEnum
CREATE TYPE "CommissionStatus" AS ENUM ('PENDING', 'APPROVED', 'PAID', 'CANCELLED');

-- AlterEnum
ALTER TYPE "StockTransactionType" ADD VALUE 'RESERVED';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "TransactionType" ADD VALUE 'SALE';
ALTER TYPE "TransactionType" ADD VALUE 'PURCHASE';
ALTER TYPE "TransactionType" ADD VALUE 'WASTE';
ALTER TYPE "TransactionType" ADD VALUE 'PRODUCTION';

-- DropForeignKey
ALTER TABLE "audit_logs" DROP CONSTRAINT "audit_logs_user_id_fkey";

-- DropForeignKey
ALTER TABLE "stock_ledgers" DROP CONSTRAINT "stock_ledgers_batch_id_fkey";

-- DropForeignKey
ALTER TABLE "stock_ledgers" DROP CONSTRAINT "stock_ledgers_created_by_fkey";

-- DropForeignKey
ALTER TABLE "stock_ledgers" DROP CONSTRAINT "stock_ledgers_product_id_fkey";

-- DropForeignKey
ALTER TABLE "stock_ledgers" DROP CONSTRAINT "stock_ledgers_warehouse_id_fkey";

-- DropForeignKey
ALTER TABLE "stock_ledgers" DROP CONSTRAINT "stock_ledgers_zone_id_fkey";

-- DropIndex
DROP INDEX "products_sku_key";

-- AlterTable
ALTER TABLE "audit_logs" ADD COLUMN     "actor_id" TEXT NOT NULL,
ADD COLUMN     "actor_type" "ActorType" NOT NULL DEFAULT 'USER',
ADD COLUMN     "factoryReceivingId" TEXT,
ADD COLUMN     "materialRequestId" TEXT,
ADD COLUMN     "materialTransferId" TEXT,
ADD COLUMN     "productionOrderId" TEXT,
ALTER COLUMN "user_id" DROP NOT NULL,
DROP COLUMN "action",
ADD COLUMN     "action" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "batches" DROP COLUMN "available_quantity",
ADD COLUMN     "available_qty" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "deleted_at" TIMESTAMP(3),
DROP COLUMN "status",
ADD COLUMN     "status" "BatchStatus" NOT NULL DEFAULT 'ACTIVE';

-- AlterTable
ALTER TABLE "categories" ADD COLUMN     "created_by" TEXT,
ADD COLUMN     "updated_by" TEXT;

-- AlterTable
ALTER TABLE "companies" ADD COLUMN     "created_by" TEXT,
ADD COLUMN     "updated_by" TEXT;

-- AlterTable
ALTER TABLE "customer_payments" ADD COLUMN     "invoice_id" TEXT;

-- AlterTable
ALTER TABLE "customers" ADD COLUMN     "created_by" TEXT,
ADD COLUMN     "default_broker_id" TEXT,
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "territory" TEXT,
ADD COLUMN     "updated_by" TEXT;

-- AlterTable
ALTER TABLE "locations" ADD COLUMN     "created_by" TEXT,
ADD COLUMN     "updated_by" TEXT;

-- AlterTable
ALTER TABLE "plants" ADD COLUMN     "capacity" "PlantCapacity" NOT NULL DEFAULT 'MEDIUM',
ADD COLUMN     "certifications" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "created_by" TEXT,
ADD COLUMN     "departments" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "operating_hours" TEXT,
ADD COLUMN     "plant_type" "PlantType" NOT NULL,
ADD COLUMN     "production_capacity" DOUBLE PRECISION,
ADD COLUMN     "status" "PlantStatus" NOT NULL DEFAULT 'ACTIVE',
ADD COLUMN     "total_area" DOUBLE PRECISION,
ADD COLUMN     "updated_by" TEXT;

-- AlterTable
ALTER TABLE "products" ADD COLUMN     "created_by" TEXT,
ADD COLUMN     "updated_by" TEXT;

-- AlterTable
ALTER TABLE "sales" ADD COLUMN     "broker_commission_rate" DECIMAL(5,2),
ADD COLUMN     "broker_id" TEXT,
ADD COLUMN     "invoice_id" TEXT,
ADD COLUMN     "warehouse_id" TEXT;

-- AlterTable
ALTER TABLE "suppliers" ADD COLUMN     "created_by" TEXT,
ADD COLUMN     "updated_by" TEXT;

-- AlterTable
ALTER TABLE "uoms" ADD COLUMN     "created_by" TEXT,
ADD COLUMN     "updated_by" TEXT;

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "created_by_id" TEXT,
ADD COLUMN     "custom_role_id" TEXT,
ADD COLUMN     "deleted_at" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "production_orders" (
    "id" TEXT NOT NULL,
    "orderNumber" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "status" "ProductionOrderStatus" NOT NULL DEFAULT 'DRAFT',
    "priority" "ProductionPriority" NOT NULL DEFAULT 'MEDIUM',
    "quantity" DOUBLE PRECISION NOT NULL,
    "actualQuantity" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "completedQuantity" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "scrapQuantity" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "efficiency" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "scheduledStartDate" TIMESTAMP(3) NOT NULL,
    "scheduledEndDate" TIMESTAMP(3) NOT NULL,
    "actualStartDate" TIMESTAMP(3),
    "actualEndDate" TIMESTAMP(3),
    "finished_at" TIMESTAMP(3),
    "quality_approved_at" TIMESTAMP(3),
    "actual_cost" DECIMAL(12,2),
    "cost_per_unit" DECIMAL(10,2),
    "notes" TEXT,
    "tenantId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "plantId" TEXT NOT NULL,
    "productionLineId" TEXT,
    "createdById" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "production_orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "production_order_materials" (
    "id" TEXT NOT NULL,
    "productionOrderId" TEXT NOT NULL,
    "materialId" TEXT NOT NULL,
    "requiredQuantity" DOUBLE PRECISION NOT NULL,
    "actualQuantity" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "production_order_materials_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "production_lines" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "description" TEXT,
    "capacity" DOUBLE PRECISION NOT NULL,
    "currentLoad" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "lineType" "ProductionLineType" NOT NULL DEFAULT 'MANUFACTURING',
    "status" "ProductionLineStatus" NOT NULL DEFAULT 'ACTIVE',
    "location" TEXT,
    "supervisor_id" TEXT,
    "operating_hours" TEXT,
    "tenantId" TEXT NOT NULL,
    "plantId" TEXT NOT NULL,
    "created_by_id" TEXT,
    "notes" TEXT,
    "departments" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "certifications" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "equipment" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "updated_by" TEXT,

    CONSTRAINT "production_lines_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "machines" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "description" TEXT,
    "machineType" "MachineType" NOT NULL DEFAULT 'PRODUCTION',
    "status" "MachineStatus" NOT NULL DEFAULT 'ACTIVE',
    "location" TEXT,
    "supervisor_id" TEXT,
    "capacity" DOUBLE PRECISION,
    "efficiency" DOUBLE PRECISION DEFAULT 0,
    "operating_hours" TEXT,
    "purchase_date" TIMESTAMP(3),
    "installation_date" TIMESTAMP(3),
    "warranty_expiry_date" TIMESTAMP(3),
    "manufacturer" TEXT,
    "model" TEXT,
    "serial_number" TEXT,
    "tenantId" TEXT NOT NULL,
    "plantId" TEXT NOT NULL,
    "production_line_id" TEXT,
    "created_by_id" TEXT,
    "notes" TEXT,
    "departments" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "certifications" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "components" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "updated_by" TEXT,

    CONSTRAINT "machines_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "maintenance_records" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "maintenanceType" "MaintenanceType" NOT NULL DEFAULT 'PREVENTIVE',
    "status" "MaintenanceStatus" NOT NULL DEFAULT 'SCHEDULED',
    "scheduled_date" TIMESTAMP(3) NOT NULL,
    "estimated_duration" DOUBLE PRECISION NOT NULL,
    "actual_duration" DOUBLE PRECISION,
    "start_date" TIMESTAMP(3),
    "completed_date" TIMESTAMP(3),
    "estimated_cost" DOUBLE PRECISION,
    "actual_cost" DOUBLE PRECISION,
    "assigned_to_id" TEXT,
    "tenantId" TEXT NOT NULL,
    "machineId" TEXT NOT NULL,
    "created_by_id" TEXT,
    "requiredParts" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "notes" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "maintenance_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "material_requests" (
    "id" TEXT NOT NULL,
    "requestNumber" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "status" "MaterialRequestStatus" NOT NULL DEFAULT 'PENDING',
    "requestType" "MaterialRequestType" NOT NULL,
    "priority" "MaterialRequestPriority" NOT NULL DEFAULT 'MEDIUM',
    "requiredDate" TIMESTAMP(3) NOT NULL,
    "approvedDate" TIMESTAMP(3),
    "approved_by_id" TEXT,
    "approval_comments" TEXT,
    "fulfilled_date" TIMESTAMP(3),
    "fulfilled_by_id" TEXT,
    "tenantId" TEXT NOT NULL,
    "plantId" TEXT NOT NULL,
    "production_order_id" TEXT,
    "department_id" TEXT,
    "requested_by_id" TEXT,
    "warehouse_id" TEXT,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "material_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "material_request_items" (
    "id" TEXT NOT NULL,
    "material_request_id" TEXT NOT NULL,
    "material_id" TEXT NOT NULL,
    "requested_quantity" DOUBLE PRECISION NOT NULL,
    "approved_quantity" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "fulfilled_quantity" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "specifications" TEXT,
    "fulfillment_notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "material_request_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "material_transfers" (
    "id" TEXT NOT NULL,
    "transferNumber" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "status" "MaterialTransferStatus" NOT NULL DEFAULT 'PENDING',
    "transferType" "MaterialTransferType" NOT NULL,
    "priority" "MaterialTransferPriority" NOT NULL DEFAULT 'MEDIUM',
    "scheduled_date" TIMESTAMP(3) NOT NULL,
    "expected_delivery_date" TIMESTAMP(3),
    "approved_date" TIMESTAMP(3),
    "approved_by_id" TEXT,
    "approval_comments" TEXT,
    "in_transit_date" TIMESTAMP(3),
    "received_date" TIMESTAMP(3),
    "received_by_id" TEXT,
    "receiving_comments" TEXT,
    "transporter_id" TEXT,
    "transport_details" TEXT,
    "tracking_number" TEXT,
    "source_location_type" "TransferLocationType" NOT NULL,
    "source_location_id" TEXT NOT NULL,
    "source_location_details" TEXT,
    "destination_location_type" "TransferLocationType" NOT NULL,
    "destination_location_id" TEXT NOT NULL,
    "destination_location_details" TEXT,
    "tenantId" TEXT NOT NULL,
    "requested_by_id" TEXT,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "material_transfers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "material_transfer_items" (
    "id" TEXT NOT NULL,
    "material_transfer_id" TEXT NOT NULL,
    "material_id" TEXT NOT NULL,
    "quantity" DOUBLE PRECISION NOT NULL,
    "actual_quantity" DOUBLE PRECISION,
    "damaged_quantity" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "specifications" TEXT,
    "receiving_notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "material_transfer_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "factory_receiving" (
    "id" TEXT NOT NULL,
    "receivingNumber" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "status" "ReceivingStatus" NOT NULL DEFAULT 'PENDING',
    "receivingType" "ReceivingType" NOT NULL,
    "received_date" TIMESTAMP(3) NOT NULL,
    "inspection_date" TIMESTAMP(3),
    "inspected_by_id" TEXT,
    "inspection_comments" TEXT,
    "approved_date" TIMESTAMP(3),
    "approved_by_id" TEXT,
    "approval_comments" TEXT,
    "completed_date" TIMESTAMP(3),
    "completed_by_id" TEXT,
    "vehicle_details" TEXT,
    "delivery_note_number" TEXT,
    "tenantId" TEXT NOT NULL,
    "warehouse_id" TEXT NOT NULL,
    "purchase_order_id" TEXT,
    "material_transfer_id" TEXT,
    "supplier_id" TEXT,
    "received_by_id" TEXT,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "factory_receiving_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "factory_receiving_items" (
    "id" TEXT NOT NULL,
    "factory_receiving_id" TEXT NOT NULL,
    "material_id" TEXT NOT NULL,
    "expected_quantity" DOUBLE PRECISION NOT NULL,
    "received_quantity" DOUBLE PRECISION NOT NULL,
    "rejected_quantity" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "batch_number" TEXT,
    "expiry_date" TIMESTAMP(3),
    "specifications" TEXT,
    "receiving_notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "factory_receiving_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quality_inspections" (
    "id" TEXT NOT NULL,
    "factory_receiving_item_id" TEXT NOT NULL,
    "inspectionType" "InspectionType" NOT NULL,
    "qualityStatus" "QualityStatus" NOT NULL,
    "results" TEXT NOT NULL,
    "inspected_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "inspected_by_id" TEXT,
    "notes" TEXT,
    "observations" TEXT[],
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "quality_inspections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "financial_events" (
    "id" TEXT NOT NULL,
    "type" "FinancialEventType" NOT NULL,
    "amount" DECIMAL(19,4) NOT NULL,
    "product_id" TEXT,
    "reference_type" TEXT NOT NULL,
    "reference_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "financial_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "work_orders" (
    "id" TEXT NOT NULL,
    "work_order_number" TEXT NOT NULL,
    "production_order_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "status" "WorkOrderStatus" NOT NULL DEFAULT 'SCHEDULED',
    "priority" "ProductionPriority" NOT NULL DEFAULT 'MEDIUM',
    "scheduled_start_date" TIMESTAMP(3) NOT NULL,
    "scheduled_end_date" TIMESTAMP(3) NOT NULL,
    "actual_start_date" TIMESTAMP(3),
    "actual_end_date" TIMESTAMP(3),
    "assigned_to_id" TEXT,
    "notes" TEXT,
    "tenant_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "work_orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "boms" (
    "id" TEXT NOT NULL,
    "bom_number" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "tenant_id" TEXT NOT NULL,
    "created_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "boms_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bom_items" (
    "id" TEXT NOT NULL,
    "bom_id" TEXT NOT NULL,
    "material_id" TEXT NOT NULL,
    "quantity" DOUBLE PRECISION NOT NULL,
    "unit" TEXT,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "bom_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quality_control" (
    "id" TEXT NOT NULL,
    "inspection_number" TEXT NOT NULL,
    "batch_id" TEXT,
    "product_id" TEXT NOT NULL,
    "inspectionType" "InspectionType" NOT NULL,
    "qualityStatus" "QualityStatus" NOT NULL DEFAULT 'PENDING',
    "results" TEXT NOT NULL,
    "inspected_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "inspected_by_id" TEXT,
    "notes" TEXT,
    "observations" TEXT[],
    "tenant_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "quality_control_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "waste_management" (
    "id" TEXT NOT NULL,
    "waste_number" TEXT NOT NULL,
    "wasteType" "WasteType" NOT NULL,
    "product_id" TEXT NOT NULL,
    "batch_id" TEXT,
    "quantity" DOUBLE PRECISION NOT NULL,
    "cost" DECIMAL(10,2) NOT NULL,
    "reason" TEXT NOT NULL,
    "source_type" "WasteSourceType" NOT NULL,
    "source_id" TEXT,
    "plant_id" TEXT,
    "warehouse_id" TEXT,
    "tenant_id" TEXT NOT NULL,
    "created_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "waste_management_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "settings" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "account_name" TEXT,
    "company_name" TEXT,
    "email" TEXT,
    "phone" TEXT,
    "address" TEXT,
    "city" TEXT,
    "postal_code" TEXT,
    "country" TEXT,
    "timezone" TEXT DEFAULT 'UTC',
    "currency" TEXT DEFAULT 'PKR',
    "language" TEXT DEFAULT 'en',
    "settings" JSONB DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "report_snapshots" (
    "id" TEXT NOT NULL,
    "report_type" "ReportType" NOT NULL,
    "report_date" TIMESTAMP(3) NOT NULL,
    "data" JSONB NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_snapshots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "invoices" (
    "id" TEXT NOT NULL,
    "invoice_number" TEXT NOT NULL,
    "sale_id" TEXT NOT NULL,
    "customer_id" TEXT,
    "invoice_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "due_date" TIMESTAMP(3) NOT NULL,
    "subtotal" DECIMAL(12,2) NOT NULL,
    "tax_amount" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "total_amount" DECIMAL(12,2) NOT NULL,
    "payment_received" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "balance_due" DECIMAL(12,2) NOT NULL,
    "status" "InvoiceStatus" NOT NULL DEFAULT 'PENDING',
    "notes" TEXT,
    "created_by" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "invoices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "brokers" (
    "id" TEXT NOT NULL,
    "broker_code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "contact_person" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "address" TEXT,
    "zone_id" TEXT,
    "area_id" TEXT,
    "sales_target" DECIMAL(12,2) DEFAULT 0,
    "commission_rate" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "status" "BrokerStatus" NOT NULL DEFAULT 'ACTIVE',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "brokers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "broker_products" (
    "id" TEXT NOT NULL,
    "broker_id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "category_id" TEXT,
    "commission_rate" DECIMAL(5,2),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "broker_products_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "broker_territories" (
    "id" TEXT NOT NULL,
    "broker_id" TEXT NOT NULL,
    "zone_id" TEXT,
    "area_name" TEXT NOT NULL,
    "city" TEXT,
    "region" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "broker_territories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "broker_commissions" (
    "id" TEXT NOT NULL,
    "broker_id" TEXT NOT NULL,
    "sale_id" TEXT NOT NULL,
    "invoice_id" TEXT,
    "sale_amount" DECIMAL(12,2) NOT NULL,
    "commission_rate" DECIMAL(5,2) NOT NULL,
    "commission_amount" DECIMAL(12,2) NOT NULL,
    "status" "CommissionStatus" NOT NULL DEFAULT 'PENDING',
    "accrued_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "payable_date" TIMESTAMP(3),
    "approved_date" TIMESTAMP(3),
    "approved_by" TEXT,
    "paid_date" TIMESTAMP(3),
    "paid_amount" DECIMAL(12,2),
    "payment_reference" TEXT,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "broker_commissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_MaterialTransferToPlant" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "_FactoryReceivingToPlant" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "production_orders_orderNumber_key" ON "production_orders"("orderNumber");

-- CreateIndex
CREATE INDEX "production_orders_tenantId_idx" ON "production_orders"("tenantId");

-- CreateIndex
CREATE INDEX "production_orders_status_idx" ON "production_orders"("status");

-- CreateIndex
CREATE INDEX "production_orders_plantId_idx" ON "production_orders"("plantId");

-- CreateIndex
CREATE INDEX "production_orders_productId_idx" ON "production_orders"("productId");

-- CreateIndex
CREATE INDEX "production_orders_scheduledStartDate_idx" ON "production_orders"("scheduledStartDate");

-- CreateIndex
CREATE INDEX "production_orders_orderNumber_idx" ON "production_orders"("orderNumber");

-- CreateIndex
CREATE INDEX "production_order_materials_productionOrderId_idx" ON "production_order_materials"("productionOrderId");

-- CreateIndex
CREATE INDEX "production_order_materials_materialId_idx" ON "production_order_materials"("materialId");

-- CreateIndex
CREATE UNIQUE INDEX "production_lines_code_key" ON "production_lines"("code");

-- CreateIndex
CREATE INDEX "production_lines_tenantId_idx" ON "production_lines"("tenantId");

-- CreateIndex
CREATE INDEX "production_lines_plantId_idx" ON "production_lines"("plantId");

-- CreateIndex
CREATE INDEX "production_lines_isActive_idx" ON "production_lines"("isActive");

-- CreateIndex
CREATE INDEX "production_lines_name_idx" ON "production_lines"("name");

-- CreateIndex
CREATE INDEX "production_lines_code_idx" ON "production_lines"("code");

-- CreateIndex
CREATE INDEX "production_lines_status_idx" ON "production_lines"("status");

-- CreateIndex
CREATE UNIQUE INDEX "machines_code_key" ON "machines"("code");

-- CreateIndex
CREATE INDEX "machines_tenantId_idx" ON "machines"("tenantId");

-- CreateIndex
CREATE INDEX "machines_plantId_idx" ON "machines"("plantId");

-- CreateIndex
CREATE INDEX "machines_production_line_id_idx" ON "machines"("production_line_id");

-- CreateIndex
CREATE INDEX "machines_isActive_idx" ON "machines"("isActive");

-- CreateIndex
CREATE INDEX "machines_name_idx" ON "machines"("name");

-- CreateIndex
CREATE INDEX "machines_code_idx" ON "machines"("code");

-- CreateIndex
CREATE INDEX "machines_status_idx" ON "machines"("status");

-- CreateIndex
CREATE INDEX "maintenance_records_tenantId_idx" ON "maintenance_records"("tenantId");

-- CreateIndex
CREATE INDEX "maintenance_records_machineId_idx" ON "maintenance_records"("machineId");

-- CreateIndex
CREATE INDEX "maintenance_records_status_idx" ON "maintenance_records"("status");

-- CreateIndex
CREATE INDEX "maintenance_records_scheduled_date_idx" ON "maintenance_records"("scheduled_date");

-- CreateIndex
CREATE UNIQUE INDEX "material_requests_requestNumber_key" ON "material_requests"("requestNumber");

-- CreateIndex
CREATE INDEX "material_requests_tenantId_idx" ON "material_requests"("tenantId");

-- CreateIndex
CREATE INDEX "material_requests_status_idx" ON "material_requests"("status");

-- CreateIndex
CREATE INDEX "material_requests_plantId_idx" ON "material_requests"("plantId");

-- CreateIndex
CREATE INDEX "material_requests_warehouse_id_idx" ON "material_requests"("warehouse_id");

-- CreateIndex
CREATE INDEX "material_requests_requestType_idx" ON "material_requests"("requestType");

-- CreateIndex
CREATE INDEX "material_requests_requiredDate_idx" ON "material_requests"("requiredDate");

-- CreateIndex
CREATE INDEX "material_requests_requestNumber_idx" ON "material_requests"("requestNumber");

-- CreateIndex
CREATE INDEX "material_request_items_material_request_id_idx" ON "material_request_items"("material_request_id");

-- CreateIndex
CREATE INDEX "material_request_items_material_id_idx" ON "material_request_items"("material_id");

-- CreateIndex
CREATE UNIQUE INDEX "material_transfers_transferNumber_key" ON "material_transfers"("transferNumber");

-- CreateIndex
CREATE INDEX "material_transfers_tenantId_idx" ON "material_transfers"("tenantId");

-- CreateIndex
CREATE INDEX "material_transfers_status_idx" ON "material_transfers"("status");

-- CreateIndex
CREATE INDEX "material_transfers_transferType_idx" ON "material_transfers"("transferType");

-- CreateIndex
CREATE INDEX "material_transfers_source_location_type_idx" ON "material_transfers"("source_location_type");

-- CreateIndex
CREATE INDEX "material_transfers_source_location_id_idx" ON "material_transfers"("source_location_id");

-- CreateIndex
CREATE INDEX "material_transfers_destination_location_type_idx" ON "material_transfers"("destination_location_type");

-- CreateIndex
CREATE INDEX "material_transfers_destination_location_id_idx" ON "material_transfers"("destination_location_id");

-- CreateIndex
CREATE INDEX "material_transfers_scheduled_date_idx" ON "material_transfers"("scheduled_date");

-- CreateIndex
CREATE INDEX "material_transfers_transferNumber_idx" ON "material_transfers"("transferNumber");

-- CreateIndex
CREATE INDEX "material_transfer_items_material_transfer_id_idx" ON "material_transfer_items"("material_transfer_id");

-- CreateIndex
CREATE INDEX "material_transfer_items_material_id_idx" ON "material_transfer_items"("material_id");

-- CreateIndex
CREATE UNIQUE INDEX "factory_receiving_receivingNumber_key" ON "factory_receiving"("receivingNumber");

-- CreateIndex
CREATE INDEX "factory_receiving_tenantId_idx" ON "factory_receiving"("tenantId");

-- CreateIndex
CREATE INDEX "factory_receiving_status_idx" ON "factory_receiving"("status");

-- CreateIndex
CREATE INDEX "factory_receiving_receivingType_idx" ON "factory_receiving"("receivingType");

-- CreateIndex
CREATE INDEX "factory_receiving_warehouse_id_idx" ON "factory_receiving"("warehouse_id");

-- CreateIndex
CREATE INDEX "factory_receiving_received_date_idx" ON "factory_receiving"("received_date");

-- CreateIndex
CREATE INDEX "factory_receiving_receivingNumber_idx" ON "factory_receiving"("receivingNumber");

-- CreateIndex
CREATE INDEX "factory_receiving_items_factory_receiving_id_idx" ON "factory_receiving_items"("factory_receiving_id");

-- CreateIndex
CREATE INDEX "factory_receiving_items_material_id_idx" ON "factory_receiving_items"("material_id");

-- CreateIndex
CREATE INDEX "quality_inspections_factory_receiving_item_id_idx" ON "quality_inspections"("factory_receiving_item_id");

-- CreateIndex
CREATE INDEX "quality_inspections_qualityStatus_idx" ON "quality_inspections"("qualityStatus");

-- CreateIndex
CREATE INDEX "financial_events_type_idx" ON "financial_events"("type");

-- CreateIndex
CREATE INDEX "financial_events_reference_id_idx" ON "financial_events"("reference_id");

-- CreateIndex
CREATE INDEX "financial_events_created_at_idx" ON "financial_events"("created_at");

-- CreateIndex
CREATE UNIQUE INDEX "work_orders_work_order_number_key" ON "work_orders"("work_order_number");

-- CreateIndex
CREATE INDEX "work_orders_tenant_id_idx" ON "work_orders"("tenant_id");

-- CreateIndex
CREATE INDEX "work_orders_production_order_id_idx" ON "work_orders"("production_order_id");

-- CreateIndex
CREATE INDEX "work_orders_status_idx" ON "work_orders"("status");

-- CreateIndex
CREATE INDEX "work_orders_scheduled_start_date_idx" ON "work_orders"("scheduled_start_date");

-- CreateIndex
CREATE INDEX "work_orders_work_order_number_idx" ON "work_orders"("work_order_number");

-- CreateIndex
CREATE UNIQUE INDEX "boms_bom_number_key" ON "boms"("bom_number");

-- CreateIndex
CREATE INDEX "boms_tenant_id_idx" ON "boms"("tenant_id");

-- CreateIndex
CREATE INDEX "boms_product_id_idx" ON "boms"("product_id");

-- CreateIndex
CREATE INDEX "boms_is_active_idx" ON "boms"("is_active");

-- CreateIndex
CREATE INDEX "boms_bom_number_idx" ON "boms"("bom_number");

-- CreateIndex
CREATE UNIQUE INDEX "boms_product_id_version_key" ON "boms"("product_id", "version");

-- CreateIndex
CREATE INDEX "bom_items_bom_id_idx" ON "bom_items"("bom_id");

-- CreateIndex
CREATE INDEX "bom_items_material_id_idx" ON "bom_items"("material_id");

-- CreateIndex
CREATE UNIQUE INDEX "quality_control_inspection_number_key" ON "quality_control"("inspection_number");

-- CreateIndex
CREATE INDEX "quality_control_tenant_id_idx" ON "quality_control"("tenant_id");

-- CreateIndex
CREATE INDEX "quality_control_batch_id_idx" ON "quality_control"("batch_id");

-- CreateIndex
CREATE INDEX "quality_control_product_id_idx" ON "quality_control"("product_id");

-- CreateIndex
CREATE INDEX "quality_control_qualityStatus_idx" ON "quality_control"("qualityStatus");

-- CreateIndex
CREATE INDEX "quality_control_inspected_date_idx" ON "quality_control"("inspected_date");

-- CreateIndex
CREATE INDEX "quality_control_inspection_number_idx" ON "quality_control"("inspection_number");

-- CreateIndex
CREATE UNIQUE INDEX "waste_management_waste_number_key" ON "waste_management"("waste_number");

-- CreateIndex
CREATE INDEX "waste_management_tenant_id_idx" ON "waste_management"("tenant_id");

-- CreateIndex
CREATE INDEX "waste_management_product_id_idx" ON "waste_management"("product_id");

-- CreateIndex
CREATE INDEX "waste_management_batch_id_idx" ON "waste_management"("batch_id");

-- CreateIndex
CREATE INDEX "waste_management_wasteType_idx" ON "waste_management"("wasteType");

-- CreateIndex
CREATE INDEX "waste_management_source_type_idx" ON "waste_management"("source_type");

-- CreateIndex
CREATE INDEX "waste_management_source_id_idx" ON "waste_management"("source_id");

-- CreateIndex
CREATE INDEX "waste_management_waste_number_idx" ON "waste_management"("waste_number");

-- CreateIndex
CREATE UNIQUE INDEX "settings_tenant_id_key" ON "settings"("tenant_id");

-- CreateIndex
CREATE INDEX "settings_tenant_id_idx" ON "settings"("tenant_id");

-- CreateIndex
CREATE INDEX "report_snapshots_tenant_id_idx" ON "report_snapshots"("tenant_id");

-- CreateIndex
CREATE INDEX "report_snapshots_report_type_idx" ON "report_snapshots"("report_type");

-- CreateIndex
CREATE INDEX "report_snapshots_report_date_idx" ON "report_snapshots"("report_date");

-- CreateIndex
CREATE UNIQUE INDEX "report_snapshots_tenant_id_report_type_report_date_key" ON "report_snapshots"("tenant_id", "report_type", "report_date");

-- CreateIndex
CREATE UNIQUE INDEX "invoices_invoice_number_key" ON "invoices"("invoice_number");

-- CreateIndex
CREATE UNIQUE INDEX "invoices_sale_id_key" ON "invoices"("sale_id");

-- CreateIndex
CREATE UNIQUE INDEX "brokers_broker_code_key" ON "brokers"("broker_code");

-- CreateIndex
CREATE INDEX "brokers_broker_code_idx" ON "brokers"("broker_code");

-- CreateIndex
CREATE INDEX "brokers_zone_id_idx" ON "brokers"("zone_id");

-- CreateIndex
CREATE INDEX "brokers_area_id_idx" ON "brokers"("area_id");

-- CreateIndex
CREATE INDEX "brokers_status_idx" ON "brokers"("status");

-- CreateIndex
CREATE INDEX "brokers_is_active_idx" ON "brokers"("is_active");

-- CreateIndex
CREATE INDEX "broker_products_broker_id_idx" ON "broker_products"("broker_id");

-- CreateIndex
CREATE INDEX "broker_products_product_id_idx" ON "broker_products"("product_id");

-- CreateIndex
CREATE INDEX "broker_products_category_id_idx" ON "broker_products"("category_id");

-- CreateIndex
CREATE UNIQUE INDEX "broker_products_broker_id_product_id_key" ON "broker_products"("broker_id", "product_id");

-- CreateIndex
CREATE INDEX "broker_territories_broker_id_idx" ON "broker_territories"("broker_id");

-- CreateIndex
CREATE INDEX "broker_territories_zone_id_idx" ON "broker_territories"("zone_id");

-- CreateIndex
CREATE INDEX "broker_territories_area_name_idx" ON "broker_territories"("area_name");

-- CreateIndex
CREATE UNIQUE INDEX "broker_territories_broker_id_area_name_key" ON "broker_territories"("broker_id", "area_name");

-- CreateIndex
CREATE INDEX "broker_commissions_broker_id_idx" ON "broker_commissions"("broker_id");

-- CreateIndex
CREATE INDEX "broker_commissions_sale_id_idx" ON "broker_commissions"("sale_id");

-- CreateIndex
CREATE INDEX "broker_commissions_invoice_id_idx" ON "broker_commissions"("invoice_id");

-- CreateIndex
CREATE INDEX "broker_commissions_status_idx" ON "broker_commissions"("status");

-- CreateIndex
CREATE INDEX "broker_commissions_accrued_date_idx" ON "broker_commissions"("accrued_date");

-- CreateIndex
CREATE UNIQUE INDEX "_MaterialTransferToPlant_AB_unique" ON "_MaterialTransferToPlant"("A", "B");

-- CreateIndex
CREATE INDEX "_MaterialTransferToPlant_B_index" ON "_MaterialTransferToPlant"("B");

-- CreateIndex
CREATE UNIQUE INDEX "_FactoryReceivingToPlant_AB_unique" ON "_FactoryReceivingToPlant"("A", "B");

-- CreateIndex
CREATE INDEX "_FactoryReceivingToPlant_B_index" ON "_FactoryReceivingToPlant"("B");

-- CreateIndex
CREATE INDEX "batches_status_idx" ON "batches"("status");

-- CreateIndex
CREATE INDEX "batches_received_date_idx" ON "batches"("received_date");

-- CreateIndex
CREATE INDEX "batches_deleted_at_idx" ON "batches"("deleted_at");

-- CreateIndex
CREATE INDEX "categories_name_idx" ON "categories"("name");

-- CreateIndex
CREATE INDEX "categories_is_active_idx" ON "categories"("is_active");

-- CreateIndex
CREATE INDEX "companies_name_idx" ON "companies"("name");

-- CreateIndex
CREATE INDEX "companies_is_active_idx" ON "companies"("is_active");

-- CreateIndex
CREATE INDEX "customers_customer_number_idx" ON "customers"("customer_number");

-- CreateIndex
CREATE INDEX "customers_name_idx" ON "customers"("name");

-- CreateIndex
CREATE INDEX "customers_is_active_idx" ON "customers"("is_active");

-- CreateIndex
CREATE INDEX "customers_deleted_at_idx" ON "customers"("deleted_at");

-- CreateIndex
CREATE INDEX "customers_default_broker_id_idx" ON "customers"("default_broker_id");

-- CreateIndex
CREATE INDEX "locations_name_idx" ON "locations"("name");

-- CreateIndex
CREATE INDEX "plants_plant_type_idx" ON "plants"("plant_type");

-- CreateIndex
CREATE INDEX "plants_status_idx" ON "plants"("status");

-- CreateIndex
CREATE INDEX "plants_name_idx" ON "plants"("name");

-- CreateIndex
CREATE INDEX "plants_code_idx" ON "plants"("code");

-- CreateIndex
CREATE INDEX "products_sku_idx" ON "products"("sku");

-- CreateIndex
CREATE INDEX "products_name_idx" ON "products"("name");

-- CreateIndex
CREATE INDEX "products_is_active_idx" ON "products"("is_active");

-- CreateIndex
CREATE INDEX "products_company_id_idx" ON "products"("company_id");

-- CreateIndex
CREATE INDEX "products_category_id_idx" ON "products"("category_id");

-- CreateIndex
CREATE UNIQUE INDEX "products_sku_company_id_key" ON "products"("sku", "company_id");

-- CreateIndex
CREATE INDEX "sales_warehouse_id_idx" ON "sales"("warehouse_id");

-- CreateIndex
CREATE INDEX "sales_broker_id_idx" ON "sales"("broker_id");

-- CreateIndex
CREATE INDEX "stock_ledgers_created_by_idx" ON "stock_ledgers"("created_by");

-- CreateIndex
CREATE INDEX "stock_ledgers_reference_id_idx" ON "stock_ledgers"("reference_id");

-- CreateIndex
CREATE INDEX "stock_ledgers_reference_type_idx" ON "stock_ledgers"("reference_type");

-- CreateIndex
CREATE INDEX "stock_ledgers_zone_id_idx" ON "stock_ledgers"("zone_id");

-- CreateIndex
CREATE INDEX "suppliers_name_idx" ON "suppliers"("name");

-- CreateIndex
CREATE INDEX "suppliers_is_active_idx" ON "suppliers"("is_active");

-- CreateIndex
CREATE INDEX "uoms_symbol_idx" ON "uoms"("symbol");

-- CreateIndex
CREATE INDEX "uoms_is_active_idx" ON "uoms"("is_active");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_custom_role_id_fkey" FOREIGN KEY ("custom_role_id") REFERENCES "custom_roles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_factoryReceivingId_fkey" FOREIGN KEY ("factoryReceivingId") REFERENCES "factory_receiving"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_materialRequestId_fkey" FOREIGN KEY ("materialRequestId") REFERENCES "material_requests"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_materialTransferId_fkey" FOREIGN KEY ("materialTransferId") REFERENCES "material_transfers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_productionOrderId_fkey" FOREIGN KEY ("productionOrderId") REFERENCES "production_orders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customers" ADD CONSTRAINT "customers_default_broker_id_fkey" FOREIGN KEY ("default_broker_id") REFERENCES "brokers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales" ADD CONSTRAINT "sales_warehouse_id_fkey" FOREIGN KEY ("warehouse_id") REFERENCES "warehouses"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales" ADD CONSTRAINT "sales_broker_id_fkey" FOREIGN KEY ("broker_id") REFERENCES "brokers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_payments" ADD CONSTRAINT "customer_payments_invoice_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "invoices"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "production_orders" ADD CONSTRAINT "production_orders_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "production_orders" ADD CONSTRAINT "production_orders_plantId_fkey" FOREIGN KEY ("plantId") REFERENCES "plants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "production_orders" ADD CONSTRAINT "production_orders_productId_fkey" FOREIGN KEY ("productId") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "production_orders" ADD CONSTRAINT "production_orders_productionLineId_fkey" FOREIGN KEY ("productionLineId") REFERENCES "production_lines"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "production_order_materials" ADD CONSTRAINT "production_order_materials_materialId_fkey" FOREIGN KEY ("materialId") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "production_order_materials" ADD CONSTRAINT "production_order_materials_productionOrderId_fkey" FOREIGN KEY ("productionOrderId") REFERENCES "production_orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "production_lines" ADD CONSTRAINT "production_lines_plantId_fkey" FOREIGN KEY ("plantId") REFERENCES "plants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "production_lines" ADD CONSTRAINT "production_lines_supervisor_id_fkey" FOREIGN KEY ("supervisor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "machines" ADD CONSTRAINT "machines_plantId_fkey" FOREIGN KEY ("plantId") REFERENCES "plants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "machines" ADD CONSTRAINT "machines_production_line_id_fkey" FOREIGN KEY ("production_line_id") REFERENCES "production_lines"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "machines" ADD CONSTRAINT "machines_supervisor_id_fkey" FOREIGN KEY ("supervisor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "maintenance_records" ADD CONSTRAINT "maintenance_records_assigned_to_id_fkey" FOREIGN KEY ("assigned_to_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "maintenance_records" ADD CONSTRAINT "maintenance_records_machineId_fkey" FOREIGN KEY ("machineId") REFERENCES "machines"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "material_requests" ADD CONSTRAINT "material_requests_approved_by_id_fkey" FOREIGN KEY ("approved_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "material_requests" ADD CONSTRAINT "material_requests_department_id_fkey" FOREIGN KEY ("department_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "material_requests" ADD CONSTRAINT "material_requests_fulfilled_by_id_fkey" FOREIGN KEY ("fulfilled_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "material_requests" ADD CONSTRAINT "material_requests_plantId_fkey" FOREIGN KEY ("plantId") REFERENCES "plants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "material_requests" ADD CONSTRAINT "material_requests_production_order_id_fkey" FOREIGN KEY ("production_order_id") REFERENCES "production_orders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "material_requests" ADD CONSTRAINT "material_requests_requested_by_id_fkey" FOREIGN KEY ("requested_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "material_requests" ADD CONSTRAINT "material_requests_warehouse_id_fkey" FOREIGN KEY ("warehouse_id") REFERENCES "warehouses"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "material_request_items" ADD CONSTRAINT "material_request_items_material_id_fkey" FOREIGN KEY ("material_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "material_request_items" ADD CONSTRAINT "material_request_items_material_request_id_fkey" FOREIGN KEY ("material_request_id") REFERENCES "material_requests"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "material_transfers" ADD CONSTRAINT "material_transfers_approved_by_id_fkey" FOREIGN KEY ("approved_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "material_transfers" ADD CONSTRAINT "material_transfers_received_by_id_fkey" FOREIGN KEY ("received_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "material_transfers" ADD CONSTRAINT "material_transfers_requested_by_id_fkey" FOREIGN KEY ("requested_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "material_transfers" ADD CONSTRAINT "material_transfers_transporter_id_fkey" FOREIGN KEY ("transporter_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "material_transfer_items" ADD CONSTRAINT "material_transfer_items_material_id_fkey" FOREIGN KEY ("material_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "material_transfer_items" ADD CONSTRAINT "material_transfer_items_material_transfer_id_fkey" FOREIGN KEY ("material_transfer_id") REFERENCES "material_transfers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "factory_receiving" ADD CONSTRAINT "factory_receiving_approved_by_id_fkey" FOREIGN KEY ("approved_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "factory_receiving" ADD CONSTRAINT "factory_receiving_completed_by_id_fkey" FOREIGN KEY ("completed_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "factory_receiving" ADD CONSTRAINT "factory_receiving_inspected_by_id_fkey" FOREIGN KEY ("inspected_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "factory_receiving" ADD CONSTRAINT "factory_receiving_material_transfer_id_fkey" FOREIGN KEY ("material_transfer_id") REFERENCES "material_transfers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "factory_receiving" ADD CONSTRAINT "factory_receiving_purchase_order_id_fkey" FOREIGN KEY ("purchase_order_id") REFERENCES "purchase_orders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "factory_receiving" ADD CONSTRAINT "factory_receiving_received_by_id_fkey" FOREIGN KEY ("received_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "factory_receiving" ADD CONSTRAINT "factory_receiving_supplier_id_fkey" FOREIGN KEY ("supplier_id") REFERENCES "suppliers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "factory_receiving" ADD CONSTRAINT "factory_receiving_warehouse_id_fkey" FOREIGN KEY ("warehouse_id") REFERENCES "warehouses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "factory_receiving_items" ADD CONSTRAINT "factory_receiving_items_factory_receiving_id_fkey" FOREIGN KEY ("factory_receiving_id") REFERENCES "factory_receiving"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "factory_receiving_items" ADD CONSTRAINT "factory_receiving_items_material_id_fkey" FOREIGN KEY ("material_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quality_inspections" ADD CONSTRAINT "quality_inspections_factory_receiving_item_id_fkey" FOREIGN KEY ("factory_receiving_item_id") REFERENCES "factory_receiving_items"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quality_inspections" ADD CONSTRAINT "quality_inspections_inspected_by_id_fkey" FOREIGN KEY ("inspected_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "financial_events" ADD CONSTRAINT "financial_events_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_ledgers" ADD CONSTRAINT "stock_ledgers_batch_id_fkey" FOREIGN KEY ("batch_id") REFERENCES "batches"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "stock_ledgers" ADD CONSTRAINT "stock_ledgers_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "stock_ledgers" ADD CONSTRAINT "stock_ledgers_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "stock_ledgers" ADD CONSTRAINT "stock_ledgers_warehouse_id_fkey" FOREIGN KEY ("warehouse_id") REFERENCES "warehouses"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "stock_ledgers" ADD CONSTRAINT "stock_ledgers_zone_id_fkey" FOREIGN KEY ("zone_id") REFERENCES "warehouse_zones"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "work_orders" ADD CONSTRAINT "work_orders_production_order_id_fkey" FOREIGN KEY ("production_order_id") REFERENCES "production_orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "work_orders" ADD CONSTRAINT "work_orders_assigned_to_id_fkey" FOREIGN KEY ("assigned_to_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "boms" ADD CONSTRAINT "boms_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bom_items" ADD CONSTRAINT "bom_items_bom_id_fkey" FOREIGN KEY ("bom_id") REFERENCES "boms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bom_items" ADD CONSTRAINT "bom_items_material_id_fkey" FOREIGN KEY ("material_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quality_control" ADD CONSTRAINT "quality_control_batch_id_fkey" FOREIGN KEY ("batch_id") REFERENCES "batches"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quality_control" ADD CONSTRAINT "quality_control_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quality_control" ADD CONSTRAINT "quality_control_inspected_by_id_fkey" FOREIGN KEY ("inspected_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "waste_management" ADD CONSTRAINT "waste_management_batch_id_fkey" FOREIGN KEY ("batch_id") REFERENCES "batches"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "waste_management" ADD CONSTRAINT "waste_management_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "waste_management" ADD CONSTRAINT "waste_management_plant_id_fkey" FOREIGN KEY ("plant_id") REFERENCES "plants"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "waste_management" ADD CONSTRAINT "waste_management_warehouse_id_fkey" FOREIGN KEY ("warehouse_id") REFERENCES "warehouses"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_sale_id_fkey" FOREIGN KEY ("sale_id") REFERENCES "sales"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "brokers" ADD CONSTRAINT "brokers_zone_id_fkey" FOREIGN KEY ("zone_id") REFERENCES "warehouse_zones"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "broker_products" ADD CONSTRAINT "broker_products_broker_id_fkey" FOREIGN KEY ("broker_id") REFERENCES "brokers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "broker_products" ADD CONSTRAINT "broker_products_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "broker_products" ADD CONSTRAINT "broker_products_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "broker_territories" ADD CONSTRAINT "broker_territories_broker_id_fkey" FOREIGN KEY ("broker_id") REFERENCES "brokers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "broker_commissions" ADD CONSTRAINT "broker_commissions_broker_id_fkey" FOREIGN KEY ("broker_id") REFERENCES "brokers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "broker_commissions" ADD CONSTRAINT "broker_commissions_sale_id_fkey" FOREIGN KEY ("sale_id") REFERENCES "sales"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "broker_commissions" ADD CONSTRAINT "broker_commissions_invoice_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "invoices"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_MaterialTransferToPlant" ADD CONSTRAINT "_MaterialTransferToPlant_A_fkey" FOREIGN KEY ("A") REFERENCES "material_transfers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_MaterialTransferToPlant" ADD CONSTRAINT "_MaterialTransferToPlant_B_fkey" FOREIGN KEY ("B") REFERENCES "plants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_FactoryReceivingToPlant" ADD CONSTRAINT "_FactoryReceivingToPlant_A_fkey" FOREIGN KEY ("A") REFERENCES "factory_receiving"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_FactoryReceivingToPlant" ADD CONSTRAINT "_FactoryReceivingToPlant_B_fkey" FOREIGN KEY ("B") REFERENCES "plants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
