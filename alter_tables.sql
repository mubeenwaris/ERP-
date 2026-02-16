-- Add broker columns to sales table
ALTER TABLE "public"."sales" ADD COLUMN IF NOT EXISTS "broker_id" TEXT;
ALTER TABLE "public"."sales" ADD COLUMN IF NOT EXISTS "broker_commission_rate" DECIMAL(5,2);

-- Add broker columns to customers table
ALTER TABLE "public"."customers" ADD COLUMN IF NOT EXISTS "default_broker_id" TEXT;
ALTER TABLE "public"."customers" ADD COLUMN IF NOT EXISTS "territory" TEXT;

-- Add foreign key constraints
DO $$ BEGIN
    ALTER TABLE "public"."sales" ADD CONSTRAINT "sales_broker_id_fkey" FOREIGN KEY ("broker_id") REFERENCES "public"."brokers"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TABLE "public"."customers" ADD CONSTRAINT "customers_default_broker_id_fkey" FOREIGN KEY ("default_broker_id") REFERENCES "public"."brokers"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Add indexes
CREATE INDEX IF NOT EXISTS "sales_broker_id_idx" ON "sales"("broker_id");
CREATE INDEX IF NOT EXISTS "customers_default_broker_id_idx" ON "customers"("default_broker_id");
