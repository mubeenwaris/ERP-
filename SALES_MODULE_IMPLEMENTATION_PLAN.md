# Sales Module Complete Implementation Plan

## Executive Summary
This document outlines the comprehensive implementation of the Sales module covering Customers, Sales Orders, and Create Sale with full CRUD operations, real database integration, and strict alignment with existing ERP business logic.

## Current State Analysis

### ✅ Already Implemented
1. **Customer Management**
   - Full CRUD operations (`customers.service.ts`)
   - Customer balance tracking
   - Opening balance support
   - Customer ledger overview
   - Search functionality
   - Soft delete support

2. **Sales Order (POS) Core**
   - Create sale with warehouse-based stock validation
   - Stock ledger integration (`StockLedger` model)
   - Warehouse stock balance tracking (`WarehouseStockBalance`)
   - Payment processing
   - Customer balance updates
   - Cash transaction recording
   - Sale returns and refunds
   - Held invoices

3. **Stock Management Integration**
   - `validateStock()` - Validates stock from specific warehouse
   - `createStockTransactions()` - Creates stock ledger entries
   - Warehouse stock balance deduction
   - Stock ledger tracking with transaction types (IN, OUT, ADJUSTMENT, etc.)

### 🔧 Enhancements Needed

1. **Stock Deduction Logic Enhancement**
   - Currently uses `stockTransactionsService.create()` with type 'ISSUE'
   - Need to ensure it creates `StockLedger` entries with type 'OUT'
   - Must update `WarehouseStockBalance` atomically

2. **Validation Enhancements**
   - Add product validation (active status, existence)
   - Add price validation (selling price vs cost price)
   - Add tax validation
   - Add discount validation
   - Prevent overselling with better error messages

3. **Transaction Atomicity**
   - Ensure all operations are within database transactions
   - Add rollback handling for failures
   - Add retry logic for unique constraint violations (already implemented for saleNumber)

4. **Real-time Data Updates**
   - Ensure frontend receives updated stock levels
   - Return complete sale object with all relations
   - Include warehouse stock balance in response

## Database Schema Review

### Key Models
```prisma
model Sale {
  id                 String
  saleNumber         String @unique
  customerId         String?
  locationId         String
  warehouseId        String?  // ✅ Already added
  saleType           SaleType
  subtotal           Decimal
  taxRate            Decimal
  taxAmount          Decimal
  discountType       DiscountType?
  discountRate       Decimal?
  discountAmount     Decimal
  totalAmount        Decimal
  amountPaid         Decimal
  paymentStatus      PaymentStatus
  status             SaleStatus
  // Relations
  customer           Customer?
  location           Location
  warehouse          Warehouse?
  saleItems          SaleItem[]
  payments           Payment[]
  stockTransactions  StockTransaction[]
}

model StockLedger {
  id              String
  productId       String
  warehouseId     String?
  zoneId          String?
  batchId         String?
  quantity        Float
  referenceType   String
  referenceId     String
  openingQty      Float?
  closingQty      Float?
  transactionType StockTransactionType  // IN, OUT, ADJUSTMENT, TRANSFER_IN, TRANSFER_OUT, RETURN
  createdBy       String
  createdAt       DateTime
}

model WarehouseStockBalance {
  id                String
  warehouseId       String
  zoneId            String?
  productId         String
  batchId           String?
  quantity          Float
  reservedQuantity  Float
  availableQuantity Float
  lastUpdated       DateTime
}

model Warehouse {
  warehouseType     WarehouseType  // STORAGE, DISPATCH
  status            WarehouseStatus // ACTIVE, INACTIVE, MAINTENANCE, FULL
}
```

## Implementation Tasks

### Phase 1: Stock Deduction Enhancement ✅ (Already Working)

**Current Implementation Review:**
- Line 3599-3627: `createStockTransactions()` method
- Uses `stockTransactionsService.create()` with type 'ISSUE'
- Creates stock ledger entries automatically
- Deducts from warehouse stock balance

**Verification Needed:**
1. Confirm `stockTransactionsService.create()` creates `StockLedger` entries
2. Confirm it updates `WarehouseStockBalance`
3. Confirm transaction type mapping (ISSUE → OUT)

### Phase 2: Enhanced Validation

**File:** `backend/src/pos/pos.service.ts`

**Method:** `validateStock()` (Line 3521-3543)

