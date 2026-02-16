# Phase-1 Swagger Testing Guide

## Overview
This guide provides comprehensive test cases for Phase-1 backend features using Swagger UI.

**Swagger URL:** `http://localhost:5000/api/docs`

---

## Prerequisites

### 1. Get Your Tenant Information
Before testing, you need to know your tenant credentials:

- **Tenant ID** (UUID): `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`
- **Short Tenant ID** (4-digit code): `8549` (example)
- **Subdomain** (if configured): `tenant1`
- **Admin Email**: `admin@example.com`
- **Admin Password**: `your-password`

### 2. Verify Backend is Running
```bash
curl http://localhost:5000/api/docs
```

---

## Test Suite 1: Authentication

### Test 1.1: Login with UUID Tenant ID ✅ PASS Expected
**Endpoint:** `POST /api/auth/login`

**Request Body:**
```json
{
  "email": "admin@example.com",
  "password": "your-password",
  "tenantId": "a1b2c3d4-e5f6-7890-abcd-ef1234567890"
}
```

**Expected Response:** `200 OK`
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "user-uuid",
    "name": "Admin User",
    "email": "admin@example.com",
    "role": "ADMIN",
    "tenantId": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
    "branding": {
      "name": "Your Company",
      "logoUrl": "/images/logo.png"
    }
  }
}
```

---

### Test 1.2: Login with Short Tenant ID ✅ PASS Expected
**Endpoint:** `POST /api/auth/login`

**Request Body:**
```json
{
  "email": "admin@example.com",
  "password": "your-password",
  "tenantId": "8549"
}
```

**Expected Response:** `200 OK` (same as Test 1.1)

---

### Test 1.3: Login with Subdomain ✅ PASS Expected
**Endpoint:** `POST /api/auth/login`

**Request Body:**
```json
{
  "email": "admin@example.com",
  "password": "your-password",
  "tenantId": "tenant1"
}
```

**Expected Response:** `200 OK` (same as Test 1.1)

---

### Test 1.4: Login without Tenant ID ❌ FAIL Expected
**Endpoint:** `POST /api/auth/login`

**Request Body:**
```json
{
  "email": "admin@example.com",
  "password": "your-password"
}
```

**Expected Response:** `400 Bad Request`
```json
{
  "statusCode": 400,
  "message": "Tenant ID is required for login. Provide it in the request body, X-Tenant-Id header, or use a tenant subdomain.",
  "error": "Bad Request"
}
```

---

### Test 1.5: Login with Invalid Tenant ID ❌ FAIL Expected
**Endpoint:** `POST /api/auth/login`

**Request Body:**
```json
{
  "email": "admin@example.com",
  "password": "your-password",
  "tenantId": "invalid-tenant-id"
}
```

**Expected Response:** `404 Not Found`
```json
{
  "statusCode": 404,
  "message": "Tenant not found",
  "error": "Not Found"
}
```

---

### Test 1.6: Login with Wrong Password ❌ FAIL Expected
**Endpoint:** `POST /api/auth/login`

**Request Body:**
```json
{
  "email": "admin@example.com",
  "password": "wrong-password",
  "tenantId": "8549"
}
```

**Expected Response:** `401 Unauthorized`
```json
{
  "statusCode": 401,
  "message": "Invalid email or password",
  "error": "Unauthorized"
}
```

---

### Test 1.7: Login with Wrong Email ❌ FAIL Expected
**Endpoint:** `POST /api/auth/login`

**Request Body:**
```json
{
  "email": "wrong@example.com",
  "password": "your-password",
  "tenantId": "8549"
}
```

**Expected Response:** `401 Unauthorized`
```json
{
  "statusCode": 401,
  "message": "Invalid email or password",
  "error": "Unauthorized"
}
```

---

### Test 1.8: Login with Inactive Tenant ❌ FAIL Expected
**Endpoint:** `POST /api/auth/login`

**Prerequisites:** Suspend tenant via super admin

**Request Body:**
```json
{
  "email": "admin@example.com",
  "password": "your-password",
  "tenantId": "suspended-tenant-id"
}
```

**Expected Response:** `401 Unauthorized`
```json
{
  "statusCode": 401,
  "message": "Tenant account is inactive or suspended",
  "error": "Unauthorized"
}
```

---

### Test 1.9: Get Profile with Valid Token ✅ PASS Expected
**Endpoint:** `GET /api/auth/profile`

**Headers:**
```
Authorization: Bearer <access_token_from_login>
```

**Expected Response:** `200 OK`
```json
{
  "id": "user-uuid",
  "email": "admin@example.com",
  "role": "ADMIN",
  "tenantId": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "iat": 1234567890,
  "exp": 1234567890
}
```

---

### Test 1.10: Get Profile without Token ❌ FAIL Expected
**Endpoint:** `GET /api/auth/profile`

**Headers:** (none)

**Expected Response:** `401 Unauthorized`
```json
{
  "statusCode": 401,
  "message": "Unauthorized",
  "error": "Unauthorized"
}
```

---

## Test Suite 2: Users Management

### Setup: Get Access Token
Before testing users endpoints, login and copy the `access_token`:

```bash
# Login first
POST /api/auth/login
# Copy the access_token from response
# Click "Authorize" button in Swagger UI
# Paste token (without "Bearer" prefix)
```

---

### Test 2.1: Create User with ADMIN Role ✅ PASS Expected
**Endpoint:** `POST /api/users`

**Headers:**
```
Authorization: Bearer <access_token>
```

**Request Body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "SecurePass123!",
  "role": "STAFF",
  "phone": "+1234567890",
  "status": "ACTIVE"
}
```

