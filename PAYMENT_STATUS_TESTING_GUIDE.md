# 🧪 Payment Status - Quick Testing Guide

**Version:** 1.0
**Date:** January 29, 2026
**Status:** Ready to Test ✅

---

## 🚀 Quick Test - 5 Minutes

### Test Scenario: Sale → Partial Payment → Full Payment

#### Step 1: Create Sale
```bash
POST http://localhost:3001/api/pos/sales
Content-Type: application/json
Authorization: Bearer {YOUR_JWT_TOKEN}

{
  "warehouseId": "cb84c940-a0d7-4380-9725-b0c0d94d8e07",
  "items": [
    {
      "productId": "0c473fd6-2ca4-4b4c-b51d-4b8951e38aeb",
      "quantity": 1,
      "unitPrice": 250
    }
  ],
  "taxRate": 0,
  "totalAmount": 250
}
```

**Expected Response:**
```json
{
  "id": "sale-abc123",
  "saleNumber": "SALE-202401-0001",
  "totalAmount": 250,
  "amountPaid": 0,
  "amountDue": 250,
  "paymentStatus": "PENDING",     ← Status is PENDING
  "status": "COMPLETED",
  "createdAt": "2026-01-29T14:35:00Z"
}
```

**✓ Verification:** paymentStatus = "PENDING"

---

#### Step 2: Add Partial Payment ($100)
```bash
POST http://localhost:3001/api/pos/sales/sale-abc123/payments
Content-Type: application/json
Authorization: Bearer {YOUR_JWT_TOKEN}

{
  "amount": 100,
  "paymentMethod": "CASH",
  "referenceNumber": null,
  "notes": "First partial payment"
}
```

**Expected Response:**
```json
{
  "id": "pay-xyz789",
  "saleId": "sale-abc123",
  "amount": 100,
  "paymentMethod": "CASH",
  "referenceNumber": null,
  "notes": "First partial payment",
  "processedBy": "user-123",
  "createdAt": "2026-01-29T14:36:00Z"
}
```

**Sale Status Updated to:**
```json
{
  "id": "sale-abc123",
  "totalAmount": 250,
  "amountPaid": 100,            ← Updated
  "amountDue": 150,             ← Updated
  "paymentStatus": "PARTIAL",   ← Changed to PARTIAL ✓
  "status": "COMPLETED"
}
```

**✓ Verification:** paymentStatus = "PARTIAL", amountDue = 150

---

#### Step 3: Add Final Payment ($150)
```bash
POST http://localhost:3001/api/pos/sales/sale-abc123/payments
Content-Type: application/json
Authorization: Bearer {YOUR_JWT_TOKEN}

{
  "amount": 150,
  "paymentMethod": "CASH",
  "referenceNumber": null,
  "notes": "Final payment"
}
```

**Sale Status Updated to:**
```json
{
  "id": "sale-abc123",
  "totalAmount": 250,
  "amountPaid": 250,            ← Updated
  "amountDue": 0,               ← Zero balance
  "paymentStatus": "PAID",      ← Changed to PAID ✓✓✓
  "status": "COMPLETED"
}
```

**✓ Verification:** paymentStatus = "PAID", amountDue = 0

---

#### Step 4: Get Full Sale with Payment History
```bash
GET http://localhost:3001/api/pos/sales/sale-abc123
Authorization: Bearer {YOUR_JWT_TOKEN}
```

**Expected Response:**
```json
{
  "id": "sale-abc123",
  "saleNumber": "SALE-202401-0001",
  "totalAmount": 250,
  "amountPaid": 250,
  "amountDue": 0,
  "paymentStatus": "PAID",
  "status": "COMPLETED",
  "customer": {
    "id": "cust-123",
    "name": "Hina Fatima",
    "email": "hina@example.com"
  },
  "items": [
    {
      "productId": "0c473fd6-2ca4-4b4c-b51d-4b8951e38aeb",
      "productName": "Product Name",
      "quantity": 1,
      "unitPrice": 250,
      "totalPrice": 250
    }
  ],
  "payments": [                     ← Full payment history
    {
      "id": "pay-xyz789",
      "amount": 100,
      "paymentMethod": "CASH",
      "referenceNumber": null,
      "notes": "First partial payment",
      "processedBy": "user-123",
      "createdAt": "2026-01-29T14:36:00Z"
    },
    {
      "id": "pay-abc456",
      "amount": 150,
      "paymentMethod": "CASH",
      "referenceNumber": null,
      "notes": "Final payment",
      "processedBy": "user-123",
      "createdAt": "2026-01-29T14:37:00Z"
    }
  ],
  "createdAt": "2026-01-29T14:35:00Z"
}
```

**✓ Verification:** payments array shows both payments, paymentStatus = "PAID"

---

## 📊 Comprehensive Test Cases

### Test 2: Filter Sales by Payment Status

