# 📋 Employee Management System - Detailed Implementation Plan (Simplified Structure)

## 🎯 Overview

### Purpose
Employee management system with:
- Complete CRUD operations for employees
- Manual attendance tracking
- Salary and payroll processing with employee ledger
- Leave management (requests, approvals, balances)
- Reports for all modules

### Core Principles
- **Manual Operations**: All operations can be done manually
- **Employee Ledger**: Transaction-based ledger for salary tracking
- **Simple but Complete**: Simplified structure with full functionality
- **User-Friendly**: Intuitive UI for daily operations

---

## 🗄️ Database Schema Design (6 Core Models)

### 1. Employee Model
```prisma
model Employee {
  id                    String   @id @default(uuid())
  userId                String   @unique @map("user_id")
  
  // Employee Identification
  employeeNumber        String   @unique @map("employee_number")
  
  // Personal Information
  dateOfBirth           DateTime? @map("date_of_birth")
  gender                String?
  nationality           String?
  cnic                  String?  @unique
  passportNumber        String?  @map("passport_number")
  bloodGroup            String?  @map("blood_group")
  currentAddress        String?  @map("current_address")
  permanentAddress      String?  @map("permanent_address")
  
  // Employment Details
  joiningDate           DateTime @map("joining_date")
  employmentType        EmploymentType @map("employment_type")
  departmentId          String?  @map("department_id")
  designation           String?
  reportingManagerId    String?  @map("reporting_manager_id")
  employmentStatus      EmploymentStatus @default(ACTIVE) @map("employment_status")
  terminationDate       DateTime? @map("termination_date")
  terminationReason     String?  @map("termination_reason")
  
  // Salary Information
  baseSalary            Float?   @map("base_salary")
  currency              String   @default("PKR")
  
  // Emergency Contacts (stored as JSON for simplicity)
  emergencyContacts     Json?    @map("emergency_contacts")
  // Format: [{name: "John Doe", relationship: "Father", phone: "1234567890", isPrimary: true}]
  
  // Relations
  user                  User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  department            Department? @relation(fields: [departmentId], references: [id])
  reportingManager      Employee? @relation("EmployeeManager", fields: [reportingManagerId], references: [id])
  teamMembers           Employee[] @relation("EmployeeManager")
  attendances           Attendance[]
  leaveRequests         LeaveRequest[]
  payrollRecords        PayrollRecord[]
  ledgerTransactions    LedgerTransaction[]
  
  createdAt             DateTime @default(now()) @map("created_at")
  updatedAt             DateTime @updatedAt @map("updated_at")
  
  @@index([employeeNumber])
  @@index([userId])
  @@index([departmentId])
  @@index([reportingManagerId])
  @@index([employmentStatus])
  @@map("employees")
}

enum EmploymentType {
  FULL_TIME
  PART_TIME
  CONTRACT
  INTERN
}

enum EmploymentStatus {
  ACTIVE
  ON_LEAVE
  TERMINATED
  RESIGNED
  SUSPENDED
}
```

**Key Points:**
- Emergency contacts stored as JSON (no separate table)
- Department relation for filtering/reporting
- Reporting manager relation for hierarchy
- All employee info in one model

---

### 2. Department Model
```prisma
model Department {
  id            String   @id @default(uuid())
  name          String   @unique
  code          String?  @unique
  description   String?
  isActive      Boolean  @default(true) @map("is_active")
  
  employees     Employee[]
  
  createdAt     DateTime @default(now()) @map("created_at")
  updatedAt     DateTime @updatedAt @map("updated_at")
  
  @@index([isActive])
  @@map("departments")
}
```

**Key Points:**
- Simple structure (no hierarchy initially)
- Can add hierarchy later if needed
- Code for quick reference

---

### 3. Attendance Model
```prisma
model Attendance {
  id              String   @id @default(uuid())
  employeeId      String   @map("employee_id")
  date            DateTime @db.Date
  clockIn         DateTime? @map("clock_in")
  clockOut        DateTime? @map("clock_out")
  breakStart      DateTime? @map("break_start")
  breakEnd        DateTime? @map("break_end")
  totalHours      Float?   @map("total_hours")
  overtimeHours   Float?   @map("overtime_hours")
  status          AttendanceStatus
  locationId      String?  @map("location_id")
  notes           String?
  markedBy        String?  @map("marked_by")
  
  employee        Employee @relation(fields: [employeeId], references: [id], onDelete: Cascade)
  location        Location? @relation(fields: [locationId], references: [id])
  markedByUser    User?     @relation(fields: [markedBy], references: [id])
  
  createdAt       DateTime @default(now()) @map("created_at")
  updatedAt       DateTime @updatedAt @map("updated_at")
  
  @@unique([employeeId, date])
  @@index([employeeId, date])
  @@index([date])
  @@index([status])
  @@map("attendances")
}

enum AttendanceStatus {
  PRESENT
  ABSENT
  LATE
  HALF_DAY
  ON_LEAVE
  HOLIDAY
}
```

**Key Points:**
- One record per employee per day
- Supports clock in/out and breaks
- Auto-calculate total hours and overtime
- Track who marked attendance

---

### 4. LeaveRequest Model
```prisma
model LeaveRequest {
  id              String   @id @default(uuid())
  employeeId      String   @map("employee_id")
  leaveType       LeaveType @map("leave_type")
  startDate       DateTime @map("start_date")
  endDate         DateTime @map("end_date")
  totalDays       Int      @map("total_days")
  reason          String?
  status          LeaveRequestStatus @default(PENDING)
  approvedBy      String?  @map("approved_by")
  approvedAt      DateTime? @map("approved_at")
  rejectionReason String?  @map("rejection_reason")
  appliedAt       DateTime @default(now()) @map("applied_at")
  
  employee        Employee @relation(fields: [employeeId], references: [id], onDelete: Cascade)
  approver        User?    @relation(fields: [approvedBy], references: [id])
  
  createdAt       DateTime @default(now()) @map("created_at")
  updatedAt       DateTime @updatedAt @map("updated_at")
  
  @@index([employeeId])
  @@index([status])
  @@index([startDate, endDate])
  @@index([leaveType])
  @@map("leave_requests")
}

enum LeaveType {
  ANNUAL
  SICK
  CASUAL
  MATERNITY
  PATERNITY
  UNPAID
  EMERGENCY
}

enum LeaveRequestStatus {
  PENDING
  APPROVED
  REJECTED
  CANCELLED
}
```

