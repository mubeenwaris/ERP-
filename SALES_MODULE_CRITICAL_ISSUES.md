# Sales Module - Critical Issues & Implementation Guide

## Executive Summary

After analyzing the codebase, I've identified that **the Sales module is using the WRONG stock service**. The POS service currently uses `StockTransactionsService` which updates `StockBalance` (location-based), but it should use `StockLedgerService` which updates `WarehouseStockBalance` (warehouse-based) and creates proper `StockLedger` entries.

## Critical Issues Found

### Issue 1: Wrong Stock Service Being Used ❌

**Current Implementation (WRONG):**
```typescript
// pos.service.ts line 3599-3627
private async createStockTransactions(
  tenantClient: PrismaClient,
  sale: any,
  items: any[],
  warehouseId: string,
  locationId: string,
  userId: string,
  tx: Prisma.TransactionClient,
) {
  for (const item of items) {
    if (item.itemType === ItemType.PRODUCT && item.productId) {
      // ❌ WRONG: Uses StockTransactionsService which updates StockBalance (location-based)
      await this.stockTransactionsService.create(
        tenantClient,
        {
          productId: item.productId,
          fromLocationId: locationId,  // ❌ Uses locationId instead of warehouseId
          type: 'ISSUE',  // ❌ Old transaction type
          quantity: Number(item.quantity),
          referenceNo: `SALE-${sale.saleNumber}`,
          remarks: `POS Sale ${sale.saleNumber}`,
          saleId: sale.id,
        },
        userId,
        tx,
      );
    }
  }
}
```

**What This Does:**
- Updates `StockBalance` table (location-based, legacy)
- Does NOT create `StockLedger` entries
- Does NOT update `WarehouseStockBalance`
- Does NOT track batches with FIFO
- Does NOT prevent expired batch usage

**Correct Implementation (SHOULD BE):**
```typescript
private async createStockTransactions(
  tenantClient: PrismaClient,
  sale: any,
  items: any[],
  warehouseId: string,
  locationId: string,
  userId: string,
  tx: Prisma.TransactionClient,
) {
  for (const item of items) {
    if (item.itemType === ItemType.PRODUCT && item.productId) {
      // ✅ CORRECT: Use StockLedgerService which handles everything properly
      await this.stockLedgerService.recordMovement(
        tenantClient,
        {
          productId: item.productId,
          warehouseId: warehouseId,  // ✅ Uses warehouseId
          quantity: -Number(item.quantity),  // ✅ Negative for decrease
          movementType: StockTransactionType.OUT,  // ✅ Proper enum
          referenceType: 'SALE',
          referenceId: sale.id,
          remarks: `POS Sale ${sale.saleNumber}`,
          userId: userId,
          useFIFO: true,  // ✅ Enables FIFO batch consumption
          allowExpired: false,  // ✅ Blocks expired batches
        },
        tx,
      );
    }
  }
}
```

### Issue 2: Wrong Stock Validation ❌

**Current Implementation (WRONG):**
```typescript
// pos.service.ts line 3521-3543
private async validateStock(
  prisma: PrismaClient | Prisma.TransactionClient,
  items: any[],
  warehouseId: string,
) {
  for (const item of items) {
    if (item.itemType === ItemType.PRODUCT && item.productId) {
      // ❌ WRONG: Checks WarehouseStockBalance but doesn't validate properly
      const stockBalance = await prisma.warehouseStockBalance.findFirst({
        where: {
          productId: item.productId,
          warehouseId,
        },
      });

      if (!stockBalance || stockBalance.quantity < item.quantity) {
        throw new BadRequestException(
          `Insufficient stock in warehouse for product ${item.itemName}. ` +
          `Available: ${stockBalance?.quantity || 0}, Required: ${item.quantity}`,
        );
      }
    }
  }
}
```

**Problems:**
- Checks `quantity` instead of `availableQuantity`
- Doesn't check for expired batches
- Doesn't validate product is active
- Doesn't validate warehouse is DISPATCH type and ACTIVE

