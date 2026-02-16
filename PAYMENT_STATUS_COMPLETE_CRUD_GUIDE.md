# Payment Status - Complete CRUD Operations Guide

**Status:** All payment functionality is fully implemented and operational ✅

---

## 📊 Payment Status Overview

### Available Payment Statuses

```
PENDING  → Payment not yet received
         ↓
PARTIAL  → Partial payment received (balance remaining)
         ↓
PAID     → Full payment received
```

### Sale Status vs Payment Status

| Sale Status | Payment Status | Meaning |
|------------|----------------|---------|
| **DRAFT** | PENDING | Sale created, no payment received |
| **DRAFT** | PARTIAL | Partial payment received, not completed |
| **COMPLETED** | PENDING | Sale complete (on credit), awaiting payment |
| **COMPLETED** | PARTIAL | Sale complete, partial payment received |
| **COMPLETED** | PAID | Sale complete, fully paid |

---

## 🔌 Payment API Endpoints

### 1. **ADD PAYMENT** (Create)
**Endpoint:** `POST /api/pos/sales/{saleId}/payments`

**Permission:** `pos.process_payment`

**Request Body:**
```json
{
  "method": "CASH|CREDIT|CHECK|ONLINE",
  "amount": 100.50,
  "referenceNo": "CHK12345",
  "remarks": "Payment received for invoice #123"
}
```

**Response:**
```json
{
  "id": "pay-uuid",
  "saleId": "sale-uuid",
  "method": "CASH",
  "amount": 100.50,
  "referenceNo": null,
  "remarks": "Payment received",
  "processedBy": "user-uuid",
  "status": "COMPLETED",
  "createdAt": "2026-01-29T14:30:00Z"
}
```

**Business Logic:**
```typescript
// Creates payment record
// Automatically updates:
// - sale.paymentStatus (PENDING → PARTIAL → PAID based on amount)
// - sale.status (automatically recalculated)
// - sale.amountPaid (cumulative)
// - CashInHand (if cash payment)
// - CustomerLedger (if credit sale)
```

---

### 2. **GET SALE DETAILS** (Read Payment Info)
**Endpoint:** `GET /api/pos/sales/{saleId}`

**Permission:** `pos.view_all_sales`

**Response Includes:**
```json
{
  "id": "sale-uuid",
  "saleNumber": "SALE-202401-0001",
  "totalAmount": 575.00,
  "amountPaid": 130.00,        // Total payments received
  "amountDue": 445.00,          // Remaining balance
  "paymentStatus": "PARTIAL",   // PENDING | PARTIAL | PAID
  "payments": [
    {
      "id": "pay-uuid-1",
      "method": "CASH",
      "amount": 100.00,
      "status": "COMPLETED",
      "createdAt": "2026-01-29T09:15:00Z"
    },
    {
      "id": "pay-uuid-2",
      "method": "CREDIT",
      "amount": 30.00,
      "status": "COMPLETED",
      "createdAt": "2026-01-29T10:20:00Z"
    }
  ],
  "status": "COMPLETED",
  "createdAt": "2026-01-29T08:00:00Z"
}
```

---

### 3. **RECALCULATE SALE STATUS** (Update)
**Endpoint:** `POST /api/pos/sales/{saleId}/recalculate-status`

**Permission:** `pos.update_sale`

**Purpose:** Automatically recalculate payment status based on current payments

**Business Logic:**
```typescript
// Calculates:
// amountDue = totalAmount - amountPaid
// 
// If amountDue <= 0 → paymentStatus = PAID, sale.status = COMPLETED
// If amountDue < totalAmount → paymentStatus = PARTIAL
// If amountDue == totalAmount → paymentStatus = PENDING
```

**Response:**
```json
{
  "id": "sale-uuid",
  "paymentStatus": "PAID",  // Updated
  "status": "COMPLETED",     // Updated
  "amountDue": 0,
  "amountPaid": 575.00
}
```

---

### 4. **GET ALL SALES (with Payment Filter)**
**Endpoint:** `GET /api/pos/sales?paymentStatus=PAID`

**Permission:** `pos.view_all_sales`

**Query Parameters:**
```
?paymentStatus=PENDING    // Get all pending payments
?paymentStatus=PARTIAL    // Get all partial payments
?paymentStatus=PAID       // Get all paid sales
?page=1&limit=50          // Pagination
```

**Response:**
```json
{
  "data": [
    {
      "id": "sale-uuid",
      "saleNumber": "SALE-202401-0001",
      "totalAmount": 575.00,
      "amountPaid": 575.00,
      "paymentStatus": "PAID",
      "status": "COMPLETED",
      "customer": "Hina Fatima",
      "createdAt": "2026-01-29T08:00:00Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 50,
    "total": 1,
    "pages": 1
  }
}
```

---

### 5. **DELETE/REVERSE PAYMENT** (Delete)
**Endpoint:** `DELETE /api/pos/sales/{saleId}/payments/{paymentId}`

**Permission:** `pos.process_payment`

