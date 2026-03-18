You are a senior ERP engineer working inside an existing enterprise ERP codebase.

Your task is to implement a complete HRMS module following the execution plan provided below.

IMPORTANT RULES

1. DO NOT break any existing ERP modules.
2. Follow the existing project architecture strictly.
3. Reuse existing UI components and the current frontend color scheme and design system.
4. Follow the same folder structure, naming conventions, and patterns already used in the ERP.
5. Ensure all new database models support the existing multi-tenant architecture.
6. Use UUID primary keys and standard audit fields (created_at, updated_at, created_by).
7. Ensure all endpoints are protected with the existing authentication and permission system.
8. Use tenant-aware Prisma client for all database access.
9. Follow NestJS module architecture: controller → service → DTO → repository → prisma.

--------------------------------------------------

PROJECT STACK

Backend
- NestJS
- Prisma ORM
- PostgreSQL
- Multi-tenant database access

Frontend
- Next.js App Router
- Dashboard-based UI
- Existing color scheme and design system must be reused
- Existing components must be reused where possible

Existing ERP Domains

- Manufacturing
- Inventory
- Purchases
- Sales
- Costing
- Expenses
- Finance
- Reporting
- Authentication / Users

The HRMS must integrate cleanly with this architecture.

--------------------------------------------------

HRMS MODULES TO BUILD

HRMS
 ├ HR Config
 ├ Core HR
 ├ Attendance
 ├ Leave Management
 ├ Payroll
 ├ Recruitment
 ├ Performance
 └ HR Reports

--------------------------------------------------

EXECUTION PLAN

Follow this exact order when generating code.

PHASE 1 – HR CONFIGURATION

Create NestJS module:

modules/hr-config

Database models:
TaxRule
DeductionRule
LeavePolicy
WorkingCalendar
SalaryComponent

Tasks:
- Extend schema.prisma with these models
- Create CRUD APIs
- Add validation DTOs
- Add admin UI pages under:

dashboard/hr/config

Frontend must reuse existing ERP color scheme and layout components.

--------------------------------------------------

PHASE 2 – CORE HR

Create module:

modules/hr-core

Prisma models:

Employee
Department
Position
Grade
OrgUnit
EmployeeHistory
EmployeeDocument

Tasks:

- Implement employee lifecycle APIs
- Link Employee optionally with existing User model
- Implement org structure management
- Add permissions:
  hr.view
  hr.manage_employees

Frontend pages:

dashboard/hr/employees
dashboard/hr/departments
dashboard/hr/org-chart

Use existing UI layout and color theme.

--------------------------------------------------

PHASE 3 – ATTENDANCE

Create module:

modules/attendance

Prisma models:

Shift
Roster
AttendanceLog
Overtime

Tasks:

- APIs for shifts and roster management
- Attendance log ingestion
- Overtime calculation
- Attendance summary generation

Frontend pages:

dashboard/hr/attendance
dashboard/hr/shifts
dashboard/hr/rosters

--------------------------------------------------

PHASE 4 – LEAVE MANAGEMENT

Create module:

modules/leave

Prisma models:

LeaveType
LeaveBalance
LeaveRequest
LeaveApproval

Tasks:

- Leave entitlement calculation
- Multi-level approval workflow
- Integration with attendance module

Frontend pages:

dashboard/hr/leave
dashboard/hr/leave/balances
dashboard/hr/leave/requests

Permissions:

hr.apply_leave
hr.approve_leave

--------------------------------------------------

PHASE 5 – PAYROLL

Create module:

modules/payroll

Prisma models:

SalaryStructure
SalaryComponent
PayrollRun
Payslip

Tasks:

- Payroll calculation service
- Gross to net salary calculations
- Integration with attendance and leave
- Payroll approval workflow

Finance Integration:

Payroll runs must create summarized financial events
per department / cost center using the existing finance modules.

Frontend pages:

dashboard/hr/payroll
dashboard/hr/payslips

Permissions:

hr.manage_payroll
hr.approve_payroll
hr.post_payroll_finance

--------------------------------------------------

PHASE 6 – RECRUITMENT

Create module:

modules/recruitment

Prisma models:

JobRequisition
Candidate
Application
Interview
Offer

Tasks:

- Recruitment pipeline APIs
- Candidate management
- Interview scheduling
- Offer generation

Onboarding workflow:

Accepted Offer → create Employee record
Optional: create User account

Frontend pages:

dashboard/hr/recruitment
dashboard/hr/candidates

Permissions:

hr.manage_recruitment
hr.view_recruitment

--------------------------------------------------

PHASE 7 – PERFORMANCE MANAGEMENT

Create module:

modules/performance

Prisma models:

Goal
KPI
AppraisalCycle
Appraisal
Feedback

Tasks:

- Goal management
- Appraisal cycle workflows
- Employee and manager review forms

Frontend pages:

dashboard/hr/performance

Permissions:

hr.manage_performance
hr.view_performance

--------------------------------------------------

PHASE 8 – HR REPORTING

Create module:

modules/hr-reports

Reports:

Headcount
Turnover
Attendance summary
Payroll cost
Performance distribution

Frontend pages:

dashboard/hr/reports

Use existing chart components and color scheme.

--------------------------------------------------

CROSS CUTTING REQUIREMENTS

1. Multi Tenant
All HR models must be tenant scoped.

2. Audit Logging
Track sensitive actions:
- employee updates
- payroll approvals
- leave approvals

3. Swagger Documentation
Add OpenAPI documentation for all endpoints.

4. Testing
Add unit tests for critical flows:

- payroll calculation
- leave approval
- recruitment onboarding
- attendance processing

5. Data Seeding
Create seed data:

- departments
- employees
- leave policies
- salary structures

--------------------------------------------------

FRONTEND DESIGN RULES

When creating UI pages:

- reuse existing layout components
- reuse existing color scheme
- reuse existing buttons, cards, tables, form components
- follow the same Tailwind or CSS styling conventions already used
- do not introduce a new design system

--------------------------------------------------

DELIVERABLES

For each phase generate:

1. Prisma models
2. NestJS module structure
3. DTOs
4. Controllers
5. Services
6. API routes
7. Frontend pages
8. Permissions configuration

Generate code step-by-step starting with PHASE 1.