**Expected Response:** `201 Created`
```json
{
  "id": "new-user-uuid",
  "name": "John Doe",
  "email": "john@example.com",
  "role": "STAFF",
  "status": "ACTIVE",
  "phone": "+1234567890",
  "createdAt": "2026-01-13T10:00:00.000Z",
  "updatedAt": "2026-01-13T10:00:00.000Z"
}
```

---

### Test 2.2: Create User with Duplicate Email ❌ FAIL Expected
**Endpoint:** `POST /api/users`

**Request Body:**
```json
{
  "name": "Jane Doe",
  "email": "admin@example.com",
  "password": "SecurePass123!",
  "role": "STAFF"
}
```

**Expected Response:** `409 Conflict`
```json
{
  "statusCode": 409,
  "message": "A record with this email already exists",
  "error": "Conflict"
}
```

---

### Test 2.3: List All Users ✅ PASS Expected
**Endpoint:** `GET /api/users`

**Headers:**
```
Authorization: Bearer <access_token>
```

**Expected Response:** `200 OK`
```json
{
  "data": [
    {
      "id": "user-1-uuid",
      "name": "Admin User",
      "email": "admin@example.com",
      "role": "ADMIN",
      "status": "ACTIVE"
    },
    {
      "id": "user-2-uuid",
      "name": "John Doe",
      "email": "john@example.com",
      "role": "STAFF",
      "status": "ACTIVE"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 2,
    "totalPages": 1
  }
}
```

**Verification:** Only users from your tenant should be visible (tenant isolation)

---

### Test 2.4: Get User by ID ✅ PASS Expected
**Endpoint:** `GET /api/users/{id}`

**Headers:**
```
Authorization: Bearer <access_token>
```

**Expected Response:** `200 OK`
```json
{
  "id": "user-uuid",
  "name": "John Doe",
  "email": "john@example.com",
  "role": "STAFF",
  "status": "ACTIVE",
  "phone": "+1234567890",
  "createdAt": "2026-01-13T10:00:00.000Z",
  "updatedAt": "2026-01-13T10:00:00.000Z"
}
```

---

### Test 2.5: Update User ✅ PASS Expected
**Endpoint:** `PATCH /api/users/{id}`

**Headers:**
```
Authorization: Bearer <access_token>
```

**Request Body:**
```json
{
  "name": "John Updated",
  "phone": "+9876543210"
}
```

**Expected Response:** `200 OK`
```json
{
  "id": "user-uuid",
  "name": "John Updated",
  "email": "john@example.com",
  "phone": "+9876543210",
  "updatedAt": "2026-01-13T11:00:00.000Z"
}
```

---

### Test 2.6: Delete User ✅ PASS Expected
**Endpoint:** `DELETE /api/users/{id}`

**Headers:**
```
Authorization: Bearer <access_token>
```

**Expected Response:** `200 OK`
```json
{
  "message": "User deleted successfully"
}
```

---

## Test Suite 3: Permissions & Roles