**Correct Implementation:**
```typescript
private async validateStock(
  prisma: PrismaClient | Prisma.TransactionClient,
  items: any[],
  warehouseId: string,
) {
  // 1. Validate warehouse
  const warehouse = await prisma.warehouse.findUnique({
    where: { id: warehouseId },
  });

  if (!warehouse) {
    throw new NotFoundException('Warehouse not found');
  }

  if (warehouse.warehouseType !== 'DISPATCH') {
    throw new BadRequestException(
      'Only DISPATCH warehouses can be used for sales'
    );
  }

  if (warehouse.status !== 'ACTIVE') {
    throw new BadRequestException(
      `Warehouse is ${warehouse.status}. Only ACTIVE warehouses can be used`
    );
  }

  // 2. Validate each product
  for (const item of items) {
    if (item.itemType === ItemType.PRODUCT && item.productId) {
      // Validate product exists and is active
      const product = await prisma.product.findUnique({
        where: { id: item.productId },
      });

      if (!product) {
        throw new NotFoundException(`Product ${item.itemName} not found`);
      }

      if (!product.isActive) {
        throw new BadRequestException(
          `Product ${item.itemName} is inactive`
        );
      }

      // Use StockLedgerService to check availability
      const isAvailable = await this.stockLedgerService.checkStockAvailability(
        prisma,
        item.productId,
        Number(item.quantity),
        warehouseId,
        undefined, // zoneId
        false, // allowExpired
      );

      if (!isAvailable) {
        const currentBalance = await this.stockLedgerService.getCurrentBalance(
          prisma,
          item.productId,
          warehouseId,
        );
        
        throw new BadRequestException(
          `Insufficient stock for ${item.itemName}. ` +
          `Available: ${currentBalance}, Required: ${item.quantity}. ` +
          `Cannot oversell.`
        );
      }
    }
  }
}
```

## Database Tables Involved

### 1. StockLedger (✅ Correct - Should be used)
```prisma
model StockLedger {
  id              String
  productId       String
  warehouseId     String?
  zoneId          String?
  batchId         String?
  quantity        Float  // Positive for IN, Negative for OUT
  transactionType StockTransactionType  // IN, OUT, ADJUSTMENT, TRANSFER_IN, TRANSFER_OUT, RETURN
  referenceType   String  // 'SALE', 'PURCHASE', 'TRANSFER', etc.
  referenceId     String
  openingQty      Float?
  closingQty      Float?
  remarks         String?
  createdBy       String
  createdAt       DateTime
}
```

### 2. WarehouseStockBalance (✅ Correct - Should be updated)
```prisma
model WarehouseStockBalance {
  id                String
  warehouseId       String
  zoneId            String?
  productId         String
  batchId           String?
  quantity          Float  // Total quantity
  reservedQuantity  Float  // Reserved for orders
  availableQuantity Float  // quantity - reservedQuantity
  lastUpdated       DateTime
}
```

### 3. StockBalance (❌ Legacy - Should NOT be used for warehouse operations)
```prisma
model StockBalance {
  productId    String
  locationId   String  // ❌ Location-based, not warehouse-based
  quantity     Float
  lastUpdated  DateTime
}
```

### 4. StockTransaction (❌ Legacy - Should NOT be used)
```prisma
model StockTransaction {
  id              String
  productId       String
  fromLocationId  String?  // ❌ Location-based
  toLocationId    String?
  type            String  // 'RECEIPT', 'ISSUE', 'TRANSFER', 'ADJUSTMENT'
  quantity        Float
  referenceNo     String
  remarks         String?
  saleId          String?
  createdBy       String
  createdAt       DateTime
}
```

## Implementation Plan

### Phase 1: Fix Stock Service Integration ✅

**Files to Modify:**
1. `backend/src/pos/pos.module.ts` - Add StockLedgerService dependency
2. `backend/src/pos/pos.service.ts` - Replace StockTransactionsService with StockLedgerService

**Changes:**

**File 1: pos.module.ts**
```typescript
import { Module } from '@nestjs/common';
import { PosService } from './pos.service';
import { PosController } from './pos.controller';
import { StockLedgerService } from '../common/services/stock-ledger.service';  // ✅ Add this
import { AuditService } from '../audit/audit.service';
import { CashInHandService } from '../cash-in-hand/cash-in-hand.service';
import { MasterPrismaModule } from '../master-prisma/master-prisma.module';

@Module({
  imports: [MasterPrismaModule],
  controllers: [PosController],
  providers: [
    PosService,
    StockLedgerService,  // ✅ Add this
    AuditService,
    CashInHandService,
  ],
  exports: [PosService],
})
export class PosModule {}
```

