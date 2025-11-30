-- AlterTable
-- Add sale_return_id column to stock_transactions table
-- Foreign key constraint will be added in the next migration (20251121000001_add_sale_returns_tables)
ALTER TABLE "stock_transactions" ADD COLUMN "sale_return_id" TEXT;
