-- HR Core Models Migration
-- Creates core HR tables for employees, departments, positions, grades, org units,
-- employee history, and employee documents. Designed to be idempotent where possible.

DO $$
BEGIN
    -- Departments
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_name = 'hr_departments'
    ) THEN
        CREATE TABLE "hr_departments" (
            "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            "name" TEXT NOT NULL,
            "description" TEXT,
            "parent_department_id" UUID,
            "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "created_by" UUID
        );

        CREATE INDEX "idx_hr_departments_parent_department_id"
            ON "hr_departments" ("parent_department_id");

        CREATE INDEX "idx_hr_departments_name"
            ON "hr_departments" ("name");
    END IF;

    -- Positions
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_name = 'hr_positions'
    ) THEN
        CREATE TABLE "hr_positions" (
            "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            "title" TEXT NOT NULL,
            "description" TEXT,
            "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "created_by" UUID
        );

        CREATE INDEX "idx_hr_positions_title"
            ON "hr_positions" ("title");
    END IF;

    -- Grades
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_name = 'hr_grades'
    ) THEN
        CREATE TABLE "hr_grades" (
            "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            "name" TEXT NOT NULL,
            "level" INTEGER NOT NULL,
            "salary_band_min" DECIMAL(12,2) NOT NULL,
            "salary_band_max" DECIMAL(12,2) NOT NULL,
            "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "created_by" UUID
        );

        CREATE INDEX "idx_hr_grades_name" ON "hr_grades" ("name");
        CREATE INDEX "idx_hr_grades_level" ON "hr_grades" ("level");
    END IF;

    -- Org Units
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_name = 'hr_org_units'
    ) THEN
        CREATE TYPE "OrgUnitType" AS ENUM ('COMPANY', 'DIVISION', 'DEPARTMENT', 'TEAM', 'UNIT');

        CREATE TABLE "hr_org_units" (
            "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            "name" TEXT NOT NULL,
            "type" "OrgUnitType" NOT NULL,
            "parent_id" UUID,
            "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "created_by" UUID
        );

        CREATE INDEX "idx_hr_org_units_type" ON "hr_org_units" ("type");
        CREATE INDEX "idx_hr_org_units_parent_id" ON "hr_org_units" ("parent_id");
        CREATE INDEX "idx_hr_org_units_name" ON "hr_org_units" ("name");
    END IF;

    -- Employee-related enums
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'EmployeeStatus') THEN
        CREATE TYPE "EmployeeStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'TERMINATED', 'ONBOARDING');
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'EmployeeChangeType') THEN
        CREATE TYPE "EmployeeChangeType" AS ENUM (
            'DEPARTMENT',
            'POSITION',
            'GRADE',
            'ORG_UNIT',
            'MANAGER',
            'STATUS',
            'OTHER'
        );
    END IF;

    -- Employees
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_name = 'hr_employees'
    ) THEN
        CREATE TABLE "hr_employees" (
            "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            "employee_code" TEXT NOT NULL,
            "first_name" TEXT NOT NULL,
            "last_name" TEXT NOT NULL,
            "email" TEXT,
            "phone" TEXT,
            "date_of_joining" TIMESTAMPTZ NOT NULL,
            "status" "EmployeeStatus" NOT NULL DEFAULT 'ACTIVE',
            "department_id" UUID,
            "position_id" UUID,
            "grade_id" UUID,
            "org_unit_id" UUID,
            "manager_id" UUID,
            "user_id" TEXT,
            "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "created_by" UUID
        );

        CREATE UNIQUE INDEX "idx_hr_employees_employee_code" ON "hr_employees" ("employee_code");
        CREATE UNIQUE INDEX "idx_hr_employees_email" ON "hr_employees" ("email") WHERE email IS NOT NULL;
        CREATE INDEX "idx_hr_employees_department_id" ON "hr_employees" ("department_id");
        CREATE INDEX "idx_hr_employees_position_id" ON "hr_employees" ("position_id");
        CREATE INDEX "idx_hr_employees_grade_id" ON "hr_employees" ("grade_id");
        CREATE INDEX "idx_hr_employees_org_unit_id" ON "hr_employees" ("org_unit_id");
        CREATE INDEX "idx_hr_employees_manager_id" ON "hr_employees" ("manager_id");
        CREATE INDEX "idx_hr_employees_status" ON "hr_employees" ("status");
    END IF;

    -- Employee History
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_name = 'hr_employee_history'
    ) THEN
        CREATE TABLE "hr_employee_history" (
            "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            "employee_id" UUID NOT NULL,
            "change_type" "EmployeeChangeType" NOT NULL,
            "old_value" JSONB,
            "new_value" JSONB,
            "effective_date" TIMESTAMPTZ NOT NULL,
            "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "created_by" UUID
        );

        CREATE INDEX "idx_hr_employee_history_emp_type_date"
            ON "hr_employee_history" ("employee_id", "change_type", "effective_date");
    END IF;

    -- Employee Documents
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_name = 'hr_employee_documents'
    ) THEN
        CREATE TABLE "hr_employee_documents" (
            "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            "employee_id" UUID NOT NULL,
            "document_type" TEXT NOT NULL,
            "file_url" TEXT NOT NULL,
            "uploaded_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "created_by" UUID
        );

        CREATE INDEX "idx_hr_employee_documents_emp_type"
            ON "hr_employee_documents" ("employee_id", "document_type");
    END IF;

    -- Foreign keys (added separately to avoid issues if referenced tables don't exist yet)
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'hr_employees') THEN
        ALTER TABLE "hr_employees"
            ADD CONSTRAINT "fk_hr_employees_department"
                FOREIGN KEY ("department_id") REFERENCES "hr_departments"("id") ON DELETE SET NULL
                DEFERRABLE INITIALLY DEFERRED;

        ALTER TABLE "hr_employees"
            ADD CONSTRAINT "fk_hr_employees_position"
                FOREIGN KEY ("position_id") REFERENCES "hr_positions"("id") ON DELETE SET NULL
                DEFERRABLE INITIALLY DEFERRED;

        ALTER TABLE "hr_employees"
            ADD CONSTRAINT "fk_hr_employees_grade"
                FOREIGN KEY ("grade_id") REFERENCES "hr_grades"("id") ON DELETE SET NULL
                DEFERRABLE INITIALLY DEFERRED;

        ALTER TABLE "hr_employees"
            ADD CONSTRAINT "fk_hr_employees_org_unit"
                FOREIGN KEY ("org_unit_id") REFERENCES "hr_org_units"("id") ON DELETE SET NULL
                DEFERRABLE INITIALLY DEFERRED;

        ALTER TABLE "hr_employees"
            ADD CONSTRAINT "fk_hr_employees_manager"
                FOREIGN KEY ("manager_id") REFERENCES "hr_employees"("id") ON DELETE SET NULL
                DEFERRABLE INITIALLY DEFERRED;

        ALTER TABLE "hr_employees"
            ADD CONSTRAINT "fk_hr_employees_user"
                FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL
                DEFERRABLE INITIALLY DEFERRED;
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'hr_employee_history') THEN
        ALTER TABLE "hr_employee_history"
            ADD CONSTRAINT "fk_hr_employee_history_employee"
                FOREIGN KEY ("employee_id") REFERENCES "hr_employees"("id") ON DELETE CASCADE
                DEFERRABLE INITIALLY DEFERRED;
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'hr_employee_documents') THEN
        ALTER TABLE "hr_employee_documents"
            ADD CONSTRAINT "fk_hr_employee_documents_employee"
                FOREIGN KEY ("employee_id") REFERENCES "hr_employees"("id") ON DELETE CASCADE
                DEFERRABLE INITIALLY DEFERRED;
    END IF;

END $$;

