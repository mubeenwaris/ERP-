-- CreateEnum
CREATE TYPE "OpeningBalanceType" AS ENUM ('RECEIVABLE', 'PAYABLE');

-- AlterTable
ALTER TABLE "customers" ADD COLUMN "opening_balance_amount" DECIMAL(12,2),
ADD COLUMN "opening_balance_type" "OpeningBalanceType",
ADD COLUMN "opening_balance_date" TIMESTAMP(3),
ADD COLUMN "opening_balance_note" TEXT,
ADD COLUMN "opening_balance_created_by" TEXT;

-- AddForeignKey
ALTER TABLE "customers" ADD CONSTRAINT "customers_opening_balance_created_by_fkey" FOREIGN KEY ("opening_balance_created_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

