# Phase 3 - Testing Checklist (Printable)

Print this checklist and check off items as you test.

---

## 📦 PURCHASES MODULE

### Basic Operations
- [ ] **TC 1.1** Create Purchase Order
- [ ] **TC 1.2** Receive Purchase Order (Full)
- [ ] **TC 1.3** Receive Purchase Order (Partial)
- [ ] **TC 1.4** Receive Purchase Order (With Rejections)
- [ ] **TC 1.5** Prevent Double Receive ❌
- [ ] **TC 1.6** Create Purchase Return
- [ ] **TC 1.7** Edit Purchase (Before Receive)
- [ ] **TC 1.8** Prevent Edit (After Receive) ❌
- [ ] **TC 1.9** Delete Purchase (Before Receive)
- [ ] **TC 1.10** Prevent Delete (After Receive) ❌

### Verification
- [ ] Stock increases on receive
- [ ] Financial event (COST_PURCHASE) recorded
- [ ] Stock decreases on return
- [ ] Financial event (COST_ADJUSTMENT) recorded

---

## 🛒 SALES/POS MODULE

### Basic Operations
- [ ] **TC 2.1** Create POS Sale (Cash)
- [ ] **TC 2.2** Create POS Sale (Credit)
- [ ] **TC 2.3** Create POS Sale (Partial Payment)
- [ ] **TC 2.4** Prevent Negative Stock Sale ❌
- [ ] **TC 2.5** Edit Sale (Draft Status)
- [ ] **TC 2.6** Prevent Edit (Completed Sale) ❌
- [ ] **TC 2.7** Add Payment to Credit Sale
- [ ] **TC 2.8** Create Sale Return
- [ ] **TC 2.9** Process Sale Return
- [ ] **TC 2.10** Cancel Sale

### Verification
- [ ] Stock decreases on sale
- [ ] Financial event (REVENUE) recorded
- [ ] Stock increases on return
- [ ] Financial event (COST_ADJUSTMENT) recorded
- [ ] Customer balance updated (credit sales)

---

## 🏭 PRODUCTION MODULE

### Basic Operations
- [ ] **TC 3.1** Create Production Order
- [ ] **TC 3.2** Start Production
- [ ] **TC 3.3** Complete Production
- [ ] **TC 3.4** Prevent Insufficient Materials ❌

### Verification
- [ ] Raw materials stock decreased
- [ ] Finished goods stock increased
- [ ] Financial event (COST_PRODUCTION) recorded

---

## 💰 EXPENSES MODULE

### Basic Operations
- [ ] **TC 4.1** Create Expense
- [ ] **TC 4.2** Approve Expense
- [ ] **TC 4.3** Mark Expense as Paid

### Verification
- [ ] Financial event (COST_ADJUSTMENT) recorded on payment
- [ ] Expense status updated correctly

---

## 💵 CASH IN HAND MODULE

### Basic Operations
- [ ] **TC 5.1** Open Cash Register
- [ ] **TC 5.2** View Cash Balance
- [ ] **TC 5.3** Count Cash

### Verification
- [ ] Opening balance recorded
- [ ] Transactions calculated correctly
- [ ] Balance matches expected

---

## 📄 RECEIPTS & INVOICES

### Basic Operations
- [ ] **TC 6.1** Generate Receipt (PDF)
- [ ] **TC 6.2** View Invoice Settings
- [ ] **TC 6.3** Update Invoice Settings

### Verification
- [ ] PDF generated correctly
- [ ] Settings saved and applied

---

## 📊 REPORTS & DASHBOARDS

### Basic Operations
- [ ] **TC 7.1** Purchase Dashboard
- [ ] **TC 7.2** Sales Reports
- [ ] **TC 7.3** Daily Sales Summary

### Verification
- [ ] Data displayed correctly
- [ ] Filters work
- [ ] Calculations accurate

---

## 🔗 INTEGRATION TESTS

### End-to-End Flows
- [ ] **TC 8.1** Purchase → Sale Flow
- [ ] **TC 8.2** Stock Consistency Check
- [ ] **TC 8.3** Financial Event Consistency

### Verification
- [ ] All operations work together
- [ ] No data inconsistencies
- [ ] Stock always accurate
- [ ] Financial events always recorded

---

## ⚠️ ERROR SCENARIOS

### Validation Errors
- [ ] Invalid data rejected
- [ ] Missing fields show errors
- [ ] Negative quantities rejected
- [ ] Invalid dates rejected

### Business Rule Errors
- [ ] Double receive prevented
- [ ] Edit completed sale prevented
- [ ] Delete received purchase prevented
- [ ] Insufficient stock sale prevented

---

## ✅ FINAL VERIFICATION

### Stock Accuracy
- [ ] All stock movements logged
- [ ] Stock balance = sum of transactions
- [ ] No negative stock (except adjustments)
- [ ] Stock updates are atomic

### Financial Accuracy
- [ ] All financial events recorded
- [ ] Event types correct
- [ ] Amounts correct
- [ ] References linked correctly
- [ ] Profit calculation accurate

### Data Integrity
- [ ] All transactions atomic
- [ ] No partial updates
- [ ] Related records updated together
- [ ] Audit logs created

### API Consistency
- [ ] All responses follow format
- [ ] Success responses: `{success: true, message, data}`
- [ ] Error responses: `{success: false, message, errorCode}`
- [ ] Pagination works correctly

---

## 📝 NOTES SECTION

**Date:** _______________
**Tester:** _______________
**Environment:** _______________

**Issues Found:**
1. _______________________________________
2. _______________________________________
3. _______________________________________

**Overall Status:** [ ] PASS [ ] FAIL [ ] PARTIAL

**Sign-off:** _______________

---

## 🎯 Quick Reference

**Key APIs:**
- Purchases: `/api/purchases`
- Sales: `/api/pos/sales`
- Production: `/api/production-orders`
- Expenses: `/api/expenses`
- Cash: `/api/cash-in-hand`

**Key Validations:**
- Stock cannot go negative (except ADJUSTMENT)
- Cannot receive purchase twice
- Cannot edit completed sale
- All operations in transactions

**Success Indicators:**
- Stock movements accurate
- Financial events recorded
- No data inconsistencies
- All validations work

---

**Total Test Cases: 40+**
**Estimated Time: 4-6 hours (comprehensive)**
**Quick Test: 30 minutes (core flow only)**

---

**Happy Testing! 🚀**