**Key Points:**
- Leave balance calculated on-the-fly (no separate model)
- Track approval workflow
- Support multiple leave types

**Leave Balance Calculation Logic:**
```typescript
// Calculate leave balance dynamically
function calculateLeaveBalance(employeeId: string, leaveType: string, year: number) {
  // Get all approved leaves of this type for the year
  const approvedLeaves = await prisma.leaveRequest.findMany({
    where: {
      employeeId,
      leaveType,
      status: 'APPROVED',
      startDate: { gte: new Date(year, 0, 1) },
      endDate: { lte: new Date(year, 11, 31) }
    }
  });
  
  const usedDays = approvedLeaves.reduce((sum, leave) => sum + leave.totalDays, 0);
  
  // Default total days (can be configured per employee/leave type)
  const totalDays = getDefaultLeaveDays(leaveType, employeeId);
  
  return {
    totalDays,
    usedDays,
    remainingDays: totalDays - usedDays
  };
}
```

---

### 5. PayrollRecord Model
```prisma
model PayrollRecord {
  id              String   @id @default(uuid())
  employeeId      String   @map("employee_id")
  month           Int      // 1-12
  year            Int
  baseSalary      Float    @map("base_salary")
  allowances      Json     // {medical: 5000, transport: 3000, meal: 2000, housing: 10000}
  deductions      Json     // {tax: 2000, providentFund: 1000, loan: 5000, other: 1000}
  totalAllowances Float    @map("total_allowances")
  totalDeductions Float    @map("total_deductions")
  netSalary       Float    @map("net_salary")
  status          PayrollStatus @default(DRAFT)
  paidDate        DateTime? @map("paid_date")
  paymentMethod   String?  @map("payment_method")
  referenceNumber String?  @map("reference_number")
  notes           String?
  processedBy     String?  @map("processed_by")
  
  employee        Employee @relation(fields: [employeeId], references: [id], onDelete: Cascade)
  processor       User?    @relation(fields: [processedBy], references: [id])
  ledgerTransactions LedgerTransaction[]
  
  createdAt       DateTime @default(now()) @map("created_at")
  updatedAt       DateTime @updatedAt @map("updated_at")
  
  @@unique([employeeId, month, year])
  @@index([employeeId])
  @@index([month, year])
  @@index([status])
  @@map("payroll_records")
}

enum PayrollStatus {
  DRAFT
  FINALIZED
  PAID
  CANCELLED
}
```

**Key Points:**
- One payroll per employee per month/year
- Allowances and deductions as JSON
- Auto-calculate totals
- Status workflow: DRAFT → FINALIZED → PAID

---

### 6. LedgerTransaction Model
```prisma
model LedgerTransaction {
  id              String   @id @default(uuid())
  employeeId      String   @map("employee_id")
  date            DateTime
  type            LedgerTransactionType
  description     String
  credit          Float?   // Money coming in (salary, allowances, bonus)
  debit           Float?   // Money going out (deductions, advances)
  balance         Float    // Running balance after this transaction
  payrollId       String?  @map("payroll_id")
  referenceNumber String?  @map("reference_number")
  notes           String?
  
  employee        Employee @relation(fields: [employeeId], references: [id], onDelete: Cascade)
  payroll         PayrollRecord? @relation(fields: [payrollId], references: [id])
  
  createdAt       DateTime @default(now()) @map("created_at")
  
  @@index([employeeId, date])
  @@index([date])
  @@index([type])
  @@index([payrollId])
  @@map("employee_ledger_transactions")
}

enum LedgerTransactionType {
  SALARY
  ALLOWANCE
  DEDUCTION
  ADVANCE
  ADJUSTMENT
  BONUS
  REFUND
}
```

**Key Points:**
- Transaction-based ledger
- Running balance calculated on insert
- Links to payroll when applicable
- Supports manual transactions

**Balance Calculation Logic:**
```typescript
async function addLedgerTransaction(employeeId: string, transaction: CreateLedgerTransactionDto) {
  // Get last balance
  const lastTransaction = await prisma.ledgerTransaction.findFirst({
    where: { employeeId },
    orderBy: { date: 'desc' }
  });
  
  const previousBalance = lastTransaction?.balance || 0;
  
  // Calculate new balance
  const newBalance = previousBalance + (transaction.credit || 0) - (transaction.debit || 0);
  
  // Create transaction
  return await prisma.ledgerTransaction.create({
    data: {
      ...transaction,
      employeeId,
      balance: newBalance
    }
  });
}
```

---

### Update User Model
```prisma
// Add to existing User model
model User {
  // ... existing fields ...
  employee            Employee?
  markedAttendances   Attendance[] @relation("AttendanceMarker")
  approvedLeaves      LeaveRequest[] @relation("LeaveApprover")
  processedPayrolls   PayrollRecord[] @relation("PayrollProcessor")
}
```

---

## 🔧 Backend Implementation

### Module 1: Employees Module

#### Structure
```
backend/src/employees/
├── employees.module.ts
├── employees.controller.ts
├── employees.service.ts
├── dto/
│   ├── create-employee.dto.ts
│   ├── update-employee.dto.ts
│   ├── employee-filters.dto.ts
│   └── employee-response.dto.ts
└── utils/
    └── employee-number-generator.ts
```

#### Service Methods

