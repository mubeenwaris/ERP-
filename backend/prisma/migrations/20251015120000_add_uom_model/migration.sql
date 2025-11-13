-- CreateTable
CREATE TABLE "uoms" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "symbol" TEXT NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "uoms_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "uoms_symbol_key" ON "uoms"("symbol");

-- Add uom_id column as nullable first
ALTER TABLE "products" ADD COLUMN "uom_id" TEXT;

-- Update existing products to use 'pcs' UOM (only if it exists)
-- Note: For new tenants, UOMs will be seeded by the seeding service before products are created
UPDATE "products" SET "uom_id" = (SELECT id FROM "uoms" WHERE symbol = 'pcs' LIMIT 1) 
WHERE "uom_id" IS NULL 
AND EXISTS (SELECT 1 FROM "uoms" WHERE symbol = 'pcs');

-- Now make uom_id NOT NULL (only if all products have uom_id set, or if no products exist)
-- For new tenants, products will be created after UOMs are seeded, so this is safe
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM "products" WHERE "uom_id" IS NULL) THEN
    ALTER TABLE "products" ALTER COLUMN "uom_id" SET NOT NULL;
  END IF;
END $$;

-- AddForeignKey
ALTER TABLE "products" ADD CONSTRAINT "products_uom_id_fkey" FOREIGN KEY ("uom_id") REFERENCES "uoms"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
