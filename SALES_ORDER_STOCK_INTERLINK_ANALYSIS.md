# Sales Order Stock Interlink Analysis

## Overview

This document explains how **Sales Orders** are interlinked with **Warehouse Stock** and **Batches** in the Factory Distribution System.

---

## 🔗 SALES ORDER → STOCK INTERLINK FLOW

### Current Implementation

```
SALES ORDER CREATION
    ↓
createStockTransactions() [POS Service]
    ↓
stockLedgerService.recordMovement() [Stock Ledger Service]
    ↓
coreStockLedgerService.recordMovement() [Core Service]
    ↓
WAREHOUSE STOCK UPDATE (with FIFO batch selection)
```

---

## 📊 HOW IT WORKS

### 1. **Sales Order Creation**

**Location:** `frontend/app/dashboard/sales/create/page.tsx`

**What User Sees:**
- User selects **Product** from product list
- Product shows **Stock Quantity** from `stockBalances` (line 103-109, 625-627)
- User enters **Quantity** to sell
- User enters **Selling Price**
- Form submits to backend

**Key Point:** The UI shows stock availability but **does NOT require batch selection** at this stage.

---

### 2. **Backend Stock Consumption**

**Location:** `backend/src/pos/pos.service.ts`

**Method:** `createStockTransactions()` (lines 3602-3628)

```typescript
private async createStockTransactions(
  tenantClient: PrismaClient,
  sale: any,
  items: any[],
  locationId: string,
  userId: string,
  tx: Prisma.TransactionClient,
) {
  for (const item of items) {
    if (item.itemType === ItemType.PRODUCT && item.productId) {
      // Record stock movement via StockLedgerService
      await this.stockLedgerService.recordMovement(
        tenantClient,
        {
          productId: item.productId,
          quantity: -Number(item.quantity), // Negative for sale (decrease stock)
          movementType: StockTransactionType.OUT,
          referenceType: 'SALE',
          referenceId: sale.id,
          remarks: `POS Sale ${sale.saleNumber}`,
          userId,
          // NOTE: warehouseId and batchId are NOT explicitly passed here
          // The core service will determine these based on locationId
        },
        tx,
      );
    }
  }
}
```

**Key Observations:**
- ✅ Sales order **DOES consume stock** from warehouse
- ✅ Stock is reduced by the quantity sold
- ⚠️ **Batch selection is NOT explicit** - handled by core service
- ⚠️ **Warehouse ID is NOT explicitly passed** - derived from locationId

---

### 3. **Stock Ledger Service**

**Location:** `backend/src/stock-ledger/stock-ledger.service.ts`

**Method:** `recordMovement()` (lines 17-41)

The service delegates to `coreStockLedgerService.recordMovement()` which:
- Accepts optional `warehouseId` and `batchId` parameters
- If not provided, determines warehouse from location
- Uses **FIFO (First In First Out)** logic for batch selection when consuming stock
- Updates `warehouse_stock_balances` table
- Creates `stock_ledger` entries

---

## 🏭 WAREHOUSE STOCK STRUCTURE

### Database Tables

1. **`warehouse_stock_balances`**
   - Stores stock by: `warehouseId`, `zoneId`, `productId`, `batchId`
   - Tracks: `quantity`, `reservedQuantity`, `availableQuantity`
   - **Key:** Stock is tracked **per batch** within each warehouse

2. **`stock_ledger`**
   - Records all stock movements
   - Links to: `warehouseId`, `zoneId`, `productId`, `batchId`
   - Tracks: `transactionType`, `quantity`, `referenceType`, `referenceId`

3. **`batches`**
   - Stores batch information: `batchNumber`, `expiryDate`, `status`
   - Linked to products and warehouses

---

## 🔄 STOCK CONSUMPTION LOGIC

### When Sales Order is Created:

1. **Stock Check:**
   - System checks available stock in warehouse (linked to location)
   - Validates sufficient quantity exists

2. **Batch Selection (FIFO):**
   - If product has batches, system uses **FIFO** (First In First Out)
   - Selects oldest batches first (by expiry date or manufacturing date)
   - Consumes from batches until quantity is fulfilled

3. **Stock Update:**
   - Updates `warehouse_stock_balances` for each batch consumed
   - Reduces `quantity` and `availableQuantity`
   - Creates `stock_ledger` entries with batch references

4. **Transaction Record:**
   - Creates stock ledger entry with:
     - `referenceType: 'SALE'`
     - `referenceId: sale.id`
     - `transactionType: 'OUT'`
     - `batchId: [selected batch IDs]`

---

## 📋 INTERLINK SUMMARY

### ✅ **Sales Orders ARE Interlinked with:**

1. **Warehouse Stock:**
   - ✅ Sales consume stock from warehouse
   - ✅ Stock quantities are reduced immediately
   - ✅ Stock is tracked by warehouse (via location)

2. **Batches:**
   - ✅ Sales consume from batches using FIFO
   - ✅ Batch quantities are reduced
   - ✅ Batch information is recorded in stock ledger

