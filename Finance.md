# 📘 ERP Financial Module Integration Plan

## 1. Overview

### Purpose of Financial Module
The Financial Module will transform the existing factory distribution ERP system into a complete accounting solution by implementing double-entry bookkeeping, automated journal entries, and comprehensive financial reporting. This module will ensure all business transactions (sales, purchases, inventory movements, production costs) are properly recorded in the General Ledger, maintaining financial integrity and compliance with accounting standards.

### Key Design Principles
- **Double-Entry Accounting**: Every transaction debits one account and credits another equally
- **Automated Posting**: All operational modules (AR, AP, Inventory) automatically post to GL
- **Multi-Dimensional COA**: Segmented chart of accounts supporting complex organizational structures
- **Audit Trail**: Complete transaction history with immutable journal entries
- **Real-Time Financials**: Live financial position updates as transactions occur
- **Multi-Company Support**: Separate financials per company/tenant

## 2. Architecture Design

### High-Level System Architecture
```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Sales Module  │───▶│   AR Module     │───▶│   GL Module     │
│                 │    │                 │    │                 │
│ - Sale Orders   │    │ - Invoices       │    │ - Journal Entry │
│ - Shipments     │    │ - Payments       │    │ - Account Bal.  │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│ Purchase Module │───▶│   AP Module     │───▶│   GL Module     │
│                 │    │                 │    │                 │
│ - PO Creation   │    │ - Bills          │    │ - Journal Entry │
│ - Receiving     │    │ - Payments       │    │ - Account Bal.  │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│Inventory Module │───▶│ Cost Accounting │───▶│   GL Module     │
│                 │    │                 │    │                 │
│ - Stock Moves   │    │ - COGS           │    │ - Journal Entry │
│ - Adjustments   │    │ - Inventory Val. │    │ - Account Bal.  │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

### Module Interaction Diagram
```
Frontend (Next.js)
    │
    ▼
API Gateway (NestJS)
    │
    ├─► Financial Dashboard
    │
    ├─► Chart of Accounts Management
    │
    ├─► AR Submodule ◄─── Sale Invoices
    │     │
    │     ├─► Customer Invoices
    │     ├─► Payment Receipts
    │     └─► Credit Memos
    │
    ├─► AP Submodule ◄─── Purchase Orders
    │     │
    │     ├─► Vendor Bills
    │     ├─► Payment Processing
    │     └─► Debit Memos
    │
    ├─► GL Submodule
    │     │
    │     ├─► Journal Entries
    │     ├─► Account Balances
    │     └─► Financial Reports
    │
    ├─► Cash Management ◄─── Bank Transactions
    │
    └─► Fixed Assets ◄─── Depreciation
```

### Event/Data Flow
1. **Sales Transaction Flow**:
   - Sale created → Invoice generated → AR posts to GL (Debit AR, Credit Revenue)
   - Payment received → Cash/Bank debited, AR credited

2. **Purchase Transaction Flow**:
   - PO created → Goods received → AP posts to GL (Debit Expense/Inventory, Credit AP)
   - Payment made → AP debited, Cash/Bank credited

3. **Inventory Cost Flow**:
   - Production completed → COGS calculated → GL posts (Debit COGS, Credit Inventory)

## 3. Database Design (Prisma + PostgreSQL)

### Core Models

#### ChartOfAccounts
```prisma
model ChartOfAccounts {
  id                String              @id @default(uuid())
  accountCode       String              @unique
  accountName       String
  accountType       AccountType         // ASSET, LIABILITY, EQUITY, REVENUE, EXPENSE
  normalBalance     NormalBalance       // DEBIT, CREDIT
  isActive          Boolean             @default(true)
  parentId          String?
  level             Int                 @default(1)
  
  // Segmented Structure
  companySegment    String?
  departmentSegment String?
  accountSegment    String
  businessUnitSegment String?
  projectSegment    String?
  locationSegment   String?
  intercompanySegment String?
  futureSegment     String?
  
  // Financial Attributes
  allowManualEntry  Boolean             @default(true)
  allowPosting      Boolean             @default(true)
  currencyCode      String              @default("USD")
  
  // Audit
  createdAt         DateTime            @default(now())
  updatedAt         DateTime            @updatedAt
  createdBy         String
  updatedBy         String?
  
  // Relations
  parent            ChartOfAccounts?    @relation("AccountHierarchy", fields: [parentId], references: [id])
  children          ChartOfAccounts[]   @relation("AccountHierarchy")
  journalLines      JournalLine[]
  
  @@index([accountCode])
  @@index([accountType])
  @@index([companySegment])
  @@map("chart_of_accounts")
}
```

#### JournalEntry & JournalLine
```prisma
model JournalEntry {
  id            String        @id @default(uuid())
  entryNumber   String        @unique
  entryDate     DateTime
  postingDate   DateTime
  description   String
  sourceModule  String        // AR, AP, GL, CASH, ASSET, etc.
  sourceId      String        // Reference to originating transaction
  status        EntryStatus   @default(DRAFT) // DRAFT, POSTED, REVERSED
  totalDebit    Decimal       @default(0)
  totalCredit   Decimal       @default(0)
  
  // Audit
  createdAt     DateTime      @default(now())
  createdBy     String
  postedAt      DateTime?
  postedBy      String?
  
  // Relations
  lines         JournalLine[]
  reversals     JournalEntry[] @relation("JournalReversal")
  reversedBy    JournalEntry?  @relation("JournalReversal", fields: [reversedEntryId], references: [id])
  reversedEntryId String?
  
  @@index([entryDate])
  @@index([postingDate])
  @@index([sourceModule])
  @@map("journal_entries")
}

model JournalLine {
  id            String        @id @default(uuid())
  journalEntryId String
  accountId     String
  description   String?
  debit         Decimal       @default(0)
  credit        Decimal       @default(0)
  lineNumber    Int
  
  // Dimensions (for reporting)
  companyId     String?
  departmentId  String?
  projectId     String?
  
  // Relations
  journalEntry  JournalEntry  @relation(fields: [journalEntryId], references: [id], onDelete: Cascade)
  account       ChartOfAccounts @relation(fields: [accountId], references: [id])
  
  @@index([journalEntryId])
  @@index([accountId])
  @@map("journal_lines")
}
```

#### AR Models (Extending Existing)
```prisma
model CustomerInvoice {
  id            String        @id @default(uuid())
  invoiceNumber String        @unique
  customerId    String
  invoiceDate   DateTime
  dueDate       DateTime
  totalAmount   Decimal
  paidAmount    Decimal       @default(0)
  balance       Decimal
  status        InvoiceStatus @default(OPEN)
  
  // Relations
  customer      Customer      @relation(fields: [customerId], references: [id])
  items         CustomerInvoiceItem[]
  payments      CustomerPayment[]
  journalEntry  JournalEntry? // Link to GL posting
  
  @@index([customerId])
  @@index([invoiceDate])
  @@map("customer_invoices")
}

