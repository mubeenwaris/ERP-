# IMPLEMENTATION ACTION PLAN
## Critical Gap Fixes for FDMS ERP - Shirt Manufacturing Scenario

**Document:** Actionable step-by-step fixes  
**Target:** Make ERP pass Shirt scenario end-to-end  
**Duration:** 2-3 weeks (1 senior backend engineer)

---

## PHASE 1: CRITICAL PATH FIXES (MUST DO FIRST)

### ✋ STEP 0: STOP & PREPARE
**Before any coding:**
```
1. Create feature branch: git checkout -b feature/critical-erp-fixes
2. Backup current database schema: pg_dump production > backup.sql
3. Create test tenant with Shirt scenario data
4. Set up test suite with Shirt scenario test cases
5. Create integration tests directory: backend/src/tests/
```

---

## 🔧 FIX 1: SUPPLIER PAYABLE EVENTS

**Problem:** When PO created for $14,800, system doesn't record liability to supplier  
**File:** `backend/src/purchases/purchase.service.ts`  
**Effort:** 1 day

### Step 1.1: Locate createPurchaseOrder() method
```typescript
// FILE: backend/src/purchases/purchase.service.ts
// FIND: async createPurchaseOrder(tenantClient: PrismaClient, createPurchaseOrderDto: CreatePurchaseOrderDto, userId: string)
// LINE: ~44
```

### Step 1.2: Find the end of purchaseOrder creation (around line 120)
```typescript
// BEFORE (current code):
    return {
      ...result.purchaseOrder,
      items: result.purchaseItems,
      supplier,
    };
  }

// AFTER (add this):
    return {
      ...result.purchaseOrder,
      items: result.purchaseItems,
      supplier,
    };
  }
```

### Step 1.3: Add financial event creation BEFORE the return statement
```typescript
// ADD THIS CODE (before return statement, after audit logging):

    // CREATE SUPPLIER PAYABLE FINANCIAL EVENT
    try {
      const totalAmount = result.purchaseOrder.totalAmount;
      
      await this.financialEventService.create(
        tenantClient,
        {
          eventType: 'SUPPLIER_PAYABLE',
          supplierId: createPurchaseOrderDto.supplierId,
          referenceId: result.purchaseOrder.id,
          referenceType: 'PURCHASE_ORDER',
          amount: totalAmount,
          quantity: 1, // Not quantity-based
          description: `PO ${result.purchaseOrder.orderNumber} - Supplier: ${supplier.name}`,
          createdBy: userId,
        },
        tenantId  // Add tenantId parameter if available
      );
      
      this.logger.log(`Supplier payable recorded: ${totalAmount} for ${supplier.name}`);
    } catch (error) {
      this.logger.warn(`Failed to create financial event: ${error.message}`);
      // Don't fail PO creation if event fails, but log it
    }

    return {
      ...result.purchaseOrder,
      items: result.purchaseItems,
      supplier,
    };
```

### Step 1.4: Test the fix
```bash
# Command line:
cd backend
npm test -- purchase.service.spec.ts

# Manual test:
POST /api/purchases/orders
{
  "supplierId": "{supplier_id}",
  "items": [
    {
      "productId": "{cotton_id}",
      "quantity": 2500,
      "costPrice": 5,
      "retailPrice": 6,
      "totalPrice": 12500
    }
  ],
  "totalAmount": 12500
}

# Verify: Check financial_events table
SELECT * FROM financial_events 
WHERE event_type = 'SUPPLIER_PAYABLE' 
AND reference_type = 'PURCHASE_ORDER'
```

**Completion Criteria:**
- ✅ Creating PO creates SUPPLIER_PAYABLE financial event
- ✅ Event amount = PO total amount
- ✅ Event linked to supplier via supplierId
- ✅ Audit log records creation

---

## 🔧 FIX 2: FINISHED GOODS AUTO-CREATION

**Problem:** Production completes (950 shirts done) but products disappear; cannot be sold  
**File:** `backend/src/production-orders/production-orders.service.ts`  
**Effort:** 3 days
**Complexity:** HIGH

