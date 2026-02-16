# Runtime Error Fix: "cancelledOrders.map is not a function"

## Issue
Frontend crashes with `TypeError: cancelledOrders.map is not a function` when viewing cancelled purchase orders page.

## Root Cause
The `cancelledOrders` variable was not guaranteed to be an array. When the API returns an unexpected structure (e.g., error response, null, or different data format), `data?.data || []` might not result in an array if `data.data` is not undefined/null but also not an array.

## Solution

### Fixed Files

1. **`frontend/app/dashboard/purchases/cancelled/page.tsx`**
   - Changed from: `const cancelledOrders = data?.data || []`
   - Changed to: `const cancelledOrders = Array.isArray(data?.data) ? data.data : (Array.isArray(data) ? data : [])`
   - This ensures `cancelledOrders` is always an array, regardless of API response structure

2. **`frontend/app/dashboard/purchases/completed/page.tsx`**
   - Applied the same fix to prevent similar issues

3. **`frontend/app/dashboard/purchases/page.tsx`**
   - Applied the same fix to the main purchases page

### Why This Happens

The API response structure can vary:
- **Success**: `{ success: true, data: [...], meta: {...} }` (wrapped by ResponseInterceptor)
- **Error**: `{ success: false, message: "...", data: null }`
- **Different structure**: `{ data: {...} }` (object instead of array)
- **Network error**: `undefined` or `null`

The old code `data?.data || []` assumes:
- If `data.data` is falsy (null, undefined, false, 0, ""), use `[]`
- But if `data.data` is an object `{}` or string `""`, it's truthy but not an array

### The Fix

```typescript
// OLD (unsafe):
const cancelledOrders = data?.data || []

// NEW (safe):
const cancelledOrders = Array.isArray(data?.data) 
  ? data.data 
  : (Array.isArray(data) ? data : [])
```

This ensures:
1. If `data.data` is an array → use it
2. Else if `data` itself is an array → use it (fallback for different API structure)
3. Else → use empty array `[]`

## Testing

After the fix:
1. Navigate to `/dashboard/purchases/cancelled`
2. Page should load without crashing
3. If no cancelled orders exist, shows "No cancelled orders found"
4. If API returns error, shows error message instead of crashing

## Prevention

To prevent similar issues in other pages:

1. **Always validate arrays before using `.map()`:**
   ```typescript
   const items = Array.isArray(data?.data) ? data.data : []
   ```

2. **Use TypeScript types:**
   ```typescript
   interface ApiResponse<T> {
     data: T[]
     meta?: { total: number }
   }
   ```

3. **Add runtime checks:**
   ```typescript
   if (!Array.isArray(items)) {
     console.error('Expected array but got:', items)
     return []
   }
   ```

## Related Files

- `frontend/hooks/usePurchases.ts` - Hook that fetches purchase data
- `frontend/lib/api-client.ts` - API client with response interceptors
- `backend/src/common/interceptors/response.interceptor.ts` - Backend response wrapper

## Status

✅ **FIXED** - All purchase order pages now safely handle non-array responses.

