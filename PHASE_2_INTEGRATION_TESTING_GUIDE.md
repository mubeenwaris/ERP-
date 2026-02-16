# PHASE 2-C: Integration Testing - Shirt Manufacturing Scenario

**Current Date:** February 2, 2026  
**Objective:** Execute end-to-end workflow and verify all Phase 1 fixes work correctly  
**Success Criteria:** Complete shirt manufacturing flow from PO to Payment without errors

---

## Test Environment Setup

### Prerequisites
- Backend running: `npm run start:dev` (or `npm start`)
- Database: PostgreSQL on localhost:5434
- Seed data applied with test tenant

### Test Data Requirements
Before starting tests, ensure you have:
- ✅ Test Supplier: FABRIC_SUPPLIER (with opening balance)
- ✅ Test Company: SHIRT_FACTORY
- ✅ Test Plant: MAIN_PLANT (with associated warehouse locations)
- ✅ Test Product: SHIRT_WHITE_MEDIUM (cost price, selling price defined)
- ✅ Test Raw Material: COTTON_FABRIC (cost price defined)
- ✅ Warehouse locations: STORAGE and DISPATCH types for plant

---

## END-TO-END TEST FLOW

### STEP 1: FIX-01 - Create Purchase Order (Supplier Payable Event)

**Test Case:** PO creation automatically creates SUPPLIER_PAYABLE financial event

```bash
# 1A: Create Purchase Order
POST /purchases/purchase-orders
Content-Type: application/json
X-Tenant-Id: {tenantId}

{
  "supplierId": "FABRIC_SUPPLIER_ID",
  "poNumber": "PO-202602-0001",
  "orderDate": "2026-02-01",
  "expectedDeliveryDate": "2026-02-05",
  "items": [
    {
      "productId": "COTTON_FABRIC_ID",
      "quantity": 100,
      "unitPrice": 50.00,
      "totalPrice": 5000.00
    }
  ],
  "totalAmount": 5000.00,
  "status": "DRAFT"
}
```

**Expected Response:**
```json
{
  "id": "po-uuid-001",
  "poNumber": "PO-202602-0001",
  "status": "DRAFT",
  "totalAmount": 5000.00,
  "supplierId": "FABRIC_SUPPLIER_ID",
  "createdAt": "2026-02-02T...",
  "items": [...]
}
```

**Verification:**
- ✅ PO created with status DRAFT
- ✅ SUPPLIER_PAYABLE financial event created in DB:
  ```sql
  SELECT * FROM financial_events 
  WHERE reference_type = 'PURCHASE_ORDER' 
  AND type = 'SUPPLIER_PAYABLE'
  AND reference_id = 'po-uuid-001';
  ```
  Expected: 1 row with `amount: 5000.00`, `type: SUPPLIER_PAYABLE`

---

### STEP 2: Approve & Receive Purchase Order

**Test Case:** Transition PO through approval workflow

```bash
# 2A: Approve PO
PATCH /purchases/purchase-orders/{po-id}/approve
X-Tenant-Id: {tenantId}

{}
```

**Expected Response:** PO status = APPROVED

```bash
# 2B: Mark as Received (Factory Receiving)
POST /factory-receiving
Content-Type: application/json
X-Tenant-Id: {tenantId}

{
  "purchaseOrderId": "po-uuid-001",
  "receivedDate": "2026-02-05",
  "items": [
    {
      "productId": "COTTON_FABRIC_ID",
      "receivedQuantity": 100,
      "batchNumber": "BATCH-FABRIC-001",
      "expiryDate": "2027-02-05"
    }
  ],
  "remarks": "Fabric received in good condition",
  "receiverId": "{userId}"
}
```

**Verification:**
- ✅ FactoryReceiving record created
- ✅ Stock increased in STORAGE warehouse:
  ```sql
  SELECT * FROM warehouse_stock_balances 
  WHERE product_id = 'COTTON_FABRIC_ID' 
  AND warehouse_id = 'STORAGE_WAREHOUSE_ID';
  ```
  Expected: `available_quantity: 100`

---

### STEP 3: FIX-02 - Create & Complete Production Order (Finished Goods)

**Test Case:** Production completion creates Batch, FG stock, and PRODUCTION_OUT event

```bash
# 3A: Create Production Order
POST /production-orders
Content-Type: application/json
X-Tenant-Id: {tenantId}

{
  "productId": "SHIRT_WHITE_MEDIUM_ID",
  "quantity": 80,
  "plantId": "MAIN_PLANT_ID",
  "scheduledStartDate": "2026-02-06",
  "scheduledEndDate": "2026-02-10",
  "materials": [
    {
      "materialId": "COTTON_FABRIC_ID",
      "requiredQuantity": 100,
      "unitPrice": 50.00
    }
  ]
}
```

**Expected Response:**
```json
{
  "id": "po-prod-001",
  "productId": "SHIRT_WHITE_MEDIUM_ID",
  "quantity": 80,
  "status": "DRAFT",
  "createdAt": "2026-02-02T..."
}
```

```bash
# 3B: Approve Production Order
PATCH /production-orders/{po-prod-id}/approve
X-Tenant-Id: {tenantId}

{}
```

**Expected:** Status = APPROVED

```bash
# 3C: Start Production
PATCH /production-orders/{po-prod-id}/start
X-Tenant-Id: {tenantId}

{}
```

**Expected:** Status = IN_PROGRESS

```bash
# 3D: Complete Production (FIX-02: Creates Finished Goods Batch)
POST /production-orders/{po-prod-id}/complete
Content-Type: application/json
X-Tenant-Id: {tenantId}

{}
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Production completed. FG Batch: BATCH-FG-SHIRT-001",
  "productionOrder": {
    "id": "po-prod-001",
    "status": "COMPLETED",
    "completedQuantity": 80,
    "finished_at": "2026-02-02T...",
    "actual_cost": 5000.00,
    "cost_per_unit": 62.50
  },
  "finishedGoodsBatch": {
    "id": "batch-fg-001",
    "batchNumber": "BATCH-FG-SHIRT-001",
    "productId": "SHIRT_WHITE_MEDIUM_ID",
    "quantity": 80
  }
}
```

**Verification:**
- ✅ Batch created in database:
  ```sql
  SELECT * FROM batches WHERE batch_number = 'BATCH-FG-SHIRT-001';
  ```
  Expected: 1 row with quantity = 80

- ✅ FG stock created in DISPATCH warehouse:
  ```sql
  SELECT * FROM warehouse_stock_balances 
  WHERE product_id = 'SHIRT_WHITE_MEDIUM_ID' 
  AND warehouse_id = 'DISPATCH_WAREHOUSE_ID';
  ```
  Expected: `available_quantity: 80`

- ✅ PRODUCTION_OUT stock ledger entry created:
  ```sql
  SELECT * FROM stock_ledgers 
  WHERE reference_type = 'PRODUCTION_ORDER' 
  AND reference_id = 'po-prod-001' 
  AND transaction_type = 'PRODUCTION_OUT';
  ```
  Expected: 1 row with quantity = 80

- ✅ Raw material stock decreased:
  ```sql
  SELECT * FROM warehouse_stock_balances 
  WHERE product_id = 'COTTON_FABRIC_ID' 
  AND warehouse_id = 'STORAGE_WAREHOUSE_ID';
  ```
  Expected: `available_quantity: 0` (100 - 100 used = 0)

---

### STEP 4: FIX-05 - Create Sale (Dispatch Warehouse Enforcement)

**Test Case:** Sales can only be created from DISPATCH warehouse, not STORAGE

```bash
# 4A: Create Sale from DISPATCH warehouse (should succeed)
POST /pos/sales
Content-Type: application/json
X-Tenant-Id: {tenantId}

{
  "customerId": "CUSTOMER_ID",
  "warehouseId": "DISPATCH_WAREHOUSE_ID",
  "items": [
    {
      "productId": "SHIRT_WHITE_MEDIUM_ID",
      "quantity": 50,
      "unitPrice": 150.00,
      "totalPrice": 7500.00
    }
  ],
  "totalAmount": 7500.00,
  "saleDate": "2026-02-10",
  "paymentStatus": "PENDING"
}
```

**Expected Response:**
```json
{
  "id": "sale-001",
  "saleNumber": "SALE-202602-0001",
  "status": "PENDING",
  "totalAmount": 7500.00,
  "warehouseId": "DISPATCH_WAREHOUSE_ID"
}
```

```bash
# 4B: Attempt sale from STORAGE warehouse (should fail)
POST /pos/sales
Content-Type: application/json
X-Tenant-Id: {tenantId}

{
  "customerId": "CUSTOMER_ID",
  "warehouseId": "STORAGE_WAREHOUSE_ID",  # WRONG TYPE
  "items": [
    {
      "productId": "COTTON_FABRIC_ID",
      "quantity": 10,
      "unitPrice": 50.00,
      "totalPrice": 500.00
    }
  ],
  "totalAmount": 500.00,
  "saleDate": "2026-02-10"
}
```

**Expected Error Response:**
```json
{
  "statusCode": 400,
  "message": "Cannot create sale from STORAGE warehouse. Only DISPATCH warehouses allow sales.",
  "error": "BadRequestException"
}
```

**Verification:**
- ✅ Sale created with DISPATCH warehouse
- ✅ Sale rejected with STORAGE warehouse error

---

### STEP 5: FIX-03 - Complete Sale (Sales Revenue Event)

**Test Case:** Completing sale creates SALES_REVENUE financial event

