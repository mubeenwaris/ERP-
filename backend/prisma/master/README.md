# Master Database Setup

This directory contains the Prisma schema and migrations for the **Master Database**.

The Master Database stores:
- Tenant metadata (business information, database connection details)
- Subscriptions (subscription plans and status)
- Payments (payment history)
- Super Admin Users (super admin accounts)
- Tenant Migrations (tracking migrations per tenant)

## Quick Start

### 1. Create Master Database

```bash
# Using PostgreSQL CLI
psql -U postgres
CREATE DATABASE inventory_master;
\q
```

Or using full path:
```bash
& "C:\Program Files\PostgreSQL\16\bin\psql.exe" -U postgres -c "CREATE DATABASE inventory_master;"
```

### 2. Update Environment Variables

Add to `backend/.env`:
```env
MASTER_DATABASE_URL="postgresql://postgres:password@localhost:5432/inventory_master?schema=public"
```

### 3. Run Migrations

```bash
npm run master:migrate
```

### 4. Seed Super Admin

```bash
npm run master:seed
```

### 5. Verify Setup

```bash
npm run master:studio
```

This opens Prisma Studio for the master database.

## Available Scripts

- `npm run master:generate` - Generate Prisma Client for master database
- `npm run master:migrate` - Create and apply migrations
- `npm run master:deploy` - Deploy migrations (production)
- `npm run master:seed` - Seed super admin user
- `npm run master:studio` - Open Prisma Studio for master database

## Default Super Admin Credentials

After seeding:
- **Email:** superadmin@malindtech.com
- **Password:** superadmin123

⚠️ **IMPORTANT:** Change this password after first login!

## Database Structure

- `tenants` - Tenant metadata
- `subscriptions` - Subscription plans
- `payments` - Payment history
- `super_admin_users` - Super admin accounts
- `tenant_migrations` - Migration tracking

## Next Steps

After setting up master database:
1. Proceed to Phase 2: Admin Panel Backend
2. Build tenant management APIs
3. Build subscription management APIs
4. Build payment management APIs

