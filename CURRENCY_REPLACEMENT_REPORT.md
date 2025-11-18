# Currency Replacement Report: $ to Rs.

## Executive Summary
This report identifies all locations in the system where dollar signs ($) are used for currency display and need to be replaced with Pakistani Rupees (Rs.).

**Total Files to Update:** 45+ files
**Categories:** Frontend Pages, Frontend Components, Frontend Utils, Backend Services, Backend Templates, Database Schemas

---

## 1. FRONTEND - PAGES (Dashboard & POS)

### 1.1 POS Related Pages
| File Path | Lines | Changes Required |
|-----------|-------|------------------|
| `frontend/app/dashboard/pos/history/page.tsx` | 541-546, 659, 662, 676, 711, 727 | Replace `Intl.NumberFormat` with currency: 'USD' → Custom formatter using "Rs." |
| `frontend/app/dashboard/pos/reports/page.tsx` | 458-461, 659, 662, 676, 711, 727, 804, 807, 835, 844, 875, 922, 924, 971, 973, 1018, 1023, 1070, 1072 | Replace `formatCurrency` function and all `'$0.00'` fallbacks |
| `frontend/app/dashboard/pos/daily-reports/page.tsx` | 275, 278, 289, 304, 318, 332, 352, 361, 383, 392, 398, 401, 436, 439, 472, 475, 517, 521 | Replace all `${amount.toFixed(2)}` with currency formatter |
| `frontend/app/dashboard/pos/credit-sales/page.tsx` | 278-281, 333, 345, 357, 498, 503, 506, 509, 577, 581, 586, 631, 833, 849, 855, 861, 890 | Replace `formatCurrency` function |
| `frontend/app/dashboard/pos/returns/page.tsx` | 66 | Replace `currency: 'USD'` |
| `frontend/app/dashboard/pos/returns/create/page.tsx` | 58 | Replace `currency: 'USD'` |
| `frontend/app/dashboard/pos/returns/components/return-details-dialog.tsx` | 21 | Replace `currency: 'USD'` |

### 1.2 Customer Related Pages
| File Path | Lines | Changes Required |
|-----------|-------|------------------|
| `frontend/app/dashboard/customers/page.tsx` | 240-244, 483, 740, 776, 800 | Replace `formatCurrency` function |
| `frontend/app/dashboard/customers/ledger/page.tsx` | 247, 261, 275, 444, 456, 468, 542, 546 | Replace all `${amount.toFixed(2)}` with currency formatter |
| `frontend/app/dashboard/customers/deleted/page.tsx` | 108-109, 193, 195 | Replace `formatCurrency` function |

### 1.3 Product Related Pages
| File Path | Lines | Changes Required |
|-----------|-------|------------------|
| `frontend/app/dashboard/products/page.tsx` | 130, 233 | Replace `` `$${product.costPrice}` `` → `` `Rs. ${product.costPrice}` `` |
| `frontend/app/dashboard/products/bulk-import/page.tsx` | 573 | Replace `` `$${product.costPrice.toFixed(2)}` `` |

### 1.4 Purchase Related Pages
| File Path | Lines | Changes Required |
|-----------|-------|------------------|
| `frontend/app/dashboard/purchases/page.tsx` | 288, 395, 559, 560, 572, 577 | Replace all `${amount.toFixed(2)}` with currency formatter |
| `frontend/app/dashboard/purchases/[id]/edit/page.tsx` | 525, 608, 654 | Replace all `${amount.toFixed(2)}` with currency formatter |
| `frontend/app/dashboard/purchases/returns/page.tsx` | 315, 316, 391, 401 | Replace all `${amount.toFixed(2)}` with currency formatter |
| `frontend/app/dashboard/purchases/returns/list/page.tsx` | 375, 511, 665, 667 | Replace all `${amount.toFixed(2)}` with currency formatter |
| `frontend/app/dashboard/purchases/reports/page.tsx` | 102 | Replace `'$0.00'` fallback |
| `frontend/app/dashboard/purchases/components/payment-modal.tsx` | 171 | Replace `DollarSign` icon (optional - visual only) |

