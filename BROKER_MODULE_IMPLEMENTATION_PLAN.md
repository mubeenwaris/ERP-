# 🏢 BROKER MODULE - COMPLETE IMPLEMENTATION PLAN

## 📋 OVERVIEW

**Module Name:** Broker Management  
**Integration Point:** After Sale Module  
**Color Scheme:** Green (matching Customer module: `bg-green-600`, `hover:bg-green-700`)  
**Stock Impact:** ZERO - Reference entity only

---

## 1️⃣ DATABASE SCHEMA CHANGES

### **A. New Tables**

```prisma
// backend/prisma/schema.prisma

model Broker {
  id                String              @id @default(uuid())
  brokerCode        String              @unique @map("broker_code")
  name              String
  contactPerson     String?             @map("contact_person")
  phone             String?
  email             String?
  address           String?
  zoneId            String?             @map("zone_id")
  areaId            String?             @map("area_id")
  salesTarget       Decimal?            @default(0) @map("sales_target") @db.Decimal(12, 2)
  commissionRate    Decimal             @default(0) @map("commission_rate") @db.Decimal(5, 2)
  status            BrokerStatus        @default(ACTIVE)
  isActive          Boolean             @default(true) @map("is_active")
  createdAt         DateTime            @default(now()) @map("created_at")
  updatedAt         DateTime            @updatedAt @map("updated_at")
  createdBy         String?             @map("created_by")
  updatedBy         String?             @map("updated_by")
  deletedAt         DateTime?           @map("deleted_at")
  
  // Relations
  zone              WarehouseZone?      @relation(fields: [zoneId], references: [id])
  brokerProducts    BrokerProduct[]
  brokerTerritories BrokerTerritory[]
  commissions       BrokerCommission[]
  sales             Sale[]
  customers         Customer[]

  @@index([brokerCode])
  @@index([zoneId])
  @@index([areaId])
  @@index([status])
  @@index([isActive])
  @@map("brokers")
}

model BrokerProduct {
  id              String    @id @default(uuid())
  brokerId        String    @map("broker_id")
  productId       String    @map("product_id")
  categoryId      String?   @map("category_id")
  commissionRate  Decimal?  @map("commission_rate") @db.Decimal(5, 2)
  isActive        Boolean   @default(true) @map("is_active")
  createdAt       DateTime  @default(now()) @map("created_at")
  updatedAt       DateTime  @updatedAt @map("updated_at")
  
  broker          Broker    @relation(fields: [brokerId], references: [id], onDelete: Cascade)
  product         Product   @relation(fields: [productId], references: [id])
  category        Category? @relation(fields: [categoryId], references: [id])

  @@unique([brokerId, productId])
  @@index([brokerId])
  @@index([productId])
  @@index([categoryId])
  @@map("broker_products")
}

model BrokerTerritory {
  id         String   @id @default(uuid())
  brokerId   String   @map("broker_id")
  zoneId     String?  @map("zone_id")
  areaName   String   @map("area_name")
  city       String?
  region     String?
  isActive   Boolean  @default(true) @map("is_active")
  createdAt  DateTime @default(now()) @map("created_at")
  updatedAt  DateTime @updatedAt @map("updated_at")
  
  broker     Broker   @relation(fields: [brokerId], references: [id], onDelete: Cascade)

  @@unique([brokerId, areaName])
  @@index([brokerId])
  @@index([zoneId])
  @@index([areaName])
  @@map("broker_territories")
}

model BrokerCommission {
  id                String             @id @default(uuid())
  brokerId          String             @map("broker_id")
  saleId            String             @map("sale_id")
  invoiceId         String?            @map("invoice_id")
  saleAmount        Decimal            @map("sale_amount") @db.Decimal(12, 2)
  commissionRate    Decimal            @map("commission_rate") @db.Decimal(5, 2)
  commissionAmount  Decimal            @map("commission_amount") @db.Decimal(12, 2)
  status            CommissionStatus   @default(PENDING)
  accruedDate       DateTime           @default(now()) @map("accrued_date")
  payableDate       DateTime?          @map("payable_date")
  approvedDate      DateTime?          @map("approved_date")
  approvedBy        String?            @map("approved_by")
  paidDate          DateTime?          @map("paid_date")
  paidAmount        Decimal?           @map("paid_amount") @db.Decimal(12, 2)
  paymentReference  String?            @map("payment_reference")
  notes             String?
  createdAt         DateTime           @default(now()) @map("created_at")
  updatedAt         DateTime           @updatedAt @map("updated_at")
  
  broker            Broker             @relation(fields: [brokerId], references: [id])
  sale              Sale               @relation(fields: [saleId], references: [id])
  invoice           Invoice?           @relation(fields: [invoiceId], references: [id])

  @@index([brokerId])
  @@index([saleId])
  @@index([invoiceId])
  @@index([status])
  @@index([accruedDate])
  @@map("broker_commissions")
}

enum BrokerStatus {
  ACTIVE
  INACTIVE
  SUSPENDED
}

enum CommissionStatus {
  PENDING
  APPROVED
  PAID
  CANCELLED
}
```

