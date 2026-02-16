# 🎯 Payment Status - QUICK REFERENCE CARD

---

## 📌 Payment Status States

```
🔴 PENDING  → Sale created, awaiting payment
🟡 PARTIAL  → Partial payment received
🟢 PAID     → Fully paid ✓
```

---

## 🔌 API Quick Reference

### Add Payment ➕
```bash
POST /api/pos/sales/{saleId}/payments
{
  "amount": 100,
  "paymentMethod": "CASH|CREDIT|CHECK|ONLINE",
  "referenceNumber": "CHK12345",  # Optional
  "notes": "payment notes"         # Optional
}
```

### Get Sale with Payments 👁️
```bash
GET /api/pos/sales/{saleId}

Response includes:
{
  "amountPaid": 100,
  "amountDue": 445,
  "paymentStatus": "PARTIAL",
  "payments": [...]
}
```

### Delete Payment 🗑️
```bash
DELETE /api/pos/sales/{saleId}/payments/{paymentId}
```

### Filter by Status 🔍
```bash
GET /api/pos/sales?paymentStatus=PAID
GET /api/pos/sales?paymentStatus=PARTIAL
GET /api/pos/sales?paymentStatus=PENDING
```

---

## 💡 Status Calculation Rules

```
amountPaid = SUM(all positive payments) + ABS(SUM(negative payments))
amountDue = totalAmount - amountPaid

If amountDue <= 0    → PAID ✅
Else if amountPaid > 0 → PARTIAL 🟡
Else                 → PENDING 🔴
```

---

## 🎯 Common Scenarios

### Scenario 1: Cash Payment
```
Sale: $500
Payment: {"amount": 500, "method": "CASH"}
Result: ✅ PAID (CashInHand +500)
```

### Scenario 2: Multiple Payments
```
Sale: $500
Payment 1: {"amount": 200, "method": "CASH"}  → PARTIAL
Payment 2: {"amount": 300, "method": "CREDIT"} → PAID ✅
```

### Scenario 3: Discount
```
Sale: $500
Discount: {"amount": -100, "method": "DISCOUNT"}
Payment: {"amount": 400, "method": "CASH"}
Result: ✅ PAID (discounted to $400)
```

### Scenario 4: Overpayment
```
Sale: $500
Payment: {"amount": 600, "method": "CASH"}
Result: ✅ PAID (Change: $100)
```

### Scenario 5: Reversal
```
Sale: $500, Status: PAID (after $500 payment)
Delete $500 payment
Result: 🔴 PENDING (payment reversed)
```

---

## 🔐 Permissions

| Permission | Can | Role |
|-----------|-----|------|
| `pos.process_payment` | Add/Delete | SALES_PERSON, ADMIN |
| `pos.view_all_sales` | View | All |
| `pos.update_sale` | Recalculate | ADMIN |
| `pos.refund` | Refund | ADMIN |

---

## 💾 Database Check

```bash
# Check payments
docker exec inventory_db psql -U postgres -d factory_distribution
SELECT * FROM payments WHERE sale_id = '{id}';

# Check sale payment status
SELECT amount_paid, amount_due, payment_status 
FROM sales WHERE id = '{id}';
```

---

## 🧪 Quick Test

1. **Create Sale:** POST /api/pos/sales
2. **Add Payment:** POST /api/pos/sales/{id}/payments (amount: 100)
3. **Check Status:** GET /api/pos/sales/{id} → paymentStatus = "PARTIAL"
4. **Add Final:** POST /api/pos/sales/{id}/payments (amount: remaining)
5. **Check Status:** GET /api/pos/sales/{id} → paymentStatus = "PAID"

---

## 🎨 Frontend Components

### Payment Status Badge
```
🔴 PENDING  (Red)
🟡 PARTIAL  (Orange)
🟢 PAID     (Green)
```

### Action Buttons
```
[➕ Add Payment] [👁️ View Payments] [🔄 Recalculate]
```

### Payment Modal
```
Method: [CASH ▼]
Amount: [100.00]
Reference: [__________]
Notes: [__________]
[Cancel] [Confirm]
```

---

## 📊 Status Transition Matrix

```
      Current    Amount <= Due?   New Status
      ────────   ──────────────   ──────────
      PENDING    Yes, < Total  → PARTIAL
      PENDING    Yes, = Total  → PAID ✓
      PARTIAL    Yes, Total    → PAID ✓
      PARTIAL    Yes, Partial  → PARTIAL
      PAID       -              → PAID (no change)
```

---

## 🐛 Troubleshooting

| Issue | Solution |
|-------|----------|
| Status not updating | Click "Recalculate Status" |
| Payment not created | Check permission: pos.process_payment |
| Wrong amount due | Verify no returns/discounts |
| Payment not reversing | Check deletion permission |

---

## 📚 Full Documentation

- [PAYMENT_STATUS_COMPLETE_CRUD_GUIDE.md](PAYMENT_STATUS_COMPLETE_CRUD_GUIDE.md)
- [PAYMENT_STATUS_TESTING_GUIDE.md](PAYMENT_STATUS_TESTING_GUIDE.md)
- [PAYMENT_STATUS_VERIFICATION_CHECKLIST.md](PAYMENT_STATUS_VERIFICATION_CHECKLIST.md)

---

**Status: ✅ PRODUCTION READY**
