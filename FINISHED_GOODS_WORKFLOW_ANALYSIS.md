# Finished Goods Workflow - From Production to Sale

**Document Purpose:** Clarify where finished products are stored after production and how they flow to customers via POS/Sales

---

## 📊 Complete Production → Sale Flow

```
┌─────────────────────────────────────────────────────────────────────────┐
│                    STEP 1: PRODUCTION EXECUTION                         │
├─────────────────────────────────────────────────────────────────────────┤
│
│  WorkOrder Running on Production Line
│  ├─ Raw Materials Consumed (Stock Deducted from Warehouse)
│  │  └─ StockTransaction Type: ISSUE (movement: OUT)
│  │     └─ WarehouseStockBalance[RawMaterials] DECREASED
│  │
│  └─ Product Being Manufactured
│
└──────────────────────────┬──────────────────────────────────────────────┘
                           ↓
┌─────────────────────────────────────────────────────────────────────────┐
│              STEP 2: PRODUCTION ORDER COMPLETION                        │
├─────────────────────────────────────────────────────────────────────────┤
│
│  (A) Quality Inspection Results:
│      ├─ GOOD OUTPUT (Passes QC)
│      ├─ DEFECTIVE (Rework needed)
│      └─ SCRAP (Waste)
│
│  (B) System Logic (production-orders.service.ts):
│      ```
│      // Increase finished goods stock
│      await this.stockLedgerService.recordMovement(
│        tenantClient,
│        {
│          productId: orderWithDetails.productId,
│          quantity: completedQuantity,  // ← QUANTITY PRODUCED
│          movementType: StockTransactionType.IN,  // ← RECEIPT TYPE
│          referenceType: 'PRODUCTION',
│          referenceId: id,  // ← Production Order ID
│          remarks: `Production complete - Order ${orderWithDetails.orderNumber}`,
│          userId,
│        },
│        tx,
│      );
│      ```
│
│  (C) What This Creates:
│      ├─ StockTransaction record (type: RECEIPT / movement: IN)
│      ├─ WarehouseStockBalance INCREASED for that product
│      └─ Finished goods now AVAILABLE FOR SALE
│
└──────────────────────────┬──────────────────────────────────────────────┘
                           ↓
┌─────────────────────────────────────────────────────────────────────────┐
│         STEP 3: WHERE ARE FINISHED GOODS STORED?                        │
├─────────────────────────────────────────────────────────────────────────┤
│
│  🏢 WAREHOUSE ZONE STRUCTURE:
│
│  Location (City/Region)
│  └─ Warehouse (Physical Facility)
│      ├─ Zone 1: RAW MATERIALS
│      │           (Incoming purchases)
│      │
│      ├─ Zone 2: PRODUCTION AREA  
│      │           (Shop floor, machines)
│      │
│      └─ Zone 3: FINISHED GOODS (FG) ⭐⭐⭐ 
│                 (Products ready for sale)
│                 │
│                 └─ This is where StockLedgerService.recordMovement()
│                    creates the RECEIPT transaction
│                    → WarehouseStockBalance[FG_Zone][Product] INCREASES
│
│  ✅ KEY POINT:
│     Finished goods are stored in the FINISHED GOODS ZONE of the same
│     warehouse. The product now has:
│     - quantity: How many units available
│     - reservedQuantity: Units allocated to pending orders
│     - availableQuantity: Free units (quantity - reserved)
│
└──────────────────────────┬──────────────────────────────────────────────┘
                           ↓
┌─────────────────────────────────────────────────────────────────────────┐
│           STEP 4: READY FOR SALES (POS FLOW)                           │
├─────────────────────────────────────────────────────────────────────────┤
│
│  SALES_PERSON Opens POS Terminal:
│  1. Customer Arrives
│  2. SALES_PERSON Selects Warehouse
│     └─ (e.g., "Warehouse A - FG Zone")
│  3. Product Search
│     └─ SYSTEM CHECKS: WarehouseStockBalance[WarehouseA][Product]
│        "Finished Goods Product X: 150 units available"
│  4. Add to Cart (e.g., Qty: 10)
│  5. Validate Stock
│     └─ Condition: availableQuantity >= 10 ✓
│  6. Process Payment
│  7. Create Sale
│
│  What Happens to Stock:
│  ├─ StockTransaction ISSUE created (type: OUT)
│  ├─ WarehouseStockBalance[FG_Zone][Product] DECREASED by 10
│  ├─ productionFinished: 150 → 140 units remaining
│  └─ Customer gets 10 units
│
└──────────────────────────────────────────────────────────────────────────┘
```

