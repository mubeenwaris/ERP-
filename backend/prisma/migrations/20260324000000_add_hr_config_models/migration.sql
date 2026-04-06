-- HR Configuration Models Migration
-- Creates HR configuration tables for tax rules, deduction rules, salary components, payroll, recruitment, and other HR settings

DO $$
BEGIN
    -- HR Configuration Enums
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'DeductionCalculationType') THEN
        CREATE TYPE "DeductionCalculationType" AS ENUM ('FIXED_AMOUNT', 'PERCENTAGE', 'FORMULA_BASED');
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'SalaryComponentKind') THEN
        CREATE TYPE "SalaryComponentKind" AS ENUM ('EARNING', 'DEDUCTION');
    END IF;

    -- Tax Rules
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_name = 'hr_tax_rules'
    ) THEN
        CREATE TABLE "hr_tax_rules" (
            "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            "country_code" TEXT NOT NULL,
            "name" TEXT NOT NULL,
            "slab_min" DECIMAL(12,2) NOT NULL,
            "slab_max" DECIMAL(12,2),
            "rate_percent" DECIMAL(5,2) NOT NULL,
            "is_active" BOOLEAN NOT NULL DEFAULT true,
            "effective_from" TIMESTAMPTZ NOT NULL,
            "effective_to" TIMESTAMPTZ,
            "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "created_by" UUID
        );

        CREATE INDEX "idx_hr_tax_rules_country_active" ON "hr_tax_rules" ("country_code", "is_active");
        CREATE INDEX "idx_hr_tax_rules_effective_dates" ON "hr_tax_rules" ("effective_from", "effective_to");
    END IF;

    -- Deduction Rules
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_name = 'hr_deduction_rules'
    ) THEN
        CREATE TABLE "hr_deduction_rules" (
            "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            "code" TEXT NOT NULL UNIQUE,
            "name" TEXT NOT NULL,
            "description" TEXT,
            "calculation_type" "DeductionCalculationType" NOT NULL,
            "amount" DECIMAL(12,2),
            "rate_percent" DECIMAL(5,2),
            "formula" TEXT,
            "is_active" BOOLEAN NOT NULL DEFAULT true,
            "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "created_by" UUID
        );

        CREATE INDEX "idx_hr_deduction_rules_code" ON "hr_deduction_rules" ("code");
        CREATE INDEX "idx_hr_deduction_rules_active" ON "hr_deduction_rules" ("is_active");
    END IF;

    -- Salary Components
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_name = 'hr_salary_components'
    ) THEN
        CREATE TABLE "hr_salary_components" (
            "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            "code" TEXT NOT NULL UNIQUE,
            "name" TEXT NOT NULL,
            "type" TEXT NOT NULL,
            "category" TEXT,
            "calculation_type" TEXT NOT NULL,
            "amount" DECIMAL(12,2),
            "percentage" DECIMAL(5,2),
            "formula" TEXT,
            "is_taxable" BOOLEAN NOT NULL DEFAULT true,
            "is_default" BOOLEAN NOT NULL DEFAULT false,
            "is_active" BOOLEAN NOT NULL DEFAULT true,
            "effective_from" TIMESTAMPTZ NOT NULL,
            "effective_to" TIMESTAMPTZ,
            "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "created_by" UUID
        );

        CREATE INDEX "idx_hr_salary_components_code" ON "hr_salary_components" ("code");
        CREATE INDEX "idx_hr_salary_components_active" ON "hr_salary_components" ("is_active");
        CREATE INDEX "idx_hr_salary_components_type" ON "hr_salary_components" ("type");
    END IF;

    -- Leave Policies
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_name = 'hr_leave_policies'
    ) THEN
        CREATE TABLE "hr_leave_policies" (
            "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            "leave_type_code" TEXT NOT NULL,
            "applicable_grade" TEXT,
            "days_per_year" INTEGER NOT NULL,
            "max_consecutive_days" INTEGER,
            "requires_approval" BOOLEAN NOT NULL DEFAULT true,
            "prorate_accrual" BOOLEAN NOT NULL DEFAULT true,
            "carry_forward_days" INTEGER DEFAULT 0,
            "is_active" BOOLEAN NOT NULL DEFAULT true,
            "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "created_by" UUID
        );

        CREATE INDEX "idx_hr_leave_policies_type_grade_active" ON "hr_leave_policies" ("leave_type_code", "applicable_grade", "is_active");
    END IF;

    -- Working Calendars
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_name = 'hr_working_calendars'
    ) THEN
        CREATE TABLE "hr_working_calendars" (
            "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            "name" TEXT NOT NULL,
            "year" INTEGER NOT NULL,
            "country_code" TEXT NOT NULL,
            "weekend_days" TEXT[] DEFAULT '{6,0}', -- Sunday=0, Saturday=6
            "holidays" JSONB,
            "is_active" BOOLEAN NOT NULL DEFAULT true,
            "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "created_by" UUID
        );

        CREATE INDEX "idx_hr_working_calendars_year_country" ON "hr_working_calendars" ("year", "country_code");
        CREATE INDEX "idx_hr_working_calendars_active" ON "hr_working_calendars" ("is_active");
    END IF;

    -- Salary Structures
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_name = 'hr_salary_structures'
    ) THEN
        CREATE TABLE "hr_salary_structures" (
            "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            "tenant_id" TEXT NOT NULL,
            "employee_id" UUID,
            "name" TEXT NOT NULL,
            "grade" TEXT,
            "base_salary" DECIMAL(12,2) NOT NULL,
            "is_active" BOOLEAN NOT NULL DEFAULT true,
            "effective_from" TIMESTAMPTZ NOT NULL,
            "effective_to" TIMESTAMPTZ,
            "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "created_by" UUID
        );

        CREATE INDEX "idx_hr_salary_structures_tenant_employee_active" ON "hr_salary_structures" ("tenant_id", "employee_id", "is_active");
    END IF;

    -- Salary Structure Components
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_name = 'hr_salary_structure_components'
    ) THEN
        CREATE TABLE "hr_salary_structure_components" (
            "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            "structure_id" UUID NOT NULL,
            "component_id" UUID NOT NULL,
            "amount" DECIMAL(12,2) NOT NULL,
            "type" "SalaryComponentKind" NOT NULL,
            "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "created_by" UUID
        );

        CREATE INDEX "idx_hr_salary_structure_components_structure" ON "hr_salary_structure_components" ("structure_id");
        CREATE INDEX "idx_hr_salary_structure_components_component" ON "hr_salary_structure_components" ("component_id");
    END IF;

    -- Payroll Runs
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_name = 'hr_payroll_runs'
    ) THEN
        CREATE TABLE "hr_payroll_runs" (
            "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            "tenant_id" TEXT NOT NULL,
            "year" INTEGER NOT NULL,
            "month" INTEGER NOT NULL,
            "department_id" UUID,
            "status" TEXT NOT NULL DEFAULT 'PENDING',
            "run_date" TIMESTAMPTZ NOT NULL,
            "total_employees" INTEGER DEFAULT 0,
            "total_gross_pay" DECIMAL(12,2) DEFAULT 0,
            "total_net_pay" DECIMAL(12,2) DEFAULT 0,
            "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "created_by" UUID
        );

        CREATE INDEX "idx_hr_payroll_runs_tenant_year_month" ON "hr_payroll_runs" ("tenant_id", "year", "month");
        CREATE INDEX "idx_hr_payroll_runs_department" ON "hr_payroll_runs" ("department_id");
    END IF;

    -- Payroll Employees
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_name = 'hr_payroll_employees'
    ) THEN
        CREATE TABLE "hr_payroll_employees" (
            "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            "tenant_id" TEXT NOT NULL,
            "payroll_run_id" UUID NOT NULL,
            "employee_id" UUID NOT NULL,
            "basic_salary" DECIMAL(12,2) NOT NULL,
            "gross_pay" DECIMAL(12,2) NOT NULL,
            "total_deductions" DECIMAL(12,2) NOT NULL DEFAULT 0,
            "net_pay" DECIMAL(12,2) NOT NULL,
            "status" TEXT NOT NULL DEFAULT 'PENDING',
            "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "created_by" UUID
        );

        CREATE INDEX "idx_hr_payroll_employees_tenant_run" ON "hr_payroll_employees" ("tenant_id", "payroll_run_id");
        CREATE INDEX "idx_hr_payroll_employees_employee" ON "hr_payroll_employees" ("employee_id");
    END IF;

    -- Payslips
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_name = 'hr_payslips'
    ) THEN
        CREATE TABLE "hr_payslips" (
            "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            "tenant_id" TEXT NOT NULL,
            "employee_id" UUID NOT NULL,
            "year" INTEGER NOT NULL,
            "month" INTEGER NOT NULL,
            "payslip_number" TEXT NOT NULL,
            "basic_salary" DECIMAL(12,2) NOT NULL,
            "gross_pay" DECIMAL(12,2) NOT NULL,
            "total_deductions" DECIMAL(12,2) NOT NULL DEFAULT 0,
            "net_pay" DECIMAL(12,2) NOT NULL,
            "pay_date" TIMESTAMPTZ,
            "status" TEXT NOT NULL DEFAULT 'DRAFT',
            "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "created_by" UUID
        );

        CREATE INDEX "idx_hr_payslips_tenant_year_month" ON "hr_payslips" ("tenant_id", "year", "month");
        CREATE INDEX "idx_hr_payslips_employee_year_month" ON "hr_payslips" ("employee_id", "year", "month");
    END IF;

    -- Job Requisitions
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_name = 'hr_job_requisitions'
    ) THEN
        CREATE TABLE "hr_job_requisitions" (
            "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            "tenant_id" TEXT NOT NULL,
            "title" TEXT NOT NULL,
            "description" TEXT,
            "department_id" UUID,
            "position_id" UUID,
            "grade" TEXT,
            "vacancies" INTEGER NOT NULL DEFAULT 1,
            "status" TEXT NOT NULL DEFAULT 'OPEN',
            "priority" TEXT NOT NULL DEFAULT 'MEDIUM',
            "closing_date" TIMESTAMPTZ,
            "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "created_by" UUID
        );

        CREATE INDEX "idx_hr_job_requisitions_tenant" ON "hr_job_requisitions" ("tenant_id");
        CREATE INDEX "idx_hr_job_requisitions_department" ON "hr_job_requisitions" ("department_id");
        CREATE INDEX "idx_hr_job_requisitions_position" ON "hr_job_requisitions" ("position_id");
        CREATE INDEX "idx_hr_job_requisitions_status" ON "hr_job_requisitions" ("status");
    END IF;

    -- Candidates
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_name = 'hr_candidates'
    ) THEN
        CREATE TABLE "hr_candidates" (
            "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            "tenant_id" TEXT NOT NULL,
            "first_name" TEXT NOT NULL,
            "last_name" TEXT NOT NULL,
            "email" TEXT NOT NULL,
            "phone" TEXT,
            "resume_url" TEXT,
            "skills" TEXT[],
            "experience_years" INTEGER,
            "expected_salary" DECIMAL(12,2),
            "status" TEXT NOT NULL DEFAULT 'ACTIVE',
            "source" TEXT,
            "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "created_by" UUID
        );

        CREATE INDEX "idx_hr_candidates_tenant" ON "hr_candidates" ("tenant_id");
        CREATE INDEX "idx_hr_candidates_email" ON "hr_candidates" ("email");
    END IF;

    -- Applications
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_name = 'hr_applications'
    ) THEN
        CREATE TABLE "hr_applications" (
            "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            "candidate_id" UUID NOT NULL,
            "requisition_id" UUID NOT NULL,
            "stage" TEXT NOT NULL DEFAULT 'APPLIED',
            "status" TEXT NOT NULL DEFAULT 'PENDING',
            "applied_date" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "notes" TEXT,
            "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "created_by" UUID
        );

        CREATE INDEX "idx_hr_applications_candidate" ON "hr_applications" ("candidate_id");
        CREATE INDEX "idx_hr_applications_requisition" ON "hr_applications" ("requisition_id");
        CREATE INDEX "idx_hr_applications_stage" ON "hr_applications" ("stage");
    END IF;

    -- Interviews
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_name = 'hr_interviews'
    ) THEN
        CREATE TABLE "hr_interviews" (
            "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            "application_id" UUID NOT NULL,
            "interviewer_id" UUID NOT NULL,
            "interview_type" TEXT NOT NULL,
            "interview_date" TIMESTAMPTZ NOT NULL,
            "duration_minutes" INTEGER,
            "location" TEXT,
            "meeting_link" TEXT,
            "feedback" TEXT,
            "rating" INTEGER,
            "status" TEXT NOT NULL DEFAULT 'SCHEDULED',
            "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "created_by" UUID
        );

        CREATE INDEX "idx_hr_interviews_application" ON "hr_interviews" ("application_id");
        CREATE INDEX "idx_hr_interviews_interviewer" ON "hr_interviews" ("interviewer_id");
        CREATE INDEX "idx_hr_interviews_date" ON "hr_interviews" ("interview_date");
    END IF;

    -- Offers
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_name = 'hr_offers'
    ) THEN
        CREATE TABLE "hr_offers" (
            "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            "tenant_id" TEXT NOT NULL,
            "application_id" UUID NOT NULL,
            "offer_date" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "salary_offered" DECIMAL(12,2) NOT NULL,
            "start_date" TIMESTAMPTZ,
            "status" TEXT NOT NULL DEFAULT 'PENDING',
            "expiry_date" TIMESTAMPTZ,
            "terms" TEXT,
            "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "created_by" UUID
        );

        CREATE INDEX "idx_hr_offers_tenant" ON "hr_offers" ("tenant_id");
        CREATE INDEX "idx_hr_offers_application" ON "hr_offers" ("application_id");
        CREATE INDEX "idx_hr_offers_status" ON "hr_offers" ("status");
    END IF;

END $$;