**employees.service.ts**
```typescript
@Injectable()
export class EmployeesService {
  // CRUD Operations
  async create(createDto: CreateEmployeeDto, createdBy: string): Promise<Employee>
  async findAll(filters: EmployeeFiltersDto): Promise<PaginatedResponse<Employee>>
  async findOne(id: string): Promise<Employee>
  async update(id: string, updateDto: UpdateEmployeeDto): Promise<Employee>
  async remove(id: string): Promise<void>
  
  // Employee Management
  async updateStatus(id: string, status: EmploymentStatus): Promise<Employee>
  async updateDepartment(id: string, departmentId: string): Promise<Employee>
  async updateSalary(id: string, salary: number): Promise<Employee>
  async assignReportingManager(id: string, managerId: string): Promise<Employee>
  
  // Employee Number Generation
  async generateEmployeeNumber(): Promise<string>
  
  // Search & Filter
  async search(query: string): Promise<Employee[]>
  async findByDepartment(departmentId: string): Promise<Employee[]>
  async findByStatus(status: EmploymentStatus): Promise<Employee[]>
  
  // Statistics
  async getEmployeeStats(): Promise<EmployeeStats>
  async getDepartmentStats(): Promise<DepartmentStats[]>
}
```

#### Controller Endpoints

**employees.controller.ts**
```typescript
@Controller('employees')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class EmployeesController {
  // CRUD
  @Post()
  @RequirePermission('employees.create')
  create(@Body() createDto: CreateEmployeeDto, @CurrentUser() user: User)
  
  @Get()
  @RequirePermission('employees.view')
  findAll(@Query() filters: EmployeeFiltersDto)
  
  @Get(':id')
  @RequirePermission('employees.view')
  findOne(@Param('id') id: string)
  
  @Put(':id')
  @RequirePermission('employees.update')
  update(@Param('id') id: string, @Body() updateDto: UpdateEmployeeDto)
  
  @Delete(':id')
  @RequirePermission('employees.delete')
  remove(@Param('id') id: string)
  
  // Management
  @Patch(':id/status')
  @RequirePermission('employees.update')
  updateStatus(@Param('id') id: string, @Body() dto: UpdateStatusDto)
  
  @Patch(':id/department')
  @RequirePermission('employees.update')
  updateDepartment(@Param('id') id: string, @Body() dto: UpdateDepartmentDto)
  
  @Patch(':id/salary')
  @RequirePermission('employees.update')
  updateSalary(@Param('id') id: string, @Body() dto: UpdateSalaryDto)
  
  // Statistics
  @Get('stats/summary')
  @RequirePermission('employees.view')
  getStats()
}
```

#### DTOs

**create-employee.dto.ts**
```typescript
export class CreateEmployeeDto {
  // User Account
  @IsString()
  @MinLength(2)
  name: string;
  
  @IsEmail()
  email: string;
  
  @IsString()
  @MinLength(8)
  password: string;
  
  @IsOptional()
  @IsString()
  phone?: string;
  
  // Employee Details
  @IsString()
  employeeNumber?: string; // Auto-generated if not provided
  
  @IsDateString()
  joiningDate: string;
  
  @IsEnum(EmploymentType)
  employmentType: EmploymentType;
  
  @IsOptional()
  @IsString()
  departmentId?: string;
  
  @IsOptional()
  @IsString()
  designation?: string;
  
  @IsOptional()
  @IsString()
  reportingManagerId?: string;
  
  @IsOptional()
  @IsNumber()
  baseSalary?: number;
  
  // Personal Information
  @IsOptional()
  @IsDateString()
  dateOfBirth?: string;
  
  @IsOptional()
  @IsString()
  gender?: string;
  
  @IsOptional()
  @IsString()
  cnic?: string;
  
  @IsOptional()
  @IsString()
  address?: string;
  
  // Emergency Contacts (JSON)
  @IsOptional()
  @IsObject()
  emergencyContacts?: Array<{
    name: string;
    relationship: string;
    phone: string;
    isPrimary?: boolean;
  }>;
}
```

---

### Module 2: Attendance Module

#### Structure
```
backend/src/attendance/
├── attendance.module.ts
├── attendance.controller.ts
├── attendance.service.ts
└── dto/
    ├── mark-attendance.dto.ts
    ├── bulk-attendance.dto.ts
    ├── attendance-filters.dto.ts
    └── update-attendance.dto.ts
```

#### Service Methods

**attendance.service.ts**
```typescript
@Injectable()
export class AttendanceService {
  // Mark Attendance
  async markAttendance(dto: MarkAttendanceDto, markedBy: string): Promise<Attendance>
  async markBulkAttendance(dto: BulkAttendanceDto, markedBy: string): Promise<Attendance[]>
  
  // Update Attendance
  async updateAttendance(id: string, dto: UpdateAttendanceDto): Promise<Attendance>
  async deleteAttendance(id: string): Promise<void>
  
  // Query Attendance
  async findAll(filters: AttendanceFiltersDto): Promise<PaginatedResponse<Attendance>>
  async findByEmployee(employeeId: string, filters: AttendanceFiltersDto): Promise<Attendance[]>
  async findByDate(date: Date): Promise<Attendance[]>
  async findByDateRange(startDate: Date, endDate: Date, employeeId?: string): Promise<Attendance[]>
  
  // Calculations
  async calculateTotalHours(clockIn: Date, clockOut: Date, breakStart?: Date, breakEnd?: Date): Promise<number>
  async calculateOvertime(totalHours: number, standardHours: number = 8): Promise<number>
  
  // Summary & Reports
  async getAttendanceSummary(employeeId: string, month: number, year: number): Promise<AttendanceSummary>
  async getMonthlySummary(month: number, year: number, departmentId?: string): Promise<MonthlyAttendanceSummary>
  async getAttendanceCalendar(month: number, year: number, employeeId?: string): Promise<AttendanceCalendar>
  
  // Statistics
  async getAttendanceStats(filters: AttendanceFiltersDto): Promise<AttendanceStats>
}
```

#### Controller Endpoints