---

## 🔄 Database/Code Flow Explanation

### Stock Ledger Service (The Central Hub)

**File:** `backend/src/common/services/stock-ledger.service.ts`

**How It Works:**

```typescript
// PRODUCTION COMPLETION (recordMovement called with IN type)
recordMovement({
  productId: "PROD-001",      // Product being produced
  quantity: 500,              // Units produced
  movementType: "IN",         // Receipt type (increasing stock)
  referenceType: "PRODUCTION", // From production
  referenceId: "PO-202401-0001", // Production Order ID
})
  → Updates WarehouseStockBalance table:
    {
      productId: "PROD-001",
      warehouseId: "WH-FG-001",  // Finished Goods warehouse/zone
      quantity: 150 → 650,       // Previous: 150, Now: +500 = 650
      reservedQuantity: 0,
      availableQuantity: 650
    }
```

**Stock Balance Calculation:**

```
availableQuantity = quantity - reservedQuantity

Example After Production:
├─ quantity (Physical count): 650 units
├─ reservedQuantity (Allocated to pending orders): 100 units
└─ availableQuantity (FREE FOR SALE): 550 units
```

---

## 🏪 POS (Point of Sale) - How It Uses Finished Goods

**File:** `backend/src/pos/pos.service.ts`

### Create Sale Flow

```typescript
async createSale(tenantClient: PrismaClient, createSaleDto: CreateSaleDto, userId: string) {
  const { items, payments, ...saleData } = createSaleDto;

  // 1️⃣ WAREHOUSE SELECTION
  // Customer says: "I want to buy from Warehouse A (FG Zone)"
  if (!saleData.warehouseId) {
    throw new BadRequestException('Warehouse ID is required');
  }

  // 2️⃣ GET WAREHOUSE INFO (includes location)
  const warehouse = await prisma.warehouse.findUnique({
    where: { id: saleData.warehouseId },
    include: { location: true },
  });
  // warehouse.locationId = FK to Location table

  // 3️⃣ VALIDATE STOCK FROM THIS WAREHOUSE ONLY ⭐
  // THIS IS THE KEY PART - It checks ONLY the selected warehouse's FG stock
  await this.validateStock(prisma, items, saleData.warehouseId);

  // validateStock Logic:
  // For each item in sale:
  //   - Get WarehouseStockBalance[warehouseId][productId]
  //   - Check: availableQuantity >= requiredQuantity
  //   - If NOT: Throw "No active DISPATCH warehouses found" (or similar error)

  // 4️⃣ CREATE STOCK TRANSACTION (ISSUE/OUT)
  // This DEDUCTS from the warehouse's finished goods stock
  await this.createStockTransactions(
    prisma,
    saleItemsWithIds,
    saleData.warehouseId,    // Which FG warehouse to deduct from
    saleData.locationId,     // Location context
    StockTransactionType.ISSUE, // Outgoing stock
    `Sale ${saleNumber}`,
    userId,
  );

  // Result:
  // WarehouseStockBalance[FG_Zone][Product]:
  //   quantity: 650 → 640 (after 10 units sold)
  //   availableQuantity: 550 → 540
  //
  // StockTransaction created:
  //   type: ISSUE
  //   from: FG_Zone
  //   quantity: 10
  //   referenceId: SALE-202401-0001
}
```

---

## 📦 Warehouse Zone Architecture

### Complete Warehouse Structure:

