DO $$ BEGIN
    CREATE TYPE "CommissionStatus" AS ENUM ('PENDING', 'APPROVED', 'PAID', 'CANCELLED');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

CREATE TABLE "public"."broker_products" (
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

CREATE UNIQUE INDEX "broker_products_broker_id_product_id_key" ON "broker_products"("broker_id", "product_id");

CREATE TABLE "public"."broker_territories" (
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

CREATE UNIQUE INDEX "broker_territories_broker_id_area_name_key" ON "broker_territories"("broker_id", "area_name");

CREATE TABLE "public"."broker_commissions" (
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

ALTER TABLE "broker_products" ADD CONSTRAINT "broker_products_broker_id_fkey" FOREIGN KEY ("broker_id") REFERENCES "brokers"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "broker_territories" ADD CONSTRAINT "broker_territories_broker_id_fkey" FOREIGN KEY ("broker_id") REFERENCES "brokers"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "broker_commissions" ADD CONSTRAINT "broker_commissions_broker_id_fkey" FOREIGN KEY ("broker_id") REFERENCES "brokers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