**attendance.controller.ts**
```typescript
@Controller('attendance')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class AttendanceController {
  @Post()
  @RequirePermission('attendance.create')
  markAttendance(@Body() dto: MarkAttendanceDto, @CurrentUser() user: User)
  
  @Post('bulk')
  @RequirePermission('attendance.create')
  markBulkAttendance(@Body() dto: BulkAttendanceDto, @CurrentUser() user: User)
  
  @Get()
  @RequirePermission('attendance.view')
  findAll(@Query() filters: AttendanceFiltersDto)
  
  @Get('summary')
  @RequirePermission('attendance.view')
  getSummary(@Query() filters: AttendanceFiltersDto)
  
  @Get('calendar')
  @RequirePermission('attendance.view')
  getCalendar(@Query('month') month: number, @Query('year') year: number)
  
  @Get('employee/:employeeId')
  @RequirePermission('attendance.view')
  getEmployeeAttendance(@Param('employeeId') employeeId: string, @Query() filters: AttendanceFiltersDto)
  
  @Put(':id')
  @RequirePermission('attendance.update')
  updateAttendance(@Param('id') id: string, @Body() dto: UpdateAttendanceDto)
  
  @Delete(':id')
  @RequirePermission('attendance.delete')
  deleteAttendance(@Param('id') id: string)
}
```

---

### Module 3: Payroll Module

#### Structure
```
backend/src/payroll/
├── payroll.module.ts
├── payroll.controller.ts
├── payroll.service.ts
├── employee-ledger.service.ts
└── dto/
    ├── create-payroll.dto.ts
    ├── update-payroll.dto.ts
    ├── payroll-filters.dto.ts
    ├── finalize-payroll.dto.ts
    └── add-ledger-transaction.dto.ts
```

#### Service Methods

**payroll.service.ts**
```typescript
@Injectable()
export class PayrollService {
  // Payroll CRUD
  async create(dto: CreatePayrollDto, processedBy: string): Promise<PayrollRecord>
  async findAll(filters: PayrollFiltersDto): Promise<PaginatedResponse<PayrollRecord>>
  async findOne(id: string): Promise<PayrollRecord>
  async update(id: string, dto: UpdatePayrollDto): Promise<PayrollRecord>
  async delete(id: string): Promise<void>
  
  // Payroll Processing
  async finalize(id: string, processedBy: string): Promise<PayrollRecord>
  async markAsPaid(id: string, dto: MarkPaidDto): Promise<PayrollRecord>
  
  // Calculations
  async calculateNetSalary(baseSalary: number, allowances: Record<string, number>, deductions: Record<string, number>): Promise<{
    totalAllowances: number;
    totalDeductions: number;
    netSalary: number;
  }>
  
  // Bulk Operations
  async createBulk(dto: BulkCreatePayrollDto, processedBy: string): Promise<PayrollRecord[]>
  
  // Reports
  async getMonthlyPayroll(month: number, year: number, departmentId?: string): Promise<PayrollRecord[]>
  async getPayrollSummary(filters: PayrollFiltersDto): Promise<PayrollSummary>
  
  // Payslip
  async generatePayslip(id: string): Promise<Buffer> // PDF buffer
  async generateBulkPayslips(ids: string[]): Promise<Buffer>
}
```

**employee-ledger.service.ts**
```typescript
@Injectable()
export class EmployeeLedgerService {
  // Ledger Operations
  async getLedger(employeeId: string, filters: LedgerFiltersDto): Promise<LedgerTransaction[]>
  async getCurrentBalance(employeeId: string): Promise<number>
  async addTransaction(dto: AddLedgerTransactionDto): Promise<LedgerTransaction>
  
  // Auto-create from Payroll
  async createFromPayroll(payrollId: string): Promise<LedgerTransaction[]>
  
  // Reports
  async exportLedger(employeeId: string, format: 'pdf' | 'excel'): Promise<Buffer>
}
```

#### Controller Endpoints

**payroll.controller.ts**
```typescript
@Controller('payroll')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class PayrollController {
  @Post()
  @RequirePermission('payroll.create')
  create(@Body() dto: CreatePayrollDto, @CurrentUser() user: User)
  
  @Post('bulk')
  @RequirePermission('payroll.create')
  createBulk(@Body() dto: BulkCreatePayrollDto, @CurrentUser() user: User)
  
  @Get()
  @RequirePermission('payroll.view')
  findAll(@Query() filters: PayrollFiltersDto)
  
  @Get(':id')
  @RequirePermission('payroll.view')
  findOne(@Param('id') id: string)
  
  @Put(':id')
  @RequirePermission('payroll.update')
  update(@Param('id') id: string, @Body() dto: UpdatePayrollDto)
  
  @Patch(':id/finalize')
  @RequirePermission('payroll.finalize')
  finalize(@Param('id') id: string, @CurrentUser() user: User)
  
  @Patch(':id/mark-paid')
  @RequirePermission('payroll.update')
  markAsPaid(@Param('id') id: string, @Body() dto: MarkPaidDto)
  
  @Get(':id/payslip')
  @RequirePermission('payroll.view')
  generatePayslip(@Param('id') id: string, @Res() res: Response)
  
  @Get('employee/:employeeId')
  @RequirePermission('payroll.view')
  getEmployeePayroll(@Param('employeeId') employeeId: string, @Query() filters: PayrollFiltersDto)
}

@Controller('employees/:employeeId/ledger')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class EmployeeLedgerController {
  @Get()
  @RequirePermission('payroll.view')
  getLedger(@Param('employeeId') employeeId: string, @Query() filters: LedgerFiltersDto)
  
  @Get('balance')
  @RequirePermission('payroll.view')
  getBalance(@Param('employeeId') employeeId: string)
  
  @Post('transactions')
  @RequirePermission('payroll.create')
  addTransaction(@Param('employeeId') employeeId: string, @Body() dto: AddLedgerTransactionDto)
  
  @Get('export')
  @RequirePermission('payroll.export')
  exportLedger(@Param('employeeId') employeeId: string, @Query('format') format: string, @Res() res: Response)
}
```

---

### Module 4: Leaves Module

#### Structure
```
backend/src/leaves/
├── leaves.module.ts
├── leaves.controller.ts
├── leaves.service.ts
└── dto/
    ├── create-leave-request.dto.ts
    ├── approve-leave.dto.ts
    ├── leave-filters.dto.ts
    └── leave-balance.dto.ts
```

#### Service Methods