```
WAREHOUSE "Main Facility" (WH-001)
│
├─ ZONE: RAW MATERIALS (RM-Zone)
│  ├─ Purpose: Store incoming purchased components
│  ├─ Stock Source: Purchase Orders (RECEIPT transactions)
│  ├─ Stock Used By: Production Orders (ISSUE transactions)
│  └─ Example Items: Steel sheets, Plastic pellets, Electronics
│
├─ ZONE: WORK IN PROGRESS (WIP-Zone)
│  ├─ Purpose: Store partially completed products
│  ├─ Stock Source: Production line (intermediate stages)
│  ├─ Stock Used By: Next production stage
│  └─ Example Items: Partially assembled units
│
├─ ZONE: QUALITY CHECK (QC-Zone)
│  ├─ Purpose: Hold products pending quality inspection
│  ├─ Stock Source: Completed production (before FG move)
│  ├─ Stock Used By: QC process (Pass → FG, Fail → Rework)
│  └─ Status: UNDER_INSPECTION
│
├─ 🟢 ZONE: FINISHED GOODS (FG-Zone) ⭐ ← WHERE SALES HAPPEN
│  ├─ Purpose: Store products ready to sell
│  ├─ Stock Source: Production completion (RECEIPT transaction IN)
│  │               └─ Line: recordMovement(quantity: 500, movementType: IN)
│  │
│  ├─ Stock Used By: POS Sales (ISSUE transaction OUT)
│  │                └─ Line: createStockTransactions(..., ISSUE, ...)
│  │
│  ├─ Example Stock:
│  │  ├─ Product "Widget A": 650 units (available: 550)
│  │  ├─ Product "Widget B": 300 units (available: 280)
│  │  └─ Product "Widget C": 1,200 units (available: 1,000)
│  │
│  └─ Real-time Dashboard View:
│     "Finished Goods Inventory:
│      - Total Items: 3 products
│      - Total Units: 2,150
│      - Reserved: 200
│      - Available for Sale: 1,830 units"
│
└─ ZONE: RETURNS (RTN-Zone)
   ├─ Purpose: Store returned products
   ├─ Stock Source: Customer returns (from POS)
   ├─ Stock Used By: Rework/Scrap process
   └─ Status: BEING_EVALUATED
```

---

## ✅ Complete Stock Journey Example

### SCENARIO: Manufacturing Widget A

**PHASE 1: PRODUCTION**

```
Production Order Created: PO-202401-0001
├─ Target Product: Widget A
├─ Target Quantity: 500 units
└─ Bill of Materials (BOM):
   ├─ Raw Material X: 500 units (from RAW_MATERIALS zone)
   ├─ Raw Material Y: 1,000 units (from RAW_MATERIALS zone)
   └─ Raw Material Z: 250 units (from RAW_MATERIALS zone)

Timeline:
T0: Materials Issued from RAW_MATERIALS Zone
    WarehouseStockBalance[RAW_MATERIALS][Material X]: 1,000 → 500 ✓
    WarehouseStockBalance[RAW_MATERIALS][Material Y]: 2,000 → 1,000 ✓
    WarehouseStockBalance[RAW_MATERIALS][Material Z]: 500 → 250 ✓

T1-T4: Production Runs on Line #1
    StockLedgerService called 4 times to consume materials incrementally
    (or all at once, depending on implementation)

T5: Production Complete
    Quality Inspection: 500 produced, 480 pass (20 defective)
    
    System Call:
    recordMovement({
      productId: "WIDGET-A",
      quantity: 480,           ← GOOD OUTPUT
      movementType: IN,        ← RECEIPT
      referenceType: "PRODUCTION",
      referenceId: "PO-202401-0001",
    })
    
    Result:
    WarehouseStockBalance[FINISHED_GOODS][Widget A]: 0 → 480
    │
    ├─ quantity: 480
    ├─ reservedQuantity: 0
    └─ availableQuantity: 480

    Scrap Handled:
    20 defective units → Waste Management record
    (Not included in FG stock)
```