### **B. Modify Existing Tables**

```prisma
// Add to Sale model
model Sale {
  // ... existing fields ...
  brokerId              String?             @map("broker_id")
  brokerCommissionRate  Decimal?            @map("broker_commission_rate") @db.Decimal(5, 2)
  
  // ... existing relations ...
  broker                Broker?             @relation(fields: [brokerId], references: [id])
  brokerCommissions     BrokerCommission[]
  
  @@index([brokerId])
}

// Add to Customer model
model Customer {
  // ... existing fields ...
  defaultBrokerId  String?  @map("default_broker_id")
  territory        String?
  
  // ... existing relations ...
  defaultBroker    Broker?  @relation(fields: [defaultBrokerId], references: [id])
  
  @@index([defaultBrokerId])
}

// Add to Product model
model Product {
  // ... existing fields ...
  brokerProducts   BrokerProduct[]
}

// Add to Category model
model Category {
  // ... existing fields ...
  brokerProducts   BrokerProduct[]
}

// Add to Invoice model
model Invoice {
  // ... existing fields ...
  brokerCommissions BrokerCommission[]
}
```

---

## 2️⃣ BACKEND IMPLEMENTATION

### **Directory Structure**
```
backend/src/brokers/
├── brokers.module.ts
├── brokers.controller.ts
├── brokers.service.ts
├── dto/
│   ├── create-broker.dto.ts
│   ├── update-broker.dto.ts
│   ├── assign-products.dto.ts
│   ├── assign-territories.dto.ts
│   └── commission-filter.dto.ts
└── entities/
    └── broker.entity.ts
```

### **A. Module** (`brokers.module.ts`)

```typescript
import { Module } from '@nestjs/common';
import { BrokersController } from './brokers.controller';
import { BrokersService } from './brokers.service';
import { MultiTenantPrismaModule } from '../prisma/multi-tenant-prisma.module';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [MultiTenantPrismaModule, AuditModule],
  controllers: [BrokersController],
  providers: [BrokersService],
  exports: [BrokersService],
})
export class BrokersModule {}
```

### **B. DTOs**

#### `create-broker.dto.ts`
```typescript
import { IsString, IsOptional, IsEmail, IsNumber, IsEnum, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateBrokerDto {
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  contactPerson?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  address?: string;

  @IsOptional()
  @IsString()
  zoneId?: string;

  @IsOptional()
  @IsString()
  areaId?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  salesTarget?: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  commissionRate: number;

  @IsOptional()
  @IsEnum(['ACTIVE', 'INACTIVE', 'SUSPENDED'])
  status?: string;
}
```

#### `assign-products.dto.ts`
```typescript
import { IsString, IsArray, IsOptional, IsNumber, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';

export class AssignProductDto {
  @IsString()
  productId: string;

  @IsOptional()
  @IsString()
  categoryId?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  commissionRate?: number;
}

export class AssignProductsDto {
  @IsArray()
  @Type(() => AssignProductDto)
  products: AssignProductDto[];
}
```

#### `assign-territories.dto.ts`
```typescript
import { IsString, IsArray, IsOptional } from 'class-validator';
import { Type } from 'class-transformer';

export class AssignTerritoryDto {
  @IsOptional()
  @IsString()
  zoneId?: string;

  @IsString()
  areaName: string;

  @IsOptional()
  @IsString()
  city?: string;

  @IsOptional()
  @IsString()
  region?: string;
}

export class AssignTerritoriesDto {
  @IsArray()
  @Type(() => AssignTerritoryDto)
  territories: AssignTerritoryDto[];
}
```

### **C. Service** (`brokers.service.ts`)

