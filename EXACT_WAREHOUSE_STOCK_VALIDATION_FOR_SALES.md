# Exact Warehouse Selection & Stock Validation for POS Sale Creation

**Purpose:** Show exactly how warehouse is selected when creating a sale and how stock is validated for successful completion

---

## 📋 Complete Sale Creation Flow - Step by Step

```
┌─────────────────────────────────────────────────────────────────────────┐
│                 FRONTEND: POS SALE CREATION SCREEN                      │
├─────────────────────────────────────────────────────────────────────────┤
│
│  User (SALES_PERSON) fills form:
│  ├─ Customer Name: "John Doe"
│  ├─ Sale Type: "RETAIL"
│  ├─ Warehouse Selection: "Select Warehouse" ⭐ DROPDOWN
│  │  └─ Shows all ACTIVE DISPATCH warehouses from database
│  │     • "Main Warehouse - FG (Finished Goods)"
│  │     • "Branch Warehouse #2"
│  │     • "District Warehouse A"
│  │
│  ├─ Product Selection:
│  │  ├─ Product: "Widget A"
│  │  ├─ Quantity: 10
│  │  ├─ Unit Price: $50
│  │  └─ Item Total: $500
│  │
│  └─ Payment Details:
│     ├─ Tax Rate: 15%
│     ├─ Total Amount: $575
│     └─ Payment Method: CASH
│
└──────────────────────────┬──────────────────────────────────────────────┘
                           ↓
```

---

## 🔌 Backend API Endpoint

**Endpoint:** `POST /api/pos/sales`

**Request Payload (JSON):**

```json
{
  "saleType": "RETAIL",
  "customerId": "cust-uuid-123",
  "warehouseId": "wh-uuid-fg-001",        ← ⭐ EXACT WAREHOUSE SELECTED
  "locationId": null,                      ← Can be null, extracted from warehouse
  "items": [
    {
      "productId": "prod-uuid-widget-a",
      "itemName": "Widget A",
      "quantity": 10,
      "unitPrice": 50,
      "itemType": "PRODUCT"
    }
  ],
  "payments": [
    {
      "method": "CASH",
      "amount": 575
    }
  ],
  "taxRate": 15,
  "discountType": null,
  "discountValue": 0,
  "totalAmount": 575
}
```

---

## 🔍 Backend Processing - Exact Steps

### STEP 1: Extract Warehouse ID from Request

**Code Location:** `backend/src/pos/pos.service.ts` - Line 60-68

```typescript
async createSale(tenantClient: PrismaClient, createSaleDto: CreateSaleDto, userId: string) {
  const prisma = this.getPrisma(tenantClient);
  const { items, payments, ...saleData } = createSaleDto;

  // 👇 CHECK 1: Warehouse ID is REQUIRED
  if (!saleData.warehouseId) {
    throw new BadRequestException('Warehouse ID is required');
  }

  // Result: ✅ Request has warehouseId: "wh-uuid-fg-001"
}
```

---

### STEP 2: Lookup Warehouse from Database

**Code Location:** `backend/src/pos/pos.service.ts` - Line 70-80

```typescript
// 👇 CHECK 2: Get warehouse details from database
const warehouse = await prisma.warehouse.findUnique({
  where: { id: saleData.warehouseId },  // ← Use the warehouseId from request
  include: { location: true },           // ← Also get related location
});

if (!warehouse) {
  throw new NotFoundException('Warehouse not found');
}

// Result: 
// warehouse = {
//   id: "wh-uuid-fg-001",
//   name: "Main Warehouse - FG",          ← ⭐ EXACT WAREHOUSE NAME
//   code: "MW-FG-001",
//   warehouseType: "DISPATCH",
//   locationId: "loc-uuid-city-1",
//   status: "ACTIVE",
//   isActive: true,
//   location: {
//     id: "loc-uuid-city-1",
//     name: "City 1"
//   }
// }
```

---

### STEP 3: Validate Warehouse Type & Status

**Code Location:** `backend/src/pos/pos.service.ts` - Line 3520-3545

```typescript
private async validateStock(
  prisma: PrismaClient | Prisma.TransactionClient,
  items: any[],
  warehouseId: string,  // ← The exact warehouse ID passed down
) {
  // 👇 CHECK 3: Warehouse must be DISPATCH type
  const warehouse = await prisma.warehouse.findUnique({
    where: { id: warehouseId },  // ← "wh-uuid-fg-001"
  });

  if (!warehouse) {
    throw new NotFoundException('Warehouse not found');
  }

  // ✅ Validation 1: Warehouse Type
  if (warehouse.warehouseType !== 'DISPATCH') {
    throw new BadRequestException(
      `Only DISPATCH warehouses can be used for sales. ` +
      `Selected warehouse is ${warehouse.warehouseType} type.`
    );
  }

  // ✅ Validation 2: Warehouse Status  
  if (warehouse.status !== 'ACTIVE') {
    throw new BadRequestException(
      `Warehouse "${warehouse.name}" is ${warehouse.status}. ` +
      `Only ACTIVE warehouses can be used for sales.`
    );
  }

  // If both checks pass:
  // warehouse = {
  //   name: "Main Warehouse - FG",
  //   warehouseType: "DISPATCH",
  //   status: "ACTIVE",
  //   isActive: true
  // }
}
```