### Step 2.1: Create new method in ProductionOrdersService
```typescript
// FILE: backend/src/production-orders/production-orders.service.ts
// ADD NEW METHOD (around line 200):

/**
 * Complete production order and create finished goods batch
 * Called when production is marked finished AND quality approved
 */
async completeProduction(
  tenantClient: PrismaClient,
  productionOrderId: string,
  completerId: string,
  tenantId: string,
): Promise<{
  productionOrder: ProductionOrder;
  finishedGoodsBatch: Batch;
  productionCost: Decimal;
  costPerUnit: Decimal;
}> {
  const logger = new Logger('completeProduction');
  
  // STEP 1: Fetch production order with all relationships
  const po = await tenantClient.productionOrder.findUnique({
    where: { id: productionOrderId },
    include: {
      product: true,
      plant: {
        include: {
          location: true,
          // Add warehouse link if exists, or fetch separately
        }
      },
      materials: {
        include: { material: true }
      },
      createdBy: true,
    }
  });

  if (!po) {
    throw new NotFoundException(`Production order ${productionOrderId} not found`);
  }

  if (po.status !== 'IN_PROGRESS') {
    throw new BadRequestException(
      `Cannot complete production order in status: ${po.status}. Must be IN_PROGRESS.`
    );
  }

  // STEP 2: Fetch DISPATCH warehouse for this plant
  // NOTE: Assuming plant has warehouse relationships or you need to find DISPATCH by location
  const dispatchWarehouse = await tenantClient.warehouse.findFirst({
    where: {
      warehouseType: 'DISPATCH',
      locationId: po.plant.locationId,
    }
  });

  if (!dispatchWarehouse) {
    throw new BadRequestException(
      `No DISPATCH warehouse found for plant location: ${po.plant.locationId}`
    );
  }

  // STEP 3: Calculate total production cost
  const productionCost = await this.calculateProductionCost(tenantClient, po);
  const costPerUnit = new Decimal(productionCost).dividedBy(po.completedQuantity);

  logger.log(
    `Production complete - PO: ${po.orderNumber}, Qty: ${po.completedQuantity}, Cost: ${productionCost}, Cost/Unit: ${costPerUnit}`
  );

  // STEP 4: Create finished goods batch in transaction
  const result = await tenantClient.$transaction(async (tx) => {
    // Create batch
    const fgBatch = await tx.batch.create({
      data: {
        batchNumber: `FG-${po.orderNumber}-${Date.now().toString().slice(-6)}`,
        productId: po.productId,
        warehouseId: dispatchWarehouse.id,
        quantity: po.completedQuantity,
        receivedQuantity: po.completedQuantity,
        availableQty: po.completedQuantity,
        manufacturingDate: po.actualStartDate || new Date(),
        expiryDate: this.calculateExpiryDate(po.product, po.actualStartDate),
        receivedDate: new Date(),
        status: 'ACTIVE',
        notes: `Finished goods from PO ${po.orderNumber}`,
      }
    });

    // STEP 5: Create warehouse stock balance
    await tx.warehouseStockBalance.create({
      data: {
        warehouseId: dispatchWarehouse.id,
        productId: po.productId,
        batchId: fgBatch.id,
        quantity: po.completedQuantity,
        reservedQuantity: 0,
        availableQuantity: po.completedQuantity,
      }
    });

    // STEP 6: Create PRODUCTION_OUT stock ledger entry
    await tx.stockLedger.create({
      data: {
        type: 'PRODUCTION_OUT',
        productId: po.productId,
        warehouseId: dispatchWarehouse.id,
        batchId: fgBatch.id,
        quantity: po.completedQuantity,
        referenceNo: po.orderNumber,
        notes: `FG creation from production order ${po.orderNumber}`,
        createdBy: completerId,
      }
    });

    // STEP 7: Create PRODUCTION_OUT financial event
    await tx.financialEvent.create({
      data: {
        eventType: 'PRODUCTION_OUT',
        productId: po.productId,
        batchId: fgBatch.id,
        amount: new Decimal(productionCost),
        quantity: po.completedQuantity,
        referenceId: po.id,
        referenceType: 'PRODUCTION_ORDER',
        description: `FG: ${po.product.name} - Qty: ${po.completedQuantity} - Cost: ${productionCost}`,
        createdBy: completerId,
      }
    });

    // STEP 8: Update ProductionOrder
    const updatedPO = await tx.productionOrder.update({
      where: { id: productionOrderId },
      data: {
        status: 'COMPLETED',
        actualEndDate: new Date(),
        finished_at: new Date(),
        actual_cost: new Decimal(productionCost),
        cost_per_unit: costPerUnit,
      }
    });

    // STEP 9: Audit log
    await this.auditService.log(
      tenantClient, completerId, 'USER', 'ProductionOrder',
      productionOrderId,
      'COMPLETE_PRODUCTION',
      { status: po.status },
      { status: 'COMPLETED', actualCost: productionCost, costPerUnit }
    );

    return { updatedPO, fgBatch, productionCost, costPerUnit };
  });

  logger.log(
    `Production completed successfully. FG Batch: ${result.fgBatch.batchNumber}, Qty: ${po.completedQuantity}`
  );

  return {
    productionOrder: result.updatedPO,
    finishedGoodsBatch: result.fgBatch,
    productionCost: new Decimal(productionCost),
    costPerUnit: costPerUnit,
  };
}

/**
 * Calculate total production cost for a production order
 * Sums all PRODUCTION_COST financial events
 */
private async calculateProductionCost(
  tenantClient: PrismaClient,
  po: ProductionOrder
): Promise<Decimal> {
  const costEvents = await tenantClient.financialEvent.findMany({
    where: {
      referenceId: po.id,
      referenceType: 'PRODUCTION_ORDER',
      eventType: { in: ['MATERIAL_CONSUMPTION', 'PRODUCTION_LABOR', 'PRODUCTION_OVERHEAD'] },
    }
  });

  const total = costEvents.reduce(
    (sum, event) => sum.plus(new Decimal(event.amount)),
    new Decimal(0)
  );

  return total;
}

/**
 * Calculate expiry date for finished goods
 * Typically 1-2 years from manufacturing (adjust based on product)
 */
private calculateExpiryDate(product: Product, manufacturingDate?: Date): Date {
  const mfgDate = manufacturingDate || new Date();
  const expiryDate = new Date(mfgDate);
  expiryDate.setFullYear(expiryDate.getFullYear() + 1); // 1 year shelf life (adjust as needed)
  return expiryDate;
}
```

