# Super Admin Usage Guide

This guide explains how to use the Super Admin panel end-to-end, including creating tenants and managing subscriptions/payments.

## 1) Access URLs

- Super Admin login page: `http://localhost:3000/super-admin/auth/login`
- Super Admin root (auto-redirects): `http://localhost:3000/super-admin`
- Backend API base: `http://localhost:5000/api`
- Swagger: `http://localhost:5000/api/docs`

## 2) Default Super Admin Credentials

- Email: `superadmin@malindtech.com`
- Password: `superadmin123`

If login fails because user/table is missing:

1. From `backend/`, run:
   - `npm run master:push`
2. Then run:
   - `npm run master:seed`

## 3) Super Admin Modules

Inside `/super-admin`, you have:

- Dashboard
- Tenants
- Subscriptions
- Payments
- Analytics

These are isolated from ERP routes (no ERP sidebar linkage required).

## 4) Create a New Tenant (Most Important)

Go to:

- `Super Admin -> Tenants -> Add Tenant`

Fill all required data:

### A) Basic Info
- Name
- Email
- Phone (optional)
- Subdomain (optional)
- Address (optional)

### B) Subscription Info
- Subscription Type: `MONTHLY | YEARLY | PERMANENT | TRIAL`
- Subscription Start Date
- Subscription End Date (optional)

### C) Database Configuration
- Database Connection String (`databaseUrl`)
  - Example format:
  - `postgresql://user:password@host:port/database?schema=public`

### C.1) Exact URL to paste (so provisioning works reliably)

This field is **not** “the tenant’s final database name.” The backend generates a **new** database name (for example `tenant_acme_1739…`) and replaces the path in your URL. You only need a **base** URL that points at the **same PostgreSQL server** your stack uses, with a user that can **`CREATE DATABASE`**.

**Template (copy and only change user, password, host, port):**

```text
postgresql://POSTGRES_USER:POSTGRES_PASSWORD@HOST:PORT/postgres?schema=public
```

**Where to get values**

| Part | What to use |
|------|-------------|
| `POSTGRES_USER` / `POSTGRES_PASSWORD` | Same as in your root `.env`: `POSTGRES_USER` and `POSTGRES_PASSWORD` |
| `HOST` / `PORT` | Depends where the **backend** runs (see below) |
| `/postgres` | Keep this. Provisioning connects to the maintenance DB `postgres` to run `CREATE DATABASE`; the new tenant DB is created separately. |
| `?schema=public` | Keep this. |

**HOST:PORT — pick the row that matches how you run the backend**

| How you run the API | Typical `HOST:PORT` |
|---------------------|----------------------|
| Backend **inside Docker** (e.g. `inventory_backend` on `docker-compose`) | `db:5432` — `db` is the Compose **service name** for Postgres in this project (see `docker-compose.yml`). |
| Backend on **your PC**, Postgres in Docker with port `5434` published | `localhost:5434` |
| Production managed Postgres | Hostname and port from your provider (often `5432`), plus `sslmode=require` in the query string if required. |

**Example (Docker backend + Compose DB, values from `.env`):**

```text
postgresql://postgres:YOUR_PASSWORD_FROM_ENV@db:5432/postgres?schema=public
```

**Password special characters:** If the password contains `@`, `#`, `/`, etc., URL-encode it in the string (or temporarily use a password without those characters for testing).

**Do not:** Use your **main app** database name on purpose to “target” that DB as the tenant — provisioning is designed to **create a new empty database**. Using a base URL that only differs by credentials/host is what avoids **`P3005` (non-empty database)** errors during `migrate deploy`.

### Development vs Production DB URL (Very Important)

When creating a tenant, `databaseUrl` should be an **admin/base PostgreSQL URL** that can be used by provisioning to create/migrate the tenant DB.

#### A) Development (Local)

Use your local PostgreSQL host/port and credentials.

Example:

- `postgresql://postgres:QCt3sWRd4gmeaQOtOyAhFg==@inventory_db:5432/postgres?schema=public`

Notes:

- In your current setup, backend and DB communicate on Docker network host `inventory_db:5432`.
- If you run commands from your host machine (outside Docker), host mapping can be `localhost:5434`.
- `/postgres` (or another admin DB) is fine as a base; provisioning will create a unique tenant DB and then migrate/seed it.
- The DB user must have rights to create databases.

#### B) Production

Use your production PostgreSQL endpoint (managed DB, private network, or cluster endpoint).

Example:

- `postgresql://prod_admin:strong_password@prod-db-host:5432/postgres?schema=public&sslmode=require`

What changes from development:

1. Host changes from `localhost` to your real production DB host.
2. Credentials change to production secret credentials.
3. Usually `sslmode=require` is needed in production.
4. Networking is restricted (private VPC/internal network preferred).
5. Secrets are stored in env/secret manager (never hardcoded in UI/docs).
6. DB user permissions are tighter (least privilege, but still enough for tenant provisioning workflow).