**leaves.service.ts**
```typescript
@Injectable()
export class LeavesService {
  // Leave Requests
  async createRequest(dto: CreateLeaveRequestDto): Promise<LeaveRequest>
  async findAll(filters: LeaveFiltersDto): Promise<PaginatedResponse<LeaveRequest>>
  async findOne(id: string): Promise<LeaveRequest>
  async cancelRequest(id: string, employeeId: string): Promise<LeaveRequest>
  
  // Approval Workflow
  async approve(id: string, approverId: string, dto?: ApproveLeaveDto): Promise<LeaveRequest>
  async reject(id: string, approverId: string, reason: string): Promise<LeaveRequest>
  
  // Leave Balance (Calculated)
  async getLeaveBalance(employeeId: string, leaveType: LeaveType, year: number): Promise<LeaveBalance>
  async getAllLeaveBalances(employeeId: string, year: number): Promise<LeaveBalance[]>
  async initializeLeaveBalance(employeeId: string, year: number, balances: LeaveBalanceInit[]): Promise<void>
  
  // Calculations
  async calculateDays(startDate: Date, endDate: Date): Promise<number>
  async checkBalance(employeeId: string, leaveType: LeaveType, days: number, year: number): Promise<boolean>
  
  // Calendar
  async getLeaveCalendar(month: number, year: number, departmentId?: string): Promise<LeaveCalendar>
  
  // Reports
  async getLeaveSummary(filters: LeaveFiltersDto): Promise<LeaveSummary>
  async getLeaveHistory(employeeId: string, filters: LeaveFiltersDto): Promise<LeaveRequest[]>
}
```

#### Controller Endpoints

**leaves.controller.ts**
```typescript
@Controller('leaves')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class LeavesController {
  @Post('requests')
  @RequirePermission('leaves.create')
  createRequest(@Body() dto: CreateLeaveRequestDto, @CurrentUser() user: User)
  
  @Get('requests')
  @RequirePermission('leaves.view')
  findAll(@Query() filters: LeaveFiltersDto)
  
  @Get('requests/:id')
  @RequirePermission('leaves.view')
  findOne(@Param('id') id: string)
  
  @Patch('requests/:id/approve')
  @RequirePermission('leaves.approve')
  approve(@Param('id') id: string, @Body() dto: ApproveLeaveDto, @CurrentUser() user: User)
  
  @Patch('requests/:id/reject')
  @RequirePermission('leaves.approve')
  reject(@Param('id') id: string, @Body() dto: RejectLeaveDto, @CurrentUser() user: User)
  
  @Delete('requests/:id')
  @RequirePermission('leaves.delete')
  cancelRequest(@Param('id') id: string, @CurrentUser() user: User)
  
  @Get('calendar')
  @RequirePermission('leaves.view')
  getCalendar(@Query('month') month: number, @Query('year') year: number)
  
  @Get('employee/:employeeId/balance')
  @RequirePermission('leaves.view')
  getLeaveBalance(@Param('employeeId') employeeId: string, @Query('year') year: number)
  
  @Post('employee/:employeeId/balance')
  @RequirePermission('leaves.update')
  initializeBalance(@Param('employeeId') employeeId: string, @Body() dto: InitializeBalanceDto)
}
```

---

## 🎨 Frontend Implementation

### Page 1: Employees Page

#### Route: `/dashboard/employees`

**Features:**
- Employee list with pagination
- Search and filters (department, status, designation)
- Add/Edit employee (modal or separate page)
- View employee profile
- Delete/Deactivate employee
- Export to Excel

**Components:**
```typescript
// frontend/app/dashboard/employees/page.tsx
- EmployeeList component
- EmployeeFilters component
- EmployeeForm modal
- EmployeeCard/Row component
- DeleteConfirmation dialog
```

**Key Functionality:**
```typescript
// Employee List
- Display employees in table/card view
- Pagination (10, 20, 50, 100 per page)
- Search by name, email, employee number
- Filter by department, status, designation
- Sort by name, joining date, salary
- Quick actions: View, Edit, Delete, Change Status

// Add/Edit Employee
- Single comprehensive form (not multi-step)
- All fields in one form with sections:
  * Personal Information
  * Employment Details
  * Emergency Contacts (dynamic list)
  * Salary Information
- Form validation
- Auto-generate employee number
- Success notification

// Employee Profile View
- Tabs: Overview, Personal, Employment, Attendance, Leaves, Payroll, Documents
- Overview tab: Key stats and summary
- Other tabs: Detailed information
```

---

### Page 2: Attendance Page

#### Route: `/dashboard/employees/attendance`

**Features:**
- Daily attendance entry
- Bulk attendance marking
- Attendance calendar view
- Attendance history
- Attendance summary
- Export to Excel

**Components:**
```typescript
// frontend/app/dashboard/employees/attendance/page.tsx
- AttendanceEntryForm
- AttendanceCalendar
- AttendanceHistoryTable
- AttendanceSummaryCards
- BulkAttendanceForm
```

**Key Functionality:**
```typescript
// Daily Entry
- Date picker (default: today)
- Employee selector (single or multiple)
- Quick mark buttons: Present, Absent, Late, Half Day
- Time pickers: Clock In, Clock Out, Break Start, Break End
- Auto-calculate total hours
- Notes field
- Save button

// Bulk Entry
- Select multiple employees
- Set common clock in/out times
- Individual customization option
- Apply to all or customize per employee

// Calendar View
- Monthly calendar
- Color-coded by status
- Click date to view/edit attendance
- Filter by employee/department

// History
- Filterable table
- Filters: Date range, Employee, Status, Department
- Export to Excel
- Pagination
```

---

### Page 3: Payroll Page

#### Route: `/dashboard/employees/payroll`

**Features:**
- Create payroll (single/bulk)
- Edit payroll (draft only)
- Finalize payroll
- Mark as paid
- View payroll history
- Generate payslips

**Components:**
```typescript
// frontend/app/dashboard/employees/payroll/page.tsx
- PayrollForm
- PayrollList
- PayrollSummaryCard
- PayslipPreview
- BulkPayrollForm
```