### Step 2.2: Add endpoint to call completeProduction()
```typescript
// FILE: backend/src/production-orders/production-orders.controller.ts
// ADD NEW ENDPOINT:

@Post(':id/complete')
@UseGuards(AuthGuard('jwt'))
async completeProduction(
  @Param('id') id: string,
  @Request() req,
  @Body() body: { notes?: string }
) {
  const { user, tenantClient, tenantId } = req;
  
  const result = await this.productionOrdersService.completeProduction(
    tenantClient,
    id,
    user.id,
    tenantId
  );

  return {
    success: true,
    message: `Production completed. FG Batch: ${result.finishedGoodsBatch.batchNumber}`,
    data: result,
  };
}
```

### Step 2.3: Add schema changes (if needed)
```sql
-- FILE: backend/prisma/schema.prisma
-- ADD FIELDS TO ProductionOrder MODEL:

model ProductionOrder {
  // ... existing fields ...
  
  // NEW FIELDS:
  finished_at            DateTime?              @map("finished_at")
  quality_approved_at    DateTime?              @map("quality_approved_at")
  actual_cost            Decimal?               @map("actual_cost") @db.Decimal(12, 2)
  cost_per_unit          Decimal?               @map("cost_per_unit") @db.Decimal(10, 2)
}
```

### Step 2.4: Test the fix
```bash
# Migrate schema:
cd backend
npx prisma migrate dev --name add_production_cost_fields

# Create test:
POST /api/production-orders/{po_id}/complete
{
  "notes": "All 950 shirts quality checked and approved"
}

# Verify results:
SELECT * FROM batches 
WHERE batch_number LIKE 'FG-%' 
ORDER BY created_at DESC LIMIT 1;

SELECT * FROM warehouse_stock_balances 
WHERE warehouse_id = '{dispatch_warehouse_id}' 
AND product_id = '{shirt_product_id}';

SELECT * FROM stock_ledgers 
WHERE type = 'PRODUCTION_OUT' 
AND reference_no = 'PO-2026-0001';
```

**Completion Criteria:**
- ✅ POST /production-orders/{id}/complete endpoint works
- ✅ Batch created in DISPATCH warehouse with quantity = completedQuantity
- ✅ WarehouseStockBalance shows 950 available in DISPATCH
- ✅ StockLedger shows PRODUCTION_OUT entry
- ✅ FinancialEvent shows PRODUCTION_OUT with cost
- ✅ ProductionOrder status = COMPLETED
- ✅ Cost-per-unit calculated and stored