### 1.5 Dashboard & Other Pages
| File Path | Lines | Changes Required |
|-----------|-------|------------------|
| `frontend/app/dashboard/page.tsx` | 113 | Replace `` `$${totalPurchaseValue.toFixed(2)}` `` |
| `frontend/app/dashboard/cash-in-hand/page.tsx` | 353, 724 | Replace `${amount.toFixed(2)}` and `'$0.00'` |
| `frontend/app/super-admin/dashboard/page.tsx` | 193, 437 | Replace `` `$${amount}` `` |
| `frontend/app/super-admin/tenants/page.tsx` | 1225 | Replace `` `$${amount.toFixed(2)}` `` |
| `frontend/app/super-admin/payments/page.tsx` | 106, 211 | Replace `${amount.toFixed(2)}` |
| `frontend/app/super-admin/subscriptions/page.tsx` | 171 | Replace `${amount.toFixed(2)}` |
| `frontend/app/super-admin/analytics/page.tsx` | 174, 203 | Replace `${amount.toFixed(2)}` |

---

## 2. FRONTEND - COMPONENTS

### 2.1 POS Components
| File Path | Lines | Changes Required |
|-----------|-------|------------------|
| `frontend/components/pos/OrderSummary.tsx` | 54, 92, 111, 173, 180 | Replace all `` `$${amount.toFixed(2)}` `` and `'$0.00'` |
| `frontend/components/pos/CartItems.tsx` | 210 | Replace `` `$${amount.toFixed(2)}` `` |
| `frontend/components/pos/PaymentModal.tsx` | 98, 188 | Replace `` `$${amount.toFixed(2)}` `` |
| `frontend/components/pos/RefundModal.tsx` | 73-77, 108 | Replace `formatCurrency` function |
| `frontend/components/pos/ReceiptPreviewModal.tsx` | 54-71, 197, 202, 211, 215 | Replace `formatCurrency` function and all `` `$${amount}` `` |
| `frontend/components/pos/InvoicePreviewModal.tsx` | 32-46, 190, 194, 198, 220, 226, 240, 248, 256, 263, 268 | Replace `formatCurrency` function |
| `frontend/components/pos/CustomerSearch.tsx` | 34, 37, 40, 42 | Replace all `` `$${amount}` `` and `'$0.00'` |
| `frontend/components/pos/CustomerForm.tsx` | 163, 164, 165, 166 | Replace all `` `$${amount}` `` and `'$0.00'` |
| `frontend/components/pos/HeldInvoicesListModal.tsx` | 122, 247, 265 | Replace all `` `$${amount.toFixed(2)}` `` |

---

## 3. FRONTEND - UTILITIES

| File Path | Lines | Changes Required |
|-----------|-------|------------------|
| `frontend/utils/print/printInvoice.ts` | 11-12, 17, 20, 23, 25, 49, 50, 51, 59, 64, 70, 76, 82, 88, 93 | Replace `formatCurrency` function (returns `` `$${amount}` ``) → `` `Rs. ${amount}` `` |
| `frontend/utils/pdf/generateInvoicePDF.ts` | 49-50, 66, 69, 71, 235, 240, 247, 267, 273, 283, 290, 296, 303, 312 | Replace `formatCurrency` function |

---

## 4. BACKEND - RECEIPT TEMPLATES

| File Path | Lines | Changes Required |
|-----------|-------|------------------|
| `backend/src/receipts/receipt-templates/thermal-template.ts` | 74, 84, 92, 98, 131-132 | Replace `formatCurrency` method: `` `$${amount.toFixed(2)}` `` → `` `Rs. ${amount.toFixed(2)}` `` |
| `backend/src/receipts/receipt-templates/pdf-template.ts` | 395, 400, 406, 426, 435, 440, 495 | Replace all `` `$${amount.toFixed(2)}` `` → `` `Rs. ${amount.toFixed(2)}` `` |