---

### STEP 4: Extract Location ID from Warehouse

**Code Location:** `backend/src/pos/pos.service.ts` - Line 75-85

```typescript
// Set locationId from warehouse for downstream operations
saleData.locationId = warehouse.locationId;
// saleData.locationId = "loc-uuid-city-1"

// Validate location exists
const location = warehouse.location;
if (!location) {
  throw new NotFoundException('Location not found for warehouse');
}

// Result:
// saleData = {
//   warehouseId: "wh-uuid-fg-001",     ← Original selected warehouse
//   locationId: "loc-uuid-city-1",     ← Extracted from warehouse
//   ...
// }
```

---

### STEP 5: Validate Stock for Each Product in Warehouse

**Code Location:** `backend/src/pos/pos.service.ts` - Line 3550-3615

```typescript
// For each item in the sale:
for (const item of items) {
  if (item.itemType === ItemType.PRODUCT && item.productId) {
    
    // Get product details
    const product = await prisma.product.findUnique({
      where: { id: item.productId },  // ← "prod-uuid-widget-a"
      select: {
        id: true,
        name: true,
        sku: true,
        isActive: true,
      },
    });

    // ✅ Validation 1: Product exists
    if (!product) {
      throw new NotFoundException(`Product not found`);
    }

    // ✅ Validation 2: Product is active
    if (!product.isActive) {
      throw new BadRequestException(
        `Product "${item.itemName}" is inactive and cannot be sold`
      );
    }

    // ✅ Validation 3: Quantity is valid
    if (item.quantity <= 0) {
      throw new BadRequestException(
        `Invalid quantity for "${item.itemName}"`
      );
    }

    // 👇 THE CRITICAL CHECK: Stock availability in this warehouse
    const isAvailable = await this.stockLedgerService.checkStockAvailability(
      prisma,
      item.productId,              // ← "prod-uuid-widget-a"
      Number(item.quantity),       // ← 10 units required
      warehouseId,                 // ← "wh-uuid-fg-001" (EXACT WAREHOUSE)
      undefined,                   // ← No zone filter
      false,                        // ← Don't allow expired batches
    );

    // ✅ Validation 4: Stock available
    if (!isAvailable) {
      // Get current balance for error message
      const currentBalance = await this.stockLedgerService.getCurrentBalance(
        prisma,
        item.productId,
        warehouseId,  // ← Check balance in selected warehouse only
      );

      throw new BadRequestException(
        `Insufficient stock for "${item.itemName}". ` +
        `Available: ${currentBalance}, Required: ${item.quantity}. ` +
        `Cannot oversell. Please check warehouse stock or select a different warehouse.`
      );
    }
  }
}
```

---

## 📊 Database Query Details

### Query 1: Find Warehouse by ID

```sql
-- SQL Generated by Prisma ORM
SELECT * FROM warehouses 
WHERE id = 'wh-uuid-fg-001'
LIMIT 1;

-- Result:
-- id: wh-uuid-fg-001
-- name: "Main Warehouse - FG"
-- code: "MW-FG-001"
-- warehouse_type: "DISPATCH"
-- location_id: "loc-uuid-city-1"
-- status: "ACTIVE"
-- is_active: true
```

### Query 2: Find Location Related to Warehouse

```sql
SELECT * FROM locations 
WHERE id = 'loc-uuid-city-1'
LIMIT 1;

-- Result:
-- id: loc-uuid-city-1
-- name: "City 1"
-- address: "123 Main Street"
```

### Query 3: Find Product by ID

```sql
SELECT id, name, sku, is_active, selling_price, cost_price 
FROM products 
WHERE id = 'prod-uuid-widget-a'
LIMIT 1;

-- Result:
-- id: prod-uuid-widget-a
-- name: "Widget A"
-- sku: "WGT-A-001"
-- is_active: true
-- selling_price: 50.00
-- cost_price: 25.00
```

### Query 4: Check Stock in Specific Warehouse