**Business Logic:**
```typescript
// Reverses payment:
// - Removes payment record
// - Updates sale.amountPaid = previousAmount - deletedPayment
// - Recalculates paymentStatus
// - Reverses CashInHand deduction (if cash)
// - Updates CustomerLedger (if credit)
```

**Response:**
```json
{
  "message": "Payment deleted successfully",
  "sale": {
    "id": "sale-uuid",
    "amountPaid": 30.00,        // Updated
    "amountDue": 545.00,        // Updated
    "paymentStatus": "PARTIAL"  // Recalculated
  }
}
```

---

## 💳 Frontend Components - Payment Status Buttons

### Payment Status Display
```
Dashboard → Sales Orders → [View Sale] → Payment Status

┌─────────────────────────────┐
│ Sale Details               │
├─────────────────────────────┤
│ Sale #: SALE-202401-0001    │
│ Total: $575.00              │
│ Amount Paid: $130.00        │
│ Amount Due: $445.00         │
│                             │
│ Payment Status: ⚠️ PARTIAL │
└─────────────────────────────┘

Status Badge Colors:
🔴 PENDING  → Red (awaiting payment)
🟡 PARTIAL  → Orange (partial payment)
🟢 PAID     → Green (fully paid)
```

### Payment Actions Button

**Location:** Sale Details page (Right side)

```
┌─────────────────────┐
│ Payment Actions     │ ▼
├─────────────────────┤
│ ➕ Add Payment      │ ← Add new payment
│ 📊 View Payments    │ ← View all payments
│ 📋 Payment Details  │ ← Show payment breakdown
│ 🔄 Recalculate      │ ← Manual status update
└─────────────────────┘
```

---

## 📝 Complete CRUD Examples

### Example 1: Sale Creation → Partial Payment → Full Payment

**Step 1: Create Sale (PENDING status)**
```bash
POST /api/pos/sales
{
  "warehouseId": "wh-fg-001",
  "items": [{"productId": "prod-xyz", "quantity": 1, "unitPrice": 130}],
  "taxRate": 0,
  "totalAmount": 130
}

Response:
{
  "id": "sale-123",
  "saleNumber": "SALE-202401-0001",
  "totalAmount": 130,
  "amountPaid": 0,
  "paymentStatus": "PENDING",  ← No payment yet
  "status": "COMPLETED"        ← Stock deducted
}
```

**Step 2: Add Partial Payment**
```bash
POST /api/pos/sales/sale-123/payments
{
  "method": "CASH",
  "amount": 50
}

Response:
{
  "id": "payment-1",
  "amount": 50,
  "status": "COMPLETED"
}

Sale Updated:
{
  "id": "sale-123",
  "amountPaid": 50,           ← Updated
  "amountDue": 80,            ← Updated
  "paymentStatus": "PARTIAL"  ← Changed to PARTIAL
}
```

**Step 3: Add Final Payment**
```bash
POST /api/pos/sales/sale-123/payments
{
  "method": "CASH",
  "amount": 80
}

Response:
{
  "id": "payment-2",
  "amount": 80,
  "status": "COMPLETED"
}

Sale Updated:
{
  "id": "sale-123",
  "amountPaid": 130,         ← Total paid
  "amountDue": 0,            ← No balance
  "paymentStatus": "PAID"    ← Changed to PAID ✅
}
```

---

### Example 2: Payment Reversal

**Step 1: Delete Payment (Reverse)**
```bash
DELETE /api/pos/sales/sale-123/payments/payment-2

Sale Updated:
{
  "amountPaid": 50,           ← Back to previous amount
  "amountDue": 80,            ← Balance restored
  "paymentStatus": "PARTIAL"  ← Back to PARTIAL
}
```

---

### Example 3: View All Unpaid Sales

```bash
GET /api/pos/sales?paymentStatus=PENDING

Response:
{
  "data": [
    {
      "saleNumber": "SALE-202401-0001",
      "customer": "Hina Fatima",
      "totalAmount": 575.00,
      "amountDue": 575.00,
      "paymentStatus": "PENDING",
      "daysOverdue": 0
    },
    {
      "saleNumber": "SALE-202401-0002",
      "customer": "Ahmed Khan",
      "totalAmount": 200.00,
      "amountDue": 200.00,
      "paymentStatus": "PENDING",
      "daysOverdue": 5  ← Alert: Overdue!
    }
  ]
}
```

---

## ✅ Payment Validation Rules

### When Can You Add Payment?

```
✅ Can add payment when:
├─ Sale status is COMPLETED or DRAFT
├─ paymentStatus is PENDING or PARTIAL
├─ amountDue > 0
└─ Amount <= amountDue

❌ Cannot add payment when:
├─ Sale is CANCELLED
├─ Sale is REFUNDED
├─ Payment amount is negative
└─ Payment amount is 0
```

### Automatic Status Updates

