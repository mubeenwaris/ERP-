 Sales return implementation plan

### Current system analysis

**Existing components:**
1. Sales system: `Sale` and `SaleItem` models with full sale tracking
2. Refund system: `SaleRefund` model that only handles money (FULL/PARTIAL refund amounts)
3. Stock management: Stock transactions created on sale (ISSUE type), `reverseStockTransactions()` reverses all items
4. Frontend: Refund modal in sales history that only accepts refund amount

**Gaps:**
- No item-level return tracking (can't return 6 out of 10 products)
- No separate return entity (returns are mixed with refunds)
- Stock restoration is all-or-nothing (can't restore partial quantities)
- No dedicated return pages (create/list)
- No return-specific permissions

---

### Implementation plan

#### Phase 1: Database schema

**1.1 New models**

```prisma
model SaleReturn {
  id              String          @id @default(uuid())
  returnNumber    String          @unique @map("return_number")
  originalSaleId String          @map("original_sale_id")
  locationId      String          @map("location_id")
  returnDate      DateTime        @default(now()) @map("return_date")
  
  // Financial calculations
  subtotal        Decimal         @db.Decimal(10, 2)  // Sum of returned items
  taxAmount       Decimal         @map("tax_amount") @db.Decimal(10, 2)
  discountAmount  Decimal         @default(0) @map("discount_amount") @db.Decimal(10, 2)
  totalAmount     Decimal         @map("total_amount") @db.Decimal(10, 2)  // Refund amount
  
  // Refund details
  refundMethod    PaymentMethod   @map("refund_method")
  refundStatus    RefundStatus    @default(PENDING) @map("refund_status")
  refundedAt      DateTime?       @map("refunded_at")
  
  // Metadata
  reason          String
  notes           String?
  processedBy     String          @map("processed_by")
  approvedBy      String?         @map("approved_by")
  status          ReturnStatus     @default(PENDING)
  createdAt       DateTime        @default(now()) @map("created_at")
  updatedAt       DateTime        @updatedAt @map("updated_at")
  
  // Relations
  originalSale    Sale            @relation("SaleReturns", fields: [originalSaleId], references: [id])
  location        Location        @relation(fields: [locationId], references: [id])
  processor       User            @relation("ReturnProcessor", fields: [processedBy], references: [id])
  approver        User?           @relation("ReturnApprover", fields: [approvedBy], references: [id])
  returnItems     SaleReturnItem[]
  stockTransactions StockTransaction[]
  
  @@map("sale_returns")
}

model SaleReturnItem {
  id              String        @id @default(uuid())
  returnId        String        @map("return_id")
  originalSaleItemId String      @map("original_sale_item_id")
  productId       String?       @map("product_id")
  itemType        ItemType      @map("item_type")
  itemName        String        @map("item_name")
  sku             String?
  
  // Return quantities
  quantityReturned Decimal      @map("quantity_returned") @db.Decimal(10, 3)
  originalQuantity Decimal      @map("original_quantity") @db.Decimal(10, 3)
  
  // Pricing (from original sale)
  unitPrice       Decimal       @map("unit_price") @db.Decimal(10, 2)
  lineSubtotal    Decimal       @map("line_subtotal") @db.Decimal(10, 2)
  itemTaxAmount   Decimal       @map("item_tax_amount") @db.Decimal(10, 2)
  itemDiscountAmount Decimal    @default(0) @map("item_discount_amount") @db.Decimal(10, 2)
  lineTotal       Decimal       @map("line_total") @db.Decimal(10, 2)
  
  notes           String?
  createdAt       DateTime      @default(now()) @map("created_at")
  
  // Relations
  saleReturn      SaleReturn    @relation(fields: [returnId], references: [id], onDelete: Cascade)
  originalSaleItem SaleItem     @relation(fields: [originalSaleItemId], references: [id])
  product         Product?      @relation(fields: [productId], references: [id])
  
  @@map("sale_return_items")
}
```

**1.2 New enums**

```prisma
enum ReturnStatus {
  PENDING      // Return created, awaiting approval
  APPROVED     // Approved, ready to process
  PROCESSED    // Stock restored, refund processed
  REJECTED     // Return rejected
  CANCELLED    // Return cancelled
}

enum RefundStatus {
  PENDING      // Refund not yet processed
  PROCESSED    // Refund completed
  FAILED       // Refund failed
}
```

**1.3 Schema updates**

- Add `returns` relation to `Sale` model
- Add `returnItems` relation to `SaleItem` model (to track what's been returned)
- Add `saleReturnId` to `StockTransaction` (optional, for return stock restoration)

---

#### Phase 2: Backend implementation

**2.1 DTOs**

```typescript
// create-sale-return.dto.ts
export class CreateSaleReturnDto {
  originalSaleId: string;
  locationId: string;
  items: ReturnItemDto[];  // Array of items to return with quantities
  reason: string;
  notes?: string;
  refundMethod: PaymentMethod;
}

export class ReturnItemDto {
  originalSaleItemId: string;
  quantityReturned: number;  // How many to return (must be <= original quantity)
}
```

**2.2 Service methods** (`pos.service.ts`)

```typescript
// Main return creation method
async createSaleReturn(
  tenantClient: PrismaClient,
  createReturnDto: CreateSaleReturnDto,
  userId: string
): Promise<SaleReturn>

// Helper methods:
- validateReturnItems() // Check quantities don't exceed original
- calculateReturnTotals() // Calculate refund amount from returned items
- restoreStockForReturn() // Create RECEIPT stock transactions for returned items only
- processReturnRefund() // Handle money refund
- generateReturnNumber() // Generate unique return number
```

**2.3 Controller endpoints** (`pos.controller.ts`)

```typescript
POST   /pos/sales/:saleId/returns          // Create new return
GET    /pos/returns                       // List all returns (with filters)
GET    /pos/returns/:id                   // Get return details
PUT    /pos/returns/:id/approve          // Approve return (if approval needed)
PUT    /pos/returns/:id/process           // Process return (restore stock + refund)
DELETE /pos/returns/:id                  // Cancel/delete pending return
GET    /pos/sales/:saleId/returnable-items // Get items that can still be returned
```

**2.4 Business logic**

1. Validation:
   - Original sale must be COMPLETED
   - Return quantities ≤ original quantities
   - Check for existing returns on same sale items
   - Validate location has stock capacity

2. Stock restoration:
   - Only restore stock for returned items
   - Use RECEIPT transaction type
   - Link to `saleReturnId` in StockTransaction

3. Financial calculation:
   - Calculate refund = sum of (returned item line totals)
   - Apply proportional tax/discount if needed
   - Update customer balance if applicable

4. Return tracking:
   - Track returned quantities per `SaleItem`
   - Prevent returning more than original quantity
   - Support multiple returns on same sale

**2.5 Permissions** (`permission.definitions.ts`)

```typescript
'pos.create_return': {
  module: 'pos',
  action: 'create_return',
  description: 'Create sale returns',
},
'pos.view_returns': {
  module: 'pos',
  action: 'view_returns',
  description: 'View sale returns',
},
'pos.process_return': {
  module: 'pos',
  action: 'process_return',
  description: 'Process and approve returns',
},
```

---

#### Phase 3: Frontend implementation

**3.1 Create return page** (`frontend/app/dashboard/pos/returns/create/page.tsx`)

Features:
- Search/select original sale
- Display sale details and items
- Select items to return with quantity pickers
- Show returnable quantities (original - already returned)
- Calculate refund amount in real-time
- Select refund method
- Enter reason and notes
- Submit return

**3.2 Returns list page** (`frontend/app/dashboard/pos/returns/page.tsx`)

Features:
- Table of all returns with filters:
  - Date range
  - Status (PENDING, APPROVED, PROCESSED, etc.)
  - Original sale number
  - Return number
  - Location
  - Processor
- Summary stats (total returns, total refunded, pending returns)
- Actions:
  - View details
  - Approve (if pending)
  - Process (if approved)
  - Cancel (if pending)
  - Print return receipt

**3.3 Return details modal/page**

Features:
- Full return information
- Original sale details
- Returned items list
- Stock restoration status
- Refund processing status
- Audit trail

**3.4 Integration with sales history**

- Add "Create Return" button in sale details
- Show return status on sale items
- Link to return records from sale

**3.5 Hooks** (`frontend/hooks/pos/useReturns.ts`)

```typescript
- useCreateSaleReturn()
- useSaleReturns()
- useSaleReturn()
- useApproveReturn()
- useProcessReturn()
- useCancelReturn()
- useReturnableItems(saleId)
```

**3.6 Components**

- `ReturnItemSelector.tsx` - Item selection with quantity picker
- `ReturnSummary.tsx` - Shows calculated refund amount
- `ReturnStatusBadge.tsx` - Status display
- `ReturnDetailsDialog.tsx` - Full return details modal

---

#### Phase 4: Stock management integration

**4.1 Stock restoration logic**

- When return is processed, create `StockTransaction` with:
  - Type: `RECEIPT`
  - Product: returned item's product
  - Quantity: returned quantity
  - ToLocation: return location
  - Reference: return number
  - SaleReturnId: link to return

**4.2 Stock balance updates**

- Automatically update `StockBalance` when return is processed
- Ensure stock can't exceed max stock (if configured)

---

#### Phase 5: Financial management

**5.1 Refund processing**

- Calculate refund amount from returned items
- Create payment record (negative amount) linked to original sale
- Update customer balance if sale had customer
- Handle cash refunds (update cash in hand)
- Support multiple refund methods

**5.2 Return tracking on sale**

- Track total returned amount on original sale
- Update sale status if fully returned
- Prevent over-returning

---

#### Phase 6: UI/UX enhancements

**6.1 Return creation flow**

1. User selects sale from history or search
2. System loads sale items with returnable quantities
3. User selects items and quantities
4. System calculates refund in real-time
5. User enters reason and refund method
6. Submit → creates return (PENDING status)
7. Approve → changes to APPROVED
8. Process → restores stock + processes refund

**6.2 Visual indicators**

- Show returnable quantity badges on sale items
- Color-code return status
- Show refund amount prominently
- Display stock restoration confirmation

---

#### Phase 7: Testing and validation

**7.1 Test scenarios**

1. Return partial quantities (6 of 10 items)
2. Multiple returns on same sale
3. Return all items (full return)
4. Return with different refund methods
5. Stock restoration verification
6. Customer balance updates
7. Permission checks
8. Edge cases (already returned items, cancelled sales, etc.)

**7.2 Validation rules**

- Can't return more than original quantity
- Can't return from cancelled/draft sales
- Can't return items already fully returned
- Must have valid location
- Must have permission

---

### Implementation order

1. Database schema (migrations)
2. Backend DTOs and service methods
3. Backend controller endpoints
4. Frontend hooks
5. Create return page
6. Returns list page
7. Integration with sales history
8. Testing and refinement

---

### Files to create/modify

**Backend:**
- `backend/prisma/schema.prisma` - Add models and enums
- `backend/src/pos/dto/create-sale-return.dto.ts` - New DTO
- `backend/src/pos/pos.service.ts` - Add return methods
- `backend/src/pos/pos.controller.ts` - Add return endpoints
- `backend/src/users/permissions/permission.definitions.ts` - Add permissions

**Frontend:**
- `frontend/app/dashboard/pos/returns/page.tsx` - Returns list
- `frontend/app/dashboard/pos/returns/create/page.tsx` - Create return
- `frontend/hooks/pos/useReturns.ts` - Return hooks
- `frontend/components/pos/ReturnItemSelector.tsx` - Item selector
- `frontend/components/pos/ReturnDetailsDialog.tsx` - Details modal
- `frontend/app/dashboard/pos/history/page.tsx` - Add return button

---

### Notes

1. Separation: Returns are separate from refunds; refunds handle money, returns handle items + money
2. Flexibility: Support multiple returns on the same sale
3. Accuracy: Track returned quantities per item
4. Audit: Full audit trail for returns
5. Permissions: Role-based access control
6. Stock: Only restore stock for returned items

Should I start implementing this plan? I can begin with the database schema and work through each phase.