model CustomerPayment {
  id            String        @id @default(uuid())
  paymentNumber String        @unique
  customerId    String
  paymentDate   DateTime
  amount        Decimal
  paymentMethod PaymentMethod
  reference     String?
  
  // Relations
  customer      Customer      @relation(fields: [customerId], references: [id])
  invoiceAllocations CustomerPaymentAllocation[]
  journalEntry  JournalEntry? // Link to GL posting
  
  @@map("customer_payments")
}
```

#### AP Models (Extending Existing)
```prisma
model VendorBill {
  id            String        @id @default(uuid())
  billNumber    String        @unique
  vendorId      String
  billDate      DateTime
  dueDate       DateTime
  totalAmount   Decimal
  paidAmount    Decimal       @default(0)
  balance       Decimal
  status        BillStatus    @default(OPEN)
  
  // Relations
  vendor        Supplier      @relation(fields: [vendorId], references: [id])
  items         VendorBillItem[]
  payments      VendorPayment[]
  journalEntry  JournalEntry? // Link to GL posting
  
  @@map("vendor_bills")
}

model VendorPayment {
  id            String        @id @default(uuid())
  paymentNumber String        @unique
  vendorId      String
  paymentDate   DateTime
  amount        Decimal
  paymentMethod PaymentMethod
  reference     String?
  
  // Relations
  vendor        Supplier      @relation(fields: [vendorId], references: [id])
  billAllocations VendorPaymentAllocation[]
  journalEntry  JournalEntry? // Link to GL posting
  
  @@map("vendor_payments")
}
```

#### Cash Management Models
```prisma
model BankAccount {
  id            String        @id @default(uuid())
  accountNumber String        @unique
  accountName   String
  bankName      String
  accountType   BankAccountType // CHECKING, SAVINGS
  currencyCode  String        @default("USD")
  openingBalance Decimal      @default(0)
  currentBalance Decimal      @default(0)
  isActive      Boolean       @default(true)
  
  // Relations
  transactions  BankTransaction[]
  
  @@map("bank_accounts")
}

model BankTransaction {
  id            String        @id @default(uuid())
  bankAccountId String
  transactionDate DateTime
  amount        Decimal
  transactionType TransactionType // DEPOSIT, WITHDRAWAL, TRANSFER
  description   String
  reference     String?
  
  // Relations
  bankAccount   BankAccount   @relation(fields: [bankAccountId], references: [id])
  journalEntry  JournalEntry? // Link to GL posting
  
  @@map("bank_transactions")
}
```

#### Fixed Assets Models
```prisma
model FixedAsset {
  id            String        @id @default(uuid())
  assetCode     String        @unique
  assetName     String
  description   String?
  acquisitionDate DateTime
  acquisitionCost Decimal
  accumulatedDepreciation Decimal @default(0)
  bookValue     Decimal
  depreciationMethod DepreciationMethod // STRAIGHT_LINE, DECLINING_BALANCE
  usefulLife    Int           // in months
  salvageValue  Decimal       @default(0)
  status        AssetStatus   @default(ACTIVE)
  
  // Relations
  depreciationEntries DepreciationEntry[]
  disposal       AssetDisposal?
  
  @@map("fixed_assets")
}

model DepreciationEntry {
  id            String        @id @default(uuid())
  assetId       String
  period        DateTime      // depreciation period
  amount        Decimal
  accumulatedAmount Decimal
  
  // Relations
  asset         FixedAsset    @relation(fields: [assetId], references: [id])
  journalEntry  JournalEntry? // Link to GL posting
  
  @@map("depreciation_entries")
}
```

#### Budgeting Models
```prisma
model Budget {
  id            String        @id @default(uuid())
  budgetCode    String        @unique
  name          String
  fiscalYear    Int
  totalBudget   Decimal
  status        BudgetStatus  @default(DRAFT)
  
  // Relations
  lines         BudgetLine[]
  
  @@map("budgets")
}

model BudgetLine {
  id            String        @id @default(uuid())
  budgetId      String
  accountId     String
  period        DateTime      // monthly/quarterly
  budgetedAmount Decimal
  actualAmount  Decimal       @default(0)
  variance      Decimal       @default(0)
  
  // Relations
  budget        Budget        @relation(fields: [budgetId], references: [id])
  account       ChartOfAccounts @relation(fields: [accountId], references: [id])
  
  @@map("budget_lines")
}
```

### Relationships Between Models
- ChartOfAccounts → JournalLine (1:many)
- JournalEntry → JournalLine (1:many)
- CustomerInvoice → JournalEntry (1:1)
- VendorBill → JournalEntry (1:1)
- BankTransaction → JournalEntry (1:1)
- DepreciationEntry → JournalEntry (1:1)

## 4. Backend Design (NestJS)

### Module Breakdown

#### GL Module
**Responsibilities:**
- Chart of Accounts management
- Journal entry creation and posting
- Account balance calculations
- Financial reporting data aggregation

**Key Services:**
- ChartOfAccountsService: CRUD operations, hierarchy management
- JournalEntryService: Entry creation, validation, posting
- AccountBalanceService: Balance calculations, trial balance
- FinancialReportService: P&L, Balance Sheet, Cash Flow generation

**Example API Routes:**
```
POST   /api/financial/chart-of-accounts
GET    /api/financial/chart-of-accounts/:id
PUT    /api/financial/chart-of-accounts/:id
DELETE /api/financial/chart-of-accounts/:id

POST   /api/financial/journal-entries
GET    /api/financial/journal-entries
GET    /api/financial/journal-entries/:id
POST   /api/financial/journal-entries/:id/post