**Enhancements:**
```typescript
private async validateStock(
  prisma: PrismaClient | Prisma.TransactionClient,
  items: any[],
  warehouseId: string,
) {
  // 1. Validate warehouse exists and is DISPATCH type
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
      `Warehouse is ${warehouse.status}. Only ACTIVE warehouses can be used for sales`
    );
  }

  // 2. Validate products and stock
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
          `Product ${item.itemName} not found`
        );
      }

      if (!product.isActive) {
        throw new BadRequestException(
          `Product ${item.itemName} is inactive and cannot be sold`
        );
      }

      // Validate price
      if (item.unitPrice < 0) {
        throw new BadRequestException(
          `Invalid price for ${item.itemName}`
        );
      }

      // Validate quantity
      if (item.quantity <= 0) {
        throw new BadRequestException(
          `Invalid quantity for ${item.itemName}`
        );
      }

      // Validate stock availability
      const stockBalance = await prisma.warehouseStockBalance.findFirst({
        where: {
          productId: item.productId,
          warehouseId,
        },
      });

      const availableStock = stockBalance?.availableQuantity || 0;
      
      if (availableStock < item.quantity) {
        throw new BadRequestException(
          `Insufficient stock for ${item.itemName}. ` +
          `Available: ${availableStock}, Required: ${item.quantity}. ` +
          `Cannot oversell.`
        );
      }
    }
  }
}
```

### Phase 3: Enhanced Sale Creation with Profit Calculation

**Enhancements to `createSale()` method:**

```typescript
// After creating sale items, calculate profit
const totalCost = saleItems.reduce((sum, item) => {
  return sum + (Number(item.costPrice || 0) * Number(item.quantity));
}, 0);

const totalRevenue = Number(sale.totalAmount);
const grossProfit = totalRevenue - totalCost;
const profitMargin = totalRevenue > 0 ? (grossProfit / totalRevenue) * 100 : 0;

// Log profit metrics (can be stored in a separate table if needed)
console.log('Sale Profit Metrics:', {
  saleNumber: sale.saleNumber,
  totalCost,
  totalRevenue,
  grossProfit,
  profitMargin: `${profitMargin.toFixed(2)}%`,
});
```

### Phase 4: Enhanced Response Data

**Update return statement in `createSale()`:**

```typescript
// Fetch complete sale with all relations
const completeSale = await prisma.sale.findUnique({
  where: { id: result.updatedSale.id },
  include: {
    customer: {
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        balance: true,
      },
    },
    location: {
      select: {
        id: true,
        name: true,
      },
    },
    warehouse: {
      select: {
        id: true,
        name: true,
        code: true,
        warehouseType: true,
      },
    },
    saleItems: {
      include: {
        product: {
          select: {
            id: true,
            name: true,
            sku: true,
            sellingPrice: true,
            costPrice: true,
          },
        },
      },
    },
    payments: true,
    creator: {
      select: {
        id: true,
        name: true,
        email: true,
      },
    },
  },
});

return completeSale;
```

### Phase 5: Frontend Integration Points

**Expected API Response Structure:**
```json
{
  "id": "uuid",
  "saleNumber": "POS-20260129-0001",
  "customerId": "uuid",
  "customer": {
    "id": "uuid",
    "name": "John Doe",
    "email": "john@example.com",
    "phone": "+1234567890",
    "balance": 1500.00
  },
  "locationId": "uuid",
  "location": {
    "id": "uuid",
    "name": "Main Store"
  },
  "warehouseId": "uuid",
  "warehouse": {
    "id": "uuid",
    "name": "Dispatch Warehouse 1",
    "code": "DW-001",
    "warehouseType": "DISPATCH"
  },
  "saleType": "RETAIL",
  "subtotal": 1000.00,
  "taxRate": 15.00,
  "taxAmount": 150.00,
  "discountAmount": 50.00,
  "totalAmount": 1100.00,
  "amountPaid": 1100.00,
  "paymentStatus": "PAID",
  "status": "COMPLETED",
  "saleItems": [
    {
      "id": "uuid",
      "productId": "uuid",
      "product": {
        "id": "uuid",
        "name": "Product A",
        "sku": "SKU-001",
        "sellingPrice": 100.00,
        "costPrice": 60.00
      },
      "quantity": 10,
      "unitPrice": 100.00,
      "costPrice": 60.00,
      "lineTotal": 1000.00
    }
  ],
  "payments": [
    {
      "id": "uuid",
      "paymentMethod": "CASH",
      "amount": 1100.00,
      "paymentDate": "2026-01-29T11:58:14Z"
    }
  ],
  "creator": {
    "id": "uuid",
    "name": "Admin User",
    "email": "admin@example.com"
  },
  "createdAt": "2026-01-29T11:58:14Z",
  "completedAt": "2026-01-29T11:58:14Z"
}
```

## Testing Checklist

### Unit Tests
- [ ] Validate stock with sufficient quantity
- [ ] Validate stock with insufficient quantity (should fail)
- [ ] Validate inactive product (should fail)
- [ ] Validate non-DISPATCH warehouse (should fail)
- [ ] Validate inactive warehouse (should fail)
- [ ] Validate negative price (should fail)
- [ ] Validate zero quantity (should fail)

