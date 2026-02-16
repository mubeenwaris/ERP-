CREATE TABLE IF NOT EXISTS "supplier_transactions" (
    "id" TEXT NOT NULL,
    "supplier_id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "type" TEXT NOT NULL,
    "reference" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "debit" DECIMAL(12,2) NOT NULL,
    "credit" DECIMAL(12,2) NOT NULL,
    "notes" TEXT,
    "created_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "supplier_transactions_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "supplier_transactions_supplier_id_idx" ON "supplier_transactions"("supplier_id");

CREATE INDEX IF NOT EXISTS "supplier_transactions_date_idx" ON "supplier_transactions"("date");

DO $$ BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'supplier_transactions_supplier_id_fkey'
    ) THEN
        ALTER TABLE "supplier_transactions" ADD CONSTRAINT "supplier_transactions_supplier_id_fkey" FOREIGN KEY ("supplier_id") REFERENCES "suppliers"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