**File 2: pos.service.ts**
```typescript
// At the top, replace:
import { StockTransactionsService } from '../stock-transactions/stock-transactions.service';

// With:
import { StockLedgerService } from '../common/services/stock-ledger.service';
import { StockTransactionType } from '@prisma/client';

// In constructor, replace:
constructor(
  private stockTransactionsService: StockTransactionsService,  // ❌ Remove
  private auditService: AuditService,
  private cashInHandService: CashInHandService,
  private masterPrisma: MasterPrismaService,
) {}

// With:
constructor(
  private stockLedgerService: StockLedgerService,  // ✅ Add
  private auditService: AuditService,
  private cashInHandService: CashInHandService,
  private masterPrisma: MasterPrismaService,
) {}
```

### Phase 2: Fix createStockTransactions Method ✅

Replace the entire method (lines 3599-3627):

```typescript
private async createStockTransactions(
  tenantClient: PrismaClient,
  sale: any,
  items: any[],
  warehouseId: string,
  locationId: string,
  userId: string,
  tx: Prisma.TransactionClient,
) {
  for (const item of items) {
    if (item.itemType === ItemType.PRODUCT && item.productId) {
      // Use StockLedgerService for proper warehouse stock management
      await this.stockLedgerService.recordMovement(
        tenantClient,
        {
          productId: item.productId,
          warehouseId: warehouseId,
          quantity: -Number(item.quantity), // Negative for stock decrease
          movementType: StockTransactionType.OUT,
          referenceType: 'SALE',
          referenceId: sale.id,
          remarks: `POS Sale ${sale.saleNumber} - ${item.itemName}`,
          userId: userId,
          useFIFO: true, // Use FIFO batch consumption
          allowExpired: false, // Block expired batches
        },
        tx,
      );
    }
  }
}
```

### Phase 3: Fix validateStock Method ✅

Replace the entire method (lines 3521-3543):

```typescript
private async validateStock(
  prisma: PrismaClient | Prisma.TransactionClient,
  items: any[],
  warehouseId: string,
) {
  // 1. Validate warehouse exists and is suitable for sales
  const warehouse = await prisma.warehouse.findUnique({
    where: { id: warehouseId },
  });

  if (!warehouse) {
    throw new NotFoundException('Warehouse not found');
  }

  if (warehouse.warehouseType !== 'DISPATCH') {
    throw new BadRequestException(
      'Only DISPATCH warehouses can be used for sales. ' +
      `Selected warehouse is ${warehouse.warehouseType} type.`
    );
  }

  if (warehouse.status !== 'ACTIVE') {
    throw new BadRequestException(
      `Warehouse "${warehouse.name}" is ${warehouse.status}. ` +
      `Only ACTIVE warehouses can be used for sales.`
    );
  }

  // 2. Validate each product and check stock availability
  for (const item of items) {
    if (item.itemType === ItemType.PRODUCT && item.productId) {
      // Validate product exists and is active
      const product = await prisma.product.findUnique({
        where: { id: item.productId },
        select: {
          id: true,
          name: true,
          sku: true,
          isActive: true,
          sellingPrice: true,
          costPrice: true,
        },
      });

      if (!product) {
        throw new NotFoundException(
          `Product "${item.itemName}" not found in system`
        );
      }

      if (!product.isActive) {
        throw new BadRequestException(
          `Product "${item.itemName}" is inactive and cannot be sold`
        );
      }

      // Validate price is reasonable
      if (item.unitPrice < 0) {
        throw new BadRequestException(
          `Invalid price for "${item.itemName}"`
        );
      }

      // Validate quantity
      if (item.quantity <= 0) {
        throw new BadRequestException(
          `Invalid quantity for "${item.itemName}"`
        );
      }

      // Check stock availability using StockLedgerService
      // This checks WarehouseStockBalance and excludes expired batches
      const isAvailable = await this.stockLedgerService.checkStockAvailability(
        prisma,
        item.productId,
        Number(item.quantity),
        warehouseId,
        undefined, // zoneId - not specified for sales
        false, // allowExpired - never allow expired batches in sales
      );

      if (!isAvailable) {
        // Get current balance for error message
        const currentBalance = await this.stockLedgerService.getCurrentBalance(
          prisma,
          item.productId,
          warehouseId,
        );
        
        throw new BadRequestException(
          `Insufficient stock for "${item.itemName}". ` +
          `Available: ${currentBalance}, Required: ${item.quantity}. ` +
          `Cannot oversell. Please check warehouse stock or select a different warehouse.`
        );
      }
    }
  }
}
```

### Phase 4: Fix reverseStockTransactions Method ✅

Replace the entire method (lines 3629-3681):

