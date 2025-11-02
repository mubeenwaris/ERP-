-- CreateEnum
CREATE TYPE "CashTransactionType" AS ENUM ('OPENING', 'CASH_SALE', 'PAYMENT_OUT', 'REFUND', 'ADJUSTMENT', 'CLOSING');

-- CreateEnum
CREATE TYPE "CashCountStatus" AS ENUM ('OPEN', 'COUNTED', 'APPROVED', 'DISPUTED');

-- CreateTable
CREATE TABLE "cash_in_hand" (
    "id" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "location_id" TEXT NOT NULL,
    "opening_balance" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "closing_balance" DECIMAL(10,2),
    "expected_closing" DECIMAL(10,2),
    "actual_count" DECIMAL(10,2),
    "variance" DECIMAL(10,2),
    "notes" TEXT,
    "counted_by" TEXT NOT NULL,
    "counted_at" TIMESTAMP(3) NOT NULL,
    "approved_by" TEXT,
    "approved_at" TIMESTAMP(3),
    "status" "CashCountStatus" NOT NULL DEFAULT 'OPEN',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cash_in_hand_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cash_transactions" (
    "id" TEXT NOT NULL,
    "cash_in_hand_id" TEXT,
    "location_id" TEXT NOT NULL,
    "type" "CashTransactionType" NOT NULL,
    "amount" DECIMAL(10,2) NOT NULL,
    "description" TEXT,
    "reference" TEXT,
    "reference_type" TEXT,
    "transaction_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processed_by" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "cash_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "cash_in_hand_location_id_date_key" ON "cash_in_hand"("location_id", "date");

-- AddForeignKey
ALTER TABLE "cash_in_hand" ADD CONSTRAINT "cash_in_hand_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cash_in_hand" ADD CONSTRAINT "cash_in_hand_counted_by_fkey" FOREIGN KEY ("counted_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cash_in_hand" ADD CONSTRAINT "cash_in_hand_approved_by_fkey" FOREIGN KEY ("approved_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cash_transactions" ADD CONSTRAINT "cash_transactions_cash_in_hand_id_fkey" FOREIGN KEY ("cash_in_hand_id") REFERENCES "cash_in_hand"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cash_transactions" ADD CONSTRAINT "cash_transactions_processed_by_fkey" FOREIGN KEY ("processed_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
