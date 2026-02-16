# ✅ Frontend Integration Test Checklist

## 🎯 Quick Test Sequence

### Test 1: Backend Health Check
```bash
# Check if backend is running
curl http://localhost:5000/api/docs
# Should return HTML (Swagger UI)
```

### Test 2: Register New User
```javascript
// Test in browser console or Postman
fetch('http://localhost:5000/api/auth/register', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    name: 'Test User',
    email: 'test@example.com',
    password: 'test123',
    tenantId: '8549',
    role: 'STAFF'
  })
})
.then(res => res.json())
.then(data => console.log('Register:', data))
.catch(err => console.error('Error:', err));
```

**Expected:** 201 Created with user object (or 409 if email exists)

### Test 3: Login
```javascript
fetch('http://localhost:5000/api/auth/login', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    email: 'test@example.com',
    password: 'test123',
    tenantId: '8549'
  })
})
.then(res => res.json())
.then(data => {
  console.log('Login Success:', data);
  // Store token
  localStorage.setItem('token', data.access_token);
  localStorage.setItem('user', JSON.stringify(data.user));
})
.catch(err => console.error('Error:', err));
```

**Expected:** 201 Created with `access_token` and `user` object

### Test 4: Protected Route (Get Current User)
```javascript
const token = localStorage.getItem('token');
const user = JSON.parse(localStorage.getItem('user'));

fetch('http://localhost:5000/api/users/me', {
  method: 'GET',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json',
    'X-Tenant-Id': user.tenantId
  }
})
.then(res => res.json())
.then(data => console.log('Current User:', data))
.catch(err => console.error('Error:', err));
```

**Expected:** 200 OK with user profile (or 401 if token invalid)

### Test 5: Test Without Token (Should Fail)
```javascript
fetch('http://localhost:5000/api/users/me', {
  method: 'GET',
  headers: {
    'Content-Type': 'application/json'
  }
})
.then(res => res.json())
.then(data => console.log('Response:', data))
.catch(err => console.error('Error:', err));
```

**Expected:** 401 Unauthorized

---

## 🔍 Frontend Integration Points

### 1. API Client Setup
```typescript
// api/client.ts
const API_BASE_URL = 'http://localhost:5000/api';

export const apiClient = {
  async request(endpoint: string, options: RequestInit = {}) {
    const token = localStorage.getItem('access_token');
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
    };
    
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    
    if (user.tenantId) {
      headers['X-Tenant-Id'] = user.tenantId;
    }
    
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });
    
    if (response.status === 401) {
      // Token expired - redirect to login
      localStorage.removeItem('access_token');
      localStorage.removeItem('user');
      window.location.href = '/login';
      throw new Error('Unauthorized');
    }
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Request failed');
    }
    
    return response.json();
  }
};
```

### 2. Auth Service
```typescript
// services/auth.service.ts
export const authService = {
  async register(data: RegisterData) {
    return apiClient.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
  
  async login(email: string, password: string, tenantId: string) {
    const response = await apiClient.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password, tenantId }),
    });
    
    // Store token and user
    localStorage.setItem('access_token', response.access_token);
    localStorage.setItem('user', JSON.stringify(response.user));
    
    return response;
  },
  
  async logout() {
    localStorage.removeItem('access_token');
    localStorage.removeItem('user');
  },
  
  isAuthenticated(): boolean {
    return !!localStorage.getItem('access_token');
  },
  
  getCurrentUser() {
    const userStr = localStorage.getItem('user');
    return userStr ? JSON.parse(userStr) : null;
  }
};
```

### 3. User Service
```typescript
// services/user.service.ts
export const userService = {
  async getCurrentUser() {
    return apiClient.request('/users/me');
  },
  
  async getUsers(filters?: UserFilters) {
    const query = new URLSearchParams(filters as any).toString();
    return apiClient.request(`/users?${query}`);
  },
  
  async getUserById(id: string) {
    return apiClient.request(`/users/${id}`);
  },
  
  async createUser(data: CreateUserData) {
    return apiClient.request('/users', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
  
  async updateUser(id: string, data: UpdateUserData) {
    return apiClient.request(`/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }
};
```

---

## 🚨 Common Integration Issues

### Issue: CORS Error
**Symptom:** Browser console shows CORS policy error

**Fix:**
1. Verify frontend URL matches `CORS_ORIGIN` in backend
2. Default: `http://localhost:3000`
3. Update `docker-compose.yml` if needed:
   ```yaml
   CORS_ORIGIN: http://localhost:3000,http://localhost:5173
   ```
4. Restart backend: `docker-compose restart backend`

### Issue: 401 on Protected Routes
**Symptom:** Getting 401 even with token

**Check:**
1. Token format: `Bearer <token>` (with space)
2. Header name: `Authorization` (not `authorization`)
3. Token not expired (30 min default)
4. Token stored correctly in localStorage

### Issue: Token Not Persisting
**Symptom:** User logged out on page refresh

**Fix:**
1. Store token in localStorage (not sessionStorage)
2. Check browser localStorage is enabled
3. Verify token is saved after login

### Issue: Tenant ID Missing
**Symptom:** 404 Tenant not found

**Fix:**
1. Include `tenantId` in login request
2. Store `tenantId` from login response
3. Include in `X-Tenant-Id` header (optional but recommended)

---

## ✅ Success Criteria

Before moving to Phase 2, verify:

- [ ] ✅ User can register with new email
- [ ] ✅ Registration fails gracefully with duplicate email (409)
- [ ] ✅ User can login with registered credentials
- [ ] ✅ Login returns JWT token
- [ ] ✅ Token is stored in localStorage
- [ ] ✅ Protected routes work with token
- [ ] ✅ 401 redirects to login
- [ ] ✅ CORS works from frontend
- [ ] ✅ User profile can be fetched
- [ ] ✅ Error messages are user-friendly

---

## 📞 Next Steps

Once all tests pass:
1. ✅ Integrate with your frontend framework
2. ✅ Create login/register UI
3. ✅ Implement protected route guards
4. ✅ Add error handling
5. ✅ Test with real users
6. ✅ Proceed to Phase 2

