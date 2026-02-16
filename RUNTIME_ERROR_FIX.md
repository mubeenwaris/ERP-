# Runtime Error Fix: "Failed to fetch" on Login

## Issue
Frontend login fails with `TypeError: Failed to fetch` when trying to connect to backend.

## Root Cause
**Backend server is not running on port 5000.**

The frontend is configured to connect to `http://localhost:5000/api`, but the backend server is not currently running.

## Solution

### Step 1: Start the Backend Server

**Option A: Production Mode (Recommended for testing)**
```powershell
cd backend
npm run start:prod
```

**Option B: Development Mode (with hot reload)**
```powershell
cd backend
npm run start:dev
```

### Step 2: Verify Backend is Running

After starting, you should see:
```
🚀 Application is running on: http://localhost:5000
📚 Swagger documentation: http://localhost:5000/api/docs
```

Test the connection:
```powershell
# Test health endpoint
Invoke-WebRequest -Uri http://localhost:5000/api -UseBasicParsing

# Or open in browser
# http://localhost:5000/api/docs
```

### Step 3: Retry Login

Once the backend is running, the frontend login should work.

## Improvements Made

### Enhanced Error Handling
Updated `frontend/lib/auth-service.ts` to provide better error messages:

**Before:**
- Generic "Failed to fetch" error
- No indication of what went wrong

**After:**
- Clear error message: "Cannot connect to backend server at http://localhost:5000/api"
- Helpful instruction: "Please ensure the backend is running on port 5000"
- Better handling of network errors vs API errors

### Error Messages Now Include:
1. **Network errors** (backend not running):
   - Clear message about connection failure
   - Instructions to start backend

2. **API errors** (backend running but request failed):
   - Status code and status text
   - Parsed error messages from backend

3. **Response parsing errors**:
   - Fallback to status text if JSON parsing fails

## Verification Checklist

- [ ] Backend server is running (`npm run start:prod`)
- [ ] Backend responds on port 5000
- [ ] Health endpoint works: `http://localhost:5000/api`
- [ ] Swagger docs accessible: `http://localhost:5000/api/docs`
- [ ] Frontend can connect to backend
- [ ] Login works without "Failed to fetch" error

## Troubleshooting

### Port Already in Use
```powershell
# Find process using port 5000
Get-NetTCPConnection -LocalPort 5000 | Select-Object OwningProcess

# Kill the process
Stop-Process -Id <PID> -Force
```

### Backend Starts But Frontend Still Can't Connect

1. **Check CORS configuration:**
   - Verify `CORS_ORIGIN` in backend `.env` includes `http://localhost:3000`
   - Default is already set, but verify if using custom port

2. **Check environment variables:**
   - `NEXT_PUBLIC_API_URL` in frontend should be `http://localhost:5000/api`
   - Check `frontend/env.local` or `.env.local`

3. **Check browser console:**
   - Look for CORS errors
   - Check network tab for actual request/response

### Database Connection Issues
If backend starts but fails to connect to database:
- Ensure PostgreSQL is running
- Check `MASTER_DATABASE_URL` in backend `.env`
- Run migrations: `npm run master:deploy`

## Files Modified

1. `frontend/lib/auth-service.ts`
   - Enhanced error handling in `login()` method
   - Enhanced error handling in `register()` method
   - Better network error detection and messaging

2. `backend/START_BACKEND.md` (new)
   - Quick reference guide for starting backend

## Next Steps

1. Start the backend server
2. Verify it's running on port 5000
3. Test login from frontend
4. If issues persist, check browser console for detailed error messages

