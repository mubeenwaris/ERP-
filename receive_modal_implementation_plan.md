### Goal
Design a “Receive Order” modal and backend flow that cleanly handles:
- Case 1: Actual delivery date differs from expected date.
- Case 2: Partial receipt (under‑delivery) and over‑receipt (more than ordered).
- Case 3: Items rejected on receipt (wrong/defective), without inflating stock.

Below is a complete implementation plan aligned with your current codebase and patterns.

### Current state (what we’ll extend)
- Endpoint: `POST /purchases/:id/receive` → `purchase.service.ts → markAsReceived(...)`
- Behavior: always marks the PO as `RECEIVED`, creates stock transactions for each item (full qty if not provided), uses default WAREHOUSE location, no receipt date, no partial/over/defect handling
- UI: one‑click “Mark as received” on `frontend/app/dashboard/purchases/page.tsx`

---

## Backend plan

### 1) DTOs
Replace the current minimal receive DTO with a richer one.

```ts
// backend/src/purchases/dto/mark-received.dto.ts
export class ReceivedItemDto {
  itemId: string;                       // purchaseItem.id
  acceptedQuantity: number;             // goes to stock
  rejectedQuantity?: number;            // stays out of stock
  reason?: 'DAMAGED' | 'WRONG_ITEM' | 'EXCESS' | 'SHORT' | 'OTHER';
  remarks?: string;
}

export class MarkReceivedDto {
  receivedDate?: string;                // ISO date; Case 1
  nextExpectedDate?: string;            // when PARTIAL; Case 2
  allowOverReceive?: boolean;           // default false; Case 2 overage
  receivedItems?: ReceivedItemDto[];    // per-item breakdown; Cases 2 & 3
  remarks?: string;                     // receipt-level remarks
}
```

Validation rules:
- `acceptedQuantity >= 0`, `rejectedQuantity >= 0`
- Unless `allowOverReceive === true`, `acceptedQuantity <= remainingQuantity`
- If `remainingQuantity > 0` after receipt, `nextExpectedDate` required
- If `rejectedQuantity > 0` and `reason` undefined → validation error

### 2) Status engine and stock writes
Update `purchase.service.ts → markAsReceived(...)`:

- Load PO with items and their already-received totals (see “Optional receipt tables” below).
- For each submitted item:
  - Compute `ordered`, `receivedSoFar`, `remaining = ordered - receivedSoFar`.
  - Validate quantities per rules above.
  - Only `acceptedQuantity` creates a stock transaction via `stockTransactionsService.create(...)`, using the same default WAREHOUSE target as today.
- Determine PO status:
  - If cumulative accepted for all items ≥ ordered → `status = 'RECEIVED'` and set `receivedAt = receivedDate || now`.
  - Else → `status = 'PARTIAL'`; if provided, update `expectedDate = nextExpectedDate`.
- Record rejections:
  - Persist per-item `rejectedQuantity` and `reason` (see persistence options below).
  - Do NOT create stock transactions for rejected quantities.
  - Optionally, auto-create a draft Purchase Return containing those rejected lines (see “Optional integration”).
- Audit:
  - Log before/after, including `receivedDate`, per-item accepted/rejected, reasons, and final status.

No change to payment flows. Payment remains independent via `PATCH /purchases/:id/payment`.

### 3) Persistence options (choose one now, the other can be added later)

- Minimal/no-migration path (fastest):
  - Track cumulative received qty per item by summing past “receipt” events from a new `purchase_receipts` table, or (without DB changes) by inferring from stock transactions made for this PO. The latter is possible but couples “what we ordered” to “what reached stock”, making rejections invisible. Recommended to add receipts tables.

- Recommended receipts tables (clean and auditable):
  - `PurchaseReceipt`:
    - `id`, `purchaseOrderId`, `receiptDate`, `remarks`, `createdBy`, `createdAt`
  - `PurchaseReceiptItem`:
    - `id`, `receiptId`, `purchaseItemId`, `acceptedQuantity`, `rejectedQuantity`, `reason`, `remarks`
  - Advantages:
    - Persist “what arrived” separate from stock and from original order
    - Support multiple receipts (partial shipments)
    - Provide accurate supplier performance metrics (fill rate, OTD)
  - Status computation uses: sum(acceptedQuantity) per `purchaseItemId` across receipts

- Optional field additions:
  - `PurchaseOrder.receivedAt: DateTime?` (set when fully received)

### 4) Over‑receipt policy
- Default: block over‑receipt unless `allowOverReceive = true`.
- If allowed:
  - Accept and create stock for the full `acceptedQuantity`
  - Label `reason: 'EXCESS'` on receipt item
  - Keep PO financial `totalAmount` unchanged (simplest). If you later want to reconcile payments exceeding PO, handle in the payment workflow with a warning.