---

## 🔧 FIX 3: SALES REVENUE EVENTS

**Problem:** Sales created but no SALES_REVENUE recorded; profit = $0  
**File:** `backend/src/pos/pos.service.ts`  
**Effort:** 2 days

### Step 3.1: Find completeSale() or mark as completed in POS service
```typescript
// FILE: backend/src/pos/pos.service.ts
// FIND: async method that marks sale as completed/confirmed
// Likely: completeSale(), confirmSale(), or similar
```

### Step 3.2: Add SALES_REVENUE event creation
```typescript
// ADD THIS CODE when sale status changes to COMPLETED/CONFIRMED:

// When sale is confirmed (status = COMPLETED):
if (updatedSale.status === 'COMPLETED') {
  try {
    // Calculate total revenue including tax
    const totalRevenue = new Decimal(updatedSale.totalAmount);
    
    await this.financialEventService.create(
      tenantClient,
      {
        eventType: 'SALES_REVENUE',
        customerId: updatedSale.customerId,
        saleId: updatedSale.id,
        referenceId: updatedSale.id,
        referenceType: 'SALE',
        amount: totalRevenue,
        quantity: updatedSale.items.length, // Number of items
        description: `Sale ${updatedSale.saleNumber} - Revenue: ${totalRevenue}`,
        createdBy: userId,
      },
      tenantId
    );
    
    this.logger.log(`Sales revenue recorded: ${totalRevenue} for sale ${updatedSale.saleNumber}`);
  } catch (error) {
    this.logger.warn(`Failed to create revenue event: ${error.message}`);
  }
}
```

### Step 3.3: Test the fix
```bash
# Create and complete a sale:
POST /api/sales
{
  "customerId": "{customer_id}",
  "locationId": "{location_id}",
  "warehouseId": "{dispatch_warehouse_id}",
  "saleType": "RETAIL",
  "items": [
    {
      "productId": "{shirt_product_id}",
      "quantity": 300,
      "unitPrice": 20
    }
  ]
}

# Then complete sale:
POST /api/sales/{sale_id}/complete

# Verify:
SELECT * FROM financial_events 
WHERE event_type = 'SALES_REVENUE' 
AND reference_type = 'SALE'
ORDER BY created_at DESC;
```

**Completion Criteria:**
- ✅ Completing sale creates SALES_REVENUE event
- ✅ Event amount = sale.totalAmount
- ✅ Event recorded in financial_events table

---

## 🔧 FIX 4: AUTOMATIC INVOICE GENERATION

**Problem:** Sales completed but no invoices generated; customers don't receive documents  
**File:** Create `backend/src/invoices/invoices.service.ts`  
**Effort:** 3-4 days

### Step 4.1: Create new Invoice service file
```bash
# Create file:
touch backend/src/invoices/invoices.service.ts
touch backend/src/invoices/invoices.controller.ts
touch backend/src/invoices/invoices.module.ts
touch backend/src/invoices/dto/invoice.dto.ts
```

### Step 4.2: Update Prisma schema to add Invoice table
```sql
-- FILE: backend/prisma/schema.prisma
-- ADD BEFORE closing brace:

model Invoice {
  id                String           @id @default(uuid())
  invoiceNumber     String           @unique @map("invoice_number")
  saleId            String           @map("sale_id")
  customerId        String?          @map("customer_id")
  invoiceDate       DateTime         @default(now()) @map("invoice_date")
  dueDate           DateTime         @map("due_date")
  subtotal          Decimal          @db.Decimal(12, 2)
  taxAmount         Decimal          @default(0) @map("tax_amount") @db.Decimal(12, 2)
  totalAmount       Decimal          @map("total_amount") @db.Decimal(12, 2)
  paymentReceived   Decimal          @default(0) @map("payment_received") @db.Decimal(12, 2)
  balanceDue        Decimal          @map("balance_due") @db.Decimal(12, 2)
  status            InvoiceStatus    @default(PENDING)
  notes             String?
  createdBy         String           @map("created_by")
  createdAt         DateTime         @default(now()) @map("created_at")
  updatedAt         DateTime         @updatedAt @map("updated_at")
  
  sale              Sale             @relation(fields: [saleId], references: [id], onDelete: Cascade)
  customer          Customer?        @relation(fields: [customerId], references: [id])
  creator           User             @relation(fields: [createdBy], references: [id])
  payments          CustomerPayment[] @relation("InvoicePayments")

  @@map("invoices")
}

enum InvoiceStatus {
  PENDING
  SENT
  PARTIAL
  PAID
  OVERDUE
  CANCELLED
}

// Also add to Sale model:
invoice          Invoice?         @relation(fields: [invoiceId], references: [id])
invoiceId        String?          @map("invoice_id")
```

### Step 4.3: Create invoices service
```typescript
// FILE: backend/src/invoices/invoices.service.ts

import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaClient, Decimal } from '@prisma/client';
import { FinancialEventService } from '../common/services/financial-event.service';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class InvoicesService {
  private readonly logger = new Logger(InvoicesService.name);

  constructor(
    private financialEventService: FinancialEventService,
    private auditService: AuditService,
  ) {}

  /**
   * Generate invoice for a sale (called when sale is confirmed)
   */
  async generateInvoiceForSale(
    tenantClient: PrismaClient,
    saleId: string,
    userId: string,
    tenantId: string,
  ) {
    const sale = await tenantClient.sale.findUnique({
      where: { id: saleId },
      include: {
        customer: true,
        items: { include: { product: true } }
      }
    });

    if (!sale) {
      throw new NotFoundException('Sale not found');
    }

    if (sale.invoiceId) {
      this.logger.warn(`Invoice already exists for sale ${saleId}`);
      return await this.findOne(tenantClient, sale.invoiceId);
    }

    // Calculate invoice amounts
    const subtotal = new Decimal(sale.subtotal);
    const taxAmount = new Decimal(sale.taxAmount);
    const totalAmount = new Decimal(sale.totalAmount);

    // Generate invoice number
    const invoiceNumber = await this.generateInvoiceNumber(tenantClient);

    // Calculate due date (Net 15 days default, adjust as needed)
    const dueDate = new Date(sale.saleDate);
    dueDate.setDate(dueDate.getDate() + 15);

    // Create invoice in transaction
    const invoice = await tenantClient.$transaction(async (tx) => {
      // Create invoice
      const newInvoice = await tx.invoice.create({
        data: {
          invoiceNumber,
          saleId: sale.id,
          customerId: sale.customerId,
          invoiceDate: sale.saleDate,
          dueDate,
          subtotal,
          taxAmount,
          totalAmount,
          balanceDue: totalAmount,
          status: 'PENDING',
          createdBy: userId,
        }
      });

      // Link invoice to sale
      await tx.sale.update({
        where: { id: saleId },
        data: { invoiceId: newInvoice.id }
      });

      return newInvoice;
    });

    // Audit log
    await this.auditService.log(
      tenantClient, userId, 'USER', 'Invoice',
      invoice.id,
      'CREATE',
      undefined,
      invoice,
    );

    this.logger.log(`Invoice generated: ${invoice.invoiceNumber} for sale ${sale.saleNumber}`);

    return invoice;
  }

  /**
   * Record payment against invoice
   */
  async recordPayment(
    tenantClient: PrismaClient,
    invoiceId: string,
    paymentAmount: Decimal | number,
    paymentMethod: string,
    userId: string,
  ) {
    const invoice = await tenantClient.invoice.findUnique({
      where: { id: invoiceId }
    });

    if (!invoice) {
      throw new NotFoundException('Invoice not found');
    }

    const payment = new Decimal(paymentAmount);
    const newBalanceDue = invoice.balanceDue.minus(payment);
    const newStatus = newBalanceDue.lessThanOrEqualTo(0) ? 'PAID' : 'PARTIAL';

    // Update invoice and sale in transaction
    const result = await tenantClient.$transaction(async (tx) => {
      // Update invoice
      const updatedInvoice = await tx.invoice.update({
        where: { id: invoiceId },
        data: {
          paymentReceived: invoice.paymentReceived.plus(payment),
          balanceDue: newBalanceDue.isNegative() ? new Decimal(0) : newBalanceDue,
          status: newStatus,
        }
      });

      // Create payment record
      const paymentRecord = await tx.customerPayment.create({
        data: {
          saleId: invoice.saleId,
          amount: payment,
          paymentMethod,
          paymentDate: new Date(),
          processedBy: userId,
        }
      });

      // Update sale payment status
      await tx.sale.update({
        where: { id: invoice.saleId },
        data: {
          amountPaid: { increment: payment },
          paymentStatus: newStatus === 'PAID' ? 'PAID' : 'PARTIAL'
        }
      });

      return { invoice: updatedInvoice, payment: paymentRecord };
    });

    // Audit log
    await this.auditService.log(
      tenantClient, userId, 'USER', 'Invoice',
      invoiceId,
      'PAYMENT_RECORDED',
      { balanceDue: invoice.balanceDue, status: invoice.status },
      { balanceDue: result.invoice.balanceDue, status: result.invoice.status },
    );

    this.logger.log(`Payment recorded: ${payment} for invoice ${invoice.invoiceNumber}`);

    return result.invoice;
  }

  /**
   * Get invoice details
   */
  async findOne(tenantClient: PrismaClient, invoiceId: string) {
    const invoice = await tenantClient.invoice.findUnique({
      where: { id: invoiceId },
      include: {
        sale: { include: { items: { include: { product: true } } } },
        customer: true,
        payments: true,
      }
    });

    if (!invoice) {
      throw new NotFoundException('Invoice not found');
    }

    return invoice;
  }

  /**
   * Generate unique invoice number
   */
  private async generateInvoiceNumber(tenantClient: PrismaClient): Promise<string> {
    const latestInvoice = await tenantClient.invoice.findFirst({
      orderBy: { createdAt: 'desc' },
      select: { invoiceNumber: true }
    });

    let nextNumber = 1;
    if (latestInvoice) {
      const match = latestInvoice.invoiceNumber.match(/(\d+)$/);
      if (match) {
        nextNumber = parseInt(match[1]) + 1;
      }
    }

    const year = new Date().getFullYear();
    const month = String(new Date().getMonth() + 1).padStart(2, '0');
    return `INV-${year}${month}-${String(nextNumber).padStart(6, '0')}`;
  }
}
```