GET    /api/financial/trial-balance
GET    /api/financial/balance-sheet
GET    /api/financial/profit-loss
```

#### COA Module
**Responsibilities:**
- Account hierarchy management
- Segment validation
- Account code generation

#### AR Module
**Responsibilities:**
- Customer invoice management
- Payment application
- Aging reports
- Automatic GL posting for AR transactions

**Key Services:**
- CustomerInvoiceService: Invoice CRUD, PDF generation
- CustomerPaymentService: Payment processing, allocation
- ARAgingService: Aging report generation

**Example API Routes:**
```
POST   /api/financial/ar/invoices
GET    /api/financial/ar/invoices
GET    /api/financial/ar/invoices/:id
POST   /api/financial/ar/payments
GET    /api/financial/ar/aging-report
```

#### AP Module
**Responsibilities:**
- Vendor bill management
- Payment processing
- Three-way matching (PO → Receipt → Invoice)
- Automatic GL posting for AP transactions

**Key Services:**
- VendorBillService: Bill CRUD, approval workflow
- VendorPaymentService: Payment processing
- ThreeWayMatchService: PO-Receipt-Invoice matching

#### Cash Module
**Responsibilities:**
- Bank account management
- Bank reconciliation
- Cash flow forecasting

#### Asset Module
**Responsibilities:**
- Asset acquisition and disposal
- Depreciation calculation and posting
- Asset register maintenance

#### Budget Module
**Responsibilities:**
- Budget creation and approval
- Budget vs actual analysis
- Variance reporting

### Business Logic Examples

#### GL Posting for Sales Invoice
```typescript
async postSaleToGL(saleId: string, userId: string) {
  const sale = await this.saleRepository.findOne({ where: { id: saleId } });
  
  const journalEntry = await this.journalEntryService.create({
    description: `Sale Invoice ${sale.invoiceNumber}`,
    sourceModule: 'AR',
    sourceId: saleId,
    lines: [
      {
        accountId: this.getRevenueAccount(sale.productCategory),
        debit: 0,
        credit: sale.totalAmount,
        description: 'Revenue'
      },
      {
        accountId: this.getARAccount(),
        debit: sale.totalAmount,
        credit: 0,
        description: 'Accounts Receivable'
      }
    ]
  });
  
  await this.journalEntryService.post(journalEntry.id, userId);
}
```

## 5. Frontend Design (Next.js)

### Pages and Components Structure
```
app/
├── financial/
│   ├── chart-of-accounts/
│   │   ├── page.tsx                    // COA list
│   │   ├── [id]/
│   │   │   └── page.tsx               // COA detail/edit
│   │   └── new/page.tsx               // Create COA
│   ├── general-ledger/
│   │   ├── journal-entries/
│   │   │   ├── page.tsx               // Journal entries list
│   │   │   ├── [id]/page.tsx          // Journal entry detail
│   │   │   └── new/page.tsx           // Manual journal entry
│   │   └── reports/
│   │       ├── trial-balance/page.tsx
│   │       ├── balance-sheet/page.tsx
│   │       └── profit-loss/page.tsx
│   ├── accounts-receivable/
│   │   ├── invoices/
│   │   │   ├── page.tsx               // Invoice list
│   │   │   ├── [id]/page.tsx          // Invoice detail
│   │   │   └── new/page.tsx           // Create invoice
│   │   ├── payments/
│   │   │   ├── page.tsx               // Payment list
│   │   │   └── new/page.tsx           // Record payment
│   │   └── customers/
│   │       └── [id]/statement/page.tsx // Customer statement
│   ├── accounts-payable/
│   │   ├── bills/
│   │   │   ├── page.tsx               // Bill list
│   │   │   ├── [id]/page.tsx          // Bill detail
│   │   │   └── new/page.tsx           // Create bill
│   │   ├── payments/
│   │   │   ├── page.tsx               // Payment list
│   │   │   └── new/page.tsx           // Record payment
│   │   └── vendors/
│   │       └── [id]/statement/page.tsx // Vendor statement
│   ├── cash-management/
│   │   ├── bank-accounts/
│   │   │   ├── page.tsx               // Bank accounts list
│   │   │   └── [id]/page.tsx          // Account detail
│   │   ├── transactions/
│   │   │   ├── page.tsx               // Transactions list
│   │   │   └── new/page.tsx           // Record transaction
│   │   └── reconciliation/
│   │       └── [id]/page.tsx          // Bank reconciliation
│   ├── fixed-assets/
│   │   ├── assets/
│   │   │   ├── page.tsx               // Assets list
│   │   │   ├── [id]/page.tsx          // Asset detail
│   │   │   └── new/page.tsx           // Add asset
│   │   └── depreciation/
│   │       └── run/page.tsx           // Run depreciation
│   └── budgeting/
│       ├── budgets/
│       │   ├── page.tsx               // Budgets list
│       │   ├── [id]/page.tsx          // Budget detail
│       │   └── new/page.tsx           // Create budget
│       └── reports/
│           └── variance/page.tsx      // Budget variance
```

### UI Flows

#### Invoice Creation Flow
1. Select customer → Auto-populate customer details
2. Add line items → Auto-calculate totals
3. Apply taxes/discounts → Update totals
4. Save as draft or post → Automatic GL posting
5. Generate PDF → Email to customer

#### Journal Entry Creation Flow
1. Select entry type (manual/standard)
2. Add debit lines → Auto-balance with credits
3. Validate account compatibility
4. Preview impact on financial statements
5. Post entry → Update account balances

### State Management Suggestions
- Use Zustand for financial state management
- Separate stores for each module (AR, AP, GL, etc.)
- Implement optimistic updates for better UX
- Cache frequently accessed data (COA, customer lists)

## 6. Phase-wise Execution Plan

### Phase 1: Foundation (4 weeks)
**Focus:** Core accounting infrastructure

**Backend Tasks:**
- Create ChartOfAccounts, JournalEntry, JournalLine models
- Implement COA Module with hierarchy support
- Implement GL Module with basic journal entry CRUD
- Add account balance calculation logic
- Create basic financial reports (Trial Balance)

**Database Tasks:**
- Add new financial models to Prisma schema
- Create database migrations
- Seed initial COA structure
- Add indexes for performance

**Frontend Tasks:**
- Create COA management pages
- Implement journal entry forms
- Add basic financial reports dashboard
- Integrate with existing navigation

### Phase 2: Accounts Payable (3 weeks)
**Focus:** Vendor invoice and payment processing

**Backend Tasks:**
- Extend existing PurchaseOrder model with GL posting
- Create VendorBill and VendorPayment models
- Implement AP Module with three-way matching
- Add automatic GL posting for AP transactions
- Create AP aging reports

**Database Tasks:**
- Add AP-specific models
- Update existing purchase models
- Add GL posting triggers

**Frontend Tasks:**
- Create bill management interface
- Implement payment processing forms
- Add AP dashboard with aging reports
- Integrate with existing purchase workflow

### Phase 3: Accounts Receivable (3 weeks)
**Focus:** Customer invoice and payment processing

**Backend Tasks:**
- Extend existing Sale model with GL posting
- Create CustomerInvoice and CustomerPayment models
- Implement AR Module with payment allocation
- Add automatic GL posting for AR transactions
- Create AR aging reports

**Database Tasks:**
- Add AR-specific models
- Update existing sale models
- Add GL posting triggers

**Frontend Tasks:**
- Create invoice management interface
- Implement payment receipt forms
- Add AR dashboard with aging reports
- Integrate with existing sales workflow

### Phase 4: Cash Management (2 weeks)
**Focus:** Bank account and cash flow management

**Backend Tasks:**
- Create BankAccount and BankTransaction models
- Implement Cash Module with reconciliation
- Add bank transaction import functionality
- Create cash flow reports

**Database Tasks:**
- Add cash management models
- Implement bank reconciliation logic

**Frontend Tasks:**
- Create bank account management
- Implement transaction recording
- Add bank reconciliation interface
- Create cash flow dashboard

### Phase 5: Fixed Assets (2 weeks)
**Focus:** Asset tracking and depreciation

**Backend Tasks:**
- Create FixedAsset and DepreciationEntry models
- Implement Asset Module with depreciation calculation
- Add automatic depreciation posting
- Create asset reports

**Database Tasks:**
- Add asset management models
- Implement depreciation schedules

**Frontend Tasks:**
- Create asset register interface
- Implement depreciation run process
- Add asset reports

### Phase 6: Budgeting & Forecasting (3 weeks)
**Focus:** Budget management and variance analysis

**Backend Tasks:**
- Create Budget and BudgetLine models
- Implement Budget Module with approval workflow
- Add budget vs actual analysis
- Create forecasting algorithms

**Database Tasks:**
- Add budgeting models
- Implement variance calculations

**Frontend Tasks:**
- Create budget creation and approval interface
- Implement variance reporting
- Add forecasting dashboard

## 7. Integration with Existing Modules

### HRMS → Payroll → GL
- Payroll calculations post to GL:
  - Debit: Salary Expense
  - Credit: Cash/Bank or AP (if accrued)

### SCM → Procurement → AP → GL
- Purchase Order → Vendor Bill → Payment:
  - PO Approval: No GL impact
  - Goods Receipt: Debit Inventory, Credit AP
  - Invoice Receipt: Update AP amount
  - Payment: Debit AP, Credit Cash/Bank

### Sales → AR → GL
- Sales Order → Invoice → Payment:
  - Sales Order: No GL impact (optional revenue recognition)
  - Invoice: Debit AR, Credit Revenue
  - Payment: Debit Cash/Bank, Credit AR

### Inventory → Cost Accounting → GL
- Stock Movements post COGS:
  - Sales: Debit COGS, Credit Inventory
  - Production: Debit Inventory, Credit WIP/Expense

### Production → Cost Allocation → GL
- Production completion posts costs:
  - Direct materials: Already posted via inventory
  - Labor: Debit WIP, Credit Labor Expense
  - Overhead: Debit WIP, Credit Overhead accounts

## 8. Best Practices

### Audit Logs
- All financial transactions logged with user, timestamp, IP
- Journal entries immutable once posted
- Reversal entries create new entries, don't modify existing

### Validation Rules
- Debit = Credit validation for all journal entries
- Account type validation (assets can't post to revenue accounts)
- Date validation (no future posting dates)
- Balance checks before posting

### Multi-Tenancy / Multi-Company
- Separate COA per company
- Company-specific account segments
- Consolidated reporting across companies
- Intercompany transactions support

### Performance Considerations
- Account balance caching with Redis
- Partitioned journal entries by date
- Asynchronous report generation
- Database indexing on frequently queried fields

## 9. Estimated Timeline

- **Phase 1 (Foundation)**: 1 weeks
- **Phase 2 (AP)**: 4 days  
- **Phase 3 (AR)**: 4 days 
- **Phase 4 (Cash)**: 1 weeks
- **Phase 5 (Assets)**: 1 weeks
- **Phase 6 (Budgeting)**: 1.5 weeks

**Total Timeline**: 7 weeks 

**Team Size Recommendation**: 3-4 developers (1 backend, 1 frontend, 1 full-stack, 1 QA)

## 10. Future Enhancements

### AI Forecasting
- Machine learning models for revenue forecasting
- Automated budget recommendations
- Anomaly detection in financial transactions

### Advanced Analytics
- Real-time financial dashboards
- Predictive cash flow analysis
- Multi-dimensional financial reporting

### Multi-Currency Support
- Currency conversion tables
- Foreign exchange gain/loss tracking
- Multi-currency bank accounts

### Integration APIs
- REST APIs for external accounting software
- Webhook support for real-time data sync
- EDI integration for large vendors/customers

## 11. Finance Module Folder Structure (Implemented)

```text
backend/src/financial/
├── ap/
│   ├── controllers/ (bills, payments, vendors, aging)
│   ├── services/    (bill, payment, vendor, aging)
│   ├── repositories/(bill, payment)
│   └── dto/
├── ar/
│   ├── controllers/ (invoices, payments, aging)
│   ├── services/    (invoice, payment, aging)
│   ├── repositories/(invoice, payment)
│   └── dto/
├── cash/
│   ├── controllers/ (bank-account, bank-transaction)
│   ├── services/    (bank-account, bank-transaction)
│   ├── repositories/(bank-account, bank-transaction)
│   └── dto/
├── assets/
│   ├── controllers/ (fixed-asset)
│   ├── services/    (fixed-asset, depreciation)
│   ├── repositories/(fixed-asset, depreciation)
│   └── dto/
├── budgeting/
│   ├── controllers/ (budget)
│   ├── services/    (budget)
│   ├── repositories/(budget, budget-line)
│   └── dto/
├── reports/
│   ├── reports.controller.ts
│   └── reports.service.ts
├── coa/
├── journal/
└── financial.module.ts
```

## 12. Module-to-Module Operational Flow

- AP flow: `VendorBill -> VendorPayment -> VendorPaymentAllocation -> JournalEntry(posted)`  
  Bill posting creates AP liability; payment posting clears AP and credits cash/bank.
- AR flow: `CustomerInvoice -> CustomerARPayment -> PaymentAllocation -> JournalEntry(posted)`  
  Invoice posting creates AR asset; payment posting debits cash/bank and credits AR.
- Cash flow: `BankAccount -> BankTransaction -> JournalEntry(posted)`  
  Deposits/withdrawals update bank balance and generate matching GL entries.
- Asset flow: `FixedAsset purchase -> JournalEntry(posted) -> monthly DepreciationEntry -> JournalEntry(posted)`  
  Asset value and accumulated depreciation stay synchronized with GL.
- Budget flow: `Budget -> BudgetLine -> variance(actual from JournalEntry lines)`  
  Variance always compares configured budget lines against posted accounting actuals.
- Reports consume posted GL + finance sub-ledgers: Trial Balance, P&L, Balance Sheet, Cash Flow, AP Aging, AR Aging.

## 13. Swagger + CRUD + Programmatic Verification

- Swagger docs route: `/api/docs`
- Programmatic test added: `backend/test/financial-swagger.e2e-spec.ts`
- The test validates:
  - all required finance endpoints are present in OpenAPI
  - CRUD availability for main resources (AP bills/payments, AR invoices/payments, Cash accounts/transactions, Assets, Budgets)
  - reporting endpoints (`profit-loss`, `balance-sheet`, `cash-flow`) and aging/variance endpoints

## 14. Database Migration and Table Presence Check

Run from `backend/`:

```bash
npm run prisma:migrate
```

If advisory lock blocks on local Postgres:

```powershell
$env:PRISMA_SCHEMA_DISABLE_ADVISORY_LOCK='1'
npm run prisma:migrate
```

Then verify generated finance tables:

```sql
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name IN (
    'vendor_bills',
    'vendor_payments',
    'vendor_payment_allocations',
    'customer_invoices',
    'customer_ar_payments',
    'customer_ar_payment_allocations',
    'bank_accounts',
    'bank_transactions',
    'fixed_assets',
    'depreciation_entries',
    'budgets',
    'budget_lines'
  )