3. **Stock Ledger:**
   - ✅ Every sale creates stock ledger entries
   - ✅ Entries reference the sale ID
   - ✅ Entries track which batches were consumed

### ⚠️ **Current Limitations:**

1. **No Batch Selection in UI:**
   - User cannot manually select which batch to sell from
   - System automatically uses FIFO

2. **Location → Warehouse Mapping:**
   - Sales use `locationId` (legacy location-based system)
   - Warehouse is derived from location
   - May need explicit warehouse selection in future

3. **No Batch Display in Sales:**
   - Sales order details don't show which batches were consumed
   - Batch information is only in stock ledger

---

## 🔍 HOW TO VERIFY INTERLINK

### Test Flow:

1. **Create Production Order:**
   - Produce finished goods → Creates batches in warehouse

2. **Check Warehouse Stock:**
   - Navigate to: `Warehouse Stock → Stock by Warehouse`
   - Verify product shows with batch information

3. **Create Sales Order:**
   - Navigate to: `Sales → Create Sale`
   - Select product
   - Enter quantity
   - Create sale

4. **Verify Stock Reduction:**
   - Check `Warehouse Stock` again
   - ✅ Stock quantity should be reduced
   - ✅ Batch quantity should be reduced (if batch-tracked)

5. **Check Stock Ledger:**
   - Navigate to: `Stock → Transactions` or `Warehouse Stock → Transactions`
   - ✅ Find transaction with `Reference: SALE-[number]`
   - ✅ Verify `batchId` is recorded (if applicable)

6. **Check Stock Ledger Details:**
   - View stock ledger entry
   - ✅ Should show:
     - Product name
     - Warehouse name
     - Batch number (if batch-tracked)
     - Quantity consumed
     - Reference to sale

---

## 📊 DATA FLOW DIAGRAM

```
┌─────────────────┐
│  SALES ORDER    │
│  (Create Sale)  │
└────────┬────────┘
         │
         │ productId, quantity, locationId
         ↓
┌─────────────────────────┐
│ createStockTransactions │
│ (POS Service)           │
└────────┬────────────────┘
         │
         │ Calls stockLedgerService.recordMovement()
         │ with: productId, -quantity, OUT, SALE
         ↓
┌─────────────────────────┐
│ stockLedgerService       │
│ recordMovement()        │
└────────┬────────────────┘
         │
         │ Delegates to core service
         │ Determines warehouse from location
         ↓
┌─────────────────────────┐
│ coreStockLedgerService  │
│ recordMovement()         │
│ - Uses FIFO for batches │
│ - Updates warehouse stock│
└────────┬────────────────┘
         │
         ├─────────────────┐
         │                 │
         ↓                 ↓
┌─────────────────┐  ┌──────────────────┐
│ warehouse_stock │  │  stock_ledger    │
│ _balances       │  │  (with batchId)  │
│ (quantity -)    │  │  (OUT, SALE ref) │
└─────────────────┘  └──────────────────┘
```

---

## 🎯 KEY FINDINGS

### ✅ **Sales Orders DO Interlink with Warehouse Stock:**

1. **Direct Link:**
   - Sales orders consume stock from warehouse
   - Stock is reduced immediately upon sale creation
   - Warehouse stock balances are updated

2. **Batch Tracking:**
   - Sales consume from batches using FIFO
   - Batch quantities are reduced
   - Batch information is stored in stock ledger

3. **Complete Traceability:**
   - Every sale is recorded in stock ledger
   - Stock ledger links to batches
   - Full audit trail from sale → batch → warehouse

### ✅ **Enhancements Implemented:**

1. **UI Improvements:**
   - ✅ Batch information displayed in sales order details page
   - ✅ Manual batch selection available (optional, with FIFO as default)
   - ✅ Batch consumption displayed with batch numbers and expiry dates

2. **Warehouse Selection:**
   - ✅ Explicit warehouse selection field in sales order creation
   - ✅ Warehouse information displayed in sales order details
   - ✅ Stock availability shown from selected warehouse

3. **Batch Display:**
   - ✅ Batch numbers shown in sales order items table
   - ✅ Expiry dates displayed for consumed batches
   - ✅ Batch selector component integrated for each item
   - ✅ Stock transactions linked to batches visible in details page

---

## 📝 CONCLUSION

**Sales Orders ARE fully interlinked with Warehouse Stock and Batches:**

- ✅ Stock is consumed from warehouse
- ✅ Batches are consumed using FIFO
- ✅ All transactions are recorded in stock ledger
- ✅ Complete traceability from sale to batch

**The interlink is automatic and handled by the backend:**
- User doesn't need to manually select batches
- System automatically uses FIFO for batch selection
- Stock updates happen automatically when sale is created

**To verify the interlink:**
1. Create a sale with warehouse selection
2. Optionally select specific batches for items
3. Check warehouse stock (should be reduced)
4. Check stock ledger (should show sale reference with batch info)
5. Check batches (quantities should be reduced if batch-tracked)
6. View sales order details page to see batch information
7. Verify stock transactions show batch numbers and expiry dates

---

**End of Analysis**

