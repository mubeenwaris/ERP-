# Production Login Issue - Complete Fix Guide

## Problem Summary

Users cannot login to production with error:
- **Frontend**: `Login failed: Error: Login failed: Unknown error`
- **Backend**: `Tenant not found: 8549`
- **Database**: `The table 'public.hr_tax_rules' does not exist`

## Root Cause Analysis

1. **Missing Tenant**: Tenant ID `8549` doesn't exist in master database
2. **Incomplete Database**: Missing `hr_tax_rules` table in tenant database
3. **Failed Tenant Resolution**: `TenantResolverService` cannot resolve tenant ID

## Immediate Fix Steps

### Step 1: Diagnose the Issue
```bash
# Check what tenants exist in master database
node check-production-tenants.js

# Verify users exist in tenant database
node verify-tenant-users.js
```

### Step 2: Fix the Missing Tenant
```bash
# Create missing tenant 8549 and fix database tables
node fix-production-login.js
```

### Step 3: Verify Users
```bash
# Check if users exist and get correct credentials
node verify-tenant-users.js
```

### Step 4: Test Login
After running the fixes, try logging in with:
- **Tenant ID**: `8549`
- **Email**: Check output from `verify-tenant-users.js`
- **Password**: Check output from `verify-tenant-users.js`

## Long-term Prevention

### Regular Health Monitoring
```bash
# Run health check regularly
node production-health-check.js

# Set up automated monitoring (cron job)
*/5 * * * * cd /app && node production-health-check.js
```

### Environment Variables Required
Ensure these are set in production:
```env
MASTER_DATABASE_URL=postgresql://user:pass@host:port/master_db
DATABASE_URL=postgresql://user:pass@host:port/tenant_db
```

### Database Setup Verification
```bash
# Master database
npx prisma db push --schema=./prisma/master/schema.prisma
npm run seed:master

# Tenant database  
npx prisma db push
npm run seed
```

## Scripts Created

1. **check-production-tenants.js** - Diagnoses tenant existence
2. **fix-production-login.js** - Creates missing tenant and fixes tables
3. **verify-tenant-users.js** - Checks user existence and credentials
4. **production-health-check.js** - Ongoing monitoring and prevention

## Common Issues & Solutions

### Issue: "Tenant not found"
**Solution**: Run `node fix-production-login.js`

### Issue: "hr_tax_rules table does not exist"  
**Solution**: Run `node fix-production-login.js` (includes table creation)

### Issue: "No users found"
**Solution**: Run `npm run seed` or create users via admin interface

### Issue: Database connection errors
**Solution**: Check environment variables and database connectivity

## Testing After Fix

1. **Health Check**: `node production-health-check.js` should show all green
2. **Login Test**: Try login with tenant ID `8549`
3. **API Test**: Check `/api/hr/config/tax-rules` returns 200 instead of 500
4. **User Test**: Verify user can access dashboard and features

## Monitoring Setup

Add these endpoints to your monitoring:
- `/api/health` - Basic health check
- `/api/health/tenant-resolution` - Tenant resolution check  
- `/api/health/database` - Database connectivity check

## Emergency Recovery

If all else fails:
```bash
# Complete reset (CAUTION: Deletes data)
npm run db:reset:master
npm run db:reset
npm run seed:master  
npm run seed
node fix-production-login.js
```

## Support

If issues persist:
1. Check Railway logs for specific error messages
2. Verify environment variables in Railway dashboard
3. Ensure database URLs are correct and accessible
4. Run health check script for detailed diagnosis

## Prevention Checklist

- [ ] Master database seeded with tenants
- [ ] Tenant databases have required tables
- [ ] Users exist in tenant databases
- [ ] Environment variables correctly set
- [ ] Health monitoring configured
- [ ] Regular backups configured
- [ ] Alert system setup for critical failures

---

**Created**: 2026-03-19  
**Purpose**: Fix production login issues and prevent recurrence  
**Impact**: Restores user access and system reliability