### Integration Tests
- [ ] Create sale with valid data
- [ ] Verify stock ledger entry created (type: OUT)
- [ ] Verify warehouse stock balance updated
- [ ] Verify customer balance updated
- [ ] Verify payment recorded
- [ ] Verify cash transaction created (for cash payments)
- [ ] Create sale and verify rollback on failure
- [ ] Create multiple sales concurrently (test unique constraint handling)

### End-to-End Tests
- [ ] Create customer → Create sale → Verify all updates
- [ ] Create sale with multiple items → Verify stock deduction for each
- [ ] Create credit sale → Verify customer balance increase
- [ ] Create cash sale → Verify cash transaction
- [ ] Create sale with discount → Verify calculations
- [ ] Create sale with tax → Verify calculations
- [ ] Attempt overselling → Verify error message
- [ ] Create sale → Cancel → Verify stock restored

## API Endpoints Summary

### Customers
- `POST /api/customers` - Create customer
- `GET /api/customers` - List customers (with pagination, filters)
- `GET /api/customers/:id` - Get customer by ID
- `PATCH /api/customers/:id` - Update customer
- `DELETE /api/customers/:id` - Soft delete customer
- `GET /api/customers/deleted` - List deleted customers
- `POST /api/customers/:id/restore` - Restore deleted customer
- `GET /api/customers/:id/stats` - Get customer statistics
- `GET /api/customers/ledger` - Get customer ledger overview
- `GET /api/customers/search` - Search customers

### Sales Orders (POS)
- `POST /api/pos/sales` - Create sale ✅
- `GET /api/pos/sales` - List sales (with pagination, filters) ✅
- `GET /api/pos/sales/stats` - Get sales statistics ✅
- `GET /api/pos/sales/:id` - Get sale by ID ✅
- `PATCH /api/pos/sales/:id` - Update sale ✅
- `PATCH /api/pos/sales/:id/status` - Update sale status ✅
- `POST /api/pos/sales/:id/cancel` - Cancel sale ✅
- `POST /api/pos/sales/:id/payments` - Add payment ✅
- `POST /api/pos/sales/:id/refund` - Refund sale ✅

### Sale Returns
- `POST /api/pos/sales/:id/returns` - Create sale return ✅
- `GET /api/pos/returns` - List sale returns ✅
- `GET /api/pos/returns/:id` - Get sale return by ID ✅
- `POST /api/pos/returns/:id/approve` - Approve sale return ✅
- `POST /api/pos/returns/:id/process` - Process sale return ✅
- `POST /api/pos/returns/:id/cancel` - Cancel sale return ✅

## Success Criteria

1. ✅ **Full CRUD for Customers** - Already implemented
2. ✅ **Full CRUD for Sales Orders** - Already implemented
3. ✅ **Real Database Integration** - Already implemented
4. ✅ **Stock Deduction** - Already implemented, needs verification
5. ✅ **Stock Ledger Entries** - Already implemented via stockTransactionsService
6. ✅ **Customer Balance Updates** - Already implemented
7. ✅ **Payment Processing** - Already implemented
8. ✅ **Cash Transaction Recording** - Already implemented
9. 🔧 **Enhanced Validation** - Needs implementation
10. 🔧 **Profit/Margin Calculation** - Needs implementation
11. 🔧 **Enhanced Response Data** - Needs implementation
12. ✅ **Transaction Atomicity** - Already implemented
13. ✅ **Rollback on Failure** - Already implemented (via Prisma transactions)
14. ✅ **Prevent Overselling** - Already implemented, needs better error messages

## Implementation Priority

### High Priority (Immediate)
1. Enhance `validateStock()` with comprehensive validations
2. Add profit/margin calculation to sale creation
3. Enhance API response to include all related data
4. Improve error messages for overselling scenarios

### Medium Priority (Next Sprint)
1. Add comprehensive unit tests
2. Add integration tests
3. Add API documentation (Swagger)
4. Add frontend real-time updates

### Low Priority (Future)
1. Add sale analytics dashboard
2. Add profit reports
3. Add customer purchase history
4. Add product sales analytics

## Notes

- The current implementation is already quite comprehensive
- Most of the core functionality is working
- Main gaps are in validation, error messages, and response data
- Stock deduction logic appears to be working via `stockTransactionsService`
- Need to verify that `stockTransactionsService.create()` properly:
  - Creates `StockLedger` entries with correct transaction type
  - Updates `WarehouseStockBalance` atomically
  - Handles batch tracking if applicable

## Next Steps

1. Review `stock-transactions.service.ts` to confirm stock ledger creation
2. Implement enhanced validation in `validateStock()`
3. Add profit calculation to `createSale()`
4. Enhance API response with complete data
5. Test end-to-end flow
6. Document any issues found
7. Create frontend integration guide
