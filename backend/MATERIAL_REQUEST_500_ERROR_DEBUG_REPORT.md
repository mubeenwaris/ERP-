# Material Request 500 Error - Debug Report

**Date:** 2026-01-21  
**Issue:** POST /api/material-requests returns 500 Internal Server Error  
**Status:** 🔍 **ENHANCED LOGGING DEPLOYED - AWAITING TEST**

---

## 🔧 FIXES APPLIED

### 1. Enhanced Error Logging
**Problem:** `console.error` logs were not appearing in Docker logs  
**Fix:** Replaced all `console.error` with `this.logger.error` using NestJS Logger  
**Files Modified:**
- `material-requests.controller.ts`
- `material-requests.service.ts`
- `material-requests.repository.ts`
- `http-exception.filter.ts`

**Result:** All errors will now be visible in Docker logs with full stack traces

### 2. Improved Exception Filter
**Problem:** Exception filter was not logging full error details  
**Fix:** Added full exception details including:
- Exception name
- Exception message
- Full stack trace
- Request body
- User context

### 3. Type Safety Fix
**Problem:** `requestedQuantity` type conversion  
**Fix:** Changed from `Number()` to `parseFloat()` for better Float handling

---

## 📋 NEXT STEPS FOR DEBUGGING

1. **Submit a material request from the frontend**
2. **Check Docker logs immediately:**
   ```bash
   docker-compose logs backend --tail 100 --follow
   ```
3. **Look for these log markers:**
   - `[MATERIAL-REQUEST-CONTROLLER]` - Shows incoming request
   - `[MATERIAL-REQUEST-SERVICE]` - Shows service processing
   - `[MATERIAL-REQUEST-REPOSITORY]` - Shows database operation
   - `[AllExceptionsFilter]` - Shows final error details

---

## 🔍 EXPECTED LOG OUTPUT

When you submit a request, you should now see:

```
[MATERIAL-REQUEST-CONTROLLER] Received create request: { ... }
[MATERIAL-REQUEST-SERVICE] Starting create: { ... }
[MATERIAL-REQUEST-REPOSITORY] Starting create: { ... }
[MATERIAL-REQUEST-REPOSITORY] Extracted data: { ... }
[MATERIAL-REQUEST-REPOSITORY] Final Prisma payload: { ... }
[MATERIAL-REQUEST-REPOSITORY] Prisma create error: { ... }  <-- THIS WILL SHOW THE EXACT ERROR
[AllExceptionsFilter] POST /api/material-requests { ... }  <-- FULL ERROR DETAILS
```

---

## 🎯 ROOT CAUSE ANALYSIS (Pending)

Once you submit a request, the logs will reveal:
1. **Validation errors** - DTO mismatch, missing fields
2. **Database errors** - Constraint violations, FK failures
3. **Type errors** - Enum mismatches, type conversions
4. **Null/undefined errors** - Missing required fields

---

## ✅ VERIFICATION CHECKLIST

- [x] Enhanced logging deployed
- [x] Exception filter improved
- [x] Type safety fixes applied
- [x] Backend rebuilt and restarted
- [ ] **AWAITING: User to submit request and share logs**

---

**Action Required:** Please submit a material request and share the Docker logs output so we can identify the exact root cause.

