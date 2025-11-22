# FBR Pakistan POS Integration - Comprehensive Implementation Plan

## Table of Contents
1. [FBR Requirements Overview](#fbr-requirements-overview)
2. [Current System Analysis](#current-system-analysis)
3. [Database Schema Changes](#database-schema-changes)
4. [Backend Implementation](#backend-implementation)
5. [Frontend Implementation](#frontend-implementation)
6. [Integration Flow](#integration-flow)
7. [QR Code Generation](#qr-code-generation)
8. [Error Handling & Retry Logic](#error-handling--retry-logic)
9. [Configuration Management](#configuration-management)
10. [Step-by-Step Implementation Guide](#step-by-step-implementation-guide)

---

## 1. FBR Requirements Overview

### 1.1 Mandatory Requirements

**Who Must Integrate:**
- Tier-1 retailers (stores > 1,000 sq ft)
- Businesses with multiple outlets
- Retailers with electricity bills > PKR 1.2M/year
- Wholesalers with bulk imports

**Enforcement Dates:**
- Corporate entities: June 1, 2025
- Non-corporate entities: July 1, 2025

**Key Requirements:**

1. **Real-Time Invoice Submission**
   - Every sale must be submitted to FBR immediately
   - No offline mode allowed for registered retailers
   - Submission must happen before receipt is printed

2. **Unique FBR Invoice Number**
   - Each invoice must have a unique identifier from FBR
   - Format: Issued by FBR API upon submission
   - Must be displayed prominently on receipt

3. **QR Code Generation**
   - Every invoice must contain a verifiable QR code
   - QR code contains invoice verification URL
   - Customers can scan to verify on FBR's Tax Asaan App
   - SMS verification: Send invoice number to 9966

4. **Invoice Content Requirements**
   - Seller details (Name, NTN, Address)
   - Buyer details (Name, CNIC/NTN if available)
   - Item details (Name, SKU, HSN code, Quantity, Price)
   - Tax breakdown (Sales Tax rate, amount)
   - Discounts (if any)
   - Total amount
   - Payment method
   - Date and time
   - FBR official logo
   - "Integrated with FBR" text
   - POS software registration number

5. **Display Requirements**
   - Signboard at each outlet:
     - FBR official logo
     - "Integrated with FBR" text
     - POS software registration number (verifiable)

6. **Digital Payment Integration**
   - Must accept digital payments
   - Card machines or QR code payment systems required

### 1.2 Integration Methods

**Option 1: Through Licensed Integrator (Recommended)**
- Contact PRAL (Pakistan Revenue Automation Limited)
- Free integration services
- They handle API credentials and setup
- Faster approval process

**Option 2: Direct Integration**
- Register on FBR IRIS Portal (https://iris.fbr.gov.pk)
- Apply for API credentials (Client ID, Client Secret)
- Implement FBR API integration yourself
- Longer approval process

### 1.3 FBR API Endpoints (Typical Structure)

**Base URL:** `https://iris.fbr.gov.pk/api/v1` (or similar, confirmed with FBR)

**Key Endpoints:**
- `POST /auth/token` - Get authentication token
- `POST /invoices/submit` - Submit invoice to FBR
- `GET /invoices/{invoiceId}` - Get invoice status
- `GET /outlets` - List registered outlets
- `POST /outlets/register` - Register new outlet
- `GET /qr/{invoiceId}` - Generate QR code data

---

## 2. Current System Analysis

### 2.1 Existing POS Features

**✅ What You Already Have:**
- POS system with real-time sales processing
- Sale number generation (`SALE-{YYYYMMDD}-{SEQUENCE}`)
- Receipt generation (PDF/thermal)
- Multi-location support
- Customer management
- Payment processing
- Tax calculation
- Discount management
- Item-level tracking
- Stock management

**❌ What Needs to Be Added:**
- FBR invoice number (separate from sale number)
- QR code generation and display
- Real-time FBR submission
- FBR API integration service
- Invoice status tracking
- Retry mechanism for failed submissions
- FBR logo on receipts
- Registration number display
- Configuration management for FBR credentials

### 2.2 Current Sale Flow

```
1. User adds items to cart
2. User selects customer (optional)
3. User completes payment
4. Sale is created in database
5. Sale number is generated
6. Receipt is generated (optional, can be done later)
7. Stock is updated
```

### 2.3 Required New Flow (with FBR)

```
1. User adds items to cart
2. User selects customer (optional)
3. User completes payment
4. Sale is created in database (DRAFT status)
5. Sale number is generated
6. **NEW: Submit invoice to FBR (synchronous)**
7. **NEW: Receive FBR invoice number**
8. **NEW: Generate QR code**
9. Sale status updated to COMPLETED
10. Receipt is generated with FBR invoice number and QR code
11. Stock is updated
```

---

## 3. Database Schema Changes

### 3.1 New Tables

```prisma
// FBR Integration Configuration
model FbrIntegration {
  id                  String    @id @default(uuid())
  tenantId            String    @map("tenant_id")
  outletId            String?   @map("outlet_id") // Location ID in FBR
  isEnabled           Boolean   @default(false) @map("is_enabled")
  apiEndpoint         String?   @map("api_endpoint")
  clientId            String?   @map("client_id")
  clientSecret        String?   @map("client_secret") // Encrypted
  accessToken         String?   @map("access_token") // Encrypted, temporary
  tokenExpiresAt      DateTime? @map("token_expires_at")
  registrationNumber  String?   @map("registration_number") // POS software reg number
  lastSyncAt          DateTime? @map("last_sync_at")
  createdAt           DateTime  @default(now()) @map("created_at")
  updatedAt           DateTime  @updatedAt @map("updated_at")

  @@unique([tenantId])
  @@map("fbr_integration")
}

// FBR Invoice Submission Log
model FbrInvoiceSubmission {
  id                  String    @id @default(uuid())
  saleId              String    @map("sale_id")
  tenantId            String    @map("tenant_id")
  fbrInvoiceNumber    String?   @unique @map("fbr_invoice_number")
  saleNumber          String    @map("sale_number") // Your internal sale number
  status              FbrSubmissionStatus @default(PENDING)
  submittedAt         DateTime? @map("submitted_at")
  qrCodeUrl           String?   @map("qr_code_url")
  qrCodeData          String?   @map("qr_code_data") // JSON string with QR data
  requestPayload      Json?     @map("request_payload")
  responsePayload     Json?     @map("response_payload")
  errorMessage        String?   @map("error_message")
  retryCount          Int       @default(0) @map("retry_count")
  lastRetryAt         DateTime? @map("last_retry_at")
  verifiedAt          DateTime? @map("verified_at")
  createdAt           DateTime  @default(now()) @map("created_at")
  updatedAt           DateTime  @updatedAt @map("updated_at")

  sale                Sale      @relation(fields: [saleId], references: [id], onDelete: Cascade)
  
  @@index([saleId])
  @@index([fbrInvoiceNumber])
  @@index([status])
  @@index([tenantId])
  @@map("fbr_invoice_submissions")
}

enum FbrSubmissionStatus {
  PENDING           // Waiting to submit
  SUBMITTING        // Currently submitting
  SUBMITTED         // Successfully submitted
  FAILED            // Failed to submit
  VERIFIED          // Verified with FBR
}
```

### 3.2 Modified Tables

```prisma
// Add to Sale model
model Sale {
  // ... existing fields ...
  
  fbrInvoiceNumber    String?   @unique @map("fbr_invoice_number")
  fbrSubmittedAt      DateTime? @map("fbr_submitted_at")
  fbrSubmissionStatus FbrSubmissionStatus? @map("fbr_submission_status")
  
  fbrSubmission       FbrInvoiceSubmission?
  
  // ... rest of fields ...
}
```

### 3.3 Migration Script

```sql
-- Create FBR Integration table
CREATE TABLE "fbr_integration" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "outlet_id" TEXT,
    "is_enabled" BOOLEAN NOT NULL DEFAULT false,
    "api_endpoint" TEXT,
    "client_id" TEXT,
    "client_secret" TEXT, -- Will be encrypted
    "access_token" TEXT, -- Will be encrypted
    "token_expires_at" TIMESTAMP(3),
    "registration_number" TEXT,
    "last_sync_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "fbr_integration_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "fbr_integration_tenant_id_key" ON "fbr_integration"("tenant_id");

-- Create FBR Invoice Submission table
CREATE TYPE "FbrSubmissionStatus" AS ENUM ('PENDING', 'SUBMITTING', 'SUBMITTED', 'FAILED', 'VERIFIED');

CREATE TABLE "fbr_invoice_submissions" (
    "id" TEXT NOT NULL,
    "sale_id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "fbr_invoice_number" TEXT,
    "sale_number" TEXT NOT NULL,
    "status" "FbrSubmissionStatus" NOT NULL DEFAULT 'PENDING',
    "submitted_at" TIMESTAMP(3),
    "qr_code_url" TEXT,
    "qr_code_data" TEXT,
    "request_payload" JSONB,
    "response_payload" JSONB,
    "error_message" TEXT,
    "retry_count" INTEGER NOT NULL DEFAULT 0,
    "last_retry_at" TIMESTAMP(3),
    "verified_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "fbr_invoice_submissions_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "fbr_invoice_submissions_fbr_invoice_number_key" ON "fbr_invoice_submissions"("fbr_invoice_number");
CREATE INDEX "fbr_invoice_submissions_sale_id_idx" ON "fbr_invoice_submissions"("sale_id");
CREATE INDEX "fbr_invoice_submissions_status_idx" ON "fbr_invoice_submissions"("status");

-- Add FBR fields to Sale table
ALTER TABLE "sales" ADD COLUMN "fbr_invoice_number" TEXT;
ALTER TABLE "sales" ADD COLUMN "fbr_submitted_at" TIMESTAMP(3);
ALTER TABLE "sales" ADD COLUMN "fbr_submission_status" "FbrSubmissionStatus";

CREATE UNIQUE INDEX "sales_fbr_invoice_number_key" ON "sales"("fbr_invoice_number") WHERE "fbr_invoice_number" IS NOT NULL;

-- Add foreign key constraint
ALTER TABLE "fbr_invoice_submissions" ADD CONSTRAINT "fbr_invoice_submissions_sale_id_fkey" 
    FOREIGN KEY ("sale_id") REFERENCES "sales"("id") ON DELETE CASCADE;
```

---

## 4. Backend Implementation

### 4.1 Service Structure

```
backend/src/
├── fbr/
│   ├── fbr.module.ts
│   ├── fbr.service.ts          # Main FBR integration service
│   ├── fbr.controller.ts       # Configuration endpoints
│   ├── fbr.dto.ts              # DTOs for FBR operations
│   ├── fbr.config.ts           # FBR configuration
│   ├── qr-code.service.ts      # QR code generation
│   └── fbr-retry.service.ts    # Retry mechanism for failed submissions
```

### 4.2 Core Services

#### 4.2.1 FBR Service (`fbr.service.ts`)

**Responsibilities:**
- Token management (OAuth2 authentication)
- Invoice submission to FBR
- Invoice status verification
- Outlet registration
- Error handling and retries

**Key Methods:**

```typescript
class FbrService {
  // Authentication
  async getAccessToken(): Promise<string>
  async refreshToken(): Promise<void>
  
  // Invoice Operations
  async submitInvoice(sale: Sale): Promise<FbrInvoiceResponse>
  async getInvoiceStatus(fbrInvoiceNumber: string): Promise<FbrInvoiceStatus>
  async generateQRCode(fbrInvoiceNumber: string): Promise<QRCodeData>
  
  // Configuration
  async getConfiguration(tenantId: string): Promise<FbrIntegration>
  async updateConfiguration(tenantId: string, config: UpdateFbrConfigDto): Promise<FbrIntegration>
  async testConnection(tenantId: string): Promise<boolean>
  
  // Outlet Management
  async registerOutlet(location: Location): Promise<FbrOutletResponse>
  async listOutlets(tenantId: string): Promise<FbrOutlet[]>
}
```

#### 4.2.2 Integration with POS Service

**Modify `pos.service.ts` - `createSale` method:**

```typescript
async createSale(tenantClient: PrismaClient, createSaleDto: CreateSaleDto, userId: string) {
  // ... existing sale creation logic ...
  
  // After sale is created:
  const sale = await tx.sale.create({ ... });
  
  // NEW: Submit to FBR if enabled
  if (await this.isFbrEnabled(tenantClient, saleData.locationId)) {
    try {
      const fbrSubmission = await this.fbrService.submitInvoice(tenantClient, sale, userId);
      
      // Update sale with FBR invoice number
      await tx.sale.update({
        where: { id: sale.id },
        data: {
          fbrInvoiceNumber: fbrSubmission.fbrInvoiceNumber,
          fbrSubmittedAt: new Date(),
          fbrSubmissionStatus: 'SUBMITTED',
        },
      });
      
    } catch (error) {
      // Log error but don't fail the sale
      // Sale can still proceed, FBR submission will retry
      console.error('FBR submission failed:', error);
      
      // Create submission record with FAILED status
      await this.fbrService.createSubmissionRecord(tenantClient, sale.id, {
        status: 'FAILED',
        errorMessage: error.message,
      });
      
      // Update sale with FAILED status
      await tx.sale.update({
        where: { id: sale.id },
        data: {
          fbrSubmissionStatus: 'FAILED',
        },
      });
    }
  }
  
  // Continue with rest of sale processing...
}
```

### 4.3 DTOs

```typescript
// fbr.dto.ts

export class UpdateFbrConfigDto {
  @IsOptional()
  @IsBoolean()
  isEnabled?: boolean;

  @IsOptional()
  @IsString()
  clientId?: string;

  @IsOptional()
  @IsString()
  clientSecret?: string;

  @IsOptional()
  @IsString()
  apiEndpoint?: string;

  @IsOptional()
  @IsString()
  registrationNumber?: string;

  @IsOptional()
  @IsString()
  outletId?: string;
}

export class FbrInvoiceRequestDto {
  saleNumber: string;
  saleDate: string; // ISO format
  locationId: string;
  locationName: string;
  locationAddress: string;
  locationNTN: string;
  customerName?: string;
  customerCNIC?: string;
  customerNTN?: string;
  items: FbrInvoiceItemDto[];
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  discountAmount: number;
  totalAmount: number;
  paymentMethod: string;
}

export class FbrInvoiceItemDto {
  itemName: string;
  sku?: string;
  hsnCode?: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  taxRate: number;
  taxAmount: number;
}

export class FbrInvoiceResponseDto {
  fbrInvoiceNumber: string;
  qrCodeUrl: string;
  qrCodeData: string;
  submittedAt: Date;
  status: string;
}
```

### 4.4 API Payload Example

**Invoice Submission Request:**

```json
{
  "invoiceType": "SALE",
  "invoiceDate": "2025-01-15T10:30:00Z",
  "outletId": "OUTLET-12345",
  "seller": {
    "ntn": "1234567-8",
    "name": "Your Business Name",
    "address": "Business Address, City"
  },
  "buyer": {
    "name": "Walk-in Customer",
    "cnic": null,
    "ntn": null
  },
  "items": [
    {
      "itemName": "Product Name",
      "sku": "SKU123",
      "hsnCode": "1234",
      "quantity": 2,
      "unitPrice": 1000.00,
      "lineTotal": 2000.00,
      "taxRate": 15.0,
      "taxAmount": 300.00
    }
  ],
  "summary": {
    "subtotal": 2000.00,
    "discountAmount": 0.00,
    "taxRate": 15.0,
    "taxAmount": 300.00,
    "totalAmount": 2300.00
  },
  "payment": {
    "method": "CASH",
    "amount": 2300.00
  }
}
```

**FBR Response:**

```json
{
  "status": "SUCCESS",
  "invoiceNumber": "FBR-2025-0012345678",
  "qrCode": {
    "url": "https://iris.fbr.gov.pk/verify/FBR-2025-0012345678",
    "data": "base64_encoded_qr_image"
  },
  "submittedAt": "2025-01-15T10:30:05Z",
  "verificationUrl": "https://iris.fbr.gov.pk/verify/FBR-2025-0012345678"
}
```

### 4.5 QR Code Service

```typescript
// qr-code.service.ts

import QRCode from 'qrcode';

export class QrCodeService {
  async generateQRCode(data: string): Promise<string> {
    // Generate QR code as base64 image
    return await QRCode.toDataURL(data, {
      errorCorrectionLevel: 'M',
      type: 'image/png',
      width: 200,
      margin: 2,
    });
  }

  generateQRCodeData(fbrInvoiceNumber: string, saleNumber: string): string {
    // Create verification URL
    const verificationUrl = `https://iris.fbr.gov.pk/verify/${fbrInvoiceNumber}`;
    
    // QR code contains JSON with verification info
    return JSON.stringify({
      invoiceNumber: fbrInvoiceNumber,
      saleNumber: saleNumber,
      verificationUrl: verificationUrl,
      smsCode: saleNumber, // For SMS verification to 9966
    });
  }
}
```

---

## 5. Frontend Implementation

### 5.1 Configuration Page

**New Page:** `frontend/app/dashboard/settings/fbr/page.tsx`

**Features:**
- Enable/disable FBR integration
- Enter API credentials (Client ID, Client Secret)
- Test connection button
- View registration status
- Register outlets
- View submission logs

### 5.2 Receipt Template Updates

**Modify:** `backend/src/receipts/receipt-templates/pdf-template.ts`

**Add:**
- FBR logo (download from FBR website)
- "Integrated with FBR" text
- Registration number
- FBR invoice number (prominently displayed)
- QR code image
- Verification instructions

**Example Layout:**

```
┌─────────────────────────────────────┐
│  [Your Business Logo]               │
│  [FBR Logo]  Integrated with FBR    │
│  Registration: FBR-POS-12345        │
├─────────────────────────────────────┤
│  Invoice #: FBR-2025-0012345678     │
│  Receipt #: SALE-20250115-0001      │
│  Date: 2025-01-15 10:30 AM          │
├─────────────────────────────────────┤
│  [QR CODE IMAGE]                    │
│  Scan to verify on Tax Asaan App    │
│  Or SMS: 9966                       │
├─────────────────────────────────────┤
│  Items...                           │
│  ...                                │
└─────────────────────────────────────┘
```

### 5.3 POS Layout Updates

**Display FBR Status:**
- Show FBR submission status on sale completion
- Display FBR invoice number in receipt modal
- Show error message if FBR submission fails
- Option to retry failed submissions

### 5.4 Sales History Updates

**Add Columns:**
- FBR Invoice Number
- FBR Submission Status
- Retry button for failed submissions

---

## 6. Integration Flow

### 6.1 Initial Setup Flow

```
1. Admin goes to Settings > FBR Integration
2. Enter API credentials (from FBR/PRAL)
3. Test connection
4. Register outlets (map locations to FBR outlets)
5. Enable FBR integration
6. System is ready for FBR submissions
```

### 6.2 Sale Processing Flow (with FBR)

```
1. User completes sale in POS
2. Sale created in database (status: DRAFT)
3. Check if FBR is enabled for this location
4. If enabled:
   a. Get access token (or refresh if expired)
   b. Prepare invoice data
   c. Submit to FBR API
   d. Receive FBR invoice number
   e. Generate QR code
   f. Update sale with FBR data
   g. Mark sale as COMPLETED
5. Generate receipt with FBR invoice number and QR code
6. Update stock
7. Complete sale
```

### 6.3 Error Handling Flow

```
If FBR submission fails:
1. Log error in FbrInvoiceSubmission table
2. Mark sale with FBR_FAILED status
3. Sale still completes (don't block business)
4. Background job retries failed submissions:
   - Retry after 1 minute
   - Retry after 5 minutes
   - Retry after 30 minutes
   - Retry after 24 hours
   - Mark as MANUAL_RETRY_REQUIRED after 3 days
5. Admin can manually retry from Sales History
```

---

## 7. QR Code Generation

### 7.1 QR Code Content

The QR code should contain a URL that customers can scan:

```
https://iris.fbr.gov.pk/verify/{FBR_INVOICE_NUMBER}
```

**OR** JSON format:
```json
{
  "invoiceNumber": "FBR-2025-0012345678",
  "verificationUrl": "https://iris.fbr.gov.pk/verify/FBR-2025-0012345678",
  "saleNumber": "SALE-20250115-0001"
}
```

### 7.2 QR Code Display

- Size: Minimum 2cm x 2cm on receipt
- Placement: Top-right or bottom of receipt
- Error correction: Level M (Medium) for better scanning

### 7.3 Libraries Needed

```bash
# Backend (Node.js)
npm install qrcode
npm install @types/qrcode --save-dev

# Frontend (if generating client-side)
npm install qrcode
```

---

## 8. Error Handling & Retry Logic

### 8.1 Retry Strategy

```typescript
class FbrRetryService {
  async retryFailedSubmissions() {
    const failedSubmissions = await this.getFailedSubmissions();
    
    for (const submission of failedSubmissions) {
      const retryDelay = this.calculateRetryDelay(submission.retryCount);
      
      if (Date.now() - submission.lastRetryAt.getTime() > retryDelay) {
        await this.retrySubmission(submission);
      }
    }
  }

  calculateRetryDelay(retryCount: number): number {
    // Exponential backoff
    const delays = [
      60000,    // 1 minute
      300000,   // 5 minutes
      1800000,  // 30 minutes
      86400000, // 24 hours
    ];
    
    return delays[Math.min(retryCount, delays.length - 1)] || 86400000;
  }
}
```

### 8.2 Background Job

**Cron Job:** Run every 5 minutes
- Check for failed submissions
- Retry if delay has passed
- Limit: Max 5 retries per submission
- After max retries: Mark for manual intervention

### 8.3 Manual Retry

- Admin can retry from Sales History page
- Shows error message
- Allows editing if needed
- Retry button available

---

## 9. Configuration Management

### 9.1 Environment Variables

```env
# FBR Integration
FBR_API_ENDPOINT=https://iris.fbr.gov.pk/api/v1
FBR_ENCRYPTION_KEY=your-encryption-key-for-secrets
FBR_RETRY_ENABLED=true
FBR_RETRY_MAX_ATTEMPTS=5
FBR_QR_CODE_SIZE=200
```

### 9.2 Encryption

**Store sensitive data encrypted:**
- Client Secret
- Access Tokens

**Use AES-256 encryption:**
```typescript
import * as crypto from 'crypto';

class EncryptionService {
  encrypt(text: string): string {
    // AES-256 encryption
  }
  
  decrypt(encryptedText: string): string {
    // AES-256 decryption
  }
}
```

### 9.3 Configuration UI

**Settings Page Structure:**
```
FBR Integration Settings
├── Enable/Disable Toggle
├── API Configuration
│   ├── API Endpoint
│   ├── Client ID
│   ├── Client Secret (masked)
│   └── Test Connection Button
├── Outlet Registration
│   ├── List of Locations
│   ├── Register New Outlet
│   └── View Registered Outlets
├── Registration Details
│   ├── Software Registration Number
│   └── View Certificate
└── Submission Logs
    ├── View All Submissions
    ├── Filter by Status
    └── Retry Failed Submissions
```

---

## 10. Step-by-Step Implementation Guide

### Phase 1: Database & Core Infrastructure (Week 1)

1. **Create Migration**
   - Add FBR tables to schema
   - Add FBR fields to Sale table
   - Run migration

2. **Create FBR Module**
   ```bash
   # Backend
   cd backend/src
   mkdir -p fbr
   touch fbr/fbr.module.ts
   touch fbr/fbr.service.ts
   touch fbr/fbr.controller.ts
   touch fbr/fbr.dto.ts
   touch fbr/qr-code.service.ts
   ```

3. **Install Dependencies**
   ```bash
   npm install qrcode
   npm install @types/qrcode --save-dev
   npm install axios # If not already installed
   ```

4. **Create Base Services**
   - FbrService skeleton
   - QrCodeService
   - EncryptionService

### Phase 2: FBR API Integration (Week 2)

1. **Get API Credentials**
   - Contact PRAL or register on FBR IRIS Portal
   - Obtain Client ID and Client Secret
   - Get API endpoint URL
   - Get documentation

2. **Implement Authentication**
   - Token management
   - Token refresh logic
   - Error handling

3. **Implement Invoice Submission**
   - Map sale data to FBR format
   - Submit to FBR API
   - Handle response
   - Store FBR invoice number

4. **Test Integration**
   - Test with FBR sandbox/test environment
   - Verify invoice submission
   - Verify QR code generation

### Phase 3: Receipt Updates (Week 2-3)

1. **Update PDF Template**
   - Add FBR logo
   - Add "Integrated with FBR" text
   - Add registration number
   - Add FBR invoice number
   - Add QR code image
   - Update layout

2. **Update Thermal Template**
   - Same updates for thermal receipts

3. **Test Receipt Generation**
   - Generate test receipts
   - Verify QR code scans correctly
   - Verify all information displays

### Phase 4: Frontend Integration (Week 3)

1. **Create Configuration Page**
   - Settings > FBR Integration page
   - Form for API credentials
   - Test connection button
   - Enable/disable toggle

2. **Update Sales History**
   - Add FBR columns
   - Add retry button
   - Show status indicators

3. **Update POS UI**
   - Show FBR submission status
   - Display FBR invoice number
   - Handle errors gracefully

### Phase 5: Retry Mechanism (Week 3-4)

1. **Implement Retry Service**
   - Background job for retries
   - Exponential backoff
   - Max retry limits

2. **Create Cron Job**
   - Schedule retry job
   - Test retry logic

3. **Add Manual Retry**
   - Button in UI
   - Error display
   - Retry functionality

### Phase 6: Testing & Deployment (Week 4)

1. **End-to-End Testing**
   - Test complete flow
   - Test error scenarios
   - Test retry mechanism
   - Verify QR codes
   - Test with multiple locations

2. **Production Deployment**
   - Configure production credentials
   - Enable FBR integration
   - Monitor first few sales
   - Address any issues

3. **Training & Documentation**
   - Train staff
   - Create user guide
   - Document troubleshooting

---

## 11. Additional Considerations

### 11.1 Compliance

- **Data Privacy:** Ensure customer data is handled per FBR requirements
- **Audit Trail:** Log all FBR submissions for audit purposes
- **Backup:** Keep local copies of all invoices

### 11.2 Performance

- **Async Submission:** Consider making FBR submission async (after sale completes)
- **Queue System:** Use message queue for submissions (Redis/BullMQ)
- **Caching:** Cache access tokens to reduce API calls

### 11.3 Monitoring

- **Alerts:** Set up alerts for failed submissions
- **Dashboard:** Create dashboard for FBR submission statistics
- **Reports:** Generate reports for FBR compliance

### 11.4 Fallback Strategy

- **Offline Mode:** Plan for FBR API downtime
- **Queue Failed:** Queue failed submissions for later retry
- **Manual Export:** Allow manual export of invoices for batch submission

---

## 12. Estimated Costs

1. **Development Time:** 3-4 weeks
2. **PRAL Integration:** Free (if using PRAL)
3. **API Costs:** Free (FBR API is free)
4. **Testing:** FBR sandbox environment (free)
5. **Additional Infrastructure:** Minimal (only if using queue system)

---

## 13. Next Steps

1. **Contact PRAL or FBR** to get API credentials
2. **Review this plan** with your development team
3. **Create project tasks** based on phases
4. **Start with Phase 1** (Database setup)
5. **Test with FBR sandbox** before production

---

## 14. Resources

- **FBR IRIS Portal:** https://iris.fbr.gov.pk
- **PRAL Contact:** Available on FBR website
- **FBR FAQs:** https://fbr.gov.pk/faqs/173967/173969
- **Tax Asaan App:** For customer verification
- **SMS Verification:** Send invoice number to 9966

---

**End of Implementation Plan**

For questions or clarifications, refer to FBR documentation or contact PRAL.

