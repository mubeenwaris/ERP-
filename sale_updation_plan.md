Implementation plan: Edit and cancel sale

## Overview

This plan covers:
1. Edit sale — reverse original impacts, apply new values, maintain integrity
2. Cancel sale — complete rollback of all impacts
3. Safety checks — validations, restrictions, error handling
4. Integrations — stock, customer balance, cash, payments, audit logs

---

## Phase 1: Backend — Core infrastructure

### Step 1.1: Create DTOs

#### 1.1.1: `UpdateSaleDto` (`backend/src/pos/dto/update-sale.dto.ts`)
```typescript
- All fields from CreateSaleDto but optional
- Add: changeReason?: string (for audit trail)
- Add: skipStockValidation?: boolean (for edge cases)
```

#### 1.1.2: `CancelSaleDto` (`backend/src/pos/dto/cancel-sale.dto.ts`)
```typescript
- reason: string (required)
- reverseStock?: boolean (default: true)
- reverseCustomerBalance?: boolean (default: true)
- reverseCashTransaction?: boolean (default: true)
```

### Step 1.2: Create helper methods in `PosService`

#### 1.2.1: `reverseSaleImpacts()` — complete rollback
```typescript
Purpose: Reverse ALL impacts of a sale
Parameters: (sale, userId, tx)
Actions:
  1. Reverse stock transactions (if sale has product items)
  2. Reverse customer balance (if customer exists)
     - balance -= (totalAmount - amountPaid)
     - totalPurchases -= totalAmount
  3. Reverse/delete cash transactions (if cash payment existed)
  4. Delete CustomerPayment records (if exists)
  5. Delete Payment records
  6. Mark stock transactions as reversed (or delete)
Returns: void
```

#### 1.2.2: `validateSaleCanBeEdited()` — editability check
```typescript
Purpose: Check if sale can be edited
Validations:
  - Sale exists
  - Status is NOT REFUNDED
  - Status is NOT CANCELLED
  - No active returns (check SaleReturn status)
  - No processed refunds
Returns: void (throws BadRequestException if invalid)
```

#### 1.2.3: `validateSaleCanBeCancelled()` — cancellation check
```typescript
Purpose: Check if sale can be cancelled
Validations:
  - Sale exists
  - Status is NOT already CANCELLED
  - Status is NOT REFUNDED
  - No processed returns
Returns: void (throws BadRequestException if invalid)
```

#### 1.2.4: `calculateStockDifference()` — stock diff
```typescript
Purpose: Calculate stock changes needed
Parameters: (oldItems, newItems, locationId)
Returns: {
  itemsToRestore: [{productId, quantity}],
  itemsToDeduct: [{productId, quantity}],
  itemsUnchanged: [{productId, quantity}]
}
```

#### 1.2.5: `validateStockAvailability()` — stock check
```typescript
Purpose: Validate sufficient stock before applying changes
Parameters: (itemsToDeduct, locationId)
Validations:
  - Products exist and are active
  - Sufficient stock available
  - Location exists
Returns: void (throws BadRequestException if insufficient stock)
```

#### 1.2.6: `calculateCustomerBalanceChange()` — balance diff
```typescript
Purpose: Calculate customer balance difference
Parameters: (oldSale, newSale)
Returns: {
  balanceChange: number,  // Positive = increase, Negative = decrease
  totalPurchasesChange: number
}
```

#### 1.2.7: `handleCashTransactionUpdate()` — cash handling
```typescript
Purpose: Handle cash transaction changes
Parameters: (oldSale, newSale, locationId, userId)
Logic:
  - If old had cash but new doesn't → reverse cash transaction
  - If old didn't have cash but new does → create cash transaction
  - If both have cash but amounts differ → update cash transaction
  - If both have cash and same amount → no change
Returns: void
```

### Step 1.3: Implement `updateSale()` method