```typescript
import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { MultiTenantPrismaService } from '../prisma/multi-tenant-prisma.service';
import { CreateBrokerDto } from './dto/create-broker.dto';
import { UpdateBrokerDto } from './dto/update-broker.dto';
import { AssignProductsDto } from './dto/assign-products.dto';
import { AssignTerritoriesDto } from './dto/assign-territories.dto';

@Injectable()
export class BrokersService {
  private readonly logger = new Logger(BrokersService.name);

  constructor(
    private readonly multiTenantPrisma: MultiTenantPrismaService,
  ) {}

  async create(tenantId: string, createBrokerDto: CreateBrokerDto, userId: string) {
    const prisma = await this.multiTenantPrisma.getTenantClient(tenantId);

    // Generate broker code
    const count = await prisma.broker.count();
    const brokerCode = `BRK-${String(count + 1).padStart(5, '0')}`;

    const broker = await prisma.broker.create({
      data: {
        ...createBrokerDto,
        brokerCode,
        createdBy: userId,
      },
      include: {
        zone: true,
        brokerProducts: {
          include: {
            product: true,
            category: true,
          },
        },
        brokerTerritories: true,
      },
    });

    this.logger.log(`Broker created: ${broker.id} by user ${userId}`);
    return broker;
  }

  async findAll(tenantId: string, filters?: any) {
    const prisma = await this.multiTenantPrisma.getTenantClient(tenantId);

    const where: any = {
      deletedAt: null,
    };

    if (filters?.status) {
      where.status = filters.status;
    }

    if (filters?.zoneId) {
      where.zoneId = filters.zoneId;
    }

    if (filters?.search) {
      where.OR = [
        { name: { contains: filters.search, mode: 'insensitive' } },
        { brokerCode: { contains: filters.search, mode: 'insensitive' } },
        { email: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    return prisma.broker.findMany({
      where,
      include: {
        zone: true,
        brokerProducts: {
          include: {
            product: true,
            category: true,
          },
        },
        brokerTerritories: true,
        _count: {
          select: {
            sales: true,
            commissions: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(tenantId: string, id: string) {
    const prisma = await this.multiTenantPrisma.getTenantClient(tenantId);

    const broker = await prisma.broker.findUnique({
      where: { id },
      include: {
        zone: true,
        brokerProducts: {
          include: {
            product: true,
            category: true,
          },
        },
        brokerTerritories: true,
        commissions: {
          include: {
            sale: true,
            invoice: true,
          },
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
        _count: {
          select: {
            sales: true,
            commissions: true,
          },
        },
      },
    });

    if (!broker || broker.deletedAt) {
      throw new NotFoundException(`Broker with ID ${id} not found`);
    }

    return broker;
  }

  async update(tenantId: string, id: string, updateBrokerDto: UpdateBrokerDto, userId: string) {
    const prisma = await this.multiTenantPrisma.getTenantClient(tenantId);

    await this.findOne(tenantId, id);

    const broker = await prisma.broker.update({
      where: { id },
      data: {
        ...updateBrokerDto,
        updatedBy: userId,
      },
      include: {
        zone: true,
        brokerProducts: {
          include: {
            product: true,
          },
        },
        brokerTerritories: true,
      },
    });

    this.logger.log(`Broker updated: ${id} by user ${userId}`);
    return broker;
  }

  async remove(tenantId: string, id: string, userId: string) {
    const prisma = await this.multiTenantPrisma.getTenantClient(tenantId);

    await this.findOne(tenantId, id);

    // Soft delete
    const broker = await prisma.broker.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        updatedBy: userId,
        isActive: false,
      },
    });

    this.logger.log(`Broker deleted: ${id} by user ${userId}`);
    return broker;
  }

  async assignProducts(tenantId: string, brokerId: string, assignProductsDto: AssignProductsDto, userId: string) {
    const prisma = await this.multiTenantPrisma.getTenantClient(tenantId);

    await this.findOne(tenantId, brokerId);

    // Validate products are finished goods
    for (const productDto of assignProductsDto.products) {
      const product = await prisma.product.findUnique({
        where: { id: productDto.productId },
      });

      if (!product) {
        throw new NotFoundException(`Product ${productDto.productId} not found`);
      }

      if (product.type !== 'FINISHED_GOODS') {
        throw new BadRequestException(`Product ${product.name} is not a finished good. Brokers can only be assigned to finished products.`);
      }
    }

    // Delete existing assignments
    await prisma.brokerProduct.deleteMany({
      where: { brokerId },
    });

    // Create new assignments
    const assignments = await prisma.brokerProduct.createMany({
      data: assignProductsDto.products.map((p) => ({
        brokerId,
        productId: p.productId,
        categoryId: p.categoryId,
        commissionRate: p.commissionRate,
      })),
    });

    this.logger.log(`Products assigned to broker ${brokerId} by user ${userId}`);
    return this.findOne(tenantId, brokerId);
  }

  async assignTerritories(tenantId: string, brokerId: string, assignTerritoriesDto: AssignTerritoriesDto, userId: string) {
    const prisma = await this.multiTenantPrisma.getTenantClient(tenantId);

    await this.findOne(tenantId, brokerId);

    // Delete existing territories
    await prisma.brokerTerritory.deleteMany({
      where: { brokerId },
    });

    // Create new territories
    await prisma.brokerTerritory.createMany({
      data: assignTerritoriesDto.territories.map((t) => ({
        brokerId,
        zoneId: t.zoneId,
        areaName: t.areaName,
        city: t.city,
        region: t.region,
      })),
    });

    this.logger.log(`Territories assigned to broker ${brokerId} by user ${userId}`);
    return this.findOne(tenantId, brokerId);
  }

  async getSuggestedBroker(tenantId: string, productId: string, customerArea?: string) {
    const prisma = await this.multiTenantPrisma.getTenantClient(tenantId);

    const where: any = {
      isActive: true,
      status: 'ACTIVE',
      deletedAt: null,
      brokerProducts: {
        some: {
          productId,
          isActive: true,
        },
      },
    };

    if (customerArea) {
      where.brokerTerritories = {
        some: {
          areaName: { contains: customerArea, mode: 'insensitive' },
          isActive: true,
        },
      };
    }

    const brokers = await prisma.broker.findMany({
      where,
      include: {
        brokerProducts: {
          where: { productId },
        },
        brokerTerritories: true,
      },
      take: 5,
    });

    return brokers;
  }

  async calculateCommission(tenantId: string, saleId: string) {
    const prisma = await this.multiTenantPrisma.getTenantClient(tenantId);

    const sale = await prisma.sale.findUnique({
      where: { id: saleId },
      include: {
        broker: true,
        invoice: true,
      },
    });

    if (!sale || !sale.brokerId) {
      return null;
    }

    const commissionRate = sale.brokerCommissionRate || sale.broker.commissionRate;
    const commissionAmount = (Number(sale.totalAmount) * Number(commissionRate)) / 100;

    // Check if commission already exists
    const existing = await prisma.brokerCommission.findFirst({
      where: { saleId },
    });

    if (existing) {
      return existing;
    }

    // Create commission record
    const commission = await prisma.brokerCommission.create({
      data: {
        brokerId: sale.brokerId,
        saleId: sale.id,
        invoiceId: sale.invoiceId,
        saleAmount: sale.totalAmount,
        commissionRate,
        commissionAmount,
        status: 'PENDING',
        accruedDate: new Date(),
      },
    });

    this.logger.log(`Commission calculated for sale ${saleId}: ${commissionAmount}`);
    return commission;
  }

  async getCommissions(tenantId: string, filters?: any) {
    const prisma = await this.multiTenantPrisma.getTenantClient(tenantId);

    const where: any = {};

    if (filters?.brokerId) {
      where.brokerId = filters.brokerId;
    }

    if (filters?.status) {
      where.status = filters.status;
    }

    if (filters?.startDate || filters?.endDate) {
      where.accruedDate = {};
      if (filters.startDate) {
        where.accruedDate.gte = new Date(filters.startDate);
      }
      if (filters.endDate) {
        where.accruedDate.lte = new Date(filters.endDate);
      }
    }

    return prisma.brokerCommission.findMany({
      where,
      include: {
        broker: true,
        sale: {
          include: {
            customer: true,
          },
        },
        invoice: true,
      },
      orderBy: { accruedDate: 'desc' },
    });
  }

  async approveCommission(tenantId: string, commissionId: string, userId: string) {
    const prisma = await this.multiTenantPrisma.getTenantClient(tenantId);

    const commission = await prisma.brokerCommission.update({
      where: { id: commissionId },
      data: {
        status: 'APPROVED',
        approvedDate: new Date(),
        approvedBy: userId,
        payableDate: new Date(),
      },
    });

    this.logger.log(`Commission approved: ${commissionId} by user ${userId}`);
    return commission;
  }

  async payCommission(tenantId: string, commissionId: string, paidAmount: number, paymentReference: string, userId: string) {
    const prisma = await this.multiTenantPrisma.getTenantClient(tenantId);

    const commission = await prisma.brokerCommission.update({
      where: { id: commissionId },
      data: {
        status: 'PAID',
        paidDate: new Date(),
        paidAmount,
        paymentReference,
      },
    });

    this.logger.log(`Commission paid: ${commissionId} by user ${userId}`);
    return commission;
  }

  async getBrokerPerformance(tenantId: string, brokerId: string, startDate?: Date, endDate?: Date) {
    const prisma = await this.multiTenantPrisma.getTenantClient(tenantId);

    const broker = await this.findOne(tenantId, brokerId);

    const where: any = {
      brokerId,
    };

    if (startDate || endDate) {
      where.saleDate = {};
      if (startDate) {
        where.saleDate.gte = startDate;
      }
      if (endDate) {
        where.saleDate.lte = endDate;
      }
    }

    const sales = await prisma.sale.findMany({
      where,
      include: {
        saleItems: true,
      },
    });

    const totalSales = sales.reduce((sum, sale) => sum + Number(sale.totalAmount), 0);
    const totalCommission = await prisma.brokerCommission.aggregate({
      where: {
        brokerId,
        ...(startDate || endDate ? {
          accruedDate: where.saleDate,
        } : {}),
      },
      _sum: {
        commissionAmount: true,
      },
    });

    return {
      broker,
      salesCount: sales.length,
      totalSales,
      salesTarget: Number(broker.salesTarget || 0),
      achievement: broker.salesTarget ? (totalSales / Number(broker.salesTarget)) * 100 : 0,
      totalCommission: Number(totalCommission._sum.commissionAmount || 0),
      sales,
    };
  }
}
```

