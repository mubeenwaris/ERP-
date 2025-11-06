# Multi-Tenant Implementation Plan
## Separate Database Per Tenant - Option 2

**Project:** Inventory Management System - Multi-Tenant SaaS
**Approach:** Separate PostgreSQL Database Per Tenant
**Date:** Implementation Plan

---

## 📋 Table of Contents

1. [Overview](#overview)
2. [Phase 1: Master Database Setup](#phase-1-master-database-setup)
3. [Phase 2: Core Multi-Tenant Infrastructure](#phase-2-core-multi-tenant-infrastructure)
4. [Phase 3: Tenant Management Backend](#phase-3-tenant-management-backend)
5. [Phase 4: Update Existing Services](#phase-4-update-existing-services)
6. [Phase 5: Authentication & Authorization](#phase-5-authentication--authorization)
7. [Phase 6: Super Admin Panel Frontend](#phase-6-super-admin-panel-frontend)
8. [Phase 7: Testing & Migration](#phase-7-testing--migration)
9. [Phase 8: Deployment & Operations](#phase-8-deployment--operations)

---

## 🎯 Overview

### Current System Analysis
- **Backend:** NestJS with Prisma ORM
- **Database:** PostgreSQL (single tenant currently)
- **Modules:** 20+ modules (Products, POS, Purchases, Customers, etc.)
- **Authentication:** JWT with ADMIN/STAFF roles
- **Frontend:** Next.js

### Target Architecture
- **Master Database:** Stores tenant metadata, subscriptions, payments
- **Tenant Databases:** One PostgreSQL database per business tenant
- **Dynamic Connection:** Switch database connections based on tenant
- **Super Admin Panel:** Manage all tenants from one interface

---

## 📦 Phase 1: Master Database Setup

### 1.1 Create Master Database
**Goal:** Set up separate database for tenant metadata

**Tasks:**
1. Create new PostgreSQL database: `inventory_master`
2. Create `.env` entry: `MASTER_DATABASE_URL`
3. Create separate Prisma schema for master database: `prisma/master.schema.prisma`

**Files to Create:**
- `backend/prisma/master.schema.prisma`
- `backend/.env` (add MASTER_DATABASE_URL)

**Master Schema Models:**
- `Tenant` - Business/tenant information
- `Subscription` - Subscription plans and status
- `Payment` - Payment history
- `SuperAdminUser` - Super admin accounts
- `TenantMigration` - Track migrations per tenant

**Estimated Time:** 2-3 hours

---

### 1.2 Create Master Database Migrations
**Goal:** Set up master database schema

**Tasks:**
1. Create migration scripts for master database
2. Run initial migration
3. Seed super admin user

**Files to Create:**
- `backend/prisma/master/migrations/`
- `backend/prisma/master/seed.ts`

**Estimated Time:** 1-2 hours

---

## 🔧 Phase 2: Core Multi-Tenant Infrastructure

### 2.1 Multi-Tenant Prisma Service
**Goal:** Create service that manages dynamic database connections

**Tasks:**
1. Create `MultiTenantPrismaService`
2. Implement connection caching
3. Implement connection pooling
4. Add encryption for database URLs

**Files to Create:**
- `backend/src/prisma/multi-tenant-prisma.service.ts`
- `backend/src/prisma/multi-tenant-prisma.module.ts`
- `backend/src/prisma/encryption.service.ts`

**Key Features:**
- Cache Prisma clients per tenant
- Auto-disconnect on tenant suspend
- Connection pooling management
- Error handling and retry logic

**Estimated Time:** 4-6 hours

---

### 2.2 Tenant Context Middleware
**Goal:** Identify tenant and attach correct database to request

**Tasks:**
1. Create `TenantContextMiddleware`
2. Extract tenant ID from JWT token
3. Extract tenant ID from subdomain (optional)
4. Extract tenant ID from header (for API calls)
5. Attach tenant client to request object

**Files to Create:**
- `backend/src/common/middleware/tenant-context.middleware.ts`
- `backend/src/common/decorators/tenant-client.decorator.ts`

**Key Features:**
- Multiple tenant identification methods
- Super admin override capability
- Error handling for missing/invalid tenants

**Estimated Time:** 3-4 hours

---

### 2.3 Tenant Creation Service
**Goal:** Automate tenant database creation and setup

**Tasks:**
1. Create `TenantCreationService`
2. Implement PostgreSQL database creation
3. Implement automatic migration execution
4. Implement initial data seeding
5. Implement admin user creation
6. Add rollback mechanism

**Files to Create:**
- `backend/src/tenants/tenant-creation.service.ts`
- `backend/src/tenants/database-creation.service.ts`
- `backend/src/tenants/tenant-seed.service.ts`

**Key Features:**
- Generate unique database names
- Create PostgreSQL database via CLI
- Run Prisma migrations on new database
- Seed default data (categories, UOMs, etc.)
- Create tenant admin user
- Error handling and cleanup

**Estimated Time:** 6-8 hours

---

### 2.4 Update App Module
**Goal:** Integrate multi-tenant infrastructure

**Tasks:**
1. Replace PrismaModule with MultiTenantPrismaModule
2. Register TenantContextMiddleware
3. Update module imports

**Files to Modify:**
- `backend/src/app.module.ts`

**Estimated Time:** 1 hour

---

## 🏢 Phase 3: Tenant Management Backend

### 3.1 Tenant Module
**Goal:** CRUD operations for tenants

**Tasks:**
1. Create Tenant module, service, controller
2. Implement tenant CRUD operations
3. Implement tenant activation/suspension
4. Implement tenant deletion with cleanup

**Files to Create:**
- `backend/src/tenants/tenants.module.ts`
- `backend/src/tenants/tenants.service.ts`
- `backend/src/tenants/tenants.controller.ts`
- `backend/src/tenants/dto/create-tenant.dto.ts`
- `backend/src/tenants/dto/update-tenant.dto.ts`

**Endpoints:**
- `POST /api/admin/tenants` - Create tenant
- `GET /api/admin/tenants` - List all tenants
- `GET /api/admin/tenants/:id` - Get tenant details
- `PUT /api/admin/tenants/:id` - Update tenant
- `DELETE /api/admin/tenants/:id` - Delete tenant
- `POST /api/admin/tenants/:id/suspend` - Suspend tenant
- `POST /api/admin/tenants/:id/activate` - Activate tenant

**Estimated Time:** 4-5 hours

---

### 3.2 Subscription Module
**Goal:** Manage tenant subscriptions

**Tasks:**
1. Create Subscription module, service, controller
2. Implement subscription creation
3. Implement subscription renewal
4. Implement expiration checking

**Files to Create:**
- `backend/src/subscriptions/subscriptions.module.ts`
- `backend/src/subscriptions/subscriptions.service.ts`
- `backend/src/subscriptions/subscriptions.controller.ts`
- `backend/src/subscriptions/dto/create-subscription.dto.ts`

**Endpoints:**
- `POST /api/admin/subscriptions` - Create subscription
- `GET /api/admin/subscriptions` - List subscriptions
- `GET /api/admin/subscriptions/:id` - Get subscription
- `PUT /api/admin/subscriptions/:id` - Update subscription
- `POST /api/admin/subscriptions/:id/renew` - Renew subscription

**Estimated Time:** 3-4 hours

---

### 3.3 Payment Module
**Goal:** Track payments for subscriptions

**Tasks:**
1. Create Payment module, service, controller
2. Implement payment recording
3. Implement payment status updates
4. Implement payment history

**Files to Create:**
- `backend/src/payments/payments.module.ts`
- `backend/src/payments/payments.service.ts`
- `backend/src/payments/payments.controller.ts`
- `backend/src/payments/dto/create-payment.dto.ts`

**Endpoints:**
- `POST /api/admin/payments` - Record payment
- `GET /api/admin/payments` - List payments
- `GET /api/admin/payments/:id` - Get payment
- `PUT /api/admin/payments/:id/status` - Update payment status

**Estimated Time:** 3-4 hours

---

### 3.4 Super Admin Module
**Goal:** Super admin authentication and management

**Tasks:**
1. Create SuperAdmin module
2. Implement super admin authentication
3. Implement super admin JWT strategy
4. Create super admin guards

**Files to Create:**
- `backend/src/super-admin/super-admin.module.ts`
- `backend/src/super-admin/super-admin.service.ts`
- `backend/src/super-admin/super-admin.controller.ts`
- `backend/src/super-admin/auth/super-admin-auth.service.ts`
- `backend/src/super-admin/auth/super-admin-jwt.strategy.ts`
- `backend/src/super-admin/guards/super-admin.guard.ts`

**Endpoints:**
- `POST /api/super-admin/login` - Super admin login
- `GET /api/super-admin/me` - Get current super admin

**Estimated Time:** 3-4 hours

---

### 3.5 Analytics & Reporting Module
**Goal:** Provide analytics for super admin

**Tasks:**
1. Create Analytics module
2. Implement tenant statistics
3. Implement revenue reporting
4. Implement usage metrics

**Files to Create:**
- `backend/src/analytics/analytics.module.ts`
- `backend/src/analytics/analytics.service.ts`
- `backend/src/analytics/analytics.controller.ts`

**Endpoints:**
- `GET /api/admin/analytics/overview` - Dashboard overview
- `GET /api/admin/analytics/revenue` - Revenue statistics
- `GET /api/admin/analytics/tenants` - Tenant statistics
- `GET /api/admin/analytics/usage` - Usage metrics

**Estimated Time:** 4-5 hours

---

## 🔄 Phase 4: Update Existing Services

### 4.1 Update Service Pattern
**Goal:** Modify all services to use tenant client from request

**Approach:**
- Create base service class with tenant client helper
- Update all services to extend base service
- Remove direct PrismaService injection
- Use tenant client from request

**Services to Update (20+ services):**
1. ProductsService
2. PosService
3. PurchasesService
4. CustomersService
5. SuppliersService
6. StockBalancesService
7. StockTransactionsService
8. StocktakeService
9. CategoriesService
10. LocationsService
11. UOMsService
12. CompaniesService
13. CashInHandService
14. ReceiptsService
15. UsersService
16. AuditService
17. CsvService
18. ReorderService
19. ProductVariantsService
20. CustomerLedgerService
21. SupplierLedgerService
22. PurchaseReportsService

**Files to Create:**
- `backend/src/common/services/base-tenant.service.ts`

**Files to Modify:**
- All service files (20+ files)

**Key Changes:**
- Remove `constructor(private prisma: PrismaService)`
- Add `getTenantClient(request)` method
- Replace all `this.prisma` with `this.getTenantClient(request)`

**Estimated Time:** 8-12 hours

---

### 4.2 Update Controllers
**Goal:** Ensure controllers pass request to services

**Tasks:**
1. Update all controllers to pass request object
2. Add @Request() decorator where needed
3. Ensure request is passed to service methods

**Files to Modify:**
- All controller files (20+ files)

**Estimated Time:** 2-3 hours

---

### 4.3 Update DTOs and Validation
**Goal:** Ensure no tenant-specific validation issues

**Tasks:**
1. Review all DTOs
2. Remove any tenant-specific assumptions
3. Ensure validation works for multi-tenant

**Estimated Time:** 1-2 hours

---

## 🔐 Phase 5: Authentication & Authorization

### 5.1 Update Auth Service
**Goal:** Support multi-tenant authentication

**Tasks:**
1. Update login to identify tenant
2. Include tenantId in JWT token
3. Update user lookup to use tenant database
4. Support super admin login

**Files to Modify:**
- `backend/src/auth/auth.service.ts`
- `backend/src/auth/strategies/jwt.strategy.ts`
- `backend/src/auth/strategies/local.strategy.ts`

**Key Changes:**
- Login: Identify tenant from email/domain
- JWT: Include tenantId in payload
- Validation: Verify tenant is active

**Estimated Time:** 3-4 hours

---

### 5.2 Update User Role System
**Goal:** Add SUPER_ADMIN role

**Tasks:**
1. Update UserRole enum to include SUPER_ADMIN
2. Create migration for role update
3. Update role guards

**Files to Modify:**
- `backend/prisma/schema.prisma` (UserRole enum)
- `backend/src/auth/guards/jwt-auth.guard.ts`

**Estimated Time:** 1-2 hours

---

### 5.3 Update Guards
**Goal:** Support super admin and tenant admin guards

**Tasks:**
1. Create SuperAdminGuard
2. Update existing guards
3. Support tenant-specific guards

**Files to Create:**
- `backend/src/common/guards/super-admin.guard.ts`
- `backend/src/common/guards/tenant-admin.guard.ts`

**Estimated Time:** 2-3 hours

---

## 🎨 Phase 6: Super Admin Panel Frontend

### 6.1 Super Admin Authentication
**Goal:** Login page for super admin

**Tasks:**
1. Create super admin login page
2. Implement super admin authentication
3. Store super admin token

**Files to Create:**
- `frontend/app/super-admin/auth/login/page.tsx`
- `frontend/app/super-admin/layout.tsx`

**Estimated Time:** 2-3 hours

---

### 6.2 Super Admin Dashboard
**Goal:** Overview dashboard

**Tasks:**
1. Create dashboard page
2. Display key metrics
3. Show recent activity

**Files to Create:**
- `frontend/app/super-admin/dashboard/page.tsx`
- `frontend/components/super-admin/dashboard/`

**Components:**
- Stats cards (total tenants, revenue, etc.)
- Recent tenants list
- Subscription expirations
- Revenue chart

**Estimated Time:** 4-5 hours

---

### 6.3 Tenant Management UI
**Goal:** CRUD interface for tenants

**Tasks:**
1. Create tenant list page
2. Create tenant create/edit forms
3. Create tenant details page

**Files to Create:**
- `frontend/app/super-admin/tenants/page.tsx`
- `frontend/app/super-admin/tenants/create/page.tsx`
- `frontend/app/super-admin/tenants/[id]/page.tsx`
- `frontend/components/super-admin/tenants/`

**Features:**
- List all tenants with filters
- Create new tenant wizard
- View tenant details
- Edit tenant info
- Suspend/Activate tenant
- Delete tenant (with confirmation)
- View tenant database info

**Estimated Time:** 8-10 hours

---

### 6.4 Subscription Management UI
**Goal:** Manage tenant subscriptions

**Tasks:**
1. Create subscription list page
2. Create subscription create/edit forms
3. Display subscription details

**Files to Create:**
- `frontend/app/super-admin/subscriptions/page.tsx`
- `frontend/components/super-admin/subscriptions/`

**Features:**
- List all subscriptions
- Create new subscription
- Edit subscription
- Renew subscription
- View payment history
- Expiration alerts

**Estimated Time:** 4-5 hours

---

### 6.5 Payment Management UI
**Goal:** Track payments

**Tasks:**
1. Create payment list page
2. Create payment recording form
3. Display payment history

**Files to Create:**
- `frontend/app/super-admin/payments/page.tsx`
- `frontend/components/super-admin/payments/`

**Features:**
- List all payments
- Record new payment
- Filter by tenant/date
- Payment status updates
- Generate invoices

**Estimated Time:** 3-4 hours

---

### 6.6 Analytics & Reports UI
**Goal:** Analytics dashboard

**Tasks:**
1. Create analytics pages
2. Display charts and graphs
3. Export reports

**Files to Create:**
- `frontend/app/super-admin/analytics/page.tsx`
- `frontend/components/super-admin/analytics/`

**Features:**
- Revenue charts
- Tenant growth chart
- Usage statistics
- Custom date ranges
- Export to PDF/Excel

**Estimated Time:** 4-5 hours

---

### 6.7 Update Existing Frontend
**Goal:** Ensure tenant app works with multi-tenant

**Tasks:**
1. Update API client to include tenant context
2. Ensure all API calls work
3. Test all features

**Files to Modify:**
- `frontend/lib/api-client.ts`
- All API hooks

**Estimated Time:** 2-3 hours

---

## 🧪 Phase 7: Testing & Migration

### 7.1 Unit Tests
**Goal:** Test all new services

**Tasks:**
1. Test MultiTenantPrismaService
2. Test TenantCreationService
3. Test TenantService
4. Test SubscriptionService
5. Test PaymentService

**Estimated Time:** 6-8 hours

---

### 7.2 Integration Tests
**Goal:** Test end-to-end flows

**Tasks:**
1. Test tenant creation flow
2. Test tenant login flow
3. Test data isolation
4. Test super admin access

**Estimated Time:** 4-6 hours

---

### 7.3 Migration Strategy
**Goal:** Migrate existing single-tenant to multi-tenant

**Tasks:**
1. Create migration script
2. Create tenant record for existing data
3. Move existing data to tenant database
4. Test migration
5. Execute migration

**Files to Create:**
- `backend/scripts/migrate-to-multi-tenant.ts`

**Migration Steps:**
1. Create master database
2. Create tenant record (name: "Default Tenant")
3. Create new database for default tenant
4. Export existing data
5. Import to tenant database
6. Update application to use multi-tenant

**Estimated Time:** 4-6 hours

---

### 7.4 Load Testing
**Goal:** Test system under load

**Tasks:**
1. Test with multiple tenants
2. Test connection pooling
3. Test performance
4. Identify bottlenecks

**Estimated Time:** 4-6 hours

---

## 🚀 Phase 8: Deployment & Operations

### 8.1 Environment Configuration
**Goal:** Set up production environment

**Tasks:**
1. Configure master database
2. Configure database server credentials
3. Set up encryption keys
4. Configure environment variables

**Files to Create:**
- Production `.env` files
- Environment configuration docs

**Estimated Time:** 2-3 hours

---

### 8.2 Database Setup
**Goal:** Set up production databases

**Tasks:**
1. Create master database
2. Run master database migrations
3. Create super admin user
4. Configure database backups

**Estimated Time:** 2-3 hours

---

### 8.3 Monitoring Setup
**Goal:** Monitor system health

**Tasks:**
1. Set up connection monitoring
2. Set up error tracking
3. Set up performance monitoring
4. Set up alerts

**Estimated Time:** 3-4 hours

---

### 8.4 Backup Strategy
**Goal:** Implement backup system

**Tasks:**
1. Set up master database backups
2. Set up tenant database backups
3. Automate backup process
4. Test restore process

**Estimated Time:** 3-4 hours

---

### 8.5 Documentation
**Goal:** Document system

**Tasks:**
1. Document architecture
2. Document API endpoints
3. Document deployment process
4. Document operations procedures

**Files to Create:**
- `MULTI_TENANT_ARCHITECTURE.md`
- `API_DOCUMENTATION.md`
- `DEPLOYMENT_GUIDE.md`
- `OPERATIONS_MANUAL.md`

**Estimated Time:** 4-6 hours

---

## 📊 Implementation Timeline

### Estimated Total Time: **120-160 hours**

### Phase Breakdown:
- **Phase 1:** 3-5 hours
- **Phase 2:** 14-19 hours
- **Phase 3:** 17-22 hours
- **Phase 4:** 11-17 hours
- **Phase 5:** 6-9 hours
- **Phase 6:** 27-35 hours
- **Phase 7:** 18-26 hours
- **Phase 8:** 14-20 hours

### Recommended Approach:
1. **Week 1-2:** Phase 1 & 2 (Core Infrastructure)
2. **Week 3:** Phase 3 (Tenant Management)
3. **Week 4:** Phase 4 (Update Services)
4. **Week 5:** Phase 5 (Auth) & Phase 6 start
5. **Week 6-7:** Phase 6 (Super Admin Panel)
6. **Week 8:** Phase 7 (Testing & Migration)
7. **Week 9:** Phase 8 (Deployment)

---

## ⚠️ Critical Considerations

### 1. Database Connection Limits
- PostgreSQL has connection limits
- Need connection pooling
- Monitor connection usage

### 2. Migration Management
- Run migrations on all tenant databases
- Track migration status per tenant
- Handle migration failures

### 3. Backup Strategy
- Backup master database daily
- Backup tenant databases (configurable)
- Test restore procedures

### 4. Cost Management
- Monitor database sizes
- Archive old tenant data
- Optimize resource usage

### 5. Security
- Encrypt database URLs
- Secure tenant identification
- Audit super admin actions

---

## ✅ Success Criteria

### Phase 1 Complete When:
- ✅ Master database created and migrated
- ✅ Super admin user can login
- ✅ Master database schema verified

### Phase 2 Complete When:
- ✅ MultiTenantPrismaService works
- ✅ TenantContextMiddleware routes correctly
- ✅ Tenant creation creates database successfully

### Phase 3 Complete When:
- ✅ All tenant management endpoints work
- ✅ Subscription management works
- ✅ Payment tracking works

### Phase 4 Complete When:
- ✅ All existing services updated
- ✅ All features work with multi-tenant
- ✅ No data leakage between tenants

### Phase 5 Complete When:
- ✅ Tenant login works
- ✅ Super admin login works
- ✅ JWT includes tenantId

### Phase 6 Complete When:
- ✅ Super admin panel fully functional
- ✅ Can create/manage tenants from UI
- ✅ Can track payments and subscriptions

### Phase 7 Complete When:
- ✅ All tests pass
- ✅ Migration successful
- ✅ Load testing passed

### Phase 8 Complete When:
- ✅ System deployed to production
- ✅ Monitoring active
- ✅ Backups working
- ✅ Documentation complete

---

## 🎯 Next Steps

1. **Review this plan** - Ensure all phases are understood
2. **Set up development environment** - Master database, etc.
3. **Start Phase 1** - Master database setup
4. **Iterate** - Complete each phase before moving to next

---

## 📝 Notes

- This is a major architectural change
- Test thoroughly at each phase
- Keep backups of current system
- Consider staging environment
- Document all changes

---

**Ready to start? Begin with Phase 1!**