```typescript
private async reverseStockTransactions(
  tenantClient: PrismaClient,
  saleId: string,
  userId: string,
  tx: Prisma.TransactionClient,
) {
  // Get the sale with items to properly reverse stock
  const sale = await tx.sale.findUnique({
    where: { id: saleId },
    include: {
      saleItems: {
        where: {
          itemType: ItemType.PRODUCT,
          productId: { not: null },
        },
      },
      warehouse: {
        select: {
          id: true,
        },
      },
    },
  });

  if (!sale) {
    throw new NotFoundException('Sale not found');
  }

  const warehouseId = sale.warehouseId || sale.warehouse?.id;
  if (!warehouseId) {
    throw new BadRequestException('Sale warehouse is required for stock reversal');
  }

  // Reverse stock for each product item using StockLedgerService
  for (const item of sale.saleItems) {
    if (item.productId && item.itemType === ItemType.PRODUCT) {
      await this.stockLedgerService.recordMovement(
        tenantClient,
        {
          productId: item.productId,
          warehouseId: warehouseId,
          quantity: Number(item.quantity), // Positive to add back
          movementType: StockTransactionType.RETURN,
          referenceType: 'SALE_CANCELLATION',
          referenceId: sale.id,
          remarks: `Stock return for cancelled sale ${sale.saleNumber} - ${item.itemName}`,
          userId: userId,
        },
        tx,
      );
    }
  }
}
```

## Testing Checklist

### Unit Tests
- [ ] Test validateStock with sufficient stock
- [ ] Test validateStock with insufficient stock (should fail)
- [ ] Test validateStock with inactive product (should fail)
- [ ] Test validateStock with non-DISPATCH warehouse (should fail)
- [ ] Test validateStock with inactive warehouse (should fail)
- [ ] Test validateStock with expired batches (should fail)
- [ ] Test createStockTransactions creates StockLedger entries
- [ ] Test createStockTransactions updates WarehouseStockBalance
- [ ] Test createStockTransactions uses FIFO
- [ ] Test reverseStockTransactions restores stock

### Integration Tests
- [ ] Create sale → Verify StockLedger entry created (type: OUT)
- [ ] Create sale → Verify WarehouseStockBalance updated
- [ ] Create sale → Verify batch consumed with FIFO
- [ ] Create sale → Verify customer balance updated
- [ ] Create sale with multiple items → Verify all stock deducted
- [ ] Cancel sale → Verify stock restored
- [ ] Attempt to sell expired batch → Verify error
- [ ] Attempt overselling → Verify error with clear message

### End-to-End Tests
- [ ] Full sale flow: Create customer → Create sale → Verify all updates
- [ ] Sale with FIFO: Create batches → Create sale → Verify oldest batch consumed first
- [ ] Sale cancellation: Create sale → Cancel → Verify stock restored

## Migration Notes

### Database Changes Required
None - all tables already exist in schema.

### Backward Compatibility
- Old `StockTransaction` entries will remain in database
- New sales will create `StockLedger` entries
- Both systems can coexist during migration
- Eventually, old `StockTransaction` table can be deprecated

### Rollback Plan
If issues occur:
1. Revert code changes to use `StockTransactionsService`
2. No database rollback needed (tables unchanged)
3. New `StockLedger` entries can be manually deleted if needed

## Benefits of This Fix

1. ✅ **Proper Warehouse Stock Tracking** - Uses WarehouseStockBalance instead of location-based StockBalance
2. ✅ **FIFO Batch Consumption** - Automatically consumes oldest batches first
3. ✅ **Expired Batch Prevention** - Blocks sales of expired inventory
4. ✅ **Complete Audit Trail** - Every movement logged in StockLedger
5. ✅ **Accurate Stock Levels** - Real-time, accurate warehouse stock balances
6. ✅ **Prevent Overselling** - Proper validation before sale creation
7. ✅ **Batch Tracking** - Full traceability of which batches were sold
8. ✅ **Concurrency Safe** - Row-level locking prevents race conditions

## Next Steps

1. ✅ Implement Phase 1: Fix Stock Service Integration
2. ✅ Implement Phase 2: Fix createStockTransactions
3. ✅ Implement Phase 3: Fix validateStock
4. ✅ Implement Phase 4: Fix reverseStockTransactions
5. ⏳ Test all scenarios
6. ⏳ Deploy to staging
7. ⏳ Verify with real data
8. ⏳ Deploy to production