---

## 5. BACKEND - SERVICES

| File Path | Lines | Changes Required |
|-----------|-------|------------------|
| `backend/src/pos/pos.service.ts` | 2764, 2771, 2870, 2872, 2988, 3041 | Replace all `` `$${amount.toFixed(2)}` `` in PDF generation |
| `backend/src/purchases/reports.service.ts` | 241 | Replace `` `$${amount.toFixed(2)}` `` in text report |
| `backend/src/customers/ledger.service.ts` | 212, 260, 261, 262 | Replace all `` `$${amount.toFixed(2)}` `` in email/text reports |
| `backend/src/suppliers/ledger.service.ts` | 238 | Replace `` `$${amount.toFixed(2)}` `` in text report |
| `backend/src/receipts/receipts.service.ts` | 212 | Replace `` `$${amount.toFixed(2)}` `` in email template |

---

## 6. BACKEND - SUPER ADMIN SERVICES

| File Path | Lines | Changes Required |
|-----------|-------|------------------|
| `backend/src/super-admin/analytics/analytics.service.ts` | 90, 147 | Replace `currency: 'USD'` → `currency: 'PKR'` (if needed) |
| `backend/src/super-admin/payments/payments.service.ts` | 48 | Replace `currency: 'USD'` → `currency: 'PKR'` (if needed) |
| `backend/src/super-admin/subscriptions/subscriptions.service.ts` | 31 | Replace `currency: 'USD'` → `currency: 'PKR'` (if needed) |

---

## 7. DATABASE SCHEMAS (Optional - May Not Need Changes)

| File Path | Lines | Notes |
|-----------|-------|-------|
| `backend/prisma/master/schema.prisma` | 72, 92 | Default currency field - may need migration if changing default |
| `backend/prisma/generated/master-client/schema.prisma` | 72, 92 | Generated file - will update automatically |
| `backend/prisma/master/migrations/20251106054225_init_master_database/migration.sql` | 47, 61 | Historical migration - no changes needed |

---

## IMPLEMENTATION STRATEGY

### Phase 1: Create Centralized Currency Utility
1. Create `frontend/lib/currency.ts` with reusable `formatCurrency()` function
2. Function should return: `Rs. ${amount.toFixed(2)}`
3. Handle edge cases (null, undefined, NaN)

### Phase 2: Frontend Updates
1. Replace all `Intl.NumberFormat` with `currency: 'USD'` → use new utility
2. Replace all direct `` `$${amount}` `` template strings → use utility
3. Replace all `'$0.00'` hardcoded strings → `'Rs. 0.00'`
4. Update all component files systematically

### Phase 3: Backend Updates
1. Update receipt templates (thermal & PDF)
2. Update service files that generate reports/emails
3. Update super-admin services if currency code needs changing

### Phase 4: Testing
1. Test all POS flows (sales, refunds, receipts)
2. Test all reports (daily, sales, purchases)
3. Test customer ledger
4. Test purchase orders
5. Test receipt generation (PDF & thermal)
6. Test invoice printing

---

## SUMMARY STATISTICS

- **Total Frontend Files:** 35+
- **Total Backend Files:** 10+
- **Total Lines to Change:** 200+
- **Main Pattern:** `$` → `Rs. `
- **Format:** `$100.00` → `Rs. 100.00`

---

## NOTES

1. **Intl.NumberFormat**: Currently uses `currency: 'USD'` which automatically formats as "$100.00". We'll replace this with a custom formatter.

2. **Template Strings**: Many places use `` `$${amount.toFixed(2)}` `` which needs to become `` `Rs. ${amount.toFixed(2)}` ``

3. **Hardcoded Fallbacks**: Many places have `'$0.00'` as fallback values that need to become `'Rs. 0.00'`

4. **Backend Receipts**: Critical for printed receipts - must be updated for consistency

5. **Database**: Currency field defaults may need updating, but existing data should remain unchanged

---

**Report Generated:** $(date)
**Status:** Ready for Implementation