### 5) Defect / wrong items (Case 3)
- Rejected qty is recorded in `PurchaseReceiptItem.rejectedQuantity` with `reason`.
- No stock transaction is created for rejected quantity.
- Optional: auto-create a draft Purchase Return:
  - Endpoint: POST `/purchases/returns` using the rejected lines
  - Status: `PENDING` or `DRAFT`
  - Link back to the PO and Receipt in notes
  - Show a toast with a link to that draft after successful receipt

---

## Frontend plan

### 1) Replace one‑click with a “Receive Order” modal
- Add an action `Receive Order` beside `Edit`, `Update Payment`, `Print` for `status !== 'RECEIVED'`.
- Modal fields:
  - “Delivered on” date (defaults to today) → `receivedDate`
  - Items table (one row per purchase item):
    - Ordered qty
    - Previously received qty (sum of `acceptedQuantity` across prior receipts)
    - Remaining qty
    - Accepted qty (number input; default to remaining)
    - Rejected qty (number input; default 0)
    - Reason (select visible only if rejected > 0: DAMAGED, WRONG_ITEM, EXCESS, SHORT, OTHER)
    - Remarks (optional)
  - “Allow over‑receive” checkbox (with tooltip warning and visual)
  - If any remaining after accepted → “Next expected date” (required)
  - Receipt notes (textarea)
  - Summary: totals accepted/rejected; computed new PO status (PARTIAL/RECEIVED)

Validation:
- Numeric, non-negative
- Prevent over‑receive unless checkbox selected
- Require reason if `rejected > 0`
- Require `nextExpectedDate` if remaining > 0

### 2) Submit
- `POST /purchases/:id/receive` with `MarkReceivedDto`
- On success:
  - Invalidate `['purchases']` and any details queries
  - Toast success
  - If rejections exist and auto-return created, show CTA “Open Draft Return”

### 3) UI consistency
- Hide “Receive Order” for `status === 'RECEIVED'`.
- In Purchase Orders list and detail modals, display:
  - Received progress per item (accepted/ordered)
  - Last receipt date
  - Outstanding items with `nextExpectedDate` if partial
  - Rejected lines badge with quick link to the related return (if created)

---

## Stock, cash, and reporting

- Stock:
  - Only `acceptedQuantity` generates a `RECEIPT` stock transaction to WAREHOUSE (same as current).
  - Transaction timestamp remains “now” (matching current service). The “Delivered on” date is stored on the receipt for reporting/analytics.
  - If you later want back-dated stock transactions, extend `stock_transactions` to accept `transactionDate`.

- Cash:
  - No change. Receiving does not affect cash. Payments remain via the existing payment flow.

- Reporting:
  - Net received (accepted), rejected (with reasons), and fill rate can be reported from `PurchaseReceipt` tables.
  - Supplier OTD: compare `receivedDate` with `expectedDate`.
  - Status `PARTIAL` vs `RECEIVED` drives dashboards naturally.

---

## Minimal file touch list

Backend
- `backend/src/purchases/dto/mark-received.dto.ts`: replace/extend DTOs
- `backend/src/purchases/purchase.service.ts`: rework `markAsReceived(...)` logic
- Prisma (recommended):
  - Add `PurchaseReceipt`, `PurchaseReceiptItem` models
  - Optional: add `receivedAt` to `PurchaseOrder`
- `backend/src/purchases/purchase.controller.ts`: no route change; new DTO

Frontend
- `frontend/app/dashboard/purchases/page.tsx`:
  - Add “Receive Order” action
  - Create a `ReceiveOrderModal` component (co-located in `components/` directory)
  - Wire form validation and submission
  - Refresh list after success

---

## Acceptance criteria (what to test)

1) Case 1 (date variance):
- Receive with “Delivered on” set to a past or future date
- Stock increases; receipt record shows chosen date; reports use receipt date

2) Case 2 (partial/over):
- Partial: Accept portion only → status becomes `PARTIAL`, `expectedDate` updated
- Over: Block unless “Allow over‑receive” is ticked; if allowed → stock includes overage and receipt marks `EXCESS`

3) Case 3 (defect/wrong):
- Rejected qty with `reason` does not increase stock
- Rejected lines visible in PO history
- If enabled, a draft Purchase Return is created automatically and linked

4) Idempotence/safety:
- Double submission guarded in UI and backend (transactional)
- Validation messages surfaced toasts nicely

5) No regressions:
- Edit PO still blocked when `status === 'RECEIVED'`
- Payments unaffected
- Printing and history pages remain OK

---

If you’re ready, I can start with:
- Phase 1: Backend DTO + service update (no DB changes, compute “previously received” from stock for now)
- Phase 2: Frontend modal with all validations and submission flow
- Phase 3 (recommended): Add receipts tables for complete auditability and future reporting