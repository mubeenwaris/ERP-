-- Manually add PLANNED status to ProductionOrderStatus enum
ALTER TYPE "ProductionOrderStatus" ADD VALUE IF NOT EXISTS 'PLANNED';