```typescript
async updateSale(tenantClient, saleId, updateDto, userId):
  
  // STEP 1: VALIDATION PHASE
  1.1. Fetch existing sale with all relations
  1.2. Validate sale can be edited (validateSaleCanBeEdited)
  1.3. Validate new data:
      - Location exists (if changed)
      - Customer exists (if changed)
      - Items are valid
  1.4. Calculate stock differences
  1.5. Validate stock availability (for increased quantities)
  
  // STEP 2: STORE OLD VALUES (for rollback and audit)
  2.1. Store old sale data (JSON snapshot)
  2.2. Store old items
  2.3. Store old payments
  2.4. Store old customer balance
  2.5. Store old cash transaction info
  
  // STEP 3: START TRANSACTION
  3.1. Begin database transaction
  
  // STEP 4: REVERSE OLD IMPACTS
  4.1. Reverse stock transactions (for old items)
  4.2. Reverse customer balance:
      - balance -= (oldTotalAmount - oldAmountPaid)
      - totalPurchases -= oldTotalAmount
  4.3. Delete old CustomerPayment records
  4.4. Reverse/delete old cash transactions
  4.5. Delete old Payment records
  4.6. Delete old SaleItem records
  
  // STEP 5: APPLY NEW VALUES
  5.1. Recalculate totals (subtotal, tax, discount, total)
  5.2. Update sale record:
      - Update all fields from updateDto
      - Update calculated totals
      - Recalculate paymentStatus and status
  5.3. Create new sale items
  5.4. Create new stock transactions (for new items)
  5.5. Create new payment records
  5.6. Update customer balance:
      - balance += (newTotalAmount - newAmountPaid)
      - totalPurchases += newTotalAmount
  5.7. Create new CustomerPayment records (if customer exists)
  5.8. Create/update cash transactions (if cash payment)
  
  // STEP 6: FINALIZE
  6.1. Update sale status based on new payment status
  6.2. Log audit trail (before/after snapshot)
  6.3. Commit transaction
  
  // STEP 7: ERROR HANDLING
  7.1. If any step fails → rollback transaction
  7.2. Log error details
  7.3. Throw descriptive error
  
  Returns: Updated sale with all relations
```

### Step 1.4: Enhance `cancelSale()` method

```typescript
async cancelSale(tenantClient, saleId, cancelDto, userId):
  
  // STEP 1: VALIDATION
  1.1. Fetch existing sale with all relations
  1.2. Validate sale can be cancelled (validateSaleCanBeCancelled)
  1.3. Check if sale has returns/refunds
  
  // STEP 2: START TRANSACTION
  2.1. Begin database transaction
  
  // STEP 3: COMPLETE ROLLBACK
  3.1. Call reverseSaleImpacts() to reverse everything:
      - Reverse stock transactions
      - Reverse customer balance
      - Reverse cash transactions
      - Delete CustomerPayment records
      - Delete Payment records
  
  // STEP 4: UPDATE SALE STATUS
  4.1. Update sale:
      - status = CANCELLED
      - cancelledAt = now()
      - cancelledBy = userId
      - cancellationReason = cancelDto.reason
      - paymentStatus = CANCELLED
      - completedAt = null
  
  // STEP 5: AUDIT & COMMIT
  5.1. Log audit trail (cancellation with reason)
  5.2. Commit transaction
  
  Returns: Cancelled sale
```

### Step 1.5: Create controller endpoints

#### 1.5.1: `PATCH /pos/sales/:id` — Edit sale
```typescript
- @RequirePermission('pos.update_sale')
- Validates UpdateSaleDto
- Calls updateSale()
- Returns updated sale
```

#### 1.5.2: `POST /pos/sales/:id/cancel` — Cancel sale
```typescript
- @RequirePermission('pos.cancel_sale')
- Validates CancelSaleDto
- Calls cancelSale()
- Returns cancelled sale
```

### Step 1.6: Add permissions

Add to `permission.definitions.ts`:
```typescript
'pos.update_sale': {
  module: 'pos',
  action: 'update_sale',
  description: 'Edit existing sales'
},
'pos.cancel_sale': {
  module: 'pos',
  action: 'cancel_sale',
  description: 'Cancel sales'
}
```

---

## Phase 2: Database — Sale history tracking (optional)

### Step 2.1: Create `SaleHistory` model (optional)

```prisma
model SaleHistory {
  id            String   @id @default(uuid())
  saleId        String
  version       Int      // Incremental version number
  action        String   // 'EDIT', 'CANCEL', 'STATUS_CHANGE'
  oldData       Json     // Snapshot of old sale data
  newData       Json     // Snapshot of new sale data
  changedBy     String
  changedAt     DateTime @default(now())
  changeReason  String?
  sale          Sale     @relation(fields: [saleId], references: [id])
  
  @@index([saleId])
  @@index([changedAt])
  @@map("sale_history")
}
```

### Step 2.2: Update `Sale` model

```prisma
model Sale {
  // ... existing fields ...
  history       SaleHistory[]  // Add relation
}
```

