-- HR Leave Management Models Migration
-- Creates leave types, balances, requests, approvals and adds LEAVE to attendance status.

DO $$
BEGIN
    -- Extend attendance status enum to support leave integration
    IF EXISTS (SELECT 1 FROM pg_type WHERE typname = 'AttendanceStatus') THEN
        IF NOT EXISTS (
            SELECT 1
            FROM pg_enum
            WHERE enumlabel = 'LEAVE'
              AND enumtypid = (SELECT oid FROM pg_type WHERE typname = 'AttendanceStatus')
        ) THEN
            ALTER TYPE "AttendanceStatus" ADD VALUE 'LEAVE';
        END IF;
    END IF;

    -- Leave enums
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'LeaveRequestStatus') THEN
        CREATE TYPE "LeaveRequestStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED');
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'LeaveApprovalStatus') THEN
        CREATE TYPE "LeaveApprovalStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');
    END IF;

    -- Leave types
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_name = 'hr_leave_types'
    ) THEN
        CREATE TABLE "hr_leave_types" (
            "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            "tenant_id" TEXT NOT NULL,
            "name" TEXT NOT NULL,
            "description" TEXT,
            "max_days_per_year" INTEGER NOT NULL,
            "carry_forward_allowed" BOOLEAN NOT NULL DEFAULT FALSE,
            "requires_approval" BOOLEAN NOT NULL DEFAULT TRUE,
            "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "created_by" TEXT
        );

        CREATE INDEX "idx_hr_leave_types_tenant_id" ON "hr_leave_types" ("tenant_id");
        CREATE INDEX "idx_hr_leave_types_name" ON "hr_leave_types" ("name");
    END IF;

    -- Leave balances
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_name = 'hr_leave_balances'
    ) THEN
        CREATE TABLE "hr_leave_balances" (
            "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            "tenant_id" TEXT NOT NULL,
            "employee_id" UUID NOT NULL,
            "leave_type_id" UUID NOT NULL,
            "total_days" INTEGER NOT NULL,
            "used_days" INTEGER NOT NULL,
            "remaining_days" INTEGER NOT NULL,
            "year" INTEGER NOT NULL,
            "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "created_by" TEXT
        );

        CREATE INDEX "idx_hr_leave_balances_tenant_year" ON "hr_leave_balances" ("tenant_id", "year");
        CREATE INDEX "idx_hr_leave_balances_employee_type_year" ON "hr_leave_balances" ("employee_id", "leave_type_id", "year");
        CREATE UNIQUE INDEX "uniq_hr_leave_balances_employee_type_year" ON "hr_leave_balances" ("employee_id", "leave_type_id", "year");
    END IF;

    -- Leave requests
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_name = 'hr_leave_requests'
    ) THEN
        CREATE TABLE "hr_leave_requests" (
            "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            "tenant_id" TEXT NOT NULL,
            "employee_id" UUID NOT NULL,
            "leave_type_id" UUID NOT NULL,
            "start_date" DATE NOT NULL,
            "end_date" DATE NOT NULL,
            "total_days" INTEGER NOT NULL,
            "reason" TEXT,
            "status" "LeaveRequestStatus" NOT NULL DEFAULT 'PENDING',
            "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "created_by" TEXT
        );

        CREATE INDEX "idx_hr_leave_requests_tenant_status" ON "hr_leave_requests" ("tenant_id", "status");
        CREATE INDEX "idx_hr_leave_requests_employee_dates" ON "hr_leave_requests" ("employee_id", "start_date", "end_date");
    END IF;

    -- Leave approvals
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_name = 'hr_leave_approvals'
    ) THEN
        CREATE TABLE "hr_leave_approvals" (
            "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            "tenant_id" TEXT NOT NULL,
            "leave_request_id" UUID NOT NULL,
            "approver_id" UUID NOT NULL,
            "approval_level" INTEGER NOT NULL,
            "status" "LeaveApprovalStatus" NOT NULL DEFAULT 'PENDING',
            "remarks" TEXT,
            "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "created_by" TEXT
        );

        CREATE INDEX "idx_hr_leave_approvals_tenant_status" ON "hr_leave_approvals" ("tenant_id", "status");
        CREATE INDEX "idx_hr_leave_approvals_request_level" ON "hr_leave_approvals" ("leave_request_id", "approval_level");
    END IF;

    -- Foreign keys
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'hr_leave_balances') THEN
        ALTER TABLE "hr_leave_balances"
            ADD CONSTRAINT "fk_hr_leave_balances_employee"
                FOREIGN KEY ("employee_id") REFERENCES "hr_employees"("id") ON DELETE CASCADE
                DEFERRABLE INITIALLY DEFERRED;

        ALTER TABLE "hr_leave_balances"
            ADD CONSTRAINT "fk_hr_leave_balances_leave_type"
                FOREIGN KEY ("leave_type_id") REFERENCES "hr_leave_types"("id") ON DELETE CASCADE
                DEFERRABLE INITIALLY DEFERRED;
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'hr_leave_requests') THEN
        ALTER TABLE "hr_leave_requests"
            ADD CONSTRAINT "fk_hr_leave_requests_employee"
                FOREIGN KEY ("employee_id") REFERENCES "hr_employees"("id") ON DELETE CASCADE
                DEFERRABLE INITIALLY DEFERRED;

        ALTER TABLE "hr_leave_requests"
            ADD CONSTRAINT "fk_hr_leave_requests_leave_type"
                FOREIGN KEY ("leave_type_id") REFERENCES "hr_leave_types"("id") ON DELETE CASCADE
                DEFERRABLE INITIALLY DEFERRED;
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'hr_leave_approvals') THEN
        ALTER TABLE "hr_leave_approvals"
            ADD CONSTRAINT "fk_hr_leave_approvals_request"
                FOREIGN KEY ("leave_request_id") REFERENCES "hr_leave_requests"("id") ON DELETE CASCADE
                DEFERRABLE INITIALLY DEFERRED;

        ALTER TABLE "hr_leave_approvals"
            ADD CONSTRAINT "fk_hr_leave_approvals_approver"
                FOREIGN KEY ("approver_id") REFERENCES "hr_employees"("id") ON DELETE CASCADE
                DEFERRABLE INITIALLY DEFERRED;
    END IF;
END $$;

