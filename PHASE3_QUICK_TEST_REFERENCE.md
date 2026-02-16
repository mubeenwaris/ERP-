# Phase 3 - Quick Test Reference Guide

## 🚀 Quick Start Testing Flow

### 1. Setup Test Data (5 minutes)
```
✅ Login as Admin
✅ Create Location: "Main Store"
✅ Create Supplier: "Test Supplier"
✅ Create Customer: "Test Customer"
✅ Create Products:
   - Product A (SKU: PROD-A, Cost: 100, Price: 150, Stock: 0)
   - Product B (SKU: PROD-B, Cost: 200, Price: 300, Stock: 0)
✅ Create Expense Category: "Office Supplies"
```

### 2. Core Flow Test (15 minutes)
```
1. Purchase → Create Order → Product A: 50 units
2. Purchase → Receive Order → Accept 50 units
3. Verify Stock → Product A should show 50 units
4. POS → Create Sale → Product A: 10 units (Cash)
5. Verify Stock → Product A should show 40 units
6. POS → Create Return → Product A: 2 units
7. POS → Process Return
8. Verify Stock → Product A should show 42 units
```

### 3. Financial Verification (5 minutes)
```
1. Check Financial Events:
   - COST_PURCHASE: 50 × 100 = 5000
   - REVENUE: 10 × 150 = 1500
   - COST_ADJUSTMENT (return): 2 × 150 = 300 (reverses revenue)
2. Calculate Profit:
   - Revenue: 1500 - 300 = 1200
   - Cost: 5000 (for 50 units, but only 8 sold: 8 × 100 = 800)
   - Profit: 1200 - 800 = 400
```

---

## 📋 API Endpoint Quick Checklist

### Purchases
```
✅ GET    /api/purchases
✅ GET    /api/purchases/:id
✅ POST   /api/purchases
✅ PATCH  /api/purchases/:id
✅ DELETE /api/purchases/:id
✅ POST   /api/purchases/:id/receive
✅ GET    /api/purchases/dashboard
✅ GET    /api/purchases/reports
✅ POST   /api/purchases/returns
✅ GET    /api/purchases/returns
```

### POS Sales
```
✅ GET    /api/pos/sales
✅ GET    /api/pos/sales/:id
✅ POST   /api/pos/sales
✅ PATCH  /api/pos/sales/:id
✅ POST   /api/pos/sales/:id/payments
✅ POST   /api/pos/sales/:id/cancel
✅ GET    /api/pos/sales/daily-summary
✅ GET    /api/pos/sales/credit-sales
✅ GET    /api/pos/sales/reports
✅ POST   /api/pos/returns
✅ GET    /api/pos/returns
✅ POST   /api/pos/returns/:id/process
```

### Production
```
✅ GET    /api/production-orders
✅ GET    /api/production-orders/:id
✅ POST   /api/production-orders
✅ PATCH  /api/production-orders/:id
✅ POST   /api/production-orders/:id/start
✅ POST   /api/production-orders/:id/complete
✅ DELETE /api/production-orders/:id
```

### Expenses
```
✅ GET    /api/expenses
✅ GET    /api/expenses/:id
✅ POST   /api/expenses
✅ PATCH  /api/expenses/:id
✅ DELETE /api/expenses/:id
✅ POST   /api/expenses/:id/approve
✅ POST   /api/expenses/:id/pay
✅ GET    /api/expenses/categories
✅ POST   /api/expenses/categories
✅ GET    /api/expenses/reports
```

### Cash in Hand
```
✅ GET    /api/cash-in-hand/balance
✅ POST   /api/cash-in-hand/open
✅ POST   /api/cash-in-hand/count
✅ GET    /api/cash-in-hand/transactions
✅ POST   /api/cash-in-hand/adjust
```

### Receipts
```
✅ POST   /api/receipts/generate/:saleId?format=PDF
✅ GET    /api/receipts/:id/download
✅ GET    /api/receipts/:id
```

### Invoice Settings
```
✅ GET    /api/invoice-settings
✅ PATCH  /api/invoice-settings
```

---

## 🔍 Critical Test Scenarios