### Step 2.3: Migration

```bash
npx prisma migrate dev --name add_sale_history
```

---

## Phase 3: Frontend — Edit sale interface

### Step 3.1: Create edit sale hook

#### 3.1.1: `useUpdateSale()` (`frontend/hooks/pos/useSales.ts`)
```typescript
- Mutation hook for updating sale
- Handles success/error toasts
- Invalidates queries after update
```

#### 3.1.2: `useCancelSale()` (`frontend/hooks/pos/useSales.ts`)
```typescript
- Mutation hook for cancelling sale
- Confirmation dialog before cancel
- Handles success/error toasts
```

### Step 3.2: Create edit sale page

#### 3.2.1: `/dashboard/pos/sales/[id]/edit/page.tsx`
```typescript
Features:
  - Fetch existing sale data
  - Pre-fill form with sale details
  - Allow editing:
    * Items (add/remove/modify)
    * Customer
    * Location
    * Payment method/amount
    * Tax rate
    * Discounts
    * Notes
  - Show calculated totals
  - Confirmation dialog before save
  - Show change summary
  - After save: redirect to sale details
```

### Step 3.3: Add edit buttons

#### 3.3.1: Sale history page (`/dashboard/pos/history/page.tsx`)
```typescript
- Add "Edit" button in actions column
- Show only for editable sales (not REFUNDED/CANCELLED)
- Disable if sale has returns
```

#### 3.3.2: Sale details modal
```typescript
- Add "Edit Sale" button
- Add "Cancel Sale" button
- Show based on sale status
```

#### 3.3.3: Credit sales page
```typescript
- Add "Edit" button
- Add "Cancel" button
```

### Step 3.4: Create confirmation dialogs

#### 3.4.1: Edit sale confirmation
```typescript
- Show summary of changes
- List impacts:
  * Stock changes
  * Customer balance changes
  * Cash transaction changes
- Warn about data modifications
- Require confirmation
```

#### 3.4.2: Cancel sale confirmation
```typescript
- Show sale details
- Warn about complete rollback
- Show what will be reversed:
  * Stock will be restored
  * Customer balance will be adjusted
  * Cash transactions will be reversed
- Require reason input
- Require confirmation
```

---

## Phase 4: Safety and validation

### Step 4.1: Edit restrictions

```typescript
Can Edit:
  ✅ DRAFT sales
  ✅ COMPLETED sales (with validation)
  ✅ PARTIAL sales
  ✅ CREDIT sales

Cannot Edit:
  ❌ REFUNDED sales
  ❌ CANCELLED sales
  ❌ Sales with processed returns
  ❌ Sales with processed refunds
```

### Step 4.2: Cancel restrictions

```typescript
Can Cancel:
  ✅ DRAFT sales
  ✅ COMPLETED sales
  ✅ PARTIAL sales
  ✅ CREDIT sales

Cannot Cancel:
  ❌ Already CANCELLED
  ❌ Already REFUNDED
  ❌ Sales with processed returns (handle separately)
```

### Step 4.3: Stock validation

```typescript
Before Edit:
  1. Check products exist and are active
  2. Calculate stock difference
  3. For increased quantities:
     - Check sufficient stock available
     - Throw error if insufficient
  4. For new products:
     - Validate product exists
     - Check stock availability
```

### Step 4.4: Customer balance accuracy

```typescript
Calculations:
  - Old impact: (oldTotalAmount - oldAmountPaid)
  - New impact: (newTotalAmount - newAmountPaid)
  - Difference: newImpact - oldImpact
  - Apply: balance += difference
  
Edge Cases:
  - Handle negative balances (overpayment)
  - Handle customer removal (reverse all)
  - Handle customer addition (apply all)
  - Update totalPurchases correctly
```

### Step 4.5: Cash transaction handling

```typescript
Scenarios:
  1. Old: CASH, New: CASH (same amount) → No change
  2. Old: CASH, New: CASH (different amount) → Update transaction
  3. Old: CASH, New: NOT CASH → Reverse transaction
  4. Old: NOT CASH, New: CASH → Create transaction
  5. Old: NOT CASH, New: NOT CASH → No change
  
Implementation:
  - Find existing cash transaction by reference
  - Reverse if needed
  - Create new if needed
  - Update cash-in-hand balance
```

### Step 4.6: Payment recalculation