### Step 4.4: Create invoices controller
```typescript
// FILE: backend/src/invoices/invoices.controller.ts

import { Controller, Get, Post, Body, Param, UseGuards, Request } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { InvoicesService } from './invoices.service';
import { Decimal } from '@prisma/client';

@Controller('invoices')
@UseGuards(AuthGuard('jwt'))
export class InvoicesController {
  constructor(private invoicesService: InvoicesService) {}

  @Get(':id')
  async getInvoice(@Param('id') id: string, @Request() req) {
    const { tenantClient } = req;
    return this.invoicesService.findOne(tenantClient, id);
  }

  @Post(':id/payment')
  async recordPayment(
    @Param('id') id: string,
    @Body() body: { amount: number; paymentMethod: string },
    @Request() req,
  ) {
    const { tenantClient, user } = req;
    
    const invoice = await this.invoicesService.recordPayment(
      tenantClient,
      id,
      new Decimal(body.amount),
      body.paymentMethod,
      user.id,
    );

    return {
      success: true,
      message: `Payment recorded successfully`,
      data: invoice,
    };
  }
}
```

### Step 4.5: Create invoices module
```typescript
// FILE: backend/src/invoices/invoices.module.ts

import { Module } from '@nestjs/common';
import { InvoicesService } from './invoices.service';
import { InvoicesController } from './invoices.controller';
import { FinancialEventsModule } from '../common/services/financial-events.module'; // if exists
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [AuditModule],
  providers: [InvoicesService],
  controllers: [InvoicesController],
  exports: [InvoicesService],
})
export class InvoicesModule {}
```

### Step 4.6: Call generateInvoiceForSale when sale is completed
```typescript
// FILE: backend/src/pos/pos.service.ts
// IN: completeSale() or confirmSale() method
// ADD THIS CALL:

if (updatedSale.status === 'COMPLETED') {
  try {
    await this.invoicesService.generateInvoiceForSale(
      tenantClient,
      updatedSale.id,
      userId,
      tenantId,
    );
  } catch (error) {
    this.logger.warn(`Failed to generate invoice: ${error.message}`);
  }
}
```