**PHASE 2: SALE**

```
Customer 1 Arrives at POS: "Give me 10 Widget A"
├─ SALES_PERSON checks stock: 480 available ✓
├─ Creates Sale with 10 units
│
└─ StockTransaction ISSUE created:
   WarehouseStockBalance[FG][Widget A]: 480 → 470
   │
   ├─ quantity: 470
   ├─ reservedQuantity: 0
   └─ availableQuantity: 470

Customer 2 Arrives: "Give me 50 Widget A"
├─ SALES_PERSON checks stock: 470 available ✓
├─ Creates Sale with 50 units
│
└─ StockTransaction ISSUE created:
   WarehouseStockBalance[FG][Widget A]: 470 → 420
   │
   ├─ quantity: 420
   ├─ reservedQuantity: 0
   └─ availableQuantity: 420

... (Continue for each customer)

After 10 Sales:
Total Sold: 200 units
Remaining in FG: 480 - 200 = 280 units available
```

---

## 🔑 Key Database Tables Involved

### 1. **WarehouseStockBalance** (Real-time Inventory)

```sql
Table: WarehouseStockBalance
Columns:
├─ id: UUID (Primary Key)
├─ warehouseId: UUID (FK → Warehouse)
├─ productId: UUID (FK → Product)
├─ quantity: INTEGER (Current physical count)
├─ reservedQuantity: INTEGER (Allocated for pending orders)
├─ availableQuantity: INTEGER (quantity - reserved)
├─ lastUpdated: TIMESTAMP
└─ createdAt: TIMESTAMP

Example Rows (After Production):
┌─────────────────────┬──────────────────┬──────────┐
│ warehouseId         │ productId        │ quantity │
├─────────────────────┼──────────────────┼──────────┤
│ WH-FG-001           │ WIDGET-A         │ 480      │ ← After production
│ WH-FG-001           │ WIDGET-B         │ 250      │
│ WH-RAW-001          │ MATERIAL-X       │ 500      │ ← Raw materials
│ WH-RAW-001          │ MATERIAL-Y       │ 1,000    │
└─────────────────────┴──────────────────┴──────────┘

Example After 5 Sales (10, 50, 20, 30, 25 units):
┌─────────────────────┬──────────────────┬──────────┐
│ warehouseId         │ productId        │ quantity │
├─────────────────────┼──────────────────┼──────────┤
│ WH-FG-001           │ WIDGET-A         │ 345      │ ← 480 - 135 sold
│ WH-FG-001           │ WIDGET-B         │ 250      │ ← No sales
└─────────────────────┴──────────────────┴──────────┘
```

### 2. **StockTransaction** (Immutable Audit Trail)

```sql
Table: StockTransaction
Columns:
├─ id: UUID
├─ warehouseId: UUID
├─ productId: UUID
├─ quantity: INTEGER
├─ movementType: ENUM ('IN', 'OUT')
├─ referenceType: VARCHAR ('PRODUCTION', 'SALE', 'PURCHASE', 'TRANSFER')
├─ referenceId: VARCHAR (Production Order #, Sale #, PO #, etc.)
├─ remarks: TEXT
├─ createdBy: UUID (User ID)
├─ createdAt: TIMESTAMP
└─ ...other audit fields

Example Rows for Widget A:
┌──────────────────────────────────┬──────────┬──────────────┐
│ referenceType / referenceId       │ quantity │ movementType │
├──────────────────────────────────┼──────────┼──────────────┤
│ PRODUCTION / PO-202401-0001      │ 480      │ IN           │ ← FG Receipt
│ SALE / SALE-202401-0001          │ 10       │ OUT          │ ← Customer 1
│ SALE / SALE-202401-0002          │ 50       │ OUT          │ ← Customer 2
│ SALE / SALE-202401-0003          │ 20       │ OUT          │ ← Customer 3
│ SALE / SALE-202401-0004          │ 30       │ OUT          │ ← Customer 4
│ SALE / SALE-202401-0005          │ 25       │ OUT          │ ← Customer 5
└──────────────────────────────────┴──────────┴──────────────┘

Full Audit:
Started with: 0
+ 480 (Production): 480
- 10 (Sale 1): 470
- 50 (Sale 2): 420
- 20 (Sale 3): 400
- 30 (Sale 4): 370
- 25 (Sale 5): 345 ← Current balance
```