**Key Functionality:**
```typescript
// Create Payroll
- Select employee(s)
- Select month/year
- Base salary (auto-filled from employee, editable)
- Add allowances:
  * Medical
  * Transport
  * Meal
  * Housing
  * Other (custom)
- Add deductions:
  * Tax
  * Provident Fund
  * Loan
  * Other (custom)
- Auto-calculate:
  * Total Allowances
  * Total Deductions
  * Net Salary
- Save as Draft or Finalize
- Preview before finalizing

// Bulk Payroll
- Select multiple employees
- Set common allowances/deductions
- Individual customization option
- Generate for all selected

// Payroll List
- List all payroll records
- Filters: Month, Year, Employee, Department, Status
- Status indicators: Draft, Finalized, Paid
- Actions: Edit (draft only), Finalize, Mark Paid, View Payslip, Delete (draft only)

// Payslip
- Generate PDF payslip
- Download/Print
- Email (optional)
- Bulk payslip generation
```

---

### Page 4: Employee Ledger Page

#### Route: `/dashboard/employees/ledger/[id]`

**Features:**
- View employee ledger
- Transaction list with running balance
- Add manual transactions
- Export to PDF/Excel

**Components:**
```typescript
// frontend/app/dashboard/employees/ledger/[id]/page.tsx
- LedgerView
- TransactionTable
- AddTransactionForm
- LedgerSummaryCard
```

**Key Functionality:**
```typescript
// Ledger View
- Opening balance (if any)
- All transactions in chronological order
- Columns: Date, Type, Description, Credit, Debit, Balance
- Running balance calculation
- Closing balance
- Filters: Date range, Transaction type
- Export to PDF/Excel

// Add Manual Transaction
- Transaction type: Allowance, Deduction, Advance, Adjustment, Bonus, Refund
- Amount
- Description
- Reference number (optional)
- Notes (optional)
- Auto-calculate new balance
```

---

### Page 5: Leaves Page

#### Route: `/dashboard/employees/leaves`

**Features:**
- Apply for leave
- Approve/Reject leave requests
- View leave balance
- Leave calendar
- Leave history

**Components:**
```typescript
// frontend/app/dashboard/employees/leaves/page.tsx
- LeaveRequestForm
- LeaveRequestsList
- LeaveApprovalCard
- LeaveCalendar
- LeaveBalanceCard
```

**Key Functionality:**
```typescript
// Apply Leave
- Leave type selector: Annual, Sick, Casual, Maternity, Paternity, Unpaid, Emergency
- Date range picker
- Auto-calculate days
- Show available balance for selected type
- Reason field
- Submit button
- Validation: Check balance, prevent overlapping dates

// Approve/Reject
- List pending requests
- Request details: Employee, Type, Dates, Days, Reason
- Approve/Reject buttons
- Comments field (for rejection)
- Auto-update balance on approval

// Leave Balance
- Display balance for each leave type
- Total days, Used days, Remaining days
- Year selector
- Initialize balance (admin only)

// Leave Calendar
- Monthly view
- Color-coded by leave type
- Show employee names on leave dates
- Filter by employee/department

// Leave History
- All leave requests
- Filters: Type, Status, Date range, Employee
- Status indicators
- Export to Excel
```

---

### Page 6: Reports Page

#### Route: `/dashboard/employees/reports`

**Features:**
- Employee reports
- Attendance reports
- Payroll reports
- Leave reports
- All in one page with tabs

**Components:**
```typescript
// frontend/app/dashboard/employees/reports/page.tsx
- ReportsTabs
- EmployeeReportsTab
- AttendanceReportsTab
- PayrollReportsTab
- LeaveReportsTab
- ReportFilters
- ReportTable
- ExportButtons
```

**Key Functionality:**
```typescript
// Employee Reports Tab
- Report types:
  * Employee List Report
  * Employee Summary Report
  * New Employees Report
  * Terminated Employees Report
- Filters: Department, Status, Date range
- Results table
- Export to Excel/PDF

// Attendance Reports Tab
- Report types:
  * Daily Attendance Report
  * Monthly Attendance Report
  * Attendance Summary Report
  * Absenteeism Report
  * Department Attendance Report
- Filters: Date range, Employee, Department, Status
- Results table with statistics
- Export to Excel/PDF

// Payroll Reports Tab
- Report types:
  * Monthly Payroll Report
  * Payroll Summary Report
  * Department Payroll Report
  * Salary History Report
- Filters: Month, Year, Employee, Department
- Results table with totals
- Export to Excel/PDF

// Leave Reports Tab
- Report types:
  * Leave Summary Report
  * Leave History Report
  * Leave Balance Report
  * Leave Trends Report
- Filters: Type, Status, Date range, Employee, Department
- Results table
- Balance visualization
- Export to Excel/PDF
```

---

## 🚀 Implementation Phases

### Phase 1: Core Employee Management (Week 1)

#### Day 1-2: Database Setup
1. Add Employee model to schema.prisma
2. Add Department model
3. Update User model relations
4. Create migration
5. Run migration
6. Test database structure

#### Day 3-4: Backend Implementation
1. Create Employees module
   - employees.service.ts (CRUD operations)
   - employees.controller.ts (API endpoints)
   - DTOs (Create, Update, Filters)
   - Employee number generator utility
2. Create Departments module
   - departments.service.ts
   - departments.controller.ts
   - DTOs
3. Add permissions:
   - `employees.create`
   - `employees.view`
   - `employees.update`
   - `employees.delete`
4. Test all endpoints

#### Day 5: Frontend Implementation
1. Create employee list page
   - Table with pagination
   - Search and filters
   - Add/Edit/Delete buttons
2. Create employee form component
   - Single comprehensive form
   - Form validation
   - Emergency contacts dynamic list
3. Create employee profile page
   - Tabs structure
   - Overview tab
   - Personal/Employment tabs
4. Add to sidebar navigation
5. Test all functionality

**Deliverables:**
- ✅ Employee CRUD operations
- ✅ Department management
- ✅ Employee profile view
- ✅ Search and filters

---

### Phase 2: Attendance System (Week 2)