### Test 3.1: List All Permissions ✅ PASS Expected
**Endpoint:** `GET /api/permissions`

**Headers:**
```
Authorization: Bearer <access_token>
```

**Expected Response:** `200 OK`
```json
{
  "data": [
    {
      "id": "perm-uuid-1",
      "name": "users.create",
      "description": "Create new users",
      "module": "users",
      "action": "create"
    },
    {
      "id": "perm-uuid-2",
      "name": "users.read",
      "description": "View users",
      "module": "users",
      "action": "read"
    }
  ]
}
```

---

### Test 3.2: Get Role Permissions ✅ PASS Expected
**Endpoint:** `GET /api/roles/ADMIN/permissions`

**Headers:**
```
Authorization: Bearer <access_token>
```

**Expected Response:** `200 OK`
```json
{
  "role": "ADMIN",
  "permissions": [
    {
      "id": "perm-uuid-1",
      "name": "users.create",
      "module": "users",
      "action": "create"
    },
    {
      "id": "perm-uuid-2",
      "name": "users.read",
      "module": "users",
      "action": "read"
    }
  ]
}
```

---

### Test 3.3: Create Custom Role ✅ PASS Expected
**Endpoint:** `POST /api/custom-roles`

**Headers:**
```
Authorization: Bearer <access_token>
```

**Request Body:**
```json
{
  "name": "Sales Manager",
  "description": "Can manage sales and customers",
  "permissionIds": ["perm-uuid-1", "perm-uuid-2"]
}
```

**Expected Response:** `201 Created`
```json
{
  "id": "custom-role-uuid",
  "name": "Sales Manager",
  "description": "Can manage sales and customers",
  "isActive": true,
  "createdAt": "2026-01-13T10:00:00.000Z"
}
```

---

## Test Suite 4: Tenant Isolation Verification

### Test 4.1: Verify Cross-Tenant Access is Blocked ❌ FAIL Expected

**Steps:**
1. Login as Tenant A user
2. Get user ID from Tenant B (via super admin or database)
3. Try to access Tenant B user

**Endpoint:** `GET /api/users/{tenant-b-user-id}`

**Headers:**
```
Authorization: Bearer <tenant-a-access-token>
```

**Expected Response:** `404 Not Found`
```json
{
  "statusCode": 404,
  "message": "User not found",
  "error": "Not Found"
}
```

**Verification:** User from Tenant A cannot see users from Tenant B

---

## Test Suite 5: Error Handling Verification

### Test 5.1: Verify No 500 Errors for Bad Input

All the following should return 4xx errors, NOT 500:

- ✅ Missing required fields → 400 Bad Request
- ✅ Invalid email format → 400 Bad Request
- ✅ Invalid UUID format → 400 Bad Request
- ✅ Duplicate unique field → 409 Conflict
- ✅ Record not found → 404 Not Found
- ✅ Unauthorized access → 401 Unauthorized
- ✅ Forbidden action → 403 Forbidden

---

## Troubleshooting

### Issue: "Tenant not found" error
**Solution:**
1. Verify tenant exists in master database
2. Check tenant ID is correct (UUID, short code, or subdomain)
3. Ensure tenant is active and not suspended

### Issue: "Invalid email or password" error
**Solution:**
1. Verify email is correct
2. Verify password is correct
3. Check user exists in tenant database
4. Ensure user status is ACTIVE

### Issue: "Unauthorized" error
**Solution:**
1. Check JWT token is valid
2. Verify token is not expired
3. Ensure token is passed in Authorization header
4. Format: `Authorization: Bearer <token>`

### Issue: "Forbidden" error
**Solution:**
1. Check user has required permissions
2. Verify user role has access to the endpoint
3. Check custom role permissions if applicable

---

## Success Criteria

Phase-1 is considered PASS if:

- ✅ All authentication tests pass
- ✅ Users CRUD operations work correctly
- ✅ Permissions and roles are properly enforced
- ✅ Tenant isolation is maintained
- ✅ No 500 errors for user input issues
- ✅ All error responses are appropriate (4xx for client errors)
- ✅ Audit logs are created for important actions

---

## Next Steps After Testing

1. Document any failed tests
2. Report bugs with request/response details
3. Verify audit logs in database
4. Test with multiple tenants
5. Test concurrent requests
6. Test with large datasets
7. Prepare for Phase-2 implementation
