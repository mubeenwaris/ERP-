-- AlterTable
-- Add opening balance columns to suppliers table
-- Note: OpeningBalanceType enum was already created in migration 20251121000002_add_customer_opening_balance_columns
ALTER TABLE "suppliers" ADD COLUMN "opening_balance_amount" DECIMAL(12,2),
ADD COLUMN "opening_balance_type" "OpeningBalanceType",
ADD COLUMN "opening_balance_date" TIMESTAMP(3),
ADD COLUMN "opening_balance_note" TEXT,
ADD COLUMN "opening_balance_created_by" TEXT;

-- AddForeignKey
ALTER TABLE "suppliers" ADD CONSTRAINT "suppliers_opening_balance_created_by_fkey" FOREIGN KEY ("opening_balance_created_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