#### Day 1: Database Setup
1. Add Attendance model to schema.prisma
2. Update Employee model relation
3. Create migration
4. Run migration

#### Day 2-3: Backend Implementation
1. Create Attendance module
   - attendance.service.ts
     - Mark attendance (single/bulk)
     - Update attendance
     - Calculate hours and overtime
     - Get attendance summary
   - attendance.controller.ts
   - DTOs
2. Add permissions:
   - `attendance.create`
   - `attendance.view`
   - `attendance.update`
   - `attendance.delete`
3. Test all endpoints

#### Day 4-5: Frontend Implementation
1. Create attendance entry page
   - Date picker
   - Employee selector
   - Quick mark buttons
   - Time pickers
   - Save functionality
2. Create bulk attendance form
   - Multi-select employees
   - Bulk time entry
3. Create attendance calendar
   - Monthly view
   - Color-coded status
   - Click to edit
4. Create attendance history page
   - Filterable table
   - Export functionality
5. Create attendance summary cards
   - Present/Absent/Late counts
   - Total hours

**Deliverables:**
- ✅ Manual attendance entry
- ✅ Bulk attendance entry
- ✅ Attendance calendar
- ✅ Attendance history
- ✅ Attendance calculations

---

### Phase 3: Payroll & Ledger (Week 3)

#### Day 1: Database Setup
1. Add PayrollRecord model
2. Add LedgerTransaction model
3. Update Employee model relations
4. Create migration
5. Run migration

#### Day 2-3: Backend Implementation
1. Create Payroll module
   - payroll.service.ts
     - Create/Update payroll
     - Finalize payroll
     - Calculate net salary
     - Generate payslip
   - employee-ledger.service.ts
     - Get ledger
     - Add transactions
     - Calculate balance
     - Auto-create from payroll
   - payroll.controller.ts
   - employee-ledger.controller.ts
   - DTOs
2. Implement payroll calculation logic
3. Implement ledger transaction creation
4. Implement payslip PDF generation
5. Add permissions
6. Test all endpoints

#### Day 4-5: Frontend Implementation
1. Create payroll processing page
   - Employee selector
   - Month/year selector
   - Salary form
   - Allowances/deductions form
   - Preview and finalize
2. Create bulk payroll page
   - Multi-select employees
   - Common settings
3. Create employee ledger page
   - Transaction list
   - Running balance
   - Filters
   - Add transaction form
   - Export
4. Create payslip template
   - Professional design
   - All salary details
   - Download/Print
5. Create payroll history page
   - List all records
   - Status indicators
   - View details

**Deliverables:**
- ✅ Payroll creation and processing
- ✅ Employee ledger
- ✅ Payslip generation
- ✅ Payroll history
- ✅ Ledger transactions

---

### Phase 4: Leave Management (Week 4)

#### Day 1: Database Setup
1. Add LeaveRequest model
2. Update Employee model relation
3. Create migration
4. Run migration

#### Day 2-3: Backend Implementation
1. Create Leaves module
   - leaves.service.ts
     - Create leave request
     - Approve/Reject leave
     - Calculate leave balance (on-the-fly)
     - Get leave calendar
   - leaves.controller.ts
   - DTOs
2. Implement leave balance calculation logic
3. Implement leave approval workflow
4. Add permissions
5. Test all endpoints

#### Day 4-5: Frontend Implementation
1. Create leave request page
   - Leave type selector
   - Date range picker
   - Balance display
   - Submit form
2. Create leave approval page
   - Pending requests list
   - Approve/Reject actions
   - Comments
3. Create leave calendar
   - Monthly view
   - Color-coded types
   - Filter options
4. Create leave balance display
   - Balance by type
   - Used/Remaining
   - Year selector
5. Create leave history page
   - All requests
   - Status filters
   - Export

**Deliverables:**
- ✅ Leave request system
- ✅ Leave approval workflow
- ✅ Leave balance tracking (calculated)
- ✅ Leave calendar
- ✅ Leave history

---

### Phase 5: Reports (Week 5)

#### Day 1-2: Backend Implementation
1. Add report endpoints to each module:
   - Employees module: Employee reports
   - Attendance module: Attendance reports
   - Payroll module: Payroll reports
   - Leaves module: Leave reports
2. Implement export functionality:
   - Excel export
   - PDF export
3. Test all report endpoints

#### Day 3-5: Frontend Implementation
1. Create reports page
   - Tabs for different report types
   - Report type selector
   - Filters for each report type
   - Results table
   - Export buttons
2. Implement each report tab:
   - Employee reports tab
   - Attendance reports tab
   - Payroll reports tab
   - Leave reports tab
3. Add export functionality
4. Add charts/visualizations (optional)
5. Test all reports

**Deliverables:**
- ✅ All report types
- ✅ Export functionality
- ✅ Report filters
- ✅ Report dashboard

---

## 🔌 Complete API Endpoints

### Employees
```
GET    /api/employees                    # List employees (with filters)
GET    /api/employees/:id                # Get employee details
POST   /api/employees                    # Create employee
PUT    /api/employees/:id                # Update employee
DELETE /api/employees/:id                # Deactivate employee
PATCH  /api/employees/:id/status         # Update status
PATCH  /api/employees/:id/department     # Change department
PATCH  /api/employees/:id/salary         # Update salary
GET    /api/employees/stats/summary      # Get statistics
```

### Departments
```
GET    /api/departments                  # List departments
GET    /api/departments/:id              # Get department
POST   /api/departments                  # Create department
PUT    /api/departments/:id              # Update department
DELETE /api/departments/:id              # Delete department
```

### Attendance
```
GET    /api/attendance                   # List attendance (with filters)
GET    /api/attendance/:id               # Get attendance details
POST   /api/attendance                   # Mark attendance
POST   /api/attendance/bulk              # Mark bulk attendance
PUT    /api/attendance/:id               # Update attendance
DELETE /api/attendance/:id               # Delete attendance
GET    /api/attendance/summary           # Get attendance summary
GET    /api/attendance/calendar          # Get attendance calendar
GET    /api/attendance/employee/:employeeId # Get employee attendance
```

