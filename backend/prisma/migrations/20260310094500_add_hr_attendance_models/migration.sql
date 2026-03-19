-- HR Attendance Models Migration
-- Creates shift, roster, attendance log, and overtime tables for HR attendance.

DO $$
BEGIN
    -- Attendance enums
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'AttendanceSource') THEN
        CREATE TYPE "AttendanceSource" AS ENUM ('MANUAL', 'BIOMETRIC', 'API');
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'AttendanceStatus') THEN
        CREATE TYPE "AttendanceStatus" AS ENUM ('PRESENT', 'ABSENT', 'LATE', 'HALF_DAY');
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'OvertimeApprovalStatus') THEN
        CREATE TYPE "OvertimeApprovalStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');
    END IF;

    -- Shifts
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_name = 'hr_shifts'
    ) THEN
        CREATE TABLE "hr_shifts" (
            "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            "tenant_id" TEXT NOT NULL,
            "name" TEXT NOT NULL,
            "start_time" TIMESTAMPTZ NOT NULL,
            "end_time" TIMESTAMPTZ NOT NULL,
            "grace_period_minutes" INTEGER NOT NULL,
            "break_minutes" INTEGER NOT NULL,
            "is_night_shift" BOOLEAN NOT NULL DEFAULT FALSE,
            "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "created_by" TEXT
        );

        CREATE INDEX "idx_hr_shifts_tenant_id" ON "hr_shifts" ("tenant_id");
        CREATE INDEX "idx_hr_shifts_name" ON "hr_shifts" ("name");
    END IF;

    -- Rosters
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_name = 'hr_rosters'
    ) THEN
        CREATE TABLE "hr_rosters" (
            "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            "tenant_id" TEXT NOT NULL,
            "employee_id" UUID NOT NULL,
            "shift_id" UUID NOT NULL,
            "date" DATE NOT NULL,
            "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "created_by" TEXT
        );

        CREATE INDEX "idx_hr_rosters_tenant_id_date" ON "hr_rosters" ("tenant_id", "date");
        CREATE INDEX "idx_hr_rosters_employee_date" ON "hr_rosters" ("employee_id", "date");
        CREATE UNIQUE INDEX "uniq_hr_rosters_employee_date" ON "hr_rosters" ("employee_id", "date");
    END IF;

    -- Attendance logs
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_name = 'hr_attendance_logs'
    ) THEN
        CREATE TABLE "hr_attendance_logs" (
            "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            "tenant_id" TEXT NOT NULL,
            "employee_id" UUID NOT NULL,
            "check_in_time" TIMESTAMPTZ,
            "check_out_time" TIMESTAMPTZ,
            "source" "AttendanceSource" NOT NULL DEFAULT 'MANUAL',
            "status" "AttendanceStatus" NOT NULL DEFAULT 'PRESENT',
            "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "created_by" TEXT
        );

        CREATE INDEX "idx_hr_attendance_logs_tenant_id" ON "hr_attendance_logs" ("tenant_id");
        CREATE INDEX "idx_hr_attendance_logs_employee_checkin" ON "hr_attendance_logs" ("employee_id", "check_in_time");
    END IF;

    -- Overtime
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_name = 'hr_overtimes'
    ) THEN
        CREATE TABLE "hr_overtimes" (
            "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            "tenant_id" TEXT NOT NULL,
            "employee_id" UUID NOT NULL,
            "date" DATE NOT NULL,
            "overtime_minutes" INTEGER NOT NULL,
            "approved_by" TEXT,
            "approval_status" "OvertimeApprovalStatus" NOT NULL DEFAULT 'PENDING',
            "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "created_by" TEXT
        );

        CREATE INDEX "idx_hr_overtimes_tenant_date" ON "hr_overtimes" ("tenant_id", "date");
        CREATE INDEX "idx_hr_overtimes_employee_date" ON "hr_overtimes" ("employee_id", "date");
        CREATE UNIQUE INDEX "uniq_hr_overtimes_employee_date" ON "hr_overtimes" ("employee_id", "date");
    END IF;

    -- Foreign keys
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'hr_rosters') THEN
        ALTER TABLE "hr_rosters"
            ADD CONSTRAINT "fk_hr_rosters_employee"
                FOREIGN KEY ("employee_id") REFERENCES "hr_employees"("id") ON DELETE CASCADE
                DEFERRABLE INITIALLY DEFERRED;

        ALTER TABLE "hr_rosters"
            ADD CONSTRAINT "fk_hr_rosters_shift"
                FOREIGN KEY ("shift_id") REFERENCES "hr_shifts"("id") ON DELETE CASCADE
                DEFERRABLE INITIALLY DEFERRED;
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'hr_attendance_logs') THEN
        ALTER TABLE "hr_attendance_logs"
            ADD CONSTRAINT "fk_hr_attendance_logs_employee"
                FOREIGN KEY ("employee_id") REFERENCES "hr_employees"("id") ON DELETE CASCADE
                DEFERRABLE INITIALLY DEFERRED;
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'hr_overtimes') THEN
        ALTER TABLE "hr_overtimes"
            ADD CONSTRAINT "fk_hr_overtimes_employee"
                FOREIGN KEY ("employee_id") REFERENCES "hr_employees"("id") ON DELETE CASCADE
                DEFERRABLE INITIALLY DEFERRED;
    END IF;

END $$;

