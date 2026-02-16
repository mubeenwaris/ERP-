# Rebuild Docker Containers - Sales Module Integration

## Overview
This document outlines the complete sales-to-products integration and container rebuild process.

## Sales Cycle Flow (Verified)

### 1. Product Selection (Master Data Integration)
- **Endpoint**: `/products/pos?locationId={id}`
- **Service**: `ProductsService.findForPOS()`
- **Logic**: 
  - Fetches products from master `Product` table
  - Filters by `isActive: true`
  - Includes `stockBalances` for the selected location
  - Returns products with real-time stock quantities

### 2. Cart Operations (Frontend)
- **Hook**: `useProducts()` - Fetches products from master data
- **Hook**: `useCart()` - Manages cart items
- **Validation**: `canAddProductToCart()` checks:
  - `stockQuantity > 0`
  - `isActive === true`

### 3. Sale Creation (Backend)
- **Endpoint**: `POST /pos/sales`
- **Service**: `PosService.createSale()`
- **Validations**:
  - Product exists in master data ✅
  - Product is active ✅
  - Stock availability checked ✅
  - Location exists ✅

### 4. Stock Movement (Single Source of Truth)
- **Service**: `StockLedgerService.recordMovement()`
- **Transaction Type**: `SALE`
- **Reference**: `saleId` linked to sale
- **Result**: 
  - Stock balance updated
  - StockTransaction record created
  - Audit trail maintained

### 5. Financial Event (Single Source of Truth)
- **Service**: `FinancialEventService.recordEvent()`
- **Event Type**: `REVENUE`
- **Reference**: `saleId` linked to sale
- **Result**: Financial event logged for profit tracking

### 6. Customer Balance Update
- Updates customer balance (if credit sale)
- Updates `totalPurchases`
- Updates `lastPurchaseDate`

### 7. Cash Transaction (If cash payment)
- Records cash in hand transaction
- Updates cash register balance

## Database Relationships

```
Product (Master Data)
  ├── id (UUID)
  ├── name
  ├── sku
  ├── sellingPrice
  ├── isActive
  └── stockBalances[]
      └── quantity (per location)

Sale
  ├── id
  ├── saleNumber
  ├── customerId (optional)
  ├── locationId
  └── saleItems[]
      ├── productId → Product.id ✅
      ├── quantity
      └── unitPrice

StockTransaction
  ├── productId → Product.id ✅
  ├── saleId → Sale.id ✅
  ├── quantity (negative for sale)
  └── type: SALE

FinancialEvent
  ├── referenceId → Sale.id ✅
  ├── referenceType: SALE
  └── eventType: REVENUE
```

## Container Rebuild Steps

### 1. Stop All Containers
```powershell
docker-compose down
```

### 2. Remove Volumes (Optional - only if you want fresh database)
```powershell
docker-compose down -v
```

### 3. Rebuild Containers
```powershell
docker-compose build --no-cache
```

### 4. Start Containers
```powershell
docker-compose up -d
```

### 5. Run Migrations (if needed)
```powershell
docker exec -it inventory_backend npm run prisma:migrate:deploy
```

### 6. Verify Services
```powershell
docker-compose ps
docker-compose logs backend
```

## Verification Checklist

After rebuild, verify:

- [ ] Database connection works
- [ ] Products endpoint returns data: `GET /products/pos?locationId={id}`
- [ ] Products include `stockBalances` array
- [ ] Sales creation works: `POST /pos/sales`
- [ ] Stock transactions created for sales
- [ ] Financial events created for completed sales
- [ ] Customer balance updates correctly
- [ ] Cash transactions recorded for cash payments

## Key Files

### Backend
- `backend/src/products/products.service.ts` - Product master data service
- `backend/src/pos/pos.service.ts` - Sales service
- `backend/src/common/services/stock-ledger.service.ts` - Stock movements
- `backend/src/common/services/financial-event.service.ts` - Financial events

### Frontend
- `frontend/hooks/pos/useProducts.ts` - Product data fetching
- `frontend/hooks/pos/useCart.ts` - Cart management
- `frontend/hooks/pos/useSales.ts` - Sales operations

## Notes

- Products MUST come from master `Product` table
- All stock movements MUST go through `StockLedgerService`
- All financial events MUST go through `FinancialEventService`
- Sales reference products via `productId` foreign key
- Stock transactions reference sales via `saleId` foreign key