```typescript
After Edit:
  1. Recalculate amountPaid (sum of all payments)
  2. Cap amountPaid at totalAmount (change doesn't count)
  3. Calculate changeGiven = max(0, amountPaid - totalAmount)
  4. Determine paymentStatus:
     - PAID if amountPaid >= totalAmount
     - PARTIAL if 0 < amountPaid < totalAmount
     - PENDING if amountPaid = 0
  5. Determine sale status:
     - COMPLETED if fully paid and not credit
     - PARTIAL if partially paid
     - CREDIT if credit sale
     - DRAFT if no payment
```

---

## Phase 5: Transaction safety

### Step 5.1: Database transaction wrapper

```typescript
All operations in single transaction:
  - Begin transaction
  - Execute all steps
  - If any step fails → rollback
  - Commit only if all succeed
  
Transaction timeout: 60 seconds (for complex edits)
```

### Step 5.2: Error handling

```typescript
Error Types:
  1. Validation errors → BadRequestException
  2. Stock unavailable → BadRequestException with details
  3. Customer not found → NotFoundException
  4. Database errors → InternalServerError
  5. Transaction timeout → RequestTimeoutException

Error Messages:
  - User-friendly messages
  - Specific details (which product, how much stock needed)
  - Actionable guidance
```

### Step 5.3: Rollback mechanism

```typescript
If edit fails mid-way:
  1. Transaction automatically rolls back
  2. All changes reverted
  3. Log error with context
  4. Return error to user
  5. System remains in consistent state
```

---

## Phase 6: Audit and history

### Step 6.1: Audit logging

```typescript
For Edit:
  - Action: 'UPDATE_SALE'
  - Old data: Complete sale snapshot
  - New data: Complete sale snapshot
  - Changed fields: List of modified fields
  - Change reason: User-provided reason

For Cancel:
  - Action: 'CANCEL_SALE'
  - Old data: Complete sale snapshot
  - New data: Cancelled sale snapshot
  - Cancellation reason: Required
```

### Step 6.2: Sale history (if implemented)

```typescript
For each edit:
  - Create SaleHistory record
  - Increment version number
  - Store before/after snapshots
  - Link to user who made change
```

---

## Phase 7: Testing checklist

### Step 7.1: Edit sale tests

```typescript
Test Cases:
  1. Edit DRAFT sale → Success
  2. Edit COMPLETED sale → Success
  3. Edit sale with customer → Customer balance updated
  4. Edit sale without customer → No customer impact
  5. Change items → Stock updated correctly
  6. Change quantities → Stock difference handled
  7. Change payment method → Cash transaction updated
  8. Change customer → Old customer reversed, new applied
  9. Edit REFUNDED sale → Error (cannot edit)
  10. Edit CANCELLED sale → Error (cannot edit)
  11. Edit sale with returns → Error (cannot edit)
  12. Insufficient stock → Error with details
  13. Invalid customer → Error
  14. Invalid location → Error
```

### Step 7.2: Cancel sale tests

```typescript
Test Cases:
  1. Cancel DRAFT sale → Success, all reversed
  2. Cancel COMPLETED sale → Success, all reversed
  3. Cancel sale with customer → Customer balance reversed
  4. Cancel sale with cash payment → Cash transaction reversed
  5. Cancel sale with stock → Stock restored
  6. Cancel already CANCELLED → Error
  7. Cancel REFUNDED sale → Error
  8. Cancel sale with returns → Handle appropriately
```

---

## Implementation order

### Phase 1: Backend core (Week 1)
1. Create DTOs
2. Create helper methods
3. Implement `updateSale()`
4. Enhance `cancelSale()`
5. Create controller endpoints
6. Add permissions
7. Unit tests

### Phase 2: Frontend core (Week 2)
1. Create hooks
2. Create edit page
3. Add edit buttons
4. Create confirmation dialogs
5. Integration tests

### Phase 3: Safety and validation (Week 3)
1. Implement all validations
2. Add error handling
3. Test edge cases
4. Performance optimization

### Phase 4: History and audit (Week 4)
1. Implement SaleHistory (optional)
2. Enhanced audit logging
3. History view UI
4. Final testing

---

## Summary

This plan covers:
- Edit sale with complete rollback and reapply
- Cancel sale with complete rollback
- All validations and restrictions
- Stock, customer, cash, and payment handling
- Transaction safety and error handling
- Audit logging and history tracking
- User-friendly UI with confirmations

Each phase builds on the previous one, with testing at each stage to ensure reliability.