```sql
-- This is the CRITICAL query for stock validation
SELECT quantity, reserved_quantity, available_quantity 
FROM warehouse_stock_balances 
WHERE 
  warehouse_id = 'wh-uuid-fg-001'    -- ← EXACT WAREHOUSE
  AND product_id = 'prod-uuid-widget-a'
LIMIT 1;

-- Result:
-- quantity: 50
-- reserved_quantity: 10
-- available_quantity: 40

-- Check: availableQuantity (40) >= requiredQuantity (10)?
-- ✅ YES → Can proceed with sale
```

---

## ✅ Conditions for Successful Sale Completion

### All conditions must be TRUE:

```
1. Warehouse Selection:
   ├─ ✅ Warehouse ID provided by frontend
   ├─ ✅ Warehouse exists in database
   └─ ✅ Warehouse found by ID

2. Warehouse Validation:
   ├─ ✅ warehouseType = "DISPATCH"
   ├─ ✅ status = "ACTIVE"
   └─ ✅ isActive = true

3. Location Validation:
   ├─ ✅ Location exists (related to warehouse)
   └─ ✅ locationId successfully extracted

4. Customer Validation (Optional):
   ├─ ✅ If customerId provided, customer must exist
   └─ ⚠️  If customerId null, sale is to "Walk-in Customer"

5. Product Validation (For Each Item):
   ├─ ✅ Product exists in database
   ├─ ✅ Product is active (isActive = true)
   ├─ ✅ Quantity > 0
   └─ ✅ unitPrice >= 0

6. Stock Validation (FOR EACH PRODUCT IN THE SELECTED WAREHOUSE):
   ├─ ✅ WarehouseStockBalance[warehouseId][productId] exists
   ├─ ✅ available_quantity >= required_quantity
   └─ ✅ No expired batches in the stock

If ANY condition fails → Sale creation blocked with clear error message
If ALL conditions pass → Sale created successfully
```

---

## 🎯 Practical Example: Sales Success Scenario

### Setup in Database:

```sql
-- WAREHOUSE
name: "Main Warehouse - FG"
id: "wh-uuid-fg-001"
warehouse_type: "DISPATCH"
status: "ACTIVE"
is_active: true

-- PRODUCT
name: "Widget A"
id: "prod-uuid-widget-a"
is_active: true
selling_price: 50.00
cost_price: 25.00

-- STOCK BALANCE
warehouse_id: "wh-uuid-fg-001"
product_id: "prod-uuid-widget-a"
quantity: 100
reserved_quantity: 20
available_quantity: 80
```

### Frontend Creates Sale:

```json
{
  "warehouseId": "wh-uuid-fg-001",
  "items": [{
    "productId": "prod-uuid-widget-a",
    "quantity": 10,
    "unitPrice": 50
  }],
  "taxRate": 15
}
```

### Backend Processing:

```
Step 1: Extract warehouseId ✅ "wh-uuid-fg-001"
Step 2: Lookup warehouse ✅ Found "Main Warehouse - FG"
Step 3: Check type & status ✅ DISPATCH + ACTIVE
Step 4: Extract location ✅ Found city-1
Step 5: Get product ✅ Found "Widget A"
Step 6: Check stock ✅ available_quantity (80) >= required (10)
Step 7: Create sale ✅ SUCCESSFUL

Output:
├─ Sale ID: "sale-uuid-001"
├─ Sale Number: "SALE-202401-0001"
├─ Warehouse Used: "Main Warehouse - FG" (wh-uuid-fg-001)
├─ Location: "City 1"
├─ Product: "Widget A" (qty: 10)
├─ Total: $575 (incl. 15% tax)
└─ Status: DRAFT → COMPLETED
```

---

## ❌ Practical Example: Sale Failure Scenarios

### Scenario 1: Wrong Warehouse Type

```json
Frontend sends:
{
  "warehouseId": "wh-uuid-raw-001",  // Raw materials warehouse
  "items": [{"productId": "prod-widget-a", "quantity": 10}]
}

Backend Error:
❌ BadRequestException(
  "Only DISPATCH warehouses can be used for sales. " +
  "Selected warehouse is RAW_MATERIALS type."
)

Sale Status: BLOCKED
```

### Scenario 2: Warehouse Inactive

```json
Frontend sends:
{
  "warehouseId": "wh-uuid-fg-inactive",  // Inactive warehouse
  "items": [{"productId": "prod-widget-a", "quantity": 10}]
}

Backend Error:
❌ BadRequestException(
  "Warehouse 'Old Warehouse' is INACTIVE. " +
  "Only ACTIVE warehouses can be used for sales."
)

Sale Status: BLOCKED
```

### Scenario 3: Insufficient Stock in Selected Warehouse