Recommended production practice:

- Use a dedicated provisioning DB user for tenant creation/migration.
- Rotate credentials regularly.
- Keep DB endpoint private and allow only backend service access.
- Prefer secret manager/KMS-backed secret injection.

### D) Tenant Admin Credentials
- Admin Email (this becomes tenant admin user in tenant DB)
- Admin Password (min 8 chars)

Then click:

- `Create & Provision Tenant`

What happens in backend:

1. Tenant is validated for duplicates
2. Tenant DB is provisioned/migrated/seeded
3. Tenant admin is created
4. Tenant record is stored in master DB

## 5) Tenant Lifecycle Controls

On Tenants page actions:

- View details
- Edit tenant
- Activate/Deactivate
- Suspend/Unsuspend
- Soft delete
- Permanent delete
- Update tenant schema

### Status meanings

- `Active`: tenant can log in and use ERP
- `Inactive`: tenant blocked
- `Suspended`: tenant blocked by super admin
- `Expired subscription`: blocked by lifecycle checks

## 6) Tenant User Login (After Creation)

Tenant users log in from ERP login page:

- `http://localhost:3000/auth/login`

They must provide:

- **Email** — must be the **Tenant Admin Email** you entered when creating the tenant (the login user in the tenant database). This is **not always the same** as the tenant **company / contact email** shown on the tenant card.
- **Password** — the **Tenant Admin Password** from the same create-tenant form.
- **Tenant ID** — short code (e.g. `0084`), subdomain (e.g. `silk-production-factory`), or full tenant UUID from Super Admin → Tenants.

Notes:

- JWT includes tenant context
- Middleware validates tenant state against master DB
- Suspended/inactive/expired tenants are rejected
- If you see `401` / `Invalid email or password`, first confirm you are using **Admin Email + Admin Password**, not only the company email. Email matching is case-insensitive.

## 7) Subscriptions Module

Go to:

- `Super Admin -> Subscriptions`

You can:

- Add subscription to tenant
- View status (`ACTIVE`, `EXPIRED`, `CANCELLED`, etc.)
- Cancel subscriptions

Use this to control tenant commercial lifecycle.

## 8) Payments Module

Go to:

- `Super Admin -> Payments`

You can:

- Add payment for subscription
- Track payment status (`PENDING`, `COMPLETED`, etc.)
- Filter by method/status
- Review payment history and totals

## 9) Analytics Module

Go to:

- `Super Admin -> Analytics`

Includes:

- Revenue trends
- Subscription distribution
- Payment method breakdown
- Tenant growth

## 10) Security Rules Implemented

- Tenant DB URL is resolved server-side; never trust frontend/JWT for DB URL
- Lifecycle validation enforced in middleware/guard
- Suspended/inactive/expired tenants are blocked
- Super admin actions are audit logged
- Tenant Prisma clients are reused/cached (no per-request client creation)

## 10.1 DB URL Safety Checklist (Before Clicking Create Tenant)

- URL starts with `postgresql://`
- Host/port reachable from backend
- Correct username/password
- Includes `?schema=public`
- In production, includes `sslmode=require` (if provider requires)
- User has provisioning permissions
- Never expose this URL in frontend responses

## 11) Troubleshooting

### A) Super admin login returns 200 but page does not move
- Usually frontend envelope parsing issue or stale state
- Hard refresh (`Ctrl+F5`) and retry

### B) Super admin login returns 401
- Ensure master seed exists:
  - `npm run master:push`
  - `npm run master:seed`

### C) Runtime errors like `x.map is not a function` or `x.reduce is not a function`
- Caused by wrapped API responses
- Frontend has been updated to normalize list payloads
- Hard refresh and retry

### D) Tenant creation fails at provisioning
- Verify `databaseUrl` is valid and reachable
- Ensure DB user has privilege to create/provision tenant database
- Check backend logs for migration/connection errors

### E) `P3005` / “database schema is not empty” during `prisma migrate deploy`
- Prisma refuses the first migrate on a database that **already has tables** without a migration baseline.
- Fix: use the **base/admin** URL pattern in **C.1** (same server, user that can create DBs, path `/postgres`). Do not point provisioning at an existing application database that already contains tables.
- If a failed run left a half-created tenant DB, drop that empty/partial DB in Postgres or use a new tenant name flow after fixing the URL.

## 12) Recommended Operational Flow (Real Usage)

1. Super admin logs in
2. Creates tenant with DB + admin credentials
3. Verifies tenant appears in list
4. Configures subscription
5. Records first payment
6. Shares tenant login details with customer
7. Monitors tenant status/revenue via analytics
8. Suspends/activates tenant when needed

---

If you want, next I can add a second file with **Postman-ready API request examples** for all super admin endpoints.

postgresql://postgres:QCt3sWRd4gmeaQOtOyAhFg==@inventory_db:5432/postgres?schema=public