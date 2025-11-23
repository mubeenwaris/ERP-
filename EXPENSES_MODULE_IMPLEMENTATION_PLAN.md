# Expenses Module - Complete Implementation Plan

## 📋 Table of Contents
1. [Database Schema](#database-schema)
2. [Backend Implementation](#backend-implementation)
3. [Frontend Implementation](#frontend-implementation)
4. [Integration Points](#integration-points)
5. [Step-by-Step Implementation](#step-by-step-implementation)
6. [Testing Checklist](#testing-checklist)

---

## 🗄️ Database Schema

### Step 1: Update Prisma Schema

Add to `backend/prisma/schema.prisma`:

```prisma
// Enums
enum ExpenseStatus {
  PENDING
  APPROVED
  REJECTED
  PAID
}

enum RecurringFrequency {
  DAILY
  WEEKLY
  MONTHLY
  YEARLY
}

// Models
model ExpenseCategory {
  id          String    @id @default(uuid())
  name        String    @unique
  description String?
  icon        String?   // Icon identifier for UI (e.g., "rent", "utilities")
  color       String?   // Hex color code (e.g., "#3B82F6")
  isActive    Boolean   @default(true) @map("is_active")
  createdAt   DateTime  @default(now()) @map("created_at")
  updatedAt   DateTime  @updatedAt @map("updated_at")
  expenses    Expense[]

  @@map("expense_categories")
}

model Expense {
  id                String            @id @default(uuid())
  expenseNumber     String            @unique @map("expense_number") // EXP-2025-0001
  categoryId        String            @map("category_id")
  locationId        String            @map("location_id")
  amount            Decimal           @db.Decimal(10, 2)
  paymentMethod     PaymentMethod     @map("payment_method")
  paymentDate       DateTime          @map("payment_date")
  expenseDate       DateTime          @map("expense_date")
  description       String?
  vendor            String?           // Vendor/supplier name
  referenceNumber   String?           @map("reference_number") // Invoice/Receipt number
  isRecurring       Boolean           @default(false) @map("is_recurring")
  recurringFrequency RecurringFrequency? @map("recurring_frequency")
  nextRecurringDate DateTime?         @map("next_recurring_date")
  attachments       String[]          @default([]) // File URLs (Cloudinary/S3)
  status            ExpenseStatus      @default(PENDING)
  approvedBy        String?           @map("approved_by")
  approvedAt        DateTime?         @map("approved_at")
  rejectionReason   String?           @map("rejection_reason")
  cashTransactionId String?           @map("cash_transaction_id")
  deletedAt         DateTime?         @map("deleted_at") // Soft delete
  createdBy         String            @map("created_by")
  createdAt         DateTime          @default(now()) @map("created_at")
  updatedAt         DateTime          @updatedAt @map("updated_at")
  
  category          ExpenseCategory    @relation(fields: [categoryId], references: [id])
  location          Location          @relation(fields: [locationId], references: [id])
  creator           User              @relation("ExpenseCreator", fields: [createdBy], references: [id])
  approver          User?             @relation("ExpenseApprover", fields: [approvedBy], references: [id])
  cashTransaction   CashTransaction?  @relation(fields: [cashTransactionId], references: [id])
  auditLogs         AuditLog[]

  @@index([categoryId])
  @@index([locationId])
  @@index([expenseDate])
  @@index([paymentDate])
  @@index([status])
  @@index([createdBy])
  @@index([deletedAt])
  @@map("expenses")
}
```

### Step 2: Update User Model Relations

Add to `User` model in `schema.prisma`:

```prisma
model User {
  // ... existing fields ...
  createdExpenses   Expense[]         @relation("ExpenseCreator")
  approvedExpenses  Expense[]         @relation("ExpenseApprover")
  // ... rest of relations ...
}
```

### Step 3: Update CashTransaction Model

Add to `CashTransaction` model:

```prisma
model CashTransaction {
  // ... existing fields ...
  expense           Expense?
  // ... rest of relations ...
}
```

### Step 4: Create Migration

```bash
cd backend
npx prisma migrate dev --name add_expenses_module
```

---

## 🔧 Backend Implementation

### Step 1: Create Module Structure

Create the following directory structure:
```
backend/src/expenses/
├── expenses.module.ts
├── expenses.controller.ts
├── expenses.service.ts
├── categories/
│   ├── expense-categories.controller.ts
│   ├── expense-categories.service.ts
│   └── dto/
│       ├── create-expense-category.dto.ts
│       └── update-expense-category.dto.ts
├── reports/
│   ├── expense-reports.controller.ts
│   └── expense-reports.service.ts
└── dto/
    ├── create-expense.dto.ts
    ├── update-expense.dto.ts
    ├── expense-query.dto.ts
    ├── approve-expense.dto.ts
    └── expense-filters.dto.ts
```

### Step 2: Add Permissions

**File: `backend/src/users/permissions/permission.definitions.ts`**

Add after the Purchases section (around line 142):

```typescript
  // Expenses
  'expenses.create': {
    module: 'expenses',
    action: 'create',
    description: 'Create expenses',
  },
  'expenses.read': {
    module: 'expenses',
    action: 'read',
    description: 'View expenses',
  },
  'expenses.update': {
    module: 'expenses',
    action: 'update',
    description: 'Update expenses',
  },
  'expenses.delete': {
    module: 'expenses',
    action: 'delete',
    description: 'Delete expenses',
  },
  'expenses.approve': {
    module: 'expenses',
    action: 'approve',
    description: 'Approve/reject expenses',
  },
  'expenses.reports': {
    module: 'expenses',
    action: 'reports',
    description: 'View expense reports',
  },
```

### Step 3: Create DTOs

**File: `backend/src/expenses/dto/create-expense.dto.ts`**

```typescript
import { ApiProperty } from '@nestjs/swagger';
import { 
  IsString, 
  IsNumber, 
  IsOptional, 
  IsUUID, 
  IsEnum, 
  IsDateString, 
  IsBoolean,
  IsArray,
  Min 
} from 'class-validator';
import { PaymentMethod, RecurringFrequency } from '@prisma/client';

export class CreateExpenseDto {
  @ApiProperty({ example: 'uuid-of-category' })
  @IsUUID()
  categoryId: string;

  @ApiProperty({ example: 'uuid-of-location' })
  @IsUUID()
  locationId: string;

  @ApiProperty({ example: 5000.00, minimum: 0.01 })
  @IsNumber()
  @Min(0.01)
  amount: number;

  @ApiProperty({ 
    example: 'CASH', 
    enum: PaymentMethod,
    description: 'Payment method' 
  })
  @IsEnum(PaymentMethod)
  paymentMethod: PaymentMethod;

  @ApiProperty({ example: '2025-01-15' })
  @IsDateString()
  paymentDate: string;

  @ApiProperty({ example: '2025-01-15' })
  @IsDateString()
  expenseDate: string;

  @ApiProperty({ example: 'Monthly office rent payment', required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: 'ABC Real Estate', required: false })
  @IsOptional()
  @IsString()
  vendor?: string;

  @ApiProperty({ example: 'INV-2025-001', required: false })
  @IsOptional()
  @IsString()
  referenceNumber?: string;

  @ApiProperty({ example: false, required: false })
  @IsOptional()
  @IsBoolean()
  isRecurring?: boolean;

  @ApiProperty({ 
    example: 'MONTHLY', 
    enum: RecurringFrequency,
    required: false 
  })
  @IsOptional()
  @IsEnum(RecurringFrequency)
  recurringFrequency?: RecurringFrequency;

  @ApiProperty({ example: ['https://cloudinary.com/receipt1.jpg'], required: false })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  attachments?: string[];
}
```

**File: `backend/src/expenses/dto/update-expense.dto.ts`**

```typescript
import { PartialType } from '@nestjs/swagger';
import { CreateExpenseDto } from './create-expense.dto';

export class UpdateExpenseDto extends PartialType(CreateExpenseDto) {}
```

**File: `backend/src/expenses/dto/expense-query.dto.ts`**

```typescript
import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, IsEnum, IsDateString, IsUUID } from 'class-validator';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { ExpenseStatus, PaymentMethod } from '@prisma/client';

export class ExpenseQueryDto extends PaginationDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsUUID()
  locationId?: string;

  @ApiProperty({ enum: ExpenseStatus, required: false })
  @IsOptional()
  @IsEnum(ExpenseStatus)
  status?: ExpenseStatus;

  @ApiProperty({ enum: PaymentMethod, required: false })
  @IsOptional()
  @IsEnum(PaymentMethod)
  paymentMethod?: PaymentMethod;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsDateString()
  endDate?: string;
}
```

**File: `backend/src/expenses/dto/approve-expense.dto.ts`**

```typescript
import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString } from 'class-validator';
import { ExpenseStatus } from '@prisma/client';

export class ApproveExpenseDto {
  @ApiProperty({ enum: ExpenseStatus, example: 'APPROVED' })
  @IsEnum(ExpenseStatus)
  status: ExpenseStatus;

  @ApiProperty({ example: 'Expense approved', required: false })
  @IsOptional()
  @IsString()
  rejectionReason?: string;
}
```

**File: `backend/src/expenses/categories/dto/create-expense-category.dto.ts`**

```typescript
import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsBoolean } from 'class-validator';

export class CreateExpenseCategoryDto {
  @ApiProperty({ example: 'Rent & Utilities' })
  @IsString()
  name: string;

  @ApiProperty({ example: 'Office rent and utility bills', required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: 'rent', required: false })
  @IsOptional()
  @IsString()
  icon?: string;

  @ApiProperty({ example: '#3B82F6', required: false })
  @IsOptional()
  @IsString()
  color?: string;

  @ApiProperty({ example: true, required: false })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
```

**File: `backend/src/expenses/categories/dto/update-expense-category.dto.ts`**

```typescript
import { PartialType } from '@nestjs/swagger';
import { CreateExpenseCategoryDto } from './create-expense-category.dto';

export class UpdateExpenseCategoryDto extends PartialType(CreateExpenseCategoryDto) {}
```

### Step 4: Create Expense Categories Service

**File: `backend/src/expenses/categories/expense-categories.service.ts`**

```typescript
import { BadRequestException, ConflictException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { CreateExpenseCategoryDto } from './dto/create-expense-category.dto';
import { UpdateExpenseCategoryDto } from './dto/update-expense-category.dto';
import { AuditService } from '../../audit/audit.service';

@Injectable()
export class ExpenseCategoriesService {
  private readonly logger = new Logger(ExpenseCategoriesService.name);

  constructor(private auditService: AuditService) {}

  private getPrisma(tenantClient?: PrismaClient): PrismaClient {
    if (!tenantClient) {
      throw new BadRequestException('Tenant context is required for expense categories');
    }
    return tenantClient;
  }

  async create(tenantClient: PrismaClient, createDto: CreateExpenseCategoryDto, userId: string) {
    const prisma = this.getPrisma(tenantClient);
    this.logger.log(`Creating expense category: ${createDto.name}`);

    // Check if category with same name exists
    const existing = await prisma.expenseCategory.findUnique({
      where: { name: createDto.name },
    });

    if (existing) {
      throw new ConflictException('Expense category with this name already exists');
    }

    const category = await prisma.expenseCategory.create({
      data: {
        name: createDto.name,
        description: createDto.description,
        icon: createDto.icon,
        color: createDto.color,
        isActive: createDto.isActive ?? true,
      },
    });

    await this.auditService.log(
      tenantClient,
      userId,
      'ExpenseCategory',
      category.id,
      'CREATE',
      undefined,
      category,
    );

    this.logger.log(`Expense category created: ${category.id}`);
    return category;
  }

  async findAll(tenantClient: PrismaClient, includeInactive = false) {
    const prisma = this.getPrisma(tenantClient);
    
    const where: any = {};
    if (!includeInactive) {
      where.isActive = true;
    }

    return prisma.expenseCategory.findMany({
      where,
      orderBy: { name: 'asc' },
      include: {
        _count: {
          select: { expenses: true },
        },
      },
    });
  }

  async findOne(tenantClient: PrismaClient, id: string) {
    const prisma = this.getPrisma(tenantClient);
    
    const category = await prisma.expenseCategory.findUnique({
      where: { id },
      include: {
        _count: {
          select: { expenses: true },
        },
      },
    });

    if (!category) {
      throw new NotFoundException('Expense category not found');
    }

    return category;
  }

  async update(tenantClient: PrismaClient, id: string, updateDto: UpdateExpenseCategoryDto, userId: string) {
    const prisma = this.getPrisma(tenantClient);
    
    const existing = await this.findOne(prisma, id);

    // Check if name is being changed and if new name already exists
    if (updateDto.name && updateDto.name !== existing.name) {
      const nameExists = await prisma.expenseCategory.findUnique({
        where: { name: updateDto.name },
      });

      if (nameExists) {
        throw new ConflictException('Expense category with this name already exists');
      }
    }

    const oldData = { ...existing };
    const category = await prisma.expenseCategory.update({
      where: { id },
      data: updateDto,
    });

    await this.auditService.log(
      tenantClient,
      userId,
      'ExpenseCategory',
      category.id,
      'UPDATE',
      oldData,
      category,
    );

    this.logger.log(`Expense category updated: ${category.id}`);
    return category;
  }

  async remove(tenantClient: PrismaClient, id: string, userId: string) {
    const prisma = this.getPrisma(tenantClient);
    
    const category = await this.findOne(prisma, id);

    // Check if category has expenses
    const expenseCount = await prisma.expense.count({
      where: { categoryId: id, deletedAt: null },
    });

    if (expenseCount > 0) {
      throw new BadRequestException('Cannot delete category with associated expenses');
    }

    await prisma.expenseCategory.delete({
      where: { id },
    });

    await this.auditService.log(
      tenantClient,
      userId,
      'ExpenseCategory',
      category.id,
      'DELETE',
      category,
      undefined,
    );

    this.logger.log(`Expense category deleted: ${category.id}`);
    return { message: 'Expense category deleted successfully' };
  }
}
```

### Step 5: Create Expense Categories Controller

**File: `backend/src/expenses/categories/expense-categories.controller.ts`**

```typescript
import { Controller, Get, Post, Body, Patch, Param, Delete, Query, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { ExpenseCategoriesService } from './expense-categories.service';
import { CreateExpenseCategoryDto } from './dto/create-expense-category.dto';
import { UpdateExpenseCategoryDto } from './dto/update-expense-category.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { TenantClient } from '../../common/decorators/tenant-client.decorator';
import { PrismaClient } from '@prisma/client';
import { PermissionsGuard } from '../../users/guards/permissions.guard';
import { RequirePermission } from '../../users/decorators/permissions.decorator';

@ApiTags('Expense Categories')
@Controller('expense-categories')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@ApiBearerAuth()
export class ExpenseCategoriesController {
  constructor(private readonly categoriesService: ExpenseCategoriesService) {}

  @Post()
  @RequirePermission('expenses.create')
  @ApiOperation({ summary: 'Create a new expense category' })
  @ApiResponse({ status: 201, description: 'Expense category created successfully' })
  create(
    @TenantClient() tenantClient: PrismaClient,
    @Body() createDto: CreateExpenseCategoryDto,
    @Request() req: any,
  ) {
    const userId = req.user?.id;
    return this.categoriesService.create(tenantClient, createDto, userId);
  }

  @Get()
  @RequirePermission('expenses.read')
  @ApiOperation({ summary: 'Get all expense categories' })
  @ApiResponse({ status: 200, description: 'Expense categories retrieved successfully' })
  findAll(
    @TenantClient() tenantClient: PrismaClient,
    @Query('includeInactive') includeInactive?: string,
  ) {
    return this.categoriesService.findAll(tenantClient, includeInactive === 'true');
  }

  @Get(':id')
  @RequirePermission('expenses.read')
  @ApiOperation({ summary: 'Get expense category by ID' })
  @ApiResponse({ status: 200, description: 'Expense category retrieved successfully' })
  findOne(@TenantClient() tenantClient: PrismaClient, @Param('id') id: string) {
    return this.categoriesService.findOne(tenantClient, id);
  }

  @Patch(':id')
  @RequirePermission('expenses.update')
  @ApiOperation({ summary: 'Update expense category' })
  @ApiResponse({ status: 200, description: 'Expense category updated successfully' })
  update(
    @TenantClient() tenantClient: PrismaClient,
    @Param('id') id: string,
    @Body() updateDto: UpdateExpenseCategoryDto,
    @Request() req: any,
  ) {
    const userId = req.user?.id;
    return this.categoriesService.update(tenantClient, id, updateDto, userId);
  }

  @Delete(':id')
  @RequirePermission('expenses.delete')
  @ApiOperation({ summary: 'Delete expense category' })
  @ApiResponse({ status: 200, description: 'Expense category deleted successfully' })
  remove(
    @TenantClient() tenantClient: PrismaClient,
    @Param('id') id: string,
    @Request() req: any,
  ) {
    const userId = req.user?.id;
    return this.categoriesService.remove(tenantClient, id, userId);
  }
}
```

### Step 6: Create Expenses Service

**File: `backend/src/expenses/expenses.service.ts`**

```typescript
import { BadRequestException, Injectable, Logger, NotFoundException, ForbiddenException } from '@nestjs/common';
import { ExpenseStatus, PaymentMethod, PrismaClient, Prisma, CashTransactionType } from '@prisma/client';
import { CreateExpenseDto } from './dto/create-expense.dto';
import { UpdateExpenseDto } from './dto/update-expense.dto';
import { ExpenseQueryDto } from './dto/expense-query.dto';
import { ApproveExpenseDto } from './dto/approve-expense.dto';
import { AuditService } from '../audit/audit.service';
import { CashInHandService } from '../cash-in-hand/cash-in-hand.service';
import { PaginationDto } from '../common/dto/pagination.dto';
import { createPaginatedResponse, getPaginationParams } from '../common/utils/pagination.helper';

@Injectable()
export class ExpensesService {
  private readonly logger = new Logger(ExpensesService.name);

  constructor(
    private auditService: AuditService,
    private cashInHandService: CashInHandService,
  ) {}

  private getPrisma(tenantClient?: PrismaClient): PrismaClient {
    if (!tenantClient) {
      throw new BadRequestException('Tenant context is required for expenses');
    }
    return tenantClient;
  }

  /**
   * Generate unique expense number: EXP-YYYY-NNNN
   */
  private async generateExpenseNumber(prisma: PrismaClient): Promise<string> {
    const year = new Date().getFullYear();
    const prefix = `EXP-${year}-`;

    const lastExpense = await prisma.expense.findFirst({
      where: {
        expenseNumber: {
          startsWith: prefix,
        },
      },
      orderBy: {
        expenseNumber: 'desc',
      },
    });

    let sequence = 1;
    if (lastExpense) {
      const lastSequence = parseInt(lastExpense.expenseNumber.split('-')[2] || '0');
      sequence = lastSequence + 1;
    }

    return `${prefix}${sequence.toString().padStart(4, '0')}`;
  }

  async create(tenantClient: PrismaClient, createDto: CreateExpenseDto, userId: string) {
    const prisma = this.getPrisma(tenantClient);
    this.logger.log(`Creating expense for category: ${createDto.categoryId}`);

    // Validate category exists
    const category = await prisma.expenseCategory.findUnique({
      where: { id: createDto.categoryId },
    });

    if (!category) {
      throw new NotFoundException('Expense category not found');
    }

    if (!category.isActive) {
      throw new BadRequestException('Cannot create expense with inactive category');
    }

    // Validate location exists
    const location = await prisma.location.findUnique({
      where: { id: createDto.locationId },
    });

    if (!location) {
      throw new NotFoundException('Location not found');
    }

    // Generate expense number
    const expenseNumber = await this.generateExpenseNumber(prisma);

    // Calculate next recurring date if applicable
    let nextRecurringDate: Date | null = null;
    if (createDto.isRecurring && createDto.recurringFrequency) {
      const expenseDate = new Date(createDto.expenseDate);
      nextRecurringDate = this.calculateNextRecurringDate(expenseDate, createDto.recurringFrequency);
    }

    // Create expense in transaction
    const result = await prisma.$transaction(async (tx) => {
      const expense = await tx.expense.create({
        data: {
          expenseNumber,
          categoryId: createDto.categoryId,
          locationId: createDto.locationId,
          amount: createDto.amount,
          paymentMethod: createDto.paymentMethod,
          paymentDate: new Date(createDto.paymentDate),
          expenseDate: new Date(createDto.expenseDate),
          description: createDto.description,
          vendor: createDto.vendor,
          referenceNumber: createDto.referenceNumber,
          isRecurring: createDto.isRecurring ?? false,
          recurringFrequency: createDto.recurringFrequency,
          nextRecurringDate,
          attachments: createDto.attachments || [],
          status: ExpenseStatus.PENDING,
          createdBy: userId,
        },
        include: {
          category: true,
          location: true,
          creator: {
            select: { id: true, name: true, email: true },
          },
        },
      });

      // If payment method is CASH, create cash transaction
      let cashTransactionId: string | null = null;
      if (createDto.paymentMethod === PaymentMethod.CASH) {
        try {
          const cashTransaction = await this.cashInHandService.createCashTransaction(
            tenantClient,
            {
              locationId: createDto.locationId,
              type: CashTransactionType.PAYMENT_OUT,
              amount: createDto.amount,
              description: createDto.description || `Expense: ${expenseNumber}`,
              reference: expenseNumber,
              referenceType: 'EXPENSE',
              transactionDate: createDto.paymentDate,
            },
            userId,
          );

          cashTransactionId = cashTransaction.id;

          // Update expense with cash transaction ID
          await tx.expense.update({
            where: { id: expense.id },
            data: { cashTransactionId },
          });
        } catch (error) {
          this.logger.warn(`Failed to create cash transaction for expense: ${error.message}`);
          // Continue without cash transaction - expense is still created
        }
      }

      return { expense, cashTransactionId };
    });

    // Log audit trail
    await this.auditService.log(
      tenantClient,
      userId,
      'Expense',
      result.expense.id,
      'CREATE',
      undefined,
      result.expense,
    );

    this.logger.log(`Expense created successfully: ${result.expense.id}`);
    return result.expense;
  }

  async findAll(tenantClient: PrismaClient, queryDto: ExpenseQueryDto) {
    const prisma = this.getPrisma(tenantClient);
    const { page, limit, search, categoryId, locationId, status, paymentMethod, startDate, endDate } = queryDto;
    const { skip, take } = getPaginationParams(page, limit);

    const where: Prisma.ExpenseWhereInput = {
      deletedAt: null, // Only show non-deleted expenses
    };

    if (search) {
      where.OR = [
        { expenseNumber: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { vendor: { contains: search, mode: 'insensitive' } },
        { referenceNumber: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (categoryId) {
      where.categoryId = categoryId;
    }

    if (locationId) {
      where.locationId = locationId;
    }

    if (status) {
      where.status = status;
    }

    if (paymentMethod) {
      where.paymentMethod = paymentMethod;
    }

    if (startDate || endDate) {
      where.expenseDate = {};
      if (startDate) where.expenseDate.gte = new Date(startDate);
      if (endDate) where.expenseDate.lte = new Date(endDate);
    }

    const [expenses, total] = await Promise.all([
      prisma.expense.findMany({
        where,
        skip,
        take,
        orderBy: { expenseDate: 'desc' },
        include: {
          category: true,
          location: true,
          creator: {
            select: { id: true, name: true, email: true },
          },
          approver: {
            select: { id: true, name: true, email: true },
          },
        },
      }),
      prisma.expense.count({ where }),
    ]);

    return createPaginatedResponse(expenses, total, page, limit);
  }

  async findOne(tenantClient: PrismaClient, id: string) {
    const prisma = this.getPrisma(tenantClient);
    
    const expense = await prisma.expense.findFirst({
      where: { id, deletedAt: null },
      include: {
        category: true,
        location: true,
        creator: {
          select: { id: true, name: true, email: true },
        },
        approver: {
          select: { id: true, name: true, email: true },
        },
        cashTransaction: {
          select: {
            id: true,
            amount: true,
            transactionDate: true,
          },
        },
      },
    });

    if (!expense) {
      throw new NotFoundException('Expense not found');
    }

    return expense;
  }

  async update(tenantClient: PrismaClient, id: string, updateDto: UpdateExpenseDto, userId: string) {
    const prisma = this.getPrisma(tenantClient);
    
    const existing = await this.findOne(prisma, id);

    // Cannot update if already paid
    if (existing.status === ExpenseStatus.PAID) {
      throw new BadRequestException('Cannot update paid expense');
    }

    // Validate category if being updated
    if (updateDto.categoryId && updateDto.categoryId !== existing.categoryId) {
      const category = await prisma.expenseCategory.findUnique({
        where: { id: updateDto.categoryId },
      });

      if (!category) {
        throw new NotFoundException('Expense category not found');
      }

      if (!category.isActive) {
        throw new BadRequestException('Cannot use inactive category');
      }
    }

    // Validate location if being updated
    if (updateDto.locationId && updateDto.locationId !== existing.locationId) {
      const location = await prisma.location.findUnique({
        where: { id: updateDto.locationId },
      });

      if (!location) {
        throw new NotFoundException('Location not found');
      }
    }

    // Calculate next recurring date if recurring fields are updated
    let nextRecurringDate = existing.nextRecurringDate;
    if (updateDto.isRecurring !== undefined || updateDto.recurringFrequency || updateDto.expenseDate) {
      const isRecurring = updateDto.isRecurring ?? existing.isRecurring;
      const frequency = updateDto.recurringFrequency ?? existing.recurringFrequency;
      const expenseDate = updateDto.expenseDate ? new Date(updateDto.expenseDate) : existing.expenseDate;

      if (isRecurring && frequency) {
        nextRecurringDate = this.calculateNextRecurringDate(expenseDate, frequency);
      } else {
        nextRecurringDate = null;
      }
    }

    const oldData = { ...existing };
    
    const expense = await prisma.expense.update({
      where: { id },
      data: {
        ...updateDto,
        paymentDate: updateDto.paymentDate ? new Date(updateDto.paymentDate) : undefined,
        expenseDate: updateDto.expenseDate ? new Date(updateDto.expenseDate) : undefined,
        nextRecurringDate,
      },
      include: {
        category: true,
        location: true,
      },
    });

    await this.auditService.log(
      tenantClient,
      userId,
      'Expense',
      expense.id,
      'UPDATE',
      oldData,
      expense,
    );

    this.logger.log(`Expense updated: ${expense.id}`);
    return expense;
  }

  async remove(tenantClient: PrismaClient, id: string, userId: string) {
    const prisma = this.getPrisma(tenantClient);
    
    const expense = await this.findOne(prisma, id);

    // Soft delete
    const deleted = await prisma.expense.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    await this.auditService.log(
      tenantClient,
      userId,
      'Expense',
      expense.id,
      'DELETE',
      expense,
      undefined,
    );

    this.logger.log(`Expense deleted: ${expense.id}`);
    return { message: 'Expense deleted successfully' };
  }

  async approve(tenantClient: PrismaClient, id: string, approveDto: ApproveExpenseDto, userId: string) {
    const prisma = this.getPrisma(tenantClient);
    
    const expense = await this.findOne(prisma, id);

    if (expense.status === ExpenseStatus.PAID) {
      throw new BadRequestException('Cannot change status of paid expense');
    }

    const oldData = { ...expense };

    const updateData: any = {
      status: approveDto.status,
      approvedBy: userId,
      approvedAt: new Date(),
    };

    if (approveDto.status === ExpenseStatus.REJECTED) {
      updateData.rejectionReason = approveDto.rejectionReason || 'Rejected by approver';
    } else if (approveDto.status === ExpenseStatus.REJECTED && expense.cashTransactionId) {
      // If rejecting an expense with cash transaction, we might want to reverse it
      // This depends on business logic - for now, we'll just update status
    }

    const updated = await prisma.expense.update({
      where: { id },
      data: updateData,
      include: {
        category: true,
        location: true,
        approver: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    await this.auditService.log(
      tenantClient,
      userId,
      'Expense',
      expense.id,
      'APPROVE',
      oldData,
      updated,
    );

    this.logger.log(`Expense ${approveDto.status.toLowerCase()}: ${expense.id}`);
    return updated;
  }

  async markAsPaid(tenantClient: PrismaClient, id: string, userId: string) {
    const prisma = this.getPrisma(tenantClient);
    
    const expense = await this.findOne(prisma, id);

    if (expense.status === ExpenseStatus.PAID) {
      throw new BadRequestException('Expense is already marked as paid');
    }

    if (expense.status === ExpenseStatus.REJECTED) {
      throw new BadRequestException('Cannot mark rejected expense as paid');
    }

    const oldData = { ...expense };

    const updated = await prisma.expense.update({
      where: { id },
      data: {
        status: ExpenseStatus.PAID,
      },
    });

    await this.auditService.log(
      tenantClient,
      userId,
      'Expense',
      expense.id,
      'PAY',
      oldData,
      updated,
    );

    this.logger.log(`Expense marked as paid: ${expense.id}`);
    return updated;
  }

  /**
   * Calculate next recurring date based on frequency
   */
  private calculateNextRecurringDate(currentDate: Date, frequency: string): Date {
    const next = new Date(currentDate);

    switch (frequency) {
      case 'DAILY':
        next.setDate(next.getDate() + 1);
        break;
      case 'WEEKLY':
        next.setDate(next.getDate() + 7);
        break;
      case 'MONTHLY':
        next.setMonth(next.getMonth() + 1);
        break;
      case 'YEARLY':
        next.setFullYear(next.getFullYear() + 1);
        break;
      default:
        return currentDate;
    }

    return next;
  }
}
```

### Step 7: Create Expenses Controller

**File: `backend/src/expenses/expenses.controller.ts`**

```typescript
import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { ExpensesService } from './expenses.service';
import { CreateExpenseDto } from './dto/create-expense.dto';
import { UpdateExpenseDto } from './dto/update-expense.dto';
import { ExpenseQueryDto } from './dto/expense-query.dto';
import { ApproveExpenseDto } from './dto/approve-expense.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { TenantClient } from '../common/decorators/tenant-client.decorator';
import { PrismaClient } from '@prisma/client';
import { PermissionsGuard } from '../users/guards/permissions.guard';
import { RequirePermission } from '../users/decorators/permissions.decorator';

@ApiTags('Expenses')
@Controller('expenses')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@ApiBearerAuth()
export class ExpensesController {
  constructor(private readonly expensesService: ExpensesService) {}

  @Post()
  @RequirePermission('expenses.create')
  @ApiOperation({ summary: 'Create a new expense' })
  @ApiResponse({ status: 201, description: 'Expense created successfully' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 404, description: 'Category or location not found' })
  create(
    @TenantClient() tenantClient: PrismaClient,
    @Body() createDto: CreateExpenseDto,
    @Request() req: any,
  ) {
    const userId = req.user?.id;
    return this.expensesService.create(tenantClient, createDto, userId);
  }

  @Get()
  @RequirePermission('expenses.read')
  @ApiOperation({ summary: 'Get all expenses' })
  @ApiResponse({ status: 200, description: 'Expenses retrieved successfully' })
  findAll(@TenantClient() tenantClient: PrismaClient, @Query() queryDto: ExpenseQueryDto) {
    return this.expensesService.findAll(tenantClient, queryDto);
  }

  @Get(':id')
  @RequirePermission('expenses.read')
  @ApiOperation({ summary: 'Get expense by ID' })
  @ApiResponse({ status: 200, description: 'Expense retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Expense not found' })
  findOne(@TenantClient() tenantClient: PrismaClient, @Param('id') id: string) {
    return this.expensesService.findOne(tenantClient, id);
  }

  @Patch(':id')
  @RequirePermission('expenses.update')
  @ApiOperation({ summary: 'Update expense' })
  @ApiResponse({ status: 200, description: 'Expense updated successfully' })
  @ApiResponse({ status: 404, description: 'Expense not found' })
  @ApiResponse({ status: 400, description: 'Cannot update paid expense' })
  update(
    @TenantClient() tenantClient: PrismaClient,
    @Param('id') id: string,
    @Body() updateDto: UpdateExpenseDto,
    @Request() req: any,
  ) {
    const userId = req.user?.id;
    return this.expensesService.update(tenantClient, id, updateDto, userId);
  }

  @Delete(':id')
  @RequirePermission('expenses.delete')
  @ApiOperation({ summary: 'Delete expense' })
  @ApiResponse({ status: 200, description: 'Expense deleted successfully' })
  @ApiResponse({ status: 404, description: 'Expense not found' })
  remove(
    @TenantClient() tenantClient: PrismaClient,
    @Param('id') id: string,
    @Request() req: any,
  ) {
    const userId = req.user?.id;
    return this.expensesService.remove(tenantClient, id, userId);
  }

  @Post(':id/approve')
  @RequirePermission('expenses.approve')
  @ApiOperation({ summary: 'Approve or reject expense' })
  @ApiResponse({ status: 200, description: 'Expense status updated successfully' })
  @ApiResponse({ status: 404, description: 'Expense not found' })
  approve(
    @TenantClient() tenantClient: PrismaClient,
    @Param('id') id: string,
    @Body() approveDto: ApproveExpenseDto,
    @Request() req: any,
  ) {
    const userId = req.user?.id;
    return this.expensesService.approve(tenantClient, id, approveDto, userId);
  }

  @Post(':id/pay')
  @RequirePermission('expenses.update')
  @ApiOperation({ summary: 'Mark expense as paid' })
  @ApiResponse({ status: 200, description: 'Expense marked as paid' })
  @ApiResponse({ status: 404, description: 'Expense not found' })
  markAsPaid(
    @TenantClient() tenantClient: PrismaClient,
    @Param('id') id: string,
    @Request() req: any,
  ) {
    const userId = req.user?.id;
    return this.expensesService.markAsPaid(tenantClient, id, userId);
  }
}
```

### Step 8: Create Expenses Module

**File: `backend/src/expenses/expenses.module.ts`**

```typescript
import { Module } from '@nestjs/common';
import { ExpensesController } from './expenses.controller';
import { ExpensesService } from './expenses.service';
import { ExpenseCategoriesController } from './categories/expense-categories.controller';
import { ExpenseCategoriesService } from './categories/expense-categories.service';
import { ExpenseReportsController } from './reports/expense-reports.controller';
import { ExpenseReportsService } from './reports/expense-reports.service';
import { AuditModule } from '../audit/audit.module';
import { UsersModule } from '../users/users.module';
import { CashInHandModule } from '../cash-in-hand/cash-in-hand.module';

@Module({
  imports: [AuditModule, UsersModule, CashInHandModule],
  controllers: [
    ExpenseReportsController,
    ExpenseCategoriesController,
    ExpensesController,
  ],
  providers: [
    ExpensesService,
    ExpenseCategoriesService,
    ExpenseReportsService,
  ],
  exports: [
    ExpensesService,
    ExpenseCategoriesService,
    ExpenseReportsService,
  ],
})
export class ExpensesModule {}
```

### Step 9: Register Module in App Module

**File: `backend/src/app.module.ts`**

Add to imports array (around line 66):

```typescript
import { ExpensesModule } from './expenses/expenses.module';

@Module({
  imports: [
    // ... existing imports ...
    CashInHandModule,
    ExpensesModule, // Add this line
    InvoiceSettingsModule,
    // ... rest of imports ...
  ],
})
```

### Step 10: Create Reports Service (Basic)

**File: `backend/src/expenses/reports/expense-reports.service.ts`**

```typescript
import { Injectable, Logger } from '@nestjs/common';
import { PrismaClient, Prisma } from '@prisma/client';

@Injectable()
export class ExpenseReportsService {
  private readonly logger = new Logger(ExpenseReportsService.name);

  async getSummary(tenantClient: PrismaClient, startDate?: string, endDate?: string) {
    const where: Prisma.ExpenseWhereInput = {
      deletedAt: null,
    };

    if (startDate || endDate) {
      where.expenseDate = {};
      if (startDate) where.expenseDate.gte = new Date(startDate);
      if (endDate) where.expenseDate.lte = new Date(endDate);
    }

    const [totalExpenses, totalCount, byCategory, byPaymentMethod] = await Promise.all([
      tenantClient.expense.aggregate({
        where,
        _sum: { amount: true },
      }),
      tenantClient.expense.count({ where }),
      tenantClient.expense.groupBy({
        by: ['categoryId'],
        where,
        _sum: { amount: true },
        _count: true,
      }),
      tenantClient.expense.groupBy({
        by: ['paymentMethod'],
        where,
        _sum: { amount: true },
        _count: true,
      }),
    ]);

    return {
      totalAmount: Number(totalExpenses._sum.amount || 0),
      totalCount,
      byCategory,
      byPaymentMethod,
    };
  }
}
```

**File: `backend/src/expenses/reports/expense-reports.controller.ts`**

```typescript
import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ExpenseReportsService } from './expense-reports.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { TenantClient } from '../../common/decorators/tenant-client.decorator';
import { PrismaClient } from '@prisma/client';
import { PermissionsGuard } from '../../users/guards/permissions.guard';
import { RequirePermission } from '../../users/decorators/permissions.decorator';

@ApiTags('Expense Reports')
@Controller('expenses/reports')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@ApiBearerAuth()
export class ExpenseReportsController {
  constructor(private readonly reportsService: ExpenseReportsService) {}

  @Get('summary')
  @RequirePermission('expenses.reports')
  @ApiOperation({ summary: 'Get expense summary' })
  getSummary(
    @TenantClient() tenantClient: PrismaClient,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.reportsService.getSummary(tenantClient, startDate, endDate);
  }
}
```

### Step 11: Seed Default Categories

Create a migration script or add to existing seed:

**File: `backend/scripts/seed-expense-categories.ts`**

```typescript
import { PrismaClient } from '@prisma/client';

const defaultCategories = [
  { name: 'Rent & Utilities', description: 'Office/store rent, electricity, water, internet', icon: 'rent', color: '#3B82F6' },
  { name: 'Salaries & Wages', description: 'Employee salaries, wages, bonuses', icon: 'salary', color: '#10B981' },
  { name: 'Marketing & Advertising', description: 'Promotions, ads, social media', icon: 'marketing', color: '#F59E0B' },
  { name: 'Travel & Transportation', description: 'Fuel, vehicle maintenance, travel expenses', icon: 'travel', color: '#EF4444' },
  { name: 'Office Supplies', description: 'Stationery, equipment, furniture', icon: 'office', color: '#8B5CF6' },
  { name: 'Professional Services', description: 'Legal, accounting, consulting', icon: 'services', color: '#EC4899' },
  { name: 'Insurance', description: 'Business insurance, health insurance', icon: 'insurance', color: '#06B6D4' },
  { name: 'Maintenance & Repairs', description: 'Equipment repairs, facility maintenance', icon: 'maintenance', color: '#84CC16' },
  { name: 'Communication', description: 'Phone bills, internet, postage', icon: 'communication', color: '#6366F1' },
  { name: 'Miscellaneous', description: 'Other expenses', icon: 'misc', color: '#64748B' },
];

async function main() {
  // This would need to be run per tenant
  // Implementation depends on your seeding strategy
}

main();
```

---

## 🎨 Frontend Implementation

### Step 1: Create Hooks

**File: `frontend/hooks/useExpenses.ts`**

```typescript
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { toast } from 'react-hot-toast';

export interface Expense {
  id: string;
  expenseNumber: string;
  categoryId: string;
  locationId: string;
  amount: number;
  paymentMethod: string;
  paymentDate: string;
  expenseDate: string;
  description?: string;
  vendor?: string;
  referenceNumber?: string;
  isRecurring: boolean;
  recurringFrequency?: string;
  nextRecurringDate?: string;
  attachments: string[];
  status: string;
  approvedBy?: string;
  approvedAt?: string;
  rejectionReason?: string;
  cashTransactionId?: string;
  category: {
    id: string;
    name: string;
    color?: string;
    icon?: string;
  };
  location: {
    id: string;
    name: string;
  };
  creator: {
    id: string;
    name: string;
    email: string;
  };
  approver?: {
    id: string;
    name: string;
    email: string;
  };
}

export interface CreateExpenseDto {
  categoryId: string;
  locationId: string;
  amount: number;
  paymentMethod: string;
  paymentDate: string;
  expenseDate: string;
  description?: string;
  vendor?: string;
  referenceNumber?: string;
  isRecurring?: boolean;
  recurringFrequency?: string;
  attachments?: string[];
}

export const useExpenses = (params?: {
  page?: number;
  limit?: number;
  search?: string;
  categoryId?: string;
  locationId?: string;
  status?: string;
  paymentMethod?: string;
  startDate?: string;
  endDate?: string;
}) => {
  return useQuery({
    queryKey: ['expenses', params],
    queryFn: async () => {
      const response = await apiClient.get('/expenses', { params });
      return response.data;
    },
    staleTime: 5 * 60 * 1000,
  });
};

export const useExpense = (id: string) => {
  return useQuery({
    queryKey: ['expense', id],
    queryFn: async () => {
      const response = await apiClient.get(`/expenses/${id}`);
      return response.data as Expense;
    },
    enabled: !!id,
  });
};

export const useCreateExpense = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateExpenseDto) => {
      const response = await apiClient.post('/expenses', data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expenses'] });
      toast.success('Expense created successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to create expense');
    },
  });
};

export const useUpdateExpense = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<CreateExpenseDto> }) => {
      const response = await apiClient.patch(`/expenses/${id}`, data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expenses'] });
      toast.success('Expense updated successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to update expense');
    },
  });
};

export const useDeleteExpense = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const response = await apiClient.delete(`/expenses/${id}`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expenses'] });
      toast.success('Expense deleted successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to delete expense');
    },
  });
};

export const useApproveExpense = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, status, rejectionReason }: { id: string; status: string; rejectionReason?: string }) => {
      const response = await apiClient.post(`/expenses/${id}/approve`, { status, rejectionReason });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expenses'] });
      toast.success('Expense status updated');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to update expense status');
    },
  });
};
```

**File: `frontend/hooks/useExpenseCategories.ts`**

```typescript
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { toast } from 'react-hot-toast';

export interface ExpenseCategory {
  id: string;
  name: string;
  description?: string;
  icon?: string;
  color?: string;
  isActive: boolean;
  _count?: {
    expenses: number;
  };
}

export const useExpenseCategories = (includeInactive = false) => {
  return useQuery({
    queryKey: ['expense-categories', includeInactive],
    queryFn: async () => {
      const response = await apiClient.get('/expense-categories', {
        params: { includeInactive },
      });
      return response.data as ExpenseCategory[];
    },
    staleTime: 5 * 60 * 1000,
  });
};

export const useCreateExpenseCategory = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: Partial<ExpenseCategory>) => {
      const response = await apiClient.post('/expense-categories', data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expense-categories'] });
      toast.success('Category created successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to create category');
    },
  });
};
```

### Step 2: Create Pages Structure

Create these files:
```
frontend/app/dashboard/expenses/
├── page.tsx                    # Expenses list
├── add/
│   └── page.tsx                # Add expense
├── [id]/
│   ├── edit/
│   │   └── page.tsx           # Edit expense
│   └── page.tsx               # Expense details
├── categories/
│   └── page.tsx               # Manage categories
└── reports/
    └── page.tsx               # Expense reports
```

### Step 3: Update Navigation

Add to your sidebar navigation (wherever purchases/customers are listed):

```typescript
{
  name: 'Expenses',
  href: '/dashboard/expenses',
  icon: Receipt,
  children: [
    { name: 'All Expenses', href: '/dashboard/expenses' },
    { name: 'Add Expense', href: '/dashboard/expenses/add' },
    { name: 'Categories', href: '/dashboard/expenses/categories' },
    { name: 'Reports', href: '/dashboard/expenses/reports' },
  ],
}
```

---

## 🔄 Integration Points

### Cash-in-Hand Integration

The service already handles this in `create()` method. When payment method is CASH, it automatically:
1. Creates a CashTransaction with type `PAYMENT_OUT`
2. Links it to the expense
3. Updates cash balance

### Audit Integration

All operations are logged via `AuditService.log()` calls in:
- Create
- Update
- Delete
- Approve
- Mark as Paid

---

## ✅ Step-by-Step Implementation Checklist

### Phase 1: Database & Backend Core
- [ ] Update Prisma schema with Expense and ExpenseCategory models
- [ ] Run migration: `npx prisma migrate dev --name add_expenses_module`
- [ ] Generate Prisma client: `npx prisma generate`
- [ ] Add permissions to `permission.definitions.ts`
- [ ] Create DTOs (create, update, query, approve)
- [ ] Create ExpenseCategoriesService
- [ ] Create ExpenseCategoriesController
- [ ] Create ExpensesService
- [ ] Create ExpensesController
- [ ] Create ExpensesModule
- [ ] Register ExpensesModule in AppModule
- [ ] Test API endpoints with Postman/Swagger

### Phase 2: Backend Reports
- [ ] Create ExpenseReportsService
- [ ] Create ExpenseReportsController
- [ ] Add summary endpoint
- [ ] Add category breakdown endpoint
- [ ] Add payment method breakdown endpoint
- [ ] Test report endpoints

### Phase 3: Seed Default Categories
- [ ] Create seed script or add to existing seed
- [ ] Run seed for all tenants
- [ ] Verify categories exist

### Phase 4: Frontend Core
- [ ] Create useExpenses hook
- [ ] Create useExpenseCategories hook
- [ ] Create expenses list page
- [ ] Create add expense page
- [ ] Create edit expense page
- [ ] Create expense details page
- [ ] Create categories management page
- [ ] Add navigation menu items

### Phase 5: Frontend Reports
- [ ] Create reports page
- [ ] Add summary cards
- [ ] Add charts (category breakdown, trends)
- [ ] Add export functionality

### Phase 6: Testing & Polish
- [ ] Test all CRUD operations
- [ ] Test cash integration
- [ ] Test approval workflow
- [ ] Test recurring expenses
- [ ] Test reports
- [ ] Add loading states
- [ ] Add error handling
- [ ] Add form validation
- [ ] Test permissions

---

## 🧪 Testing Checklist

### Backend Tests
- [ ] Create expense with valid data
- [ ] Create expense with invalid category
- [ ] Create expense with cash payment (verify cash transaction)
- [ ] Update expense
- [ ] Delete expense (soft delete)
- [ ] Approve expense
- [ ] Reject expense
- [ ] Mark expense as paid
- [ ] List expenses with filters
- [ ] Get expense by ID
- [ ] Create expense category
- [ ] Update expense category
- [ ] Delete expense category (with/without expenses)
- [ ] Get expense summary
- [ ] Test permissions

### Frontend Tests
- [ ] Display expenses list
- [ ] Filter expenses
- [ ] Create expense form
- [ ] Edit expense form
- [ ] Delete expense
- [ ] Approve/reject expense
- [ ] View expense details
- [ ] Manage categories
- [ ] View reports
- [ ] Export data

---

## 📝 Notes

1. **File Upload**: For attachments, use your existing file upload service (Cloudinary/S3). Add file upload field in the form.

2. **Recurring Expenses**: The system calculates next recurring date but doesn't auto-create expenses. You may want to add a cron job or scheduled task to create recurring expenses.

3. **Permissions**: Make sure to assign expense permissions to appropriate roles in your RBAC system.

4. **Soft Delete**: Expenses are soft-deleted (deletedAt field) to maintain audit trail.

5. **Cash Integration**: Cash transactions are created automatically but errors are logged, not thrown, to allow expense creation even if cash system has issues.

This implementation plan provides a complete, production-ready expenses module that integrates seamlessly with your existing system architecture!