### **D. Controller** (`brokers.controller.ts`)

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
import { BrokersService } from './brokers.service';
import { CreateBrokerDto } from './dto/create-broker.dto';
import { UpdateBrokerDto } from './dto/update-broker.dto';
import { AssignProductsDto } from './dto/assign-products.dto';
import { AssignTerritoriesDto } from './dto/assign-territories.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@Controller('brokers')
@UseGuards(JwtAuthGuard, RolesGuard)
export class BrokersController {
  constructor(private readonly brokersService: BrokersService) {}

  @Post()
  @Roles('ADMIN', 'MANAGER')
  create(@Request() req, @Body() createBrokerDto: CreateBrokerDto) {
    return this.brokersService.create(req.user.tenantId, createBrokerDto, req.user.sub);
  }

  @Get()
  findAll(@Request() req, @Query() filters: any) {
    return this.brokersService.findAll(req.user.tenantId, filters);
  }

  @Get('suggest')
  getSuggestedBroker(
    @Request() req,
    @Query('productId') productId: string,
    @Query('customerArea') customerArea?: string,
  ) {
    return this.brokersService.getSuggestedBroker(req.user.tenantId, productId, customerArea);
  }

  @Get('commissions')
  getCommissions(@Request() req, @Query() filters: any) {
    return this.brokersService.getCommissions(req.user.tenantId, filters);
  }