ORDER BY table_name;
```

## 15. Phase 2 (Accounts Payable) UI Manual Test - End User Real Flow

This test is written for a real business user (Accounts team) using the UI only.

### Objective
- Verify complete AP workflow in UI: Vendor setup -> Bill entry -> Partial payment -> Final payment -> Aging validation.
- Confirm statuses, balances, and totals update correctly after each user action.

### Preconditions
- User can log in and access Financial Management menus.
- At least one active cash/bank account and required COA accounts already exist.
- Backend and frontend are running.

### UI Menus Used (Phase 2)
- `Financial Management -> Vendors`
- `Financial Management -> AP Bills`
- `Financial Management -> AP Payments`
- `Financial Management -> AP Aging`

### Test Data (Example)
- Vendor Name: `Al-Hafiz Textile Supplier`
- Bill Number: auto-generated by system
- Bill Amount: `10000`
- Due Date: set 7 days ahead
- First Payment: `4000` (partial)
- Second Payment: `6000` (full settlement)

### Scenario A - Create Vendor (Master Data)
1. Open `Financial Management -> Vendors`.
2. Click `Create/New Vendor`.
3. Enter vendor details (name, contact, optional address/email).
4. Save.

Expected Result:
- Vendor is created successfully.
- Vendor appears in vendor list and can be selected in AP Bill form.

### Scenario B - Create AP Bill
1. Open `Financial Management -> AP Bills`.
2. Click `Create Bill`.
3. Select the vendor created in Scenario A.
4. Enter amount `10000`, bill date (today), and due date.
5. Save the bill.

Expected Result:
- New bill appears in AP Bills list.
- Bill status is `OPEN`.
- `Paid Amount = 0`, `Balance = 10000`.

### Scenario C - Record Partial Payment
1. Open `Financial Management -> AP Payments`.
2. Click `Record Payment`.
3. Select same vendor.
4. Enter payment amount `4000`.
5. Add allocation to the bill created above for `4000`.
6. Save payment.

Expected Result:
- Payment is created and visible in AP Payments list.
- Bill updates automatically:
  - Status becomes `PARTIALLY_PAID`
  - `Paid Amount = 4000`
  - `Balance = 6000`

### Scenario D - Record Final Payment
1. In `AP Payments`, click `Record Payment` again.
2. Select same vendor.
3. Enter payment amount `6000`.
4. Allocate full `6000` to same bill.
5. Save.

Expected Result:
- Second payment is saved.
- Bill updates to:
  - Status `PAID`
  - `Paid Amount = 10000`
  - `Balance = 0`

### Scenario E - Validate AP Aging
1. Open `Financial Management -> AP Aging`.
2. Check aging as of today.
3. Locate the test vendor/bill.

Expected Result:
- Fully paid bill should not appear as outstanding (or should show zero outstanding based on UI design).
- Aging totals should reflect only unpaid/partially unpaid bills.

### Negative Test Cases (Important)
- Payment amount greater than bill balance (overpayment) -> must be blocked with validation error.
- Negative or zero payment amount -> must be blocked.
- Allocation total not equal to payment amount -> must be blocked.
- Bill of another vendor allocated to current vendor payment -> must be blocked.

### User Acceptance Checklist (Pass/Fail)
- [ ] Vendor create + list works from UI.
- [ ] Bill create + list works from UI.
- [ ] Payment create + list works from UI.
- [ ] Vendor/Bill/Payment update-delete are available from API/Swagger (UI edit/delete screens can be added next).
- [ ] Partial and full allocation logic works correctly.
- [ ] Bill status transitions are correct (`OPEN -> PARTIALLY_PAID -> PAID`).
- [ ] AP Aging reflects real outstanding values.
- [ ] No runtime errors in browser console/network panel during flow.

## 16. Phase 3 (Accounts Receivable) UI Manual Test - End User Real Flow

This test is for a real Accounts Receivable user using UI pages only.

### Objective
- Verify complete AR workflow in UI: Customer invoice -> partial receipt -> final receipt -> AR aging validation.
- Confirm statuses, balances, and totals update correctly after each action.

### Preconditions
- User can log in and open Financial Management menus.
- Required COA accounts exist (Revenue, AR, Cash/Bank).
- Backend + frontend are running and tenant is selected.

### UI Menus Used (Phase 3)
- `Financial Management -> AR Invoices`
- `Financial Management -> Create Invoice`
- `Financial Management -> AR Payments`
- `Financial Management -> Record Payment`
- `Financial Management -> AR Aging`

### Test Data (Example)
- Customer: select existing customer from dropdown
- Invoice Amount: `12000`
- Invoice Date: today
- Due Date: +10 days
- First Receipt: `5000` (partial)
- Second Receipt: `7000` (full settlement)

### Scenario A - Create AR Invoice
1. Open `Financial Management -> Create Invoice`.
2. Select customer.
3. Enter:
   - invoice date = today
   - due date = +10 days
   - total amount = `12000`
4. Save invoice.

Expected Result:
- Invoice appears in `AR Invoices` list.
- Status is `OPEN`.
- `Paid Amount = 0`, `Balance = 12000`.

### Scenario B - Record Partial Customer Payment
1. Open `Financial Management -> Record Payment`.
2. Select same customer.
3. Enter payment amount `5000`.
4. Allocate `5000` to the invoice from Scenario A.
5. Save payment.

Expected Result:
- Payment appears in `AR Payments` list.
- Invoice updates automatically:
  - Status -> `PARTIALLY_PAID`
  - `Paid Amount = 5000`
  - `Balance = 7000`

### Scenario C - Record Final Payment
1. In `Record Payment`, select same customer again.
2. Enter amount `7000`.
3. Allocate `7000` to same invoice.
4. Save.

Expected Result:
- Second payment saved successfully.
- Invoice updates to:
  - Status `PAID`
  - `Paid Amount = 12000`
  - `Balance = 0`

### Scenario D - Validate AR Aging
1. Open `Financial Management -> AR Aging`.
2. Generate aging for today.
3. Check the customer/invoice from this test.

Expected Result:
- Fully paid invoice should not appear as outstanding (or shows zero outstanding per UI behavior).
- Aging totals should only include unpaid/partially unpaid invoices.

### Scenario E - Date-Based Aging Check
1. In AR Aging, set `asOfDate` before invoice date.
2. Click `Generate`.

Expected Result:
- The invoice should not appear in aging for a date before invoice creation.
- Totals for all buckets should stay zero for this test invoice.

### Negative Test Cases (Important)
- Payment amount > invoice balance -> must be blocked.
- Payment amount <= 0 -> must be blocked.
- Allocation total != payment total -> must be blocked.
- Allocation with invoice belonging to another customer -> must be blocked.
- Invalid/missing customer or invoice -> must return validation error.

### User Acceptance Checklist (Pass/Fail)
- [ ] Invoice create + list works from UI.
- [ ] Payment create + list works from UI.
- [ ] Invoice status transitions are correct (`OPEN -> PARTIALLY_PAID -> PAID`).
- [ ] Partial and full allocation logic works correctly.
- [ ] AR Aging reflects only outstanding receivables.
- [ ] `asOfDate` filter works (no future invoices included for past dates).
- [ ] No runtime errors in browser console/network panel during AR flow.

## 17. Phase 4 (Cash Management) UI Manual Test - End User Real Flow

This test is for a real cashier/finance user using UI pages only.

### Objective
- Verify complete Cash Management flow in UI: create bank account -> deposit -> withdraw -> validate balances and cash-flow visibility.
- Confirm bank balances and transaction history are updated after each action.

### Preconditions
- User can log in and open Financial Management menus.
- Chart of Accounts has active accounts to use as counterparty (income/expense/liability as needed).
- Backend + frontend are running and tenant is selected.

### UI Menus Used (Phase 4)
- `Financial Management -> Bank Accounts`
- `Financial Management -> New Bank Account`
- `Financial Management -> Bank Transactions`
- `Financial Management -> Cash Transactions (create)`
- `Financial Management -> Cash Flow`

### Test Data (Example)
- Bank Account Name: `HBL Main Account`
- Currency: `USD`
- Opening Balance: `1000`
- Deposit Amount: `500`
- Withdraw Amount: `300`
- Transaction Date: today

### Scenario A - Create Bank Account
1. Open `Financial Management -> New Bank Account`.
2. Enter:
   - account name = `HBL Main Account`
   - currency = `USD`
   - opening balance = `1000`
3. Save account.

Expected Result:
- Account appears in `Bank Accounts` list.
- Displayed balance is `1000`.

### Scenario B - Create Deposit Transaction
1. Open `Financial Management -> Cash Transactions (create)`.
2. Select bank account created in Scenario A.
3. Set type = `DEPOSIT`.
4. Enter amount = `500`.
5. Select valid counterparty account from COA.
6. Enter optional description and date.
7. Save transaction.

Expected Result:
- Transaction appears in `Bank Transactions` list.
- Bank account balance updates to `1500`.
- No validation/runtime errors.

### Scenario C - Create Withdraw Transaction
1. In `Cash Transactions (create)`, select same bank account.
2. Set type = `WITHDRAW`.
3. Enter amount = `300`.
4. Select valid counterparty account.
5. Save transaction.

Expected Result:
- Transaction appears in `Bank Transactions` list.
- Bank account balance updates to `1200`.

### Scenario D - Validate Transaction Listing
1. Open `Financial Management -> Bank Transactions`.
2. Search by account/description/date if needed.

Expected Result:
- Both deposit and withdraw records are visible.
- Amounts, types, and dates match input.

### Scenario E - Validate Cash Flow Report
1. Open `Financial Management -> Cash Flow`.
2. Set date range that includes today.
3. Generate/report refresh.

Expected Result:
- Inflows include deposit amount (`500`).
- Outflows include withdraw amount (`300`).
- Net cash flow reflects difference (`+200`) for this test set.

### Negative Test Cases (Important)
- Withdraw amount greater than current bank balance -> must be blocked.
- Transaction amount <= 0 -> must be blocked.
- Missing bank account or counterparty account -> must be blocked.
- Invalid transaction type -> must be blocked.

### User Acceptance Checklist (Pass/Fail)
- [ ] Bank account create + list works from UI.
- [ ] Deposit transaction create + list works from UI.
- [ ] Withdraw transaction create + list works from UI.
- [ ] Bank balance updates correctly after each transaction.
- [ ] Cash Flow report reflects deposit/withdraw values.
- [ ] Validation blocks insufficient balance and invalid amounts.
- [ ] No runtime errors in browser console/network panel during Phase 4 flow.

## 18. Phase 5 (Fixed Assets) UI Manual Test - End User Real Flow

This test is for a real finance/accounting user using UI pages only.

### Objective
- Verify complete Fixed Assets flow in UI: asset purchase -> asset listing -> depreciation run -> book value validation.
- Confirm asset values and depreciation entries update correctly.

### Preconditions
- User can log in and open Financial Management menus.
- Chart of Accounts includes active Asset, Cash/Bank, Depreciation Expense, and Accumulated Depreciation accounts.
- Backend + frontend are running and tenant is selected.

### UI Menus Used (Phase 5)
- `Financial Management -> Add Fixed Asset`
- `Financial Management -> Fixed Assets`
- `Financial Management -> Depreciation Run`

### Test Data (Example)
- Asset Name: `Packaging Machine A`
- Cost: `12000`
- Useful Life (months): `24`
- Depreciation Method: `STRAIGHT_LINE`
- Purchase Date: today

Expected monthly depreciation (straight-line):
- `12000 / 24 = 500` per month

### Scenario A - Purchase/Create Fixed Asset
1. Open `Financial Management -> Add Fixed Asset`.
2. Enter:
   - asset name = `Packaging Machine A`
   - cost = `12000`
   - useful life = `24`
   - depreciation method = `STRAIGHT_LINE`
   - purchase date = today
3. Select required asset account and cash/bank account (or auto where supported).
4. Save asset purchase.

Expected Result:
- Asset appears in `Fixed Assets` list.
- Initial `bookValue = 12000`.
- Asset status is active and available for depreciation run.

### Scenario B - Validate Fixed Asset Listing
1. Open `Financial Management -> Fixed Assets`.
2. Search for `Packaging Machine A`.

Expected Result:
- Asset row is visible with correct:
  - name
  - cost
  - useful life
  - depreciation method
  - current book value

### Scenario C - Run Monthly Depreciation
1. Open `Financial Management -> Depreciation Run`.
2. Enter run date for current month (or leave default if optional).
3. Click run/execute depreciation.

Expected Result:
- Run completes successfully.
- Result confirms processed asset count / entries created.
- Fixed asset `bookValue` decreases by expected monthly amount (`500` for this example).

### Scenario D - Re-run Same Month Protection
1. Run depreciation again for the same month/date window.

Expected Result:
- System should prevent duplicate depreciation for already processed month/asset.
- No second duplicate depreciation entry should be posted for same period.

### Scenario E - Validate Book Value Progression
1. Run depreciation for next month (or simulate with allowed date).
2. Check asset again in `Fixed Assets`.

Expected Result:
- Book value decreases cumulatively:
  - after 1st month: `11500`
  - after 2nd month: `11000`
- Never drops below zero at full useful life completion.

### Negative Test Cases (Important)
- Cost <= 0 -> must be blocked.
- Useful life <= 0 -> must be blocked.
- Missing required account mappings -> must be blocked.
- Unsupported depreciation method -> must be blocked.
- Invalid purchase/depreciation date -> must be blocked.

### User Acceptance Checklist (Pass/Fail)
- [ ] Fixed asset create + list works from UI.
- [ ] Depreciation run executes from UI successfully.
- [ ] Monthly depreciation amount calculation is correct.
- [ ] Duplicate run in same month is blocked/prevented.
- [ ] Book value decreases correctly and never goes negative.
- [ ] Validation blocks invalid cost/useful-life/account/date inputs.
- [ ] No runtime errors in browser console/network panel during Phase 5 flow.

## 19. Phase 6 (Budgeting + Reports) UI Manual Test - End User Real Flow

This test is for finance/reporting users validating budget control and financial reports from UI.

### Objective
- Verify budgeting flow: create budget, view variance, and compare budget vs actuals.
- Verify key reports in UI: Profit & Loss, Balance Sheet, Cash Flow (and trial balance from existing GL reports).

### Preconditions
- User can log in and access Financial Management menus.
- COA accounts exist and at least some journal/activity data exists (AP/AR/Cash/Assets) to produce report actuals.
- Backend + frontend are running and tenant is selected.

### UI Menus Used (Phase 6)
- `Financial Management -> Budgets`
- `Financial Management -> Budget Variance`
- `Financial Management -> Profit & Loss`
- `Financial Management -> Balance Sheet`
- `Financial Management -> Cash Flow`
- `Financial Management -> Reports` (for Trial Balance via existing GL report area)

### Test Data (Example)
- Fiscal Year: `2026`
- Total Budget: `50000`
- Budget Lines:
  - Account A, Period 1, `10000`
  - Account B, Period 1, `15000`
  - Account C, Period 1, `25000`

### Scenario A - Create Budget
1. Open `Financial Management -> Budgets`.
2. Enter fiscal year = `2026`.
3. Enter total budget = `50000`.
4. Add budget lines with account, period, and budgeted amount.
5. Save budget.

Expected Result:
- Budget is created and appears in budgets list.
- Header and lines are saved.
- Validation enforces valid numeric values.

### Scenario B - Validate Budget List / Edit
1. In `Budgets` list, locate newly created budget.
2. Open edit page (if available in UI) and update header (example total budget).
3. Save changes.

Expected Result:
- Budget updates successfully.
- Updated values reflect in list/details.

### Scenario C - Budget Variance Report
1. Open `Financial Management -> Budget Variance`.
2. Set:
   - fiscal year = `2026`
   - period = `1` (optional as per UI)
3. Generate variance.

Expected Result:
- Report shows per-line:
  - budgeted amount
  - actual amount (derived from posted journals)
  - variance = budgeted - actual
- Totals are consistent with shown lines.

### Scenario D - Profit & Loss Report
1. Open `Financial Management -> Profit & Loss`.
2. Set date range covering test transactions.
3. Generate/refresh report.

Expected Result:
- Revenue and expense sections are populated (when data exists).
- Net income value is calculated correctly.
- No runtime/report rendering errors.

### Scenario E - Balance Sheet Report
1. Open `Financial Management -> Balance Sheet`.
2. Set report date/range as required.
3. Generate/refresh report.

Expected Result:
- Assets, liabilities, and equity are displayed.
- Balance check is correct (`Assets = Liabilities + Equity`) based on posted data.

### Scenario F - Cash Flow Report
1. Open `Financial Management -> Cash Flow`.
2. Select date range including deposit/withdraw/payment activity.
3. Generate/refresh report.

Expected Result:
- Inflows and outflows appear correctly.
- Net cash flow equals inflows minus outflows.

### Scenario G - Trial Balance (GL Reuse Validation)
1. Open financial reports area that includes Trial Balance (existing GL report page).
2. Generate trial balance for current period.

Expected Result:
- Trial balance renders successfully.
- Total debits equal total credits.

### Negative Test Cases (Important)
- Budget with invalid/negative amounts -> must be blocked.
- Budget without required lines/fields -> must be blocked.
- Variance request without required fiscal year -> must be blocked.
- Reports with invalid date ranges (start > end) -> must be blocked or validated.

### User Acceptance Checklist (Pass/Fail)
- [ ] Budget create + list works from UI.
- [ ] Budget update/delete behavior works as implemented in current UI.
- [ ] Budget variance report returns budgeted, actual, and variance values correctly.
- [ ] Profit & Loss report renders and computes net income correctly.
- [ ] Balance Sheet report renders and remains balanced.
- [ ] Cash Flow report reflects transaction activity accurately.
- [ ] Trial Balance (existing GL report) remains accessible and balanced.
- [ ] No runtime errors in browser console/network panel during Phase 6 flow.

## 20. Complete Real-Time Company Flow (End-to-End Finance Lifecycle)

This section explains how a real company uses this finance module in daily operations, month-end close, and management reporting.

### 20.1 Who Uses What
- Procurement/Operations team: raises vendor bills and confirms supplier payments (AP).
- Sales/AR team: creates customer invoices and records collections (AR).
- Treasury/Cashier: manages bank accounts and cash transactions (Cash Management).
- Finance/Accounting: records fixed assets, runs depreciation, maintains budgets, validates reports.
- Management: reviews Profit & Loss, Balance Sheet, Cash Flow, AP Aging, AR Aging for decisions.

### 20.2 Core Accounting Rule in Every Step
- Every financial action posts double-entry journal entries through existing GL posting logic.
- Debit = Credit is enforced for each posting.
- All critical finance operations run in database transactions.
- Reports read posted accounting data, so operational actions become report outcomes.

### 20.3 Daily Operational Flow (Real Company Day-to-Day)

#### Step 1: Vendor Bill Received (Accounts Payable)
1. User opens `Financial Management -> Accounts Payable -> Bills -> New`.
2. Select vendor, bill date, due date, add line items, total amount.
3. Save bill.

Business Effect:
- Liability to vendor is created.
- Accounting impact: Debit Expense/Inventory, Credit Accounts Payable.
- Bill appears in AP list and AP Aging (if outstanding and within as-of-date logic).

#### Step 2: Vendor Payment Made (Accounts Payable)
1. User opens `Financial Management -> Accounts Payable -> Payments -> New`.
2. Select vendor, payment method/date, total payment amount.
3. Allocate payment to one or multiple open bills (partial/full).
4. Save payment.

Business Effect:
- Vendor liability decreases.
- Accounting impact: Debit Accounts Payable, Credit Cash/Bank.
- Bill status moves OPEN -> PARTIALLY_PAID -> PAID.
- AP Aging reduces as balances are cleared.

#### Step 3: Sales Invoice Issued (Accounts Receivable)
1. User opens `Financial Management -> Accounts Receivable -> Invoices -> New`.
2. Select customer, set invoice and due dates, add amount/lines.
3. Save invoice.

Business Effect:
- Customer receivable is created.
- Accounting impact: Debit Accounts Receivable, Credit Revenue.
- Invoice appears in AR list and AR Aging while unpaid.

#### Step 4: Customer Payment Collected (Accounts Receivable)
1. User opens `Financial Management -> Accounts Receivable -> Payments -> New`.
2. Select customer and payment method/date.
3. Allocate collected amount to one or multiple open invoices.
4. Save payment.

Business Effect:
- Receivable balance decreases.
- Accounting impact: Debit Cash/Bank, Credit Accounts Receivable.
- Invoice status updates OPEN -> PARTIALLY_PAID -> PAID.
- AR Aging reduces after allocation.

#### Step 5: Bank Movements Managed (Cash Management)
1. Finance creates bank account in `Financial Management -> Cash Management -> Bank Accounts`.
2. Treasury records deposits/withdrawals in `Bank Transactions`.

Business Effect:
- Live operational cash movement is tracked.
- Accounting impact per transaction:
  - Deposit: Debit Bank, Credit Source account.
  - Withdraw: Debit Expense/AP/etc., Credit Bank.
- Bank account running balance updates.
- Cash Flow report reflects inflows/outflows.

#### Step 6: Fixed Asset Purchase and Usage (Fixed Assets)
1. Finance creates asset in `Financial Management -> Add Fixed Asset`.
2. Cost, useful life, depreciation method, purchase date are saved.

Business Effect:
- Asset is capitalized.
- Accounting impact at purchase: Debit Fixed Asset, Credit Cash/Bank.
- Book value starts at acquisition cost.

#### Step 7: Monthly Depreciation Run (Fixed Assets)
1. At month-end, finance opens `Financial Management -> Depreciation Run`.
2. Runs depreciation for the month.

Business Effect:
- Asset book value decreases by monthly depreciation amount.
- Accounting impact: Debit Depreciation Expense, Credit Accumulated Depreciation.
- No duplicate depreciation should be posted for same asset-period.

### 20.4 Planning and Control Flow (Budgeting)

#### Step 8: Annual/Periodic Budget Setup
1. Finance opens `Financial Management -> Budgets`.
2. Creates budget header (fiscal year, total budget).
3. Adds budget lines by account and period (1..12).

Business Effect:
- Planned spending/revenue baseline is stored.
- Used for variance analysis against actual posted journals.

#### Step 9: Budget Variance Monitoring
1. Finance opens `Financial Management -> Budget Variance`.
2. Selects fiscal year (and optional period).
3. Generates variance.

Business Effect:
- For each budget line:
  - Budgeted amount (plan)
  - Actual amount (from posted journals)
  - Variance = Budgeted - Actual
- Helps detect overspend/underperformance early.

### 20.5 Month-End Close Flow (What Finance Team Does)
1. Ensure AP allocations are updated and major vendor bills are posted.
2. Ensure AR collections are recorded and customer allocations are complete.
3. Reconcile bank transactions and balances.
4. Run fixed asset depreciation for current month.
5. Review Trial Balance (debit = credit check).
6. Review P&L, Balance Sheet, and Cash Flow.
7. Review AP Aging and AR Aging for overdue control.
8. Review budget variance for management actions.

Month-End Outcome:
- Operational data becomes finalized accounting statements.
- Leadership gets reliable numbers for profitability, liquidity, and risk.

### 20.6 Report Consumption Flow (Management View)
- Profit & Loss: checks revenue, expense, and net income trend for selected period.
- Balance Sheet: checks assets, liabilities, equity and overall position.
- Cash Flow: checks operational liquidity movement.
- AP Aging: checks unpaid vendor obligations by bucket.
- AR Aging: checks customer collections and overdue exposure.
- Trial Balance: accounting control report ensuring balanced ledger.

### 20.7 Practical Real Company Sequence (Simple Example)
1. Company buys raw material on credit -> AP Bill created.
2. Company sells finished goods on credit -> AR Invoice created.
3. Customer pays partial amount -> AR Payment allocation done.
4. Company pays supplier partially -> AP Payment allocation done.
5. Treasury records a bank deposit and a withdrawal.
6. Company buys a machine -> Fixed Asset created.
7. Month-end depreciation run executed.
8. Budget variance generated for month.
9. Management reviews P&L, Balance Sheet, Cash Flow, AP Aging, AR Aging.

Final Effect:
- All modules are connected operationally and financially through GL postings.
- Daily transactions drive month-end reports automatically.