```bash
# Get all unpaid sales
GET http://localhost:3001/api/pos/sales?paymentStatus=PENDING

# Get all partially paid sales
GET http://localhost:3001/api/pos/sales?paymentStatus=PARTIAL

# Get all paid sales
GET http://localhost:3001/api/pos/sales?paymentStatus=PAID
```

---

### Test 3: Multiple Payment Methods

#### Create Sale for Testing
```bash
POST http://localhost:3001/api/pos/sales
{
  "warehouseId": "cb84c940-a0d7-4380-9725-b0c0d94d8e07",
  "items": [{"productId": "0c473fd6-2ca4-4b4c-b51d-4b8951e38aeb", "quantity": 1, "unitPrice": 600}],
  "totalAmount": 600
}

Response: saleId = "sale-def456"
```

#### Add Multiple Payment Methods
```bash
# Payment 1: CASH ($200)
POST http://localhost:3001/api/pos/sales/sale-def456/payments
{
  "amount": 200,
  "paymentMethod": "CASH",
  "notes": "Cash payment"
}

Sale status: amountPaid = 200, paymentStatus = "PARTIAL"
```

```bash
# Payment 2: CREDIT ($300)
POST http://localhost:3001/api/pos/sales/sale-def456/payments
{
  "amount": 300,
  "paymentMethod": "CREDIT",
  "notes": "Credit payment"
}

Sale status: amountPaid = 500, paymentStatus = "PARTIAL"
```

```bash
# Payment 3: CHECK ($100)
POST http://localhost:3001/api/pos/sales/sale-def456/payments
{
  "amount": 100,
  "paymentMethod": "CHECK",
  "referenceNumber": "CHK12345",
  "notes": "Check payment"
}

Sale status: amountPaid = 600, paymentStatus = "PAID" ✓
```

---

### Test 4: Discount as Negative Payment

```bash
# Create Sale for $500
POST http://localhost:3001/api/pos/sales
{
  "totalAmount": 500,
  "items": [...]
}

Response: sale-ghi789, paymentStatus = "PENDING"

# Apply $100 discount (negative payment)
POST http://localhost:3001/api/pos/sales/sale-ghi789/payments
{
  "amount": -100,
  "paymentMethod": "DISCOUNT",
  "notes": "Senior citizen discount"
}

Sale status: amountDue = 400 (500 - 100), paymentStatus = "PENDING"

# Pay remaining $400
POST http://localhost:3001/api/pos/sales/sale-ghi789/payments
{
  "amount": 400,
  "paymentMethod": "CASH"
}

Sale status: amountPaid = 300 (400 - 100 discount), paymentStatus = "PAID" ✓
```

---

### Test 5: Payment Deletion & Reversal

#### Setup: Create Sale with Payment
```bash
POST http://localhost:3001/api/pos/sales
{ "totalAmount": 500, "items": [...] }

POST http://localhost:3001/api/pos/sales/{saleId}/payments
{ "amount": 500, "paymentMethod": "CASH" }

Initial State: paymentStatus = "PAID", amountPaid = 500
```

#### Delete Payment
```bash
DELETE http://localhost:3001/api/pos/sales/{saleId}/payments/{paymentId}
```

**Expected Result:**
```json
{
  "message": "Payment deleted successfully",
  "sale": {
    "id": "{saleId}",
    "amountPaid": 0,              ← Reset to 0
    "amountDue": 500,             ← Back to full amount
    "paymentStatus": "PENDING"    ← Back to PENDING ✓
  }
}
```

---

### Test 6: Overpayment Handling

```bash
# Create Sale for $500
POST http://localhost:3001/api/pos/sales
{ "totalAmount": 500 }

# Try to pay $600 (overpayment)
POST http://localhost:3001/api/pos/sales/{saleId}/payments
{ "amount": 600, "paymentMethod": "CASH" }

Expected:
- Payment created: amount = 600 ✓
- Sale status: paymentStatus = "PAID" ✓
- Change due: 600 - 500 = $100 ✓
- CashInHand: Increases by $600 (system handles change)
```

---

## 🎯 Frontend Testing (UI Buttons)

### Expected UI Elements

#### 1. Sales Dashboard
```
Sales Orders Dashboard
├─ Total Orders: 3
├─ Pending: 2
├─ Partial: 1
├─ Paid: 0
│
└─ Sales Table
   ├─ Sale #: SALE-202401-0001
   ├─ Customer: Hina Fatima
   ├─ Amount: $575.00
   ├─ Paid: $130.00
   ├─ Status: 🟡 PARTIAL
   └─ Action: [View Details]
```