  @Get(':id')
  findOne(@Request() req, @Param('id') id: string) {
    return this.brokersService.findOne(req.user.tenantId, id);
  }

  @Get(':id/performance')
  getBrokerPerformance(
    @Request() req,
    @Param('id') id: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.brokersService.getBrokerPerformance(
      req.user.tenantId,
      id,
      startDate ? new Date(startDate) : undefined,
      endDate ? new Date(endDate) : undefined,
    );
  }

  @Patch(':id')
  @Roles('ADMIN', 'MANAGER')
  update(@Request() req, @Param('id') id: string, @Body() updateBrokerDto: UpdateBrokerDto) {
    return this.brokersService.update(req.user.tenantId, id, updateBrokerDto, req.user.sub);
  }

  @Delete(':id')
  @Roles('ADMIN', 'MANAGER')
  remove(@Request() req, @Param('id') id: string) {
    return this.brokersService.remove(req.user.tenantId, id, req.user.sub);
  }

  @Post(':id/products')
  @Roles('ADMIN', 'MANAGER')
  assignProducts(
    @Request() req,
    @Param('id') id: string,
    @Body() assignProductsDto: AssignProductsDto,
  ) {
    return this.brokersService.assignProducts(req.user.tenantId, id, assignProductsDto, req.user.sub);
  }

