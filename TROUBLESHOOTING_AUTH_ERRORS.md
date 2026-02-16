# Troubleshooting Authentication & Tenant Context Errors

## 🔍 **Understanding the Errors**

Based on your backend logs, you're encountering three types of errors:

1. **401 Unauthorized - Missing Tenant Context**
   ```
   Missing tenant context for path: /api/products
   Tenant context required. Provide tenant ID in X-Tenant-Id header
   ```
   **Cause:** The `X-Tenant-Id` header is not being sent with API requests.

2. **403 Forbidden - Permission Denied**
   ```
   POST /api/products 403
   ```
   **Cause:** User doesn't have required permissions (likely not ADMIN role).

3. **409 Conflict - SKU Already Exists**
   ```
   SKU conflict: TEST-001 already exists
   ```
   **Status:** ✅ This is **EXPECTED BEHAVIOR** - validation is working correctly!

---

## 🛠️ **Step-by-Step Fix**

### **Step 1: Clear Browser Storage (CRITICAL)**

1. Open browser DevTools (F12)
2. Go to **Application** tab → **Local Storage** → `http://localhost:3000`
3. **Delete ALL keys**, especially:
   - `access_token`
   - `user`
   - `tenantId`
   - `authBypass` (if exists - **DELETE THIS**)
4. **Refresh the page** (Ctrl+R or F5)

### **Step 2: Verify Login Flow**

1. Navigate to: `http://localhost:3000/auth/login`
2. Enter credentials:
   - **Email:** `admin@inventory.com`
   - **Password:** `admin123`
   - **Tenant ID:** `8549`
3. Click **"Sign In"**
4. **Wait for redirect** to `/dashboard`

### **Step 3: Verify Storage After Login**

After successful login, check localStorage again:

1. Open DevTools (F12) → **Application** → **Local Storage**
2. You should see:
   - ✅ `access_token` - Should contain a JWT token (starts with `eyJ...`)
   - ✅ `user` - Should contain user object with `tenantId` field
   - ✅ `tenantId` - Should contain `"8549"` (or your tenant ID)

**If any of these are missing, login didn't complete properly!**

### **Step 4: Verify API Requests Include Headers**

1. Open DevTools (F12) → **Network** tab
2. Navigate to any page that makes API calls (e.g., Products page)
3. Click on a request to `/api/products` (or any API endpoint)
4. Go to **Headers** tab → **Request Headers**
5. **Verify you see:**
   ```
   Authorization: Bearer eyJ... (your token)
   X-Tenant-Id: 8549
   ```

**If `X-Tenant-Id` is missing:**
- The API client interceptor isn't working
- Check browser console for errors
- Verify `tenantId` exists in localStorage

**If `Authorization` is missing:**
- Token wasn't stored properly
- Re-login

### **Step 5: Check User Permissions**

If you're getting **403 Forbidden** errors:

1. Check the user's role in the database:
   ```bash
   docker exec -it inventory_db psql -U postgres -d inventory -c "SELECT id, email, role FROM users WHERE email = 'admin@inventory.com';"
   ```

2. **Expected:** Role should be `ADMIN` (not `STAFF`)

3. If role is `STAFF`, update it:
   ```bash
   docker exec -it inventory_db psql -U postgres -d inventory -c "UPDATE users SET role = 'ADMIN' WHERE email = 'admin@inventory.com';"
   ```

4. **Re-login** after updating role

---

## 🔧 **Common Issues & Solutions**

### **Issue 1: "Missing tenant context" (401) on every request**

**Symptoms:**
- All API calls return 401
- `X-Tenant-Id` header missing in Network tab

**Solutions:**

1. **Check localStorage:**
   ```javascript
   // In browser console (F12)
   console.log('Token:', localStorage.getItem('access_token'))
   console.log('TenantId:', localStorage.getItem('tenantId'))
   console.log('User:', localStorage.getItem('user'))
   ```

2. **If tenantId is missing:**
   - Re-login
   - Check that login response includes `user.tenantId`
   - Verify `authService.setTenantId()` is called after login

3. **If token is missing:**
   - Re-login
   - Check browser console for login errors
   - Verify API response includes `access_token`

4. **Clear cache and hard refresh:**
   - Press `Ctrl+Shift+R` (Windows) or `Cmd+Shift+R` (Mac)
   - Or: DevTools → Network tab → Check "Disable cache"

### **Issue 2: "403 Forbidden" errors**

**Symptoms:**
- Can login but can't create/update/delete
- Error: "Access denied. Required permissions: ..."

**Solutions:**

1. **Verify user role:**
   ```bash
   # Check user role
   docker exec -it inventory_db psql -U postgres -d inventory -c "SELECT email, role FROM users WHERE email = 'admin@inventory.com';"
   ```

2. **Update to ADMIN if needed:**
   ```bash
   docker exec -it inventory_db psql -U postgres -d inventory -c "UPDATE users SET role = 'ADMIN' WHERE email = 'admin@inventory.com';"
   ```

3. **Re-login** after role update

