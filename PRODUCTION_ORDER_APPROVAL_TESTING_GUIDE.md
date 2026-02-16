# Production Order Approval Workflow - Testing Guide

## Quick Start Testing

### 1. Backend Verification

```bash
# Verify backend builds successfully
cd backend
npm run build

# Expected: ✅ Build successful, no TypeScript errors
```

**Key Changes to Verify:**
- [x] APPROVED status exists in ProductionOrderStatus enum
- [x] Status transitions allow: DRAFT → APPROVED → PLANNED
- [x] updateStatus() includes auto-Material Request creation logic

---

## End-to-End Workflow Test

### Step 1: Create Production Order

1. Navigate to: **Dashboard → Factory → Production Orders**
2. Click **"Create Production Order"** button
3. Fill in required fields:
   - Title: `Test PO - Approval Workflow`
   - Product: Select any product with materials
   - Plant: Select a plant
   - Quantity: 100
   - Priority: MEDIUM
   - Dates: Set start and end dates
4. Click **"Create"**

**Expected Result:**
- ✅ Order created with status **DRAFT** (gray badge)
- ✅ Approve button visible in the header

---

### Step 2: Approve Production Order

1. Open the newly created Production Order details page
2. Click the **"Approve Order"** button (green button with checkmark icon)

**Expected Result:**
- ✅ Status changes to **APPROVED** (green badge)
- ✅ Approve button disappears
- ✅ Plan Order button appears (blue button with play icon)
- ✅ Backend automatically creates Material Request

**Verification:**
```bash
# Check database for auto-created Material Request
# The MR should:
# - Be linked to the Production Order ID
# - Have status = APPROVED
# - Contain all required materials from the Production Order
# - Have type = PRODUCTION
```

---

### Step 3: Verify Auto-Created Material Request

1. Navigate to: **Dashboard → Factory → Material Requests**
2. Look for a Material Request with:
   - Title: `Materials for [Product Name]`
   - Status: **APPROVED** (green badge)
   - Linked to Production Order (check description or linkedOrderId)

**Expected Result:**
- ✅ Material Request exists
- ✅ All materials from Production Order are included
- ✅ Quantities match Production Order requirements
- ✅ Status is APPROVED (pre-approved)
- ✅ Created date is recent (current time)

---

### Step 4: Plan Production Order

1. Return to the Production Order details page
2. Click the **"Plan Order"** button

**Expected Result:**
- ✅ Status changes to **PLANNED** (blue badge)
- ✅ Plan Order button disappears
- ✅ Start Production button appears (green button with play icon)

---

### Step 5: Create Material Transfer from Material Request

1. Navigate to: **Dashboard → Factory → Material Transfers**
2. Click **"Create Material Transfer"**
3. Select the Source:
   - Source Type: **Material Request**
   - Material Request: Select the auto-created one
   - Click **"Load Items"**

**Expected Result:**
- ✅ All materials auto-populate from Material Request
- ✅ Quantities are pre-filled
- ✅ No manual material selection needed

---

## Database Verification

If you have database access, verify:

```sql
-- Check Production Order status
SELECT id, status FROM production_orders 
WHERE status = 'APPROVED' 
LIMIT 1;

-- Check auto-created Material Request
SELECT id, title, status, production_order_id 
FROM material_requests 
WHERE description LIKE 'Auto-created%' 
ORDER BY created_at DESC 
LIMIT 1;

-- Check Material Request Items
SELECT mri.id, mri.material_id, mri.requested_quantity, mri.approved_quantity
FROM material_request_items mri
WHERE mri.material_request_id = '[MR_ID_FROM_ABOVE]';
```

---

## Log Verification

Check backend logs for success messages:

```
Auto-created Material Request [MR_ID] for Production Order [PO_ID]
```

---

## Error Scenarios to Test

### Scenario 1: Production Order with No Materials
1. Create a Production Order without any materials
2. Click Approve
**Expected:** 
- ✅ Status changes to APPROVED
- ✅ No Material Request created (no materials to request)
- ✅ Approves successfully

### Scenario 2: Permission Check
1. Log in as a user WITHOUT `production-orders.update` permission
2. Navigate to Production Order details
**Expected:**
- ✅ Approve button is disabled or hidden
- ✅ Cannot click Approve button

### Scenario 3: Approval Failure Handling
1. Simulate a database error during Material Request creation
**Expected:**
- ✅ Production Order approval still succeeds
- ✅ Status changes to APPROVED
- ✅ Warning logged about MR creation failure
- ✅ No approval is blocked

---

## UI Verification Checklist

- [ ] **Status Badges**
  - DRAFT: Gray color
  - APPROVED: Green color ✅ NEW
  - PLANNED: Blue color
  - IN_PROGRESS: Yellow color
  - COMPLETED: Green color
  - CANCELLED: Red color

- [ ] **Buttons Visibility**
  - DRAFT status: Show "Approve Order" button ✅ NEW
  - APPROVED status: Show "Plan Order" button ✅ NEW
  - PLANNED status: Show "Start Production" button
  - IN_PROGRESS status: Show "Complete Production" button

- [ ] **Button Behavior**
  - Buttons are disabled while request is in progress
  - Buttons respect permission checks
  - Clicking button triggers correct action

---

## Performance Notes

- Material Request creation happens synchronously during approval
- Expected time: < 1 second (usually ~100-200ms)
- No blocking operations

---

## Rollback Instructions

If you need to rollback the changes:

```bash
# Backend
git checkout backend/src/production-orders/dto/production-order.dto.ts
git checkout backend/src/production-orders/production-orders.service.ts

# Frontend
git checkout frontend/app/dashboard/factory/production-orders/[id]/page.tsx

# Rebuild
cd backend && npm run build
cd ../frontend && npm run build
```

---

## Success Criteria

All of the following should be true:

- ✅ Backend builds without errors
- ✅ Production Order can be created in DRAFT status
- ✅ Approve button visible and clickable
- ✅ Status changes to APPROVED
- ✅ Material Request automatically created with correct materials
- ✅ Material Request is pre-approved (status = APPROVED)
- ✅ Plan button appears after approval
- ✅ Can create Material Transfer from auto-created Material Request
- ✅ All materials pre-populate in Material Transfer
- ✅ Status transitions work: DRAFT → APPROVED → PLANNED → IN_PROGRESS → COMPLETED

---

## Support

If you encounter issues:

1. Check backend logs for error messages
2. Verify database has latest schema
3. Confirm all TypeScript changes were applied
4. Clear browser cache (Ctrl+Shift+Delete)
5. Rebuild both backend and frontend

---

**Testing Status:** Ready for E2E Testing ✅