### Scenario 1: Stock Accuracy Test
```
Initial Stock: Product A = 0

1. Purchase Receive: +100
   Expected: Stock = 100 ✅

2. Sale: -30
   Expected: Stock = 70 ✅

3. Sale Return: +5
   Expected: Stock = 75 ✅

4. Purchase Return: -10
   Expected: Stock = 65 ✅

Final Stock: 65 ✅
```

### Scenario 2: Financial Event Test
```
1. Purchase: 100 units × $10 = $1000
   Event: COST_PURCHASE = $1000 ✅

2. Sale: 50 units × $20 = $1000
   Event: REVENUE = $1000 ✅

3. Expense Paid: $200
   Event: COST_ADJUSTMENT = $200 ✅

Profit = REVENUE - COST_PURCHASE - COST_ADJUSTMENT
       = $1000 - $1000 - $200
       = -$200 ✅
```

### Scenario 3: Transaction Atomicity Test
```
1. Create purchase order with 3 items
2. Receive purchase order
3. During receive, simulate error (disconnect network)
4. Check database

Expected:
- Either all items received OR none
- No partial stock updates
- Transaction rolled back ✅
```

---

## 🐛 Common Issues to Watch For

### Issue 1: Stock Not Updating
**Check:**
- [ ] Stock transaction created?
- [ ] Stock balance updated?
- [ ] Location correct?
- [ ] Product ID correct?

### Issue 2: Financial Events Missing
**Check:**
- [ ] Financial event created?
- [ ] Event type correct?
- [ ] Amount correct?
- [ ] Reference linked?

### Issue 3: Double Receive Allowed
**Check:**
- [ ] Error message shown?
- [ ] Status check working?
- [ ] Button disabled?

### Issue 4: Completed Sale Can Be Edited
**Check:**
- [ ] Error message shown?
- [ ] Status validation working?
- [ ] Edit button hidden?

---

## 📊 Expected API Response Format

### Success Response
```json
{
  "success": true,
  "message": "Operation completed successfully",
  "data": {
    // Response data here
  }
}
```

### Error Response
```json
{
  "success": false,
  "message": "Error message here",
  "errorCode": "BadRequestException",
  "timestamp": "2025-01-01T00:00:00.000Z",
  "path": "/api/endpoint"
}
```

### Paginated Response
```json
{
  "success": true,
  "message": "Operation completed successfully",
  "data": [...],
  "meta": {
    "total": 100,
    "page": 1,
    "limit": 10,
    "totalPages": 10
  }
}
```

---

## ✅ Test Completion Checklist

### Purchases Module
- [ ] Create purchase order
- [ ] Receive purchase (full)
- [ ] Receive purchase (partial)
- [ ] Create purchase return
- [ ] Verify stock updates
- [ ] Verify financial events
- [ ] Test error scenarios

### Sales Module
- [ ] Create cash sale
- [ ] Create credit sale
- [ ] Add payment to credit sale
- [ ] Create sale return
- [ ] Process sale return
- [ ] Cancel sale
- [ ] Verify stock updates
- [ ] Verify financial events

### Production Module
- [ ] Create production order
- [ ] Start production
- [ ] Complete production
- [ ] Verify raw materials decreased
- [ ] Verify finished goods increased
- [ ] Verify financial events

### Expenses Module
- [ ] Create expense
- [ ] Approve expense
- [ ] Mark expense as paid
- [ ] Verify financial events

### Cash in Hand
- [ ] Open cash register
- [ ] View balance
- [ ] Count cash
- [ ] Verify transactions

### Receipts
- [ ] Generate PDF receipt
- [ ] Download receipt
- [ ] Verify receipt data

### Invoice Settings
- [ ] View settings
- [ ] Update settings
- [ ] Verify changes applied

---

## 🎯 Success Indicators

Phase 3 testing is **SUCCESSFUL** if:

1. ✅ All stock movements are accurate
2. ✅ All financial events are recorded
3. ✅ No data inconsistencies
4. ✅ All validations work
5. ✅ Error messages are clear
6. ✅ API responses are consistent
7. ✅ No console errors
8. ✅ Transactions are atomic
9. ✅ Business rules enforced
10. ✅ UI is responsive and user-friendly

---

## 📞 Support

If you encounter issues:
1. Check browser console for errors
2. Check Network tab for API responses
3. Verify backend logs
4. Check database directly (if needed)
5. Report with test case number and steps

---

**Good luck with testing! 🚀**