  @Post(':id/territories')
  @Roles('ADMIN', 'MANAGER')
  assignTerritories(
    @Request() req,
    @Param('id') id: string,
    @Body() assignTerritoriesDto: AssignTerritoriesDto,
  ) {
    return this.brokersService.assignTerritories(req.user.tenantId, id, assignTerritoriesDto, req.user.sub);
  }

  @Post('commissions/:id/approve')
  @Roles('ADMIN', 'MANAGER')
  approveCommission(@Request() req, @Param('id') id: string) {
    return this.brokersService.approveCommission(req.user.tenantId, id, req.user.sub);
  }

  @Post('commissions/:id/pay')
  @Roles('ADMIN', 'MANAGER')
  payCommission(
    @Request() req,
    @Param('id') id: string,
    @Body() body: { paidAmount: number; paymentReference: string },
  ) {
    return this.brokersService.payCommission(
      req.user.tenantId,
      id,
      body.paidAmount,
      body.paymentReference,
      req.user.sub,
    );
  }
}
```

---

## 3️⃣ FRONTEND IMPLEMENTATION

### **Directory Structure**
```
frontend/app/dashboard/brokers/
├── page.tsx                    # Broker list
├── create/
│   └── page.tsx               # Create broker
├── [id]/
│   ├── page.tsx               # Broker details
│   └── edit/
│       └── page.tsx           # Edit broker
├── commissions/
│   └── page.tsx               # Commission tracking
└── performance/
    └── page.tsx               # Performance dashboard
```

### **A. Broker List Page** (`page.tsx`)

```typescript
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Plus,
  Search,
  MoreVertical,
  Users,
  Edit,
  Trash2,
  Target,
  DollarSign,
  MapPin,
  Phone,
  Mail,
  TrendingUp
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { useBrokers } from '@/hooks/useBrokers'
import { apiClient } from '@/lib/api-client'
import { toast } from 'react-hot-toast'