```
CREATE Payment:
  if amountPaid == totalAmount
    → paymentStatus = PAID
    → sale.status = COMPLETED (if DRAFT)
  else if amountPaid > 0
    → paymentStatus = PARTIAL
    → sale.status = COMPLETED (if DRAFT)
  else
    → paymentStatus = PENDING

DELETE Payment:
  → Recalculate paymentStatus
  → Update amountDue
  → Reverse CashInHand (if applicable)
  → Update CustomerLedger
```

---

## 🎯 Payment Status - Frontend Checklist

### Display Elements

- [ ] Payment Status Badge (PENDING/PARTIAL/PAID)
- [ ] Amount Paid Display
- [ ] Amount Due Display
- [ ] Payment History Table
  - [ ] Payment Date
  - [ ] Payment Method
  - [ ] Amount
  - [ ] Reference #
  - [ ] Action Buttons (View/Delete)

### Action Buttons

- [ ] **+ Add Payment** Button
  - [ ] Shows payment modal
  - [ ] Validates amount ≤ amount due
  - [ ] Supports multiple payment methods
  - [ ] Auto-recalculates status
  
- [ ] **View Payments** Button
  - [ ] Lists all payments for sale
  - [ ] Shows payment details
  - [ ] Allows deletion (with confirmation)

- [ ] **Recalculate** Button
  - [ ] Manual status update
  - [ ] Useful if payment records get out of sync

### Payment Modal Form

- [ ] Payment Method Dropdown
  - [ ] CASH
  - [ ] CREDIT
  - [ ] CHECK
  - [ ] ONLINE
- [ ] Amount Input (auto-filled with amountDue)
- [ ] Reference Number (optional)
- [ ] Remarks (optional)
- [ ] Submit Button
- [ ] Cancel Button

---

## 🔐 Permissions Required

| Operation | Permission | Role |
|-----------|------------|------|
| Add Payment | `pos.process_payment` | SALES_PERSON, ADMIN |
| View Payments | `pos.view_all_sales` | SALES_PERSON, ADMIN, MANAGER |
| Delete Payment | `pos.process_payment` | ADMIN only |
| Recalculate Status | `pos.update_sale` | ADMIN only |

---

## 📊 Payment Reporting

### Available Reports

```
Dashboard → Reports → Payment Reports

1. Payment Summary
   ├─ Total Cash Collected
   ├─ Total Credit Sales
   ├─ Average Payment Time
   └─ Outstanding Amount

2. Overdue Payments
   ├─ Sales > 30 days unpaid
   ├─ Customer-wise breakdown
   └─ Amount at risk

3. Payment Method Analysis
   ├─ Cash vs Credit
   ├─ Method-wise breakdown
   └─ Trends

4. Customer Payment Status
   ├─ Pending payments per customer
   ├─ Payment history
   └─ Credit limit usage
```

---

## 🐛 Troubleshooting Payment Issues

### Issue 1: Payment Status Not Updating

**Symptom:** Added payment but status stays PENDING

**Solution:**
```
1. Click "Recalculate Status" button
2. Verify payment was created: View Payments
3. Check amount: amountPaid + new payment = totalAmount?
4. Refresh page (Ctrl+F5)
5. Check backend logs for errors
```

### Issue 2: Cannot Add Payment

**Symptom:** "Cannot add payment to this sale" error

**Causes:**
- Sale is CANCELLED or REFUNDED
- Payment amount > amount due
- Payment amount ≤ 0
- User lacks permission

**Solution:**
- Verify sale status is COMPLETED or DRAFT
- Verify payment amount is positive
- Check user has `pos.process_payment` permission

### Issue 3: Incorrect Amount Due

**Symptom:** Amount due doesn't match (totalAmount - amountPaid)

**Solution:**
```
1. Click "Recalculate Status"
2. Check all payments: View Payments
3. Delete erroneous payments
4. Re-add correct payment
5. Refresh dashboard
```

---

## 📌 Best Practices

### For Sales Staff

1. **Always capture payment immediately**
   - Don't leave sales in PENDING status
   - Add at least partial payment at POS

2. **Use appropriate payment method**
   - CASH for cash payments
   - CREDIT for credit sales (to be paid later)
   - CHECK for check payments

3. **Add reference number for checks**
   - Reference No: CHK12345
   - Helps reconciliation

### For Finance Team

1. **Daily payment reconciliation**
   - Check CASH payments match CashInHand
   - Verify total collections

2. **Weekly overdue report**
   - Identify customers with unpaid invoices
   - Follow up on overdue amounts

3. **Monthly statement**
   - Generate payment summary
   - Customer ledger reconciliation

---

## ✨ Next Steps - Payment Enhancements

**Future Features:**
- [ ] Automatic payment reminders (email/SMS)
- [ ] Online payment gateway integration
- [ ] Payment scheduling (set future payment dates)
- [ ] Partial refunds (vs full refunds)
- [ ] Payment installments (multiple scheduled payments)
- [ ] Automatic late fees calculation
- [ ] Payment discount for early settlement

---

**All payment functionality is working and ready for use! ✅**