4. **Check permissions in database:**
   ```bash
   # List all permissions for user
   docker exec -it inventory_db psql -U postgres -d inventory -c "SELECT * FROM user_permissions WHERE user_id = (SELECT id FROM users WHERE email = 'admin@inventory.com');"
   ```

### **Issue 3: Login succeeds but requests still fail**

**Symptoms:**
- Login works, redirects to dashboard
- But API calls still return 401/403

**Solutions:**

1. **Check token expiration:**
   ```javascript
   // In browser console
   const token = localStorage.getItem('access_token')
   if (token) {
     const payload = JSON.parse(atob(token.split('.')[1]))
     console.log('Token expires:', new Date(payload.exp * 1000))
     console.log('Current time:', new Date())
   }
   ```

2. **Verify API client is using correct token:**
   - Check `frontend/lib/api-client.ts` - interceptor should add token
   - Check Network tab - Authorization header should be present

3. **Check CORS:**
   - Verify backend allows `http://localhost:3000`
   - Check backend logs for CORS errors

### **Issue 4: Token stored but not sent in requests**

**Symptoms:**
- Token exists in localStorage
- But Authorization header missing in requests

**Solutions:**

1. **Check API client interceptor:**
   - Open `frontend/lib/api-client.ts`
   - Verify interceptor is properly configured
   - Check for any errors in browser console

2. **Verify axios is working:**
   ```javascript
   // In browser console
   import { apiClient } from '@/lib/api-client'
   // Check if apiClient exists
   ```

3. **Check for multiple axios instances:**
   - Ensure you're using `apiClient` from `@/lib/api-client`
   - Not creating new axios instances elsewhere

---

## 🧪 **Quick Diagnostic Script**

Run this in your browser console (F12) after logging in:

```javascript
// Check authentication state
console.log('=== AUTHENTICATION DIAGNOSTICS ===')
console.log('Token:', localStorage.getItem('access_token') ? '✅ Present' : '❌ Missing')
console.log('TenantId:', localStorage.getItem('tenantId') || '❌ Missing')
console.log('User:', localStorage.getItem('user') ? '✅ Present' : '❌ Missing')

// Parse user object
const userStr = localStorage.getItem('user')
if (userStr) {
  try {
    const user = JSON.parse(userStr)
    console.log('User Role:', user.role)
    console.log('User TenantId:', user.tenantId)
  } catch (e) {
    console.error('Error parsing user:', e)
  }
}

// Check token validity
const token = localStorage.getItem('access_token')
if (token) {
  try {
    const parts = token.split('.')
    if (parts.length === 3) {
      const payload = JSON.parse(atob(parts[1]))
      console.log('Token expires:', new Date(payload.exp * 1000))
      console.log('Token valid:', Date.now() < payload.exp * 1000)
    }
  } catch (e) {
    console.error('Error parsing token:', e)
  }
}

// Test API call
fetch('http://localhost:5000/api/products', {
  headers: {
    'Authorization': `Bearer ${localStorage.getItem('access_token')}`,
    'X-Tenant-Id': localStorage.getItem('tenantId'),
  }
})
  .then(r => r.json())
  .then(data => console.log('✅ API Test Success:', data))
  .catch(err => console.error('❌ API Test Failed:', err))
```

---

## ✅ **Verification Checklist**

After following the steps above, verify:

- [ ] localStorage contains `access_token` (JWT token)
- [ ] localStorage contains `tenantId` (e.g., "8549")
- [ ] localStorage contains `user` (JSON object with role and tenantId)
- [ ] Network requests include `Authorization: Bearer <token>` header
- [ ] Network requests include `X-Tenant-Id: <tenantId>` header
- [ ] User role is `ADMIN` in database
- [ ] No 401 errors in Network tab
- [ ] No 403 errors in Network tab
- [ ] Can successfully create/read/update/delete resources

---

## 🚨 **If Still Not Working**

1. **Check backend logs:**
   ```bash
   docker logs inventory_backend --tail 50
   ```

2. **Check frontend console:**
   - Open DevTools (F12) → Console tab
   - Look for JavaScript errors

3. **Verify environment variables:**
   - Check `frontend/.env.local` or `.env`
   - Ensure `NEXT_PUBLIC_API_URL=http://localhost:5000/api`

4. **Restart containers:**
   ```bash
   docker-compose restart backend
   ```

5. **Check backend is running:**
   ```bash
   curl http://localhost:5000/api/health
   ```

---

## 📝 **Expected Behavior After Fix**

Once fixed, you should see:

1. ✅ Login redirects to `/dashboard`
2. ✅ API calls include both `Authorization` and `X-Tenant-Id` headers
3. ✅ Backend logs show successful requests (200/201 status)
4. ✅ Can create products, categories, UOMs, etc.
5. ✅ SKU uniqueness validation works (409 for duplicates)
6. ✅ Permission checks work (403 for unauthorized actions)

---

## 🎯 **Next Steps**

After fixing authentication:

1. Continue with **Test 0: Login** from `PHASE2_FRONTEND_TESTING_GUIDE.md`
2. Proceed with **Test 1.1: Create First UOM**
3. Follow the testing guide sequentially

Good luck! 🚀