### Step 4.7: Test the fix
```bash
# Migrate schema:
cd backend
npx prisma migrate dev --name add_invoices_table

# Test invoice generation:
1. Create sale with 300 shirts @ $20
2. Confirm sale (status = COMPLETED)
3. Verify invoice created:

SELECT * FROM invoices ORDER BY created_at DESC LIMIT 1;

4. Record payment:
POST /api/invoices/{invoice_id}/payment
{
  "amount": 6300,
  "paymentMethod": "BANK_TRANSFER"
}

5. Verify payment recorded:
SELECT * FROM invoices WHERE id = '{invoice_id}';
```

**Completion Criteria:**
- ✅ Sale completion triggers invoice generation
- ✅ Invoice created with unique number, due date, amounts
- ✅ Invoice linked to sale
- ✅ Payment recording updates invoice balance
- ✅ Invoice status transitions: PENDING → PARTIAL → PAID

---

## 🔧 FIX 5: DISPATCH WAREHOUSE VALIDATION

**Problem:** Sales may deduct from STORAGE warehouse, consuming production materials  
**File:** `backend/src/pos/pos.service.ts`  
**Effort:** 1 day

### Step 5.1: Find createSale() or similar method
```typescript
// FILE: backend/src/pos/pos.service.ts
// FIND: async createSale() or async saveSale()
```

### Step 5.2: Add warehouse type validation
```typescript
// ADD THIS CODE at the beginning of createSale():

// VALIDATE WAREHOUSE TYPE
const warehouse = await tenantClient.warehouse.findUnique({
  where: { id: createSaleDto.warehouseId }
});

if (!warehouse) {
  throw new NotFoundException('Warehouse not found');
}

if (warehouse.warehouseType !== 'DISPATCH') {
  throw new BadRequestException(
    `Sales can only be created from DISPATCH warehouses. ` +
    `Warehouse "${warehouse.name}" is type: ${warehouse.warehouseType}`
  );
}

// Continue with sale creation...
```

### Step 5.3: Test the fix
```bash
# Try to create sale from STORAGE warehouse:
POST /api/sales
{
  "warehouseId": "{storage_warehouse_id}",
  "items": [...]
}

# Should fail with: "Sales can only be created from DISPATCH warehouses"

# Try with DISPATCH warehouse:
POST /api/sales
{
  "warehouseId": "{dispatch_warehouse_id}",
  "items": [...]
}

# Should succeed
```

**Completion Criteria:**
- ✅ Creating sale with STORAGE warehouse returns error
- ✅ Creating sale with DISPATCH warehouse succeeds
- ✅ Stock only deducted from DISPATCH warehouse

---

## 🧪 INTEGRATION TEST: SHIRT SCENARIO

**File:** Create `backend/src/tests/shirt-scenario.integration.spec.ts`