```bash
# 5A: Complete Sale
PATCH /pos/sales/{sale-id}/complete
Content-Type: application/json
X-Tenant-Id: {tenantId}

{}
```

**Expected Response:**
```json
{
  "id": "sale-001",
  "status": "COMPLETED",
  "completedAt": "2026-02-02T...",
  "totalAmount": 7500.00
}
```

**Verification:**
- ✅ Sale status = COMPLETED
- ✅ FG stock decreased:
  ```sql
  SELECT * FROM warehouse_stock_balances 
  WHERE product_id = 'SHIRT_WHITE_MEDIUM_ID' 
  AND warehouse_id = 'DISPATCH_WAREHOUSE_ID';
  ```
  Expected: `available_quantity: 30` (80 - 50 sold)

- ✅ SALES_REVENUE financial event created:
  ```sql
  SELECT * FROM financial_events 
  WHERE reference_type = 'SALE' 
  AND type = 'SALES_REVENUE' 
  AND reference_id = 'sale-001';
  ```
  Expected: 1 row with `amount: 7500.00`, `type: SALES_REVENUE`

---

### STEP 6: FIX-04 - Verify Invoice Auto-Generation

**Test Case:** Completing sale automatically creates invoice

```bash
# 6A: Retrieve Invoice (created automatically)
GET /invoices?saleId={sale-id}
X-Tenant-Id: {tenantId}
```

**Expected Response:**
```json
{
  "data": [
    {
      "id": "invoice-001",
      "invoiceNumber": "INV-202602-000001",
      "saleId": "sale-001",
      "customerId": "CUSTOMER_ID",
      "invoiceDate": "2026-02-02T...",
      "dueDate": "2026-02-09T...",
      "totalAmount": 7500.00,
      "paymentReceived": 0,
      "balanceDue": 7500.00,
      "status": "PENDING"
    }
  ]
}
```

**Verification:**
- ✅ Invoice auto-created with status PENDING
- ✅ Invoice number in format INV-YYYYMM-XXXXXX
- ✅ Due date = 7 days from invoice date (configurable)
- ✅ Balance due = total amount

```bash
# 6B: Fetch Invoice Details
GET /invoices/{invoice-id}
X-Tenant-Id: {tenantId}
```

**Expected Response:** Full invoice with all fields and sale details

---

### STEP 7: Record Invoice Payment

**Test Case:** Payment recording updates invoice status and sale amount paid

```bash
# 7A: Record Full Payment
POST /invoices/{invoice-id}/payment
Content-Type: application/json
X-Tenant-Id: {tenantId}

{
  "paymentAmount": 7500.00,
  "paymentMethod": "BANK_TRANSFER",
  "paymentDate": "2026-02-05",
  "referenceNumber": "TXN-12345"
}
```

**Expected Response:**
```json
{
  "success": true,
  "invoice": {
    "id": "invoice-001",
    "status": "PAID",
    "paymentReceived": 7500.00,
    "balanceDue": 0
  }
}
```

**Verification:**
- ✅ Invoice status = PAID
- ✅ Balance due = 0
- ✅ Payment recorded in customer_payments table:
  ```sql
  SELECT * FROM customer_payments 
  WHERE invoice_id = 'invoice-001';
  ```
  Expected: 1 row with `amount: 7500.00`

- ✅ Sale amount_paid updated:
  ```sql
  SELECT id, total_amount, amount_paid FROM sales WHERE id = 'sale-001';
  ```
  Expected: `amount_paid: 7500.00` (matches total)

---

## COMPLETE WORKFLOW VERIFICATION

### End-to-End Data Integrity Check

```sql
-- Verify complete workflow chain
SELECT 
  'Purchase Order' as step,
  id, 
  total_amount,
  status
FROM purchase_orders
WHERE po_number = 'PO-202602-0001'

UNION ALL

SELECT 
  'Production Order',
  id,
  CAST(actual_cost AS TEXT),
  status
FROM production_orders
WHERE order_number LIKE '%po-prod-001%'

UNION ALL

SELECT 
  'Sale',
  id,
  CAST(total_amount AS TEXT),
  status
FROM sales
WHERE sale_number = 'SALE-202602-0001'

UNION ALL

SELECT 
  'Invoice',
  id,
  CAST(total_amount AS TEXT),
  status
FROM invoices
WHERE invoice_number LIKE '%INV-202602%';
```

### Financial Events Summary

```sql
-- Verify all financial events created
SELECT 
  type,
  COUNT(*) as count,
  SUM(amount) as total_amount
FROM financial_events
WHERE created_at >= '2026-02-02'::date
GROUP BY type;
```

**Expected Result:**
| type | count | total_amount |
|------|-------|--------------|
| SUPPLIER_PAYABLE | 1 | 5000.00 |
| PRODUCTION_OUT | 1 | 5000.00 |
| SALES_REVENUE | 1 | 7500.00 |

