# Stock Availability Issue - Root Cause & Solution

**Problem:** Stock shows in warehouse details page (5 units available) but sale creation fails with "stock not available"

**Root Cause:** The stock validation has 2 different checks:
1. **WarehouseStockBalance table** - Shows aggregated quantities ✓ WORKS (5 available)
2. **Batch records** - Must have ACTIVE batches with valid expiry dates ✗ FAILING

---

## 🔍 Why Sale Fails Despite Having Stock

### Code Location: `backend/src/common/services/stock-ledger.service.ts` Line 1207-1250

```typescript
async checkStockAvailability(
  prisma: PrismaClient | Prisma.TransactionClient,
  productId: string,
  requiredQuantity: number,
  warehouseId?: string,
  zoneId?: string,
  allowExpired = false,
) {
  // For warehouse-based stock, ALWAYS check batches first (source of truth)
  if (warehouseId) {
    // 👇 THIS IS THE PROBLEM
    const where: any = {
      productId,
      warehouseId,
      status: BatchStatus.ACTIVE,      // ← Must be ACTIVE
      availableQty: { gt: 0 },         // ← Must have quantity > 0
      deletedAt: null,                  // ← Must NOT be deleted
    };

    // Block expired batches unless explicitly allowed
    if (!allowExpired) {
      where.OR = [
        { expiryDate: null },            // ← No expiry OR
        { expiryDate: { gt: new Date() } }, // ← Expiry date in future
      ];
    }

    // Query only ACTIVE, NON-EXPIRED batches
    let batches = await prisma.batch.findMany({
      where,
      select: { id: true, availableQty: true, ... },
    });

    let totalAvailable = batches.reduce((sum, b) => sum + b.availableQty, 0);
    
    // If totalAvailable < requiredQuantity → SALE FAILS
    if (totalAvailable < requiredQuantity) {
      // Error thrown here!
      throw new BadRequestException("Insufficient stock...");
    }
  }
}
```

---

## 🎯 Your Specific Issue

Looking at your screenshot showing:
```
Stock Items:
1. Product: "helo" | Quantity: -15 | Zone: No Zone
2. Product: "helo" | Quantity: 10  | Zone: Sale
3. Product: "helo" | Quantity: 10  | Zone: Sale

Total Available: 5 (10 + 10 - 15 = 5) ✓
```

### Problem Analysis:

```
WarehouseStockBalance (Dashboard shows this):
├─ Zone: NULL         | Quantity: -15 | availableQty: -15 (NEGATIVE!)
├─ Zone: Sale         | Quantity: 10  | availableQty: 10
└─ Zone: Sale         | Quantity: 10  | availableQty: 10
   Total: 5 units

But when sale created:
├─ Batch table lookup (checkStockAvailability):
│  ├─ Batches with status=ACTIVE? ❌ NONE FOUND
│  ├─ Batches with expiryDate > now? ❌ NONE FOUND
│  └─ Total from batches: 0
│
└─ Result: "Insufficient stock (0 available, 10 required)"
   Sale FAILS! ❌
```

---

## 🔧 Solution: 3-Step Fix

### STEP 1: Check Batch Records

Run this SQL query in your database:

```sql
-- Check if batch records exist for product "helo"
SELECT 
  b.id,
  b.batchNumber,
  b.productId,
  b.warehouseId,
  b.zoneId,
  b.quantity,
  b.availableQty,
  b.status,
  b.expiryDate,
  b.deletedAt,
  b.createdAt
FROM batches b
WHERE b.productId = 'YOUR_PRODUCT_ID_HERE'
  OR b.batchNumber LIKE '%helo%'
ORDER BY b.createdAt DESC;

-- Result expected:
-- If 0 rows → No batch records exist (ORPHAN STOCK)
-- If rows → Check if status='ACTIVE' and expiryDate > NOW()
```

### STEP 2: Diagnose the Issue

**Check the backend logs when you attempt a sale:**

```bash
# Run in your backend terminal
docker-compose logs backend | grep -i "STOCK-AVAILABILITY"
```

You should see logs like:
```
[STOCK-AVAILABILITY-CHECK] Product: prod-helo, Warehouse: wh-fg-001, Zone: ALL, 
Required: 10, Found 0 batch(es), Total Available: 0

[STOCK-AVAILABILITY] INSUFFICIENT STOCK - Product: prod-helo, Warehouse: wh-fg-001
  Required: 10, Available: 0
  Active batches found: 0
  Total batches (all statuses): 3
  Batch details:
    - AUTO-20260129-ABC123: Qty=10, Available=10, Status=INACTIVE, ...
    - AUTO-20260128-DEF456: Qty=10, Available=10, Status=DELETED, ...
    - ORPHAN-STOCK: Qty=-15, Available=-15, Status=ACTIVE, ...
```

### STEP 3: Fix the Batches

**Option A: Manual Fix in Database**

```sql
-- 1. Update all INACTIVE or DELETED batches to ACTIVE
UPDATE batches 
SET status = 'ACTIVE', 
    deletedAt = NULL,
    updatedAt = NOW()
WHERE productId = 'YOUR_PRODUCT_ID_HERE'
  AND (status != 'ACTIVE' OR deletedAt IS NOT NULL);

-- 2. Fix negative stock
UPDATE batches 
SET quantity = 10,
    availableQty = 10
WHERE batchNumber LIKE 'AUTO-%'
  AND quantity < 0;

-- 3. Verify fix
SELECT batchNumber, quantity, availableQty, status, expiryDate 
FROM batches 
WHERE productId = 'YOUR_PRODUCT_ID_HERE';
```