---

## 🎯 Critical Answer to Your Question

**Q: After production, where is stock stored for sale (finished product)?**

### ✅ ANSWER:

1. **Location:** **FINISHED GOODS ZONE (FG Zone)** within a Warehouse
   - It's a **logical zone** within the physical warehouse
   - Could be a separate room, section, or area
   - Managed in system via WarehouseZone entity

2. **Stock Tracking:** **WarehouseStockBalance Table**
   - Tracks: `quantity`, `reservedQuantity`, `availableQuantity`
   - Updated by: `stockLedgerService.recordMovement()`
   - Contains: All FG products ready to sell

3. **Flow:**
   ```
   Production Completion
   ↓
   recordMovement(movementType: IN)  ← Add to FG inventory
   ↓
   WarehouseStockBalance[FG][Product] += completedQuantity
   ↓
   Product now AVAILABLE FOR SALE
   ↓
   POS Sale
   ↓
   createStockTransactions(movementType: ISSUE)  ← Remove from FG inventory
   ↓
   WarehouseStockBalance[FG][Product] -= saleQuantity
   ↓
   Customer gets product, Company loses stock
   ```

4. **Multiple Warehouse Support:**
   - If you have **Warehouse A (FG)** and **Warehouse B (FG)**
   - Production can default to one, or specify during completion
   - POS sale selects which warehouse to take from
   - Stock is tracked per-warehouse: `WarehouseStockBalance[WarehouseA][Product]` vs `WarehouseStockBalance[WarehouseB][Product]`

5. **Reserve/Allocation:**
   - When sale is created (PENDING payment): Product marked as `reservedQuantity`
   - When sale is COMPLETED: Stock officially deducted
   - Ensures no overselling of limited stock

---

## 📊 Real-World Example Dashboard View

```
FINISHED GOODS DASHBOARD (MANAGER VIEW)

Warehouse: Main Facility - FG Zone
Last Updated: 2026-01-29 14:30:00

Product Inventory:
┌──────────────┬──────────┬──────────┬──────────────┬────────┐
│ Product      │ Quantity │ Reserved │ Available    │ Status │
├──────────────┼──────────┼──────────┼──────────────┼────────┤
│ Widget A     │ 480      │ 100      │ 380          │ ✓ OK   │
│ Widget B     │ 250      │ 50       │ 200          │ ✓ OK   │
│ Gadget C     │ 50       │ 50       │ 0            │ ⚠ LOW  │
│ Device D     │ 0        │ 0        │ 0            │ ❌ OUT │
└──────────────┴──────────┴──────────┴──────────────┴────────┘

Today's Movements:
├─ IN (from production): 480 Widget A (PO-202401-0001) ✓
├─ OUT (to sales): 135 Widget A (5 sales)
├─ Reserved (pending): 100 Widget A (3 orders awaiting payment)
└─ Projected Available Tomorrow: 245 Widget A (if current sales complete)

Production Schedule:
├─ Widget B: 300 units ready in 2 hours → Will go to FG
├─ Widget C: 200 units ready in 4 hours → Will go to FG
└─ Widget D: Out of raw materials → Production blocked
```

---

## Summary

**Finished goods after production are stored in the FG (Finished Goods) Zone of a warehouse, tracked in the `WarehouseStockBalance` table. When a POS sale happens, the system deducts from this stock using a ISSUE type stock transaction, reducing the available quantity.**

This ensures:
- ✅ Real-time inventory accuracy
- ✅ Prevention of overselling
- ✅ Complete audit trail of every product movement
- ✅ Multi-warehouse support
- ✅ Reserved vs. Available quantity tracking