```json
Frontend sends:
{
  "warehouseId": "wh-uuid-fg-001",
  "items": [
    {"productId": "prod-widget-a", "quantity": 100}  // Need 100
  ]
}

Database state:
warehouse_id: "wh-uuid-fg-001"
product_id: "prod-widget-a"
available_quantity: 80  // Only 80 available

Backend Error:
❌ BadRequestException(
  "Insufficient stock for 'Widget A'. " +
  "Available: 80, Required: 100. " +
  "Cannot oversell. Please check warehouse stock or " +
  "select a different warehouse."
)

Sale Status: BLOCKED
```

### Scenario 4: Warehouse Not Found

```json
Frontend sends:
{
  "warehouseId": "wh-uuid-nonexistent",
  "items": [{"productId": "prod-widget-a", "quantity": 10}]
}

Backend Error:
❌ NotFoundException("Warehouse not found")

Sale Status: BLOCKED
```

### Scenario 5: Product Inactive

```json
Frontend sends:
{
  "warehouseId": "wh-uuid-fg-001",
  "items": [
    {"productId": "prod-widget-x", "quantity": 10}  // Inactive product
  ]
}

Database state:
Product "Widget X"
is_active: false

Backend Error:
❌ BadRequestException(
  "Product 'Widget X' is inactive and cannot be sold"
)

Sale Status: BLOCKED
```

---

## 📋 Frontend Implementation Checklist

For sale creation to succeed, frontend must:

- [ ] **Show warehouse dropdown** with all active DISPATCH warehouses
- [ ] **Require warehouse selection** before adding products
- [ ] **Show warehouse name** to user: "Main Warehouse - FG"
- [ ] **Send warehouseId** in the request payload (NOT locationId)
- [ ] **Validate on frontend** (optional, but improves UX):
  - Check if product is selected
  - Check if warehouse is selected
  - Show available stock from selected warehouse
- [ ] **Handle backend errors** gracefully:
  - "Warehouse not found" → Refresh warehouse list
  - "Warehouse is INACTIVE" → Show available warehouses only
  - "Insufficient stock" → Show current balance & suggest alternative
  - "Product is inactive" → Remove from cart

---

## 🔗 API Contract Summary

### Request Format:

```typescript
interface CreateSaleRequest {
  saleType: 'RETAIL' | 'WHOLESALE';
  warehouseId: string;              // ⭐ REQUIRED - Must select warehouse
  customerId?: string;              // Optional
  locationId?: string;              // Ignored - extracted from warehouse
  items: Array<{
    productId: string;              // Product to sell
    quantity: number;               // Quantity required
    unitPrice: number;              // Price per unit
    itemName: string;               // For display
    itemType: 'PRODUCT' | 'SERVICE'; // Item type
  }>;
  payments?: Array<{
    method: 'CASH' | 'CREDIT' | 'CHECK';
    amount: number;
  }>;
  taxRate?: number;                 // Tax percentage (0-100)
}
```

### Success Response:

```typescript
interface CreateSaleResponse {
  id: string;                       // Sale ID
  saleNumber: string;               // Sale #
  warehouseId: string;              // Warehouse used
  warehouseName: string;            // "Main Warehouse - FG"
  locationId: string;               // Location ID
  customerId?: string;              // Customer (if provided)
  items: SaleItem[];                // Line items
  subtotal: number;                 // Before tax
  taxAmount: number;                // Tax calculated
  totalAmount: number;              // Final total
  status: 'DRAFT' | 'COMPLETED';    // Sale status
  createdAt: Date;                  // Timestamp
}
```

### Error Responses:

```typescript
interface ErrorResponse {
  statusCode: 400 | 404 | 403;
  message: string;  // Exact error message from backend
  error: string;    // Error type
}

// Examples:
// 400 Bad Request - Warehouse ID is required
// 404 Not Found - Warehouse not found
// 400 Bad Request - Only DISPATCH warehouses can be used for sales
// 400 Bad Request - Insufficient stock for "Widget A"
```

---

## 🎯 Summary

**For successful POS sale creation:**

1. **Frontend sends `warehouseId`** (exact warehouse to source stock from)
2. **Backend validates warehouse** (type, status, active)
3. **Backend extracts `locationId`** from warehouse automatically
4. **Backend validates stock** in that specific warehouse only
5. **Sale created successfully** with stock deducted from the selected warehouse

**Warehouse Name Used:** Whatever is in `warehouse.name` field in database
- Example: "Main Warehouse - FG", "Branch Warehouse #2", "District Warehouse A"

**Stock Check is Warehouse-Specific:**
- ✅ Checks only `WarehouseStockBalance[selectedWarehouseId][productId]`
- ❌ Does NOT check other warehouses
- ❌ Does NOT search for stock in alternative locations