### Stock Balance Verification

```sql
-- Final stock levels after complete workflow
SELECT 
  p.name as product,
  w.warehouse_type,
  wsb.available_quantity,
  wsb.reserved_quantity,
  wsb.damaged_quantity
FROM warehouse_stock_balances wsb
JOIN products p ON wsb.product_id = p.id
JOIN warehouses w ON wsb.warehouse_id = w.id
WHERE p.name IN ('COTTON_FABRIC', 'SHIRT_WHITE_MEDIUM')
ORDER BY p.name, w.warehouse_type;
```

**Expected Result:**
| product | warehouse_type | available_quantity | reserved_quantity | damaged_quantity |
|---------|----------------|-------------------|-------------------|------------------|
| COTTON_FABRIC | STORAGE | 0 | 0 | 0 |
| SHIRT_WHITE_MEDIUM | DISPATCH | 30 | 0 | 0 |

---

## PARTIAL PAYMENT TEST (Optional)

**Test Case:** Record partial payment then remaining balance

```bash
# Payment 1: 4000.00
POST /invoices/{invoice-id}/payment
{
  "paymentAmount": 4000.00,
  "paymentMethod": "CASH"
}
```

**Expected:**
```json
{
  "status": "PARTIAL",
  "paymentReceived": 4000.00,
  "balanceDue": 3500.00
}
```

```bash
# Payment 2: 3500.00 (remaining)
POST /invoices/{invoice-id}/payment
{
  "paymentAmount": 3500.00,
  "paymentMethod": "CHECK"
}
```

**Expected:**
```json
{
  "status": "PAID",
  "paymentReceived": 7500.00,
  "balanceDue": 0
}
```

---

## ERROR HANDLING TESTS

### Test Invalid Transitions

```bash
# Try to complete non-existent sale
PATCH /pos/sales/invalid-id/complete
X-Tenant-Id: {tenantId}

# Expected: 404 Not Found
```

```bash
# Try to complete production with no completed quantity
POST /production-orders/{po-id}/complete
X-Tenant-Id: {tenantId}

# Expected: 400 Bad Request - "Cannot complete production order with zero completed quantity"
```

```bash
# Try to create invoice for non-existent sale
POST /invoices
{
  "saleId": "non-existent"
}

# Expected: 404 Not Found - "Sale not found"
```

---

## DEBUGGING QUERIES

If tests fail, use these queries to investigate:

```sql
-- Check all financial events for test date
SELECT * FROM financial_events 
WHERE DATE(created_at) = '2026-02-02'
ORDER BY created_at DESC;

-- Check stock ledger movements
SELECT * FROM stock_ledgers 
WHERE DATE(created_at) = '2026-02-02'
ORDER BY created_at DESC;

-- Check invoice-sale relationship
SELECT i.id, i.invoice_number, i.status, s.id, s.sale_number, s.status
FROM invoices i
LEFT JOIN sales s ON i.sale_id = s.id
WHERE DATE(i.created_at) = '2026-02-02';

-- Check warehouse stock changes
SELECT 
  DATE(created_at) as date,
  reference_type,
  SUM(CASE WHEN transaction_type = 'IN' THEN quantity ELSE -quantity END) as net_change
FROM stock_ledgers
WHERE DATE(created_at) = '2026-02-02'
GROUP BY DATE(created_at), reference_type;
```

---

## POSTMAN COLLECTION

Save these requests in Postman with variable substitution:

```
Base URL: http://localhost:3000/api
Variables:
  - {{tenantId}}: Your test tenant ID
  - {{po-id}}: Purchase order ID from Step 1
  - {{po-prod-id}}: Production order ID from Step 3
  - {{sale-id}}: Sale ID from Step 4
  - {{invoice-id}}: Invoice ID from Step 6
```

---

## SUCCESS CRITERIA CHECKLIST

- [ ] PO created with SUPPLIER_PAYABLE event
- [ ] PO approved and received, stock increased
- [ ] Production order created, approved, started
- [ ] Production completed with FG batch and DISPATCH stock
- [ ] Sale created only from DISPATCH warehouse
- [ ] STORAGE warehouse sale rejected correctly
- [ ] Sale completion creates SALES_REVENUE event
- [ ] Invoice auto-generated on sale completion
- [ ] Invoice payment recorded and status updated
- [ ] All stock movements correct
- [ ] All financial events created with correct amounts
- [ ] No orphaned records (all relationships intact)

**TEST STATUS:** Ready to execute ✅

---

**Next Steps:**
1. Start backend: `npm run start:dev`
2. Use Postman/cURL to execute above requests
3. Document results in separate test results file
4. Upon completion, mark Phase 2-C as COMPLETE