export default function BrokersPage() {
  const router = useRouter()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  const { data: brokers, isLoading, refetch } = useBrokers({ search, status: statusFilter !== 'all' ? statusFilter : undefined })

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'ACTIVE':
        return <Badge className="bg-green-100 text-green-700 border-green-200">Active</Badge>
      case 'INACTIVE':
        return <Badge className="bg-gray-100 text-gray-700 border-gray-200">Inactive</Badge>
      case 'SUSPENDED':
        return <Badge className="bg-red-100 text-red-700 border-red-200">Suspended</Badge>
      default:
        return <Badge className="bg-gray-100 text-gray-700 border-gray-200">{status}</Badge>
    }
  }

  const handleDelete = async (broker: any) => {
    if (!broker?.id) return

    if (!confirm(`Are you sure you want to delete broker "${broker.name}"?`)) {
      return
    }

    try {
      await apiClient.delete(`/brokers/${broker.id}`)
      toast.success('Broker deleted successfully')
      await refetch()
    } catch (error: any) {
      console.error('Error deleting broker:', error)
      const message = error?.response?.data?.message || 'Failed to delete broker'
      toast.error(Array.isArray(message) ? message[0] : message)
    }
  }

  return (
    <ProtectedRoute>
      <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold tracking-tight text-gray-900">Brokers</h2>
            <p className="text-gray-500">Manage broker accounts, territories, and commissions.</p>
          </div>
          <div className="flex gap-2">
            <Button
              onClick={() => router.push('/dashboard/brokers/commissions')}
              variant="outline"
              className="border-green-600 text-green-600 hover:bg-green-50"
            >
              <DollarSign className="mr-2 h-4 w-4" /> Commissions
            </Button>
            <Button
              onClick={() => router.push('/dashboard/brokers/performance')}
              variant="outline"
              className="border-green-600 text-green-600 hover:bg-green-50"
            >
              <TrendingUp className="mr-2 h-4 w-4" /> Performance
            </Button>
            <Button
              onClick={() => router.push('/dashboard/brokers/create')}
              className="bg-green-600 hover:bg-green-700 text-white"
            >
              <Plus className="mr-2 h-4 w-4" /> Add Broker
            </Button>
          </div>
        </div>

        <Card className="bg-white border-gray-200 shadow-sm">
          <CardHeader className="pb-3">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex flex-1 items-center gap-2 max-w-sm">
                <div className="relative flex-1">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-500" />
                  <Input
                    placeholder="Search brokers..."
                    className="pl-8 bg-gray-50 border-gray-200"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-gray-500">Status:</span>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-[150px] bg-white border-gray-200">
                    <SelectValue placeholder="All" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    <SelectItem value="ACTIVE">Active</SelectItem>
                    <SelectItem value="INACTIVE">Inactive</SelectItem>
                    <SelectItem value="SUSPENDED">Suspended</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border border-gray-200 overflow-hidden">
              <Table>
                <TableHeader className="bg-gray-50">
                  <TableRow>
                    <TableHead className="font-semibold text-gray-900">Code</TableHead>
                    <TableHead className="font-semibold text-gray-900">Name</TableHead>
                    <TableHead className="font-semibold text-gray-900 text-center">Status</TableHead>
                    <TableHead className="font-semibold text-gray-900">Territory</TableHead>
                    <TableHead className="font-semibold text-gray-900">Contact</TableHead>
                    <TableHead className="font-semibold text-gray-900 text-right">Commission</TableHead>
                    <TableHead className="font-semibold text-gray-900 text-right">Sales Target</TableHead>
                    <TableHead className="text-right font-semibold text-gray-900">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    <TableRow>
                      <TableCell colSpan={8} className="h-24 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <div className="h-4 w-4 animate-spin rounded-full border-2 border-green-600 border-t-transparent"></div>
                          <span className="text-gray-500">Loading brokers...</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : !brokers || brokers.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="h-24 text-center text-gray-500">
                        No brokers found.
                      </TableCell>
                    </TableRow>
                  ) : (
                    brokers.map((broker: any) => (
                      <TableRow key={broker.id} className="hover:bg-gray-50 transition-colors">
                        <TableCell className="font-medium text-gray-700">
                          {broker.brokerCode}
                        </TableCell>
                        <TableCell className="font-medium text-gray-900">
                          <div className="flex items-center gap-2">
                            <Users className="h-4 w-4 text-gray-400" />
                            {broker.name}
                          </div>
                        </TableCell>
                        <TableCell className="text-center">
                          {getStatusBadge(broker.status)}
                        </TableCell>
                        <TableCell className="text-gray-600">
                          <div className="flex items-center gap-1 text-sm">
                            <MapPin className="h-3 w-3" />
                            {broker.brokerTerritories?.length > 0 
                              ? broker.brokerTerritories[0].areaName 
                              : 'No territory'}
                            {broker.brokerTerritories?.length > 1 && (
                              <span className="text-gray-400">+{broker.brokerTerritories.length - 1}</span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-gray-600">
                          <div className="flex flex-col text-sm">
                            {broker.email && (
                              <span className="flex items-center gap-1"><Mail className="h-3 w-3" /> {broker.email}</span>
                            )}
                            {broker.phone && (
                              <span className="flex items-center gap-1"><Phone className="h-3 w-3" /> {broker.phone}</span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-right font-medium text-green-600">
                          {broker.commissionRate}%
                        </TableCell>
                        <TableCell className="text-right font-medium text-gray-700">
                          ${Number(broker.salesTarget || 0).toLocaleString()}
                        </TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" className="h-8 w-8 p-0">
                                <MoreVertical className="h-4 w-4 text-gray-500" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="bg-white border-gray-200">
                              <DropdownMenuLabel>Actions</DropdownMenuLabel>
                              <DropdownMenuItem
                                className="cursor-pointer"
                                onClick={() => router.push(`/dashboard/brokers/${broker.id}`)}
                              >
                                <Target className="mr-2 h-4 w-4" /> View Details
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="cursor-pointer"
                                onClick={() => router.push(`/dashboard/brokers/${broker.id}/edit`)}
                              >
                                <Edit className="mr-2 h-4 w-4" /> Edit
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                className="cursor-pointer text-red-600 focus:text-red-700 focus:bg-red-50"
                                onClick={() => handleDelete(broker)}
                              >
                                <Trash2 className="mr-2 h-4 w-4" /> Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </ProtectedRoute>
  )
}
```

---

## 4️⃣ HOOKS & API CLIENT

### **useBrokers.ts**
```typescript
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/lib/api-client'

export function useBrokers(filters?: any) {
  return useQuery({
    queryKey: ['brokers', filters],
    queryFn: async () => {
      const params = new URLSearchParams()
      if (filters?.search) params.append('search', filters.search)
      if (filters?.status) params.append('status', filters.status)
      if (filters?.zoneId) params.append('zoneId', filters.zoneId)
      
      const response = await apiClient.get(`/brokers?${params.toString()}`)
      return response.data
    },
  })
}

export function useBroker(id: string) {
  return useQuery({
    queryKey: ['broker', id],
    queryFn: async () => {
      const response = await apiClient.get(`/brokers/${id}`)
      return response.data
    },
    enabled: !!id,
  })
}

export function useCreateBroker() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: async (data: any) => {
      const response = await apiClient.post('/brokers', data)
      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['brokers'] })
    },
  })
}