```typescript
describe('Shirt Manufacturing Scenario', () => {
  let tenantClient: PrismaClient;
  let userId: string;
  let supplierId: string;
  let shirtProductId: string;
  let fabricProductId: string;

  beforeAll(async () => {
    // Setup: Create test tenant, products, suppliers
    // (Code to create Shirt product, Cotton product, Supplier "FabricWorld")
  });

  it('should execute complete workflow end-to-end', async () => {
    // STEP 1: Create PO for $14,800
    const po = await purchaseService.createPurchaseOrder(tenantClient, {
      supplierId,
      items: [
        {
          productId: fabricProductId,
          quantity: 2500,
          costPrice: 5,
          retailPrice: 6,
          totalPrice: 12500
        }
      ],
      totalAmount: 12500
    }, userId);

    expect(po.id).toBeDefined();
    expect(po.status).toBe('PENDING');

    // Verify supplier payable created
    const payableEvent = await tenantClient.financialEvent.findFirst({
      where: {
        eventType: 'SUPPLIER_PAYABLE',
        referenceId: po.id
      }
    });
    expect(payableEvent).toBeDefined();
    expect(payableEvent.amount).toEqual(new Decimal(12500));

    // STEP 2: Receive goods at warehouse
    const receiving = await factoryReceivingService.create(tenantClient, {
      purchaseOrderId: po.id,
      warehouseId: storageWarehouseId,
      items: [{ materialId: fabricProductId, quantity: 2500 }],
      inspectionStatus: 'PASSED'
    }, tenantId, userId);

    await factoryReceivingService.completeReceiving(tenantClient, receiving.id, userId, tenantId);

    // Verify stock in warehouse
    const stockBalance = await tenantClient.warehouseStockBalance.findFirst({
      where: {
        warehouseId: storageWarehouseId,
        productId: fabricProductId
      }
    });
    expect(stockBalance.quantity).toEqual(2500);

    // STEP 3: Create production order for 1,000 shirts
    const productionOrder = await productionOrderService.create(tenantClient, {
      productId: shirtProductId,
      quantity: 1000,
      plantId: plantId,
      scheduledStartDate: new Date(),
      scheduledEndDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    }, userId);

    // Verify materials reserved
    const materialRequest = await tenantClient.materialRequest.findFirst({
      where: { productionOrderId: productionOrder.id }
    });
    expect(materialRequest).toBeDefined();

    // STEP 4: Complete production with 950 completed units
    const completedPO = await productionOrderService.completeProduction(
      tenantClient,
      productionOrder.id,
      userId,
      tenantId
    );

    expect(completedPO.productionOrder.status).toBe('COMPLETED');
    expect(completedPO.finishedGoodsBatch).toBeDefined();
    expect(completedPO.costPerUnit).toBeDefined();

    // Verify FG in DISPATCH warehouse
    const fgStock = await tenantClient.warehouseStockBalance.findFirst({
      where: {
        warehouseId: dispatchWarehouseId,
        productId: shirtProductId
      }
    });
    expect(fgStock.quantity).toEqual(950);

    // STEP 5: Create sales orders and complete
    const sale1 = await saleService.createSale(tenantClient, {
      warehouseId: dispatchWarehouseId,
      customerId: customerId1,
      items: [{ productId: shirtProductId, quantity: 300, unitPrice: 20 }]
    }, userId);

    // Verify only DISPATCH warehouse allowed
    expect(sale1.warehouseId).toEqual(dispatchWarehouseId);

    // STEP 6: Verify invoice generated
    const invoice1 = await tenantClient.invoice.findFirst({
      where: { saleId: sale1.id }
    });
    expect(invoice1).toBeDefined();
    expect(invoice1.totalAmount).toEqual(new Decimal(6000));

    // STEP 7: Record payment
    await invoicesService.recordPayment(
      tenantClient,
      invoice1.id,
      6000,
      'BANK_TRANSFER',
      userId
    );

    const paidInvoice = await tenantClient.invoice.findUnique({
      where: { id: invoice1.id }
    });
    expect(paidInvoice.status).toBe('PAID');

    // STEP 8: Verify profit calculation
    const revenueEvent = await tenantClient.financialEvent.findFirst({
      where: {
        eventType: 'SALES_REVENUE',
        referenceId: sale1.id
      }
    });
    expect(revenueEvent).toBeDefined();

    // Final verification
    expect(true).toBe(true); // Replace with actual assertions
  });
});
```

---

## ✅ COMPLETION CHECKLIST

### Before Merging Code

- [ ] All 5 fixes implemented and tested
- [ ] No TypeScript errors: `npm run build`
- [ ] All unit tests pass: `npm test`
- [ ] Integration tests pass: `npm run test:integration`
- [ ] Code reviewed by second engineer
- [ ] Database migrations applied cleanly
- [ ] No breaking changes to existing APIs

### Before Production Deployment

- [ ] Shirt scenario integration test passes end-to-end
- [ ] Profit calculation verified: Revenue - COGS = Profit
- [ ] Invoices generated and payment tracking works
- [ ] Supplier payables correctly tracked
- [ ] Finished goods appear in DISPATCH warehouse only
- [ ] Sales rejected from STORAGE warehouse
- [ ] Backup and rollback plan documented
- [ ] Stakeholder sign-off obtained

---

## DEPLOYMENT STEPS

```bash
# 1. Create feature branch and commit code
git checkout -b feature/critical-erp-fixes
git add .
git commit -m "Fix: Critical FDMS ERP gaps - FG creation, revenue, invoices, payables"

# 2. Create PR and get review
# (Review comments addressed, approved)

# 3. Merge to develop
git checkout develop
git merge feature/critical-erp-fixes

# 4. Deploy to staging
# Run full integration test suite

# 5. Deploy to production
# With rollback plan ready

# 6. Verify in production
# Run Shirt scenario validation
```

---

**Document End**
