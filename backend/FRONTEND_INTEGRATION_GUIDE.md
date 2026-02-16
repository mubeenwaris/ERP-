# 🚀 Frontend Integration Guide - Phase 1

## Backend API Base URL
```
http://localhost:5000/api
```

## ✅ Pre-Integration Checklist

### 1. Backend Status
- ✅ Backend running on port 5000
- ✅ CORS enabled for `http://localhost:3000` (or your frontend URL)
- ✅ JWT authentication configured
- ✅ Swagger docs available at `http://localhost:5000/api/docs`

### 2. Environment Variables (Frontend)
Make sure your frontend has:
```env
VITE_API_BASE_URL=http://localhost:5000/api
# or
REACT_APP_API_BASE_URL=http://localhost:5000/api
# or
NEXT_PUBLIC_API_BASE_URL=http://localhost:5000/api
```

---

## 🔐 Authentication Flow

### Step 1: Register a New User

**Endpoint:** `POST /api/auth/register`

**Request:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123",
  "tenantId": "8549",
  "role": "STAFF"  // Optional: "ADMIN" or "STAFF"
}
```

**Success Response (201):**
```json
{
  "id": "user-uuid",
  "name": "John Doe",
  "email": "john@example.com",
  "role": "STAFF",
  "createdAt": "2026-01-14T08:54:06.046Z"
}
```

**Error Response (409) - Email already exists:**
```json
{
  "statusCode": 409,
  "message": "A user with this email already exists",
  "error": "Conflict"
}
```

### Step 2: Login

**Endpoint:** `POST /api/auth/login`

**Request:**
```json
{
  "email": "john@example.com",
  "password": "password123",
  "tenantId": "8549"
}
```

**Success Response (201):**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "user-uuid",
    "name": "John Doe",
    "email": "john@example.com",
    "role": "STAFF",
    "tenantId": "8549",
    "branding": {
      "name": "Malind Tech",
      "logoUrl": "/images/logo.png",
      "logoId": null,
      "updatedAt": null
    }
  }
}
```

**Error Responses:**
- **401 Unauthorized** - Invalid credentials
- **400 Bad Request** - Missing tenantId
- **404 Not Found** - Tenant not found

---

## 🔑 JWT Token Handling

### Token Storage
Store the `access_token` from login response:
```javascript
// After successful login
const response = await login(credentials);
localStorage.setItem('access_token', response.access_token);
localStorage.setItem('user', JSON.stringify(response.user));
```

### Token Usage
Include token in Authorization header for protected routes:
```javascript
headers: {
  'Authorization': `Bearer ${access_token}`,
  'Content-Type': 'application/json',
  'X-Tenant-Id': tenantId  // Optional: if not in JWT
}
```

### Token Expiration
- Default: 30 minutes (configurable via `JWT_EXPIRES_IN`)
- Implement token refresh or re-login when expired

---

## 🛡️ Protected Routes

### Example: Making Authenticated Requests

**JavaScript/TypeScript:**
```javascript
const token = localStorage.getItem('access_token');
const tenantId = JSON.parse(localStorage.getItem('user')).tenantId;

const response = await fetch('http://localhost:5000/api/users/me', {
  method: 'GET',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json',
    'X-Tenant-Id': tenantId  // Optional but recommended
  }
});

if (response.status === 401) {
  // Token expired or invalid - redirect to login
  localStorage.removeItem('access_token');
  localStorage.removeItem('user');
  window.location.href = '/login';
}
```

**Axios Example:**
```javascript
import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json'
  }
});

// Add token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  
  if (user.tenantId) {
    config.headers['X-Tenant-Id'] = user.tenantId;
  }
  
  return config;
});

// Handle 401 errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('access_token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);
```

---

## 📋 Available Phase 1 APIs

### Authentication
- ✅ `POST /api/auth/register` - Register new user
- ✅ `POST /api/auth/login` - Login user
- ✅ `GET /api/auth/branding` - Get tenant branding
- ✅ `POST /api/auth/branding` - Update tenant branding

### Users (Protected - Requires JWT)
- `GET /api/users` - List users (with filters)
- `GET /api/users/:id` - Get user by ID
- `GET /api/users/me` - Get current user profile
- `POST /api/users` - Create user
- `PUT /api/users/:id` - Update user
- `DELETE /api/users/:id` - Soft delete user
- `PUT /api/users/:id/status` - Update user status
- `PUT /api/users/:id/password` - Change password
- `PUT /api/users/:id/role` - Update user role
- `GET /api/users/:id/permissions` - Get user permissions