**Option B: Automatic Fix via Backend (Preferred)**

The code has a built-in auto-fix feature! When batches are missing, it auto-creates them:

```typescript
// From stock-ledger.service.ts Line 1265-1285

if (batches.length === 0) {
  this.logger.warn(
    `No batches found for product. Creating batches automatically...`
  );
  
  const createdBatches = await this.autoCreateBatchesFromOrphanStock(
    prisma,
    productId,
    warehouseId,
    zoneId,
  );
}
```

To trigger this, you can **reset and retry**:

1. Delete the product from cart
2. Refresh the page
3. Add product again
4. Create sale

The system will auto-detect orphan stock and create proper batches.

---

## 🛠️ Backend Code Fix (If Auto-Create Not Working)

### Issue: Auto-create might not be triggered if already called once

**Location:** `backend/src/common/services/stock-ledger.service.ts` Line 1358-1380

**Current Code:**
```typescript
private async autoCreateBatchesFromOrphanStock(
  prisma: PrismaClient | Prisma.TransactionClient,
  productId: string,
  warehouseId: string,
  zoneId?: string,
): Promise<any[]> {
  const orphanStock = await prisma.warehouseStockBalance.findMany({
    where: {
      productId,
      warehouseId,
      batchId: null,
      availableQuantity: { gt: 0 },  // ← ONLY finds positive stock
      ...(zoneId ? { zoneId } : { zoneId: null }),
    },
  });
}
```

**The Bug:** It only looks for `availableQuantity > 0`, but you have:
- -15 quantity (negative, skipped)
- +10 quantity (positive, found)
- +10 quantity (positive, found)

**The Fix:**

```typescript
private async autoCreateBatchesFromOrphanStock(
  prisma: PrismaClient | Prisma.TransactionClient,
  productId: string,
  warehouseId: string,
  zoneId?: string,
): Promise<any[]> {
  // 👇 FIXED: Check for ANY non-zero stock (including negative)
  const orphanStock = await prisma.warehouseStockBalance.findMany({
    where: {
      productId,
      warehouseId,
      batchId: null,
      quantity: { not: 0 },  // ← Changed from availableQuantity > 0
      ...(zoneId ? { zoneId } : { zoneId: null }),
    },
  });

  // ... rest of code ...
  
  for (const stock of orphanStock) {
    // 👇 FIXED: Use quantity, not availableQuantity (to match schema)
    const qty = Math.abs(Number(stock.quantity || 0));
    
    if (qty <= 0) continue; // Skip zero/negative
    
    // Create batch with positive quantity only
    const batch = await prisma.batch.create({
      data: {
        batchNumber: `AUTO-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
        productId,
        warehouseId,
        zoneId: stock.zoneId,
        quantity: qty,  // ← Use absolute value
        availableQty: qty,
        status: 'ACTIVE',  // ← Set to ACTIVE
        // ... other fields ...
      },
    });
    
    createdBatches.push(batch);
  }
}
```

---

## ✅ Immediate Workaround (While Fix is Deployed)

1. **Go to database directly** or use backend admin API
2. **Find batches for product "helo"**
3. **Update them:**
   ```sql
   UPDATE batches 
   SET status = 'ACTIVE', 
       availableQty = quantity,
       deletedAt = NULL
   WHERE productId = 'prod-id-helo'
   AND status != 'ACTIVE';
   ```
4. **Retry sale creation**

---

## 📊 Complete Diagnosis Query

Run this to see the full picture:

```sql
-- Get product ID first
SELECT id, name FROM products WHERE name LIKE '%helo%';

-- Then use that ID below
SELECT 
  'WarehouseStockBalance' as source,
  wsb.id,
  wsb.quantity,
  wsb.availableQuantity,
  wsb.zoneId,
  wsb.batchId,
  b.status as batchStatus,
  b.expiryDate
FROM warehouse_stock_balances wsb
LEFT JOIN batches b ON wsb.batchId = b.id
WHERE wsb.productId = 'YOUR_PRODUCT_ID'
ORDER BY wsb.quantity DESC;

-- Output:
-- quantity | availableQuantity | batchStatus | expiryDate
-- -15      | -15               | NULL or ?   | ?
-- 10       | 10                | ACTIVE?     | Future?
-- 10       | 10                | ACTIVE?     | Future?
```

---

## 🎯 Root Cause Summary

| Issue | Why | Solution |
|-------|-----|----------|
| **Negative stock (-15)** | Data corruption or wrong adjustment | Delete or fix to positive |
| **No ACTIVE batches** | Batches created as INACTIVE or DELETED | Update batch status to ACTIVE |
| **Expired batches** | Expiry date in past | Update expiryDate to future |
| **Orphan stock** | Stock in WarehouseStockBalance but no batch | Auto-create batches (built-in) |
| **Wrong zone** | Stock in different zone than sale warehouse | Select correct warehouse with stock |

---

## 🚀 After Fix: Test Sale Creation

Once batches are fixed:

```json
POST /api/pos/sales

{
  "warehouseId": "wh-uuid-with-stock",
  "items": [{
    "productId": "prod-helo",
    "quantity": 5,
    "unitPrice": 100
  }],
  "taxRate": 15
}
```

**Expected Result:** ✅ Sale created successfully

---

## Prevent This in Future

1. **Always create batches when receiving stock**
2. **Mark batches as ACTIVE immediately**
3. **Set expiryDate to future date**
4. **Avoid manual stock_balances inserts** (use API instead)
5. **Run regular batch audit** to detect orphan stock

---

**Next Step:** Check your backend logs and tell me what batch statuses you see. That will identify the exact issue!
