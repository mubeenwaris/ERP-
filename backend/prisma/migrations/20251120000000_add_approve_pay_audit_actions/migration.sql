-- AlterEnum
-- This migration adds APPROVE and PAY values to the AuditAction enum.
ALTER TYPE "AuditAction" ADD VALUE 'APPROVE';
ALTER TYPE "AuditAction" ADD VALUE 'PAY';