### Payroll
```
GET    /api/payroll                      # List payroll records
GET    /api/payroll/:id                  # Get payroll details
POST   /api/payroll                      # Create payroll
POST   /api/payroll/bulk                 # Create bulk payroll
PUT    /api/payroll/:id                  # Update payroll (draft only)
PATCH  /api/payroll/:id/finalize         # Finalize payroll
PATCH  /api/payroll/:id/mark-paid        # Mark as paid
DELETE /api/payroll/:id                  # Delete payroll (draft only)
GET    /api/payroll/:id/payslip          # Generate payslip
GET    /api/payroll/employee/:employeeId # Get employee payroll history
```

### Employee Ledger
```
GET    /api/employees/:id/ledger        # Get employee ledger
POST   /api/employees/:id/ledger/transactions # Add transaction
GET    /api/employees/:id/ledger/balance # Get current balance
GET    /api/employees/:id/ledger/export # Export ledger
```

### Leaves
```
GET    /api/leaves/requests              # List leave requests
GET    /api/leaves/requests/:id          # Get leave request
POST   /api/leaves/requests               # Create leave request
PATCH  /api/leaves/requests/:id/approve  # Approve leave
PATCH  /api/leaves/requests/:id/reject   # Reject leave
DELETE /api/leaves/requests/:id          # Cancel leave request
GET    /api/leaves/calendar              # Get leave calendar
GET    /api/leaves/employee/:employeeId/balance # Get leave balance
POST   /api/leaves/employee/:employeeId/balance # Initialize balance
```

### Reports
```
GET    /api/reports/employees            # Employee reports
GET    /api/reports/attendance          # Attendance reports
GET    /api/reports/payroll              # Payroll reports
GET    /api/reports/leaves               # Leave reports
```

---

## 📝 Key Implementation Details

### Employee Number Generation
```typescript
async generateEmployeeNumber(): Promise<string> {
  // Get last employee number
  const lastEmployee = await prisma.employee.findFirst({
    orderBy: { employeeNumber: 'desc' }
  });
  
  let nextNumber = 1;
  if (lastEmployee) {
    const lastNum = parseInt(lastEmployee.employeeNumber.replace('EMP', ''));
    nextNumber = lastNum + 1;
  }
  
  return `EMP${String(nextNumber).padStart(6, '0')}`;
  // Example: EMP000001, EMP000002, etc.
}
```

### Attendance Hours Calculation
```typescript
calculateTotalHours(clockIn: Date, clockOut: Date, breakStart?: Date, breakEnd?: Date): number {
  if (!clockIn || !clockOut) return 0;
  
  const totalMs = clockOut.getTime() - clockIn.getTime();
  let breakMs = 0;
  
  if (breakStart && breakEnd) {
    breakMs = breakEnd.getTime() - breakStart.getTime();
  }
  
  const workingMs = totalMs - breakMs;
  return workingMs / (1000 * 60 * 60); // Convert to hours
}

calculateOvertime(totalHours: number, standardHours: number = 8): number {
  return Math.max(0, totalHours - standardHours);
}
```

### Payroll Net Salary Calculation
```typescript
calculateNetSalary(
  baseSalary: number,
  allowances: Record<string, number>,
  deductions: Record<string, number>
) {
  const totalAllowances = Object.values(allowances).reduce((sum, val) => sum + val, 0);
  const totalDeductions = Object.values(deductions).reduce((sum, val) => sum + val, 0);
  const netSalary = baseSalary + totalAllowances - totalDeductions;
  
  return {
    totalAllowances,
    totalDeductions,
    netSalary
  };
}
```

### Leave Balance Calculation
```typescript
async getLeaveBalance(employeeId: string, leaveType: LeaveType, year: number) {
  // Get default total days (can be configured)
  const defaultDays = await this.getDefaultLeaveDays(employeeId, leaveType, year);
  
  // Get all approved leaves of this type for the year
  const approvedLeaves = await prisma.leaveRequest.findMany({
    where: {
      employeeId,
      leaveType,
      status: 'APPROVED',
      startDate: { gte: new Date(year, 0, 1) },
      endDate: { lte: new Date(year, 11, 31) }
    }
  });
  
  const usedDays = approvedLeaves.reduce((sum, leave) => sum + leave.totalDays, 0);
  
  return {
    totalDays: defaultDays,
    usedDays,
    remainingDays: defaultDays - usedDays,
    year
  };
}
```

### Ledger Balance Calculation
```typescript
async addLedgerTransaction(employeeId: string, dto: AddLedgerTransactionDto) {
  // Get last transaction to get current balance
  const lastTransaction = await prisma.ledgerTransaction.findFirst({
    where: { employeeId },
    orderBy: { date: 'desc' }
  });
  
  const previousBalance = lastTransaction?.balance || 0;
  
  // Calculate new balance
  const credit = dto.credit || 0;
  const debit = dto.debit || 0;
  const newBalance = previousBalance + credit - debit;
  
  // Create transaction
  return await prisma.ledgerTransaction.create({
    data: {
      employeeId,
      date: dto.date || new Date(),
      type: dto.type,
      description: dto.description,
      credit: credit > 0 ? credit : null,
      debit: debit > 0 ? debit : null,
      balance: newBalance,
      payrollId: dto.payrollId,
      referenceNumber: dto.referenceNumber,
      notes: dto.notes
    }
  });
}
```

---

## ✅ Success Criteria

- ✅ All CRUD operations working for employees
- ✅ Attendance can be marked manually (single and bulk)
- ✅ Payroll can be processed manually
- ✅ Employee ledger shows accurate running balances
- ✅ Leave requests can be created and approved
- ✅ Leave balance is calculated correctly
- ✅ All reports are generating correctly
- ✅ Export functionality works (Excel/PDF)
- ✅ System is performant
- ✅ User-friendly interface
- ✅ All data is secure

---

This plan uses 6 core models and keeps the structure simple while covering all required features. Implementation is organized into 5 phases over 5 weeks, with clear deliverables for each phase.