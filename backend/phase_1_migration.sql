-- Phase 1: Foundation Schema Changes

-- 1. Create ActorType enum
CREATE TYPE "ActorType" AS ENUM ('USER', 'SYSTEM', 'SUPER_ADMIN');

-- 2. Create FinancialEventType enum
CREATE TYPE "FinancialEventType" AS ENUM ('REVENUE', 'COST_PURCHASE', 'COST_PRODUCTION', 'COST_WASTE', 'COST_ADJUSTMENT');

-- 3. Update TransactionType enum (add new values)
ALTER TYPE "TransactionType" ADD VALUE IF NOT EXISTS 'SALE';
ALTER TYPE "TransactionType" ADD VALUE IF NOT EXISTS 'PURCHASE';
ALTER TYPE "TransactionType" ADD VALUE IF NOT EXISTS 'WASTE';
ALTER TYPE "TransactionType" ADD VALUE IF NOT EXISTS 'PRODUCTION';

-- 4. Modify AuditLog table
ALTER TABLE "audit_logs" ADD COLUMN IF NOT EXISTS "actor_id" TEXT NOT NULL DEFAULT 'SYSTEM';
ALTER TABLE "audit_logs" ADD COLUMN IF NOT EXISTS "actor_type" "ActorType" NOT NULL DEFAULT 'USER';
ALTER TABLE "audit_logs" ALTER COLUMN "user_id" DROP NOT NULL;
ALTER TABLE "audit_logs" ALTER COLUMN "action" TYPE TEXT;

-- 5. Add custom_role_id to users table
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "custom_role_id" TEXT;
ALTER TABLE "users" ADD CONSTRAINT "users_custom_role_id_fkey" 
  FOREIGN KEY ("custom_role_id") REFERENCES "custom_roles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- 6. Create FinancialEvent table
CREATE TABLE IF NOT EXISTS "financial_events" (
    "id" TEXT NOT NULL,
    "type" "FinancialEventType" NOT NULL,
    "amount" DECIMAL(19,4) NOT NULL,
    "product_id" TEXT,
    "reference_type" TEXT NOT NULL,
    "reference_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "financial_events_pkey" PRIMARY KEY ("id")
);

-- 7. Add foreign key for FinancialEvent
ALTER TABLE "financial_events" ADD CONSTRAINT "financial_events_product_id_fkey" 
  FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- 8. Create indexes for FinancialEvent
CREATE INDEX IF NOT EXISTS "financial_events_type_idx" ON "financial_events"("type");
CREATE INDEX IF NOT EXISTS "financial_events_reference_id_idx" ON "financial_events"("reference_id");
CREATE INDEX IF NOT EXISTS "financial_events_created_at_idx" ON "financial_events"("created_at");

-- Migration complete
SELECT 'Phase 1 migration completed successfully!' AS status;