### Permissions (Protected - Requires JWT)
- `GET /api/permissions` - List all permissions
- `GET /api/permissions/modules` - Get permissions by module
- `GET /api/permissions/roles/:roleKey` - Get permissions for role
- `PUT /api/roles/:roleKey/permissions` - Update role permissions
- `GET /api/custom-roles` - List custom roles
- `POST /api/custom-roles` - Create custom role
- `PATCH /api/custom-roles/:id` - Update custom role
- `DELETE /api/custom-roles/:id` - Delete custom role

### Audit Logs (Protected - Requires JWT)
- `GET /api/audit-logs` - Get audit logs (with filters)

---

## 🧪 Testing Checklist

### ✅ Authentication Flow
- [ ] Register new user with unique email
- [ ] Register fails with duplicate email (409 error)
- [ ] Login with correct credentials (returns JWT)
- [ ] Login fails with wrong password (401 error)
- [ ] Login fails with wrong tenantId (404 error)

### ✅ Token Handling
- [ ] Token stored after login
- [ ] Token sent in Authorization header
- [ ] Protected route accessible with valid token
- [ ] Protected route returns 401 without token
- [ ] Protected route returns 401 with expired token
- [ ] Auto-redirect to login on 401

### ✅ User Management
- [ ] Get current user profile (`GET /api/users/me`)
- [ ] List users (with pagination)
- [ ] Create new user (if admin)
- [ ] Update user (if admin)
- [ ] Change password

### ✅ CORS & Headers
- [ ] CORS allows requests from frontend origin
- [ ] Authorization header accepted
- [ ] X-Tenant-Id header accepted (optional)
- [ ] Content-Type header set correctly

---

## 🐛 Common Issues & Solutions

### Issue 1: CORS Error
**Error:** `Access to fetch at 'http://localhost:5000/api' from origin 'http://localhost:3000' has been blocked by CORS policy`

**Solution:**
1. Check `CORS_ORIGIN` in backend `.env` includes your frontend URL
2. Default is `http://localhost:3000`
3. For multiple origins: `CORS_ORIGIN=http://localhost:3000,http://localhost:3001`

### Issue 2: 401 Unauthorized
**Error:** `401 Unauthorized` on protected routes

**Solutions:**
1. Check token is included: `Authorization: Bearer <token>`
2. Check token hasn't expired (30 min default)
3. Verify token format: `Bearer <token>` (with space)
4. Check tenantId matches the token's tenantId

### Issue 3: 404 Tenant Not Found
**Error:** `404 Tenant not found`

**Solution:**
1. Verify tenantId "8549" exists in master database
2. Check tenant is active (`isActive: true`)
3. Ensure tenantId is sent in request body or `X-Tenant-Id` header

### Issue 4: Token Expired
**Error:** `401 Unauthorized` after some time

**Solution:**
1. Implement token refresh logic
2. Or re-login when token expires
3. Check `JWT_EXPIRES_IN` setting (default: 30m)

---

## 📝 Example Frontend Code

### React Example (with Axios)

```typescript
// api/auth.ts
import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json'
  }
});

// Add token interceptor
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authAPI = {
  register: (data: RegisterData) => 
    api.post('/auth/register', data),
  
  login: (data: LoginData) => 
    api.post('/auth/login', data),
  
  getBranding: () => 
    api.get('/auth/branding'),
};

// hooks/useAuth.ts
export const useAuth = () => {
  const login = async (email: string, password: string, tenantId: string) => {
    const response = await authAPI.login({ email, password, tenantId });
    localStorage.setItem('access_token', response.data.access_token);
    localStorage.setItem('user', JSON.stringify(response.data.user));
    return response.data;
  };

  const logout = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('user');
  };

  const isAuthenticated = () => {
    return !!localStorage.getItem('access_token');
  };

  return { login, logout, isAuthenticated };
};
```

---

## 🎯 Next Steps After Integration

1. ✅ Test all authentication flows
2. ✅ Verify protected routes work
3. ✅ Test user management APIs
4. ✅ Verify error handling
5. ✅ Test with different user roles (ADMIN vs STAFF)
6. ✅ Proceed to Phase 2 (Master Data APIs)

---

## 📞 Support

If you encounter issues:
1. Check backend logs: `docker logs inventory_backend`
2. Check Swagger docs: `http://localhost:5000/api/docs`
3. Verify CORS configuration
4. Verify JWT token format
5. Check network tab in browser DevTools