export function useBrokerCommissions(filters?: any) {
  return useQuery({
    queryKey: ['broker-commissions', filters],
    queryFn: async () => {
      const params = new URLSearchParams()
      if (filters?.brokerId) params.append('brokerId', filters.brokerId)
      if (filters?.status) params.append('status', filters.status)
      if (filters?.startDate) params.append('startDate', filters.startDate)
      if (filters?.endDate) params.append('endDate', filters.endDate)
      
      const response = await apiClient.get(`/brokers/commissions?${params.toString()}`)
      return response.data
    },
  })
}

export function useBrokerPerformance(brokerId: string, startDate?: string, endDate?: string) {
  return useQuery({
    queryKey: ['broker-performance', brokerId, startDate, endDate],
    queryFn: async () => {
      const params = new URLSearchParams()
      if (startDate) params.append('startDate', startDate)
      if (endDate) params.append('endDate', endDate)
      
      const response = await apiClient.get(`/brokers/${brokerId}/performance?${params.toString()}`)
      return response.data
    },
    enabled: !!brokerId,
  })
}
```

---

## 5️⃣ INTEGRATION WITH SALE MODULE

### **Modify POS/Sale Screen**

Add broker selection in sale creation:

```typescript
// In sale creation form
const [selectedBroker, setSelectedBroker] = useState<string | null>(null)
const { data: suggestedBrokers } = useSuggestedBrokers(selectedProduct?.id, customer?.territory)

// Auto-suggest broker when customer/product changes
useEffect(() => {
  if (customer?.defaultBrokerId) {
    setSelectedBroker(customer.defaultBrokerId)
  } else if (suggestedBrokers && suggestedBrokers.length > 0) {
    setSelectedBroker(suggestedBrokers[0].id)
  }
}, [customer, suggestedBrokers])

// In form
<div className="space-y-2">
  <Label>Broker (Optional)</Label>
  <Select value={selectedBroker || ''} onValueChange={setSelectedBroker}>
    <SelectTrigger>
      <SelectValue placeholder="Select broker (optional)" />
    </SelectTrigger>
    <SelectContent>
      <SelectItem value="">No Broker</SelectItem>
      {suggestedBrokers?.map((broker) => (
        <SelectItem key={broker.id} value={broker.id}>
          {broker.name} - {broker.commissionRate}%
        </SelectItem>
      ))}
    </SelectContent>
  </Select>
</div>

// Include in sale submission
const saleData = {
  ...otherFields,
  brokerId: selectedBroker,
  brokerCommissionRate: suggestedBrokers?.find(b => b.id === selectedBroker)?.commissionRate,
}
```

---

## 6️⃣ MIGRATION SCRIPT

```sql
-- Run this after updating schema.prisma
npx prisma migrate dev --name add_broker_module
```

---

## 7️⃣ TESTING CHECKLIST

- [ ] Create broker with all fields
- [ ] Assign products (only finished goods)
- [ ] Assign territories
- [ ] Update broker details
- [ ] Soft delete broker
- [ ] Select broker in sale (optional)
- [ ] Auto-suggest broker based on product/territory
- [ ] Calculate commission on sale completion
- [ ] Approve commission
- [ ] Pay commission
- [ ] View broker performance dashboard
- [ ] View commission reports
- [ ] Verify stock is NOT affected by broker
- [ ] Verify sale works without broker

---

## 8️⃣ DEPLOYMENT STEPS

1. **Update Prisma Schema** - Add all broker models
2. **Run Migration** - `npx prisma migrate dev`
3. **Create Backend Module** - Add brokers module to `app.module.ts`
4. **Create Frontend Pages** - Add all broker UI pages
5. **Update Sale Module** - Add broker selection
6. **Test End-to-End** - Complete workflow test
7. **Deploy** - Push to production

---

**NEXT STEP:** Shall I proceed with creating the actual implementation files?