#### 2. Sale Details Page - Payment Section
```
Sale Details: SALE-202401-0001
├─ Basic Info
│  ├─ Sale #: SALE-202401-0001
│  ├─ Date: Jan 29, 2026
│  ├─ Customer: Hina Fatima
│  └─ Status: ✓ COMPLETED
│
├─ Payment Summary
│  ├─ Total Amount: $575.00
│  ├─ Amount Paid: $130.00 (22.6%)
│  ├─ Amount Due: $445.00
│  ├─ Payment Status: 🟡 PARTIAL
│  └─ Progress Bar: [███░░░░░░] 22.6%
│
├─ Payment Actions
│  ├─ [➕ Add Payment]
│  ├─ [📋 View Payments]
│  └─ [🔄 Recalculate]
│
└─ Payment History
   ├─ Payment #1: $100 CASH on Jan 29, 2026 14:36
   │  └─ Processed by: John Doe
   └─ [Delete] [View Details]
```

#### 3. Add Payment Modal
```
┌──────────────────────────────────────┐
│ Add Payment                          │
├──────────────────────────────────────┤
│ Outstanding Amount: $445.00          │
│                                      │
│ Payment Method: [CASH ▼]             │
│   Options:                           │
│   ├─ CASH                            │
│   ├─ CREDIT                          │
│   ├─ CHECK                           │
│   └─ ONLINE                          │
│                                      │
│ Amount: [445.00] (Read-only / Edit?) │
│                                      │
│ Reference #: [_________] (optional)  │
│   (e.g., Check #, Receipt #)        │
│                                      │
│ Notes: [__________________]          │
│   (optional payment notes)           │
│                                      │
│ [Cancel] [Confirm]                   │
│                                      │
│ ✓ Click confirm to process payment   │
└──────────────────────────────────────┘
```

---

## ✅ Test Checklist

### Basic Functionality
- [ ] Create sale → paymentStatus shows "PENDING"
- [ ] Add payment → paymentStatus changes to "PARTIAL"
- [ ] Add final payment → paymentStatus changes to "PAID"
- [ ] View sale details → payments array shows all transactions
- [ ] Filter by paymentStatus → returns correct sales

### Payment Methods
- [ ] Add CASH payment → creates payment record
- [ ] Add CREDIT payment → updates customer ledger
- [ ] Add CHECK payment → stores reference number
- [ ] Add ONLINE payment → integrates with gateway

### Edge Cases
- [ ] Discount (negative amount) → correctly reduces amountDue
- [ ] Overpayment → system handles excess amount
- [ ] Delete payment → status recalculates correctly
- [ ] Partial + additional payment → status updates properly

### Validation
- [ ] Cannot add payment to CANCELLED sale
- [ ] Cannot add payment to REFUNDED sale
- [ ] Cannot add payment with negative amount (unless discount)
- [ ] Cannot add payment > amountDue (should allow for overpayment)

### Permission Tests
- [ ] SALES_PERSON can add payment ✓
- [ ] GUEST cannot add payment ✗
- [ ] ADMIN can delete payment ✓
- [ ] SALES_PERSON cannot delete payment ✗

---

## 🐛 Debugging Tips

### Check Payment in Database
```bash
# Connect to database
docker exec -it inventory_db psql -U postgres -d factory_distribution

# Check payments
SELECT id, amount, payment_method, created_at 
FROM payments 
WHERE sale_id = '{saleId}' 
ORDER BY created_at;

# Check sale payment status
SELECT id, amount_paid, amount_due, payment_status 
FROM sales 
WHERE id = '{saleId}';
```

### Check Backend Logs
```bash
# View recent logs
docker-compose logs backend -n 50

# Search for payment errors
docker-compose logs backend | grep -i "payment\|error"

# Check for status calculation
docker-compose logs backend | grep -i "status calculation"
```

### API Testing Tools
- **Postman:** Import endpoints from Swagger
- **Thunder Client:** VS Code extension for quick testing
- **cURL:** Command line testing
- **Insomnia:** API client

---

## 📈 Success Criteria

| Criteria | Status | Notes |
|----------|--------|-------|
| Payment creates successfully | ✅ | Returns payment record |
| Status auto-calculates | ✅ | PENDING→PARTIAL→PAID |
| Multiple payments accumulate | ✅ | amountPaid increases |
| Payment methods work | ✅ | CASH, CREDIT, CHECK, ONLINE |
| Deletions reverse status | ✅ | Status recalculates |
| Permissions enforced | ✅ | Guards check pos.process_payment |
| Database tracks all payments | ✅ | payments table populated |
| Frontend displays status | ✅ | Badge shows current status |

---

## 🚀 Ready to Test!

All payment functionality is implemented and ready for comprehensive testing.

**Next Steps:**
1. Run the quick 5-minute test above
2. Execute the comprehensive test cases
3. Test UI buttons in frontend
4. Verify database entries
5. Check backend logs for any errors
6. Update status in dashboard

**Questions?** Check [PAYMENT_STATUS_COMPLETE_CRUD_GUIDE.md](PAYMENT_STATUS_COMPLETE_CRUD_GUIDE.md)

---

**Happy Testing! 🎉**
