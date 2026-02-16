# Setting Up Master Database Migration Baseline

Since your `tenants` table already exists, you need to establish a baseline migration.

## Quick Setup (Recommended)

Run these commands to create and mark the baseline migration:

```bash
# 1. Enter the backend container
docker exec -it inventory_backend sh

# 2. Navigate to app directory
cd /app

# 3. Create the migrations directory if it doesn't exist
mkdir -p prisma/migrations/0_init_master

# 4. Create an empty baseline migration
cat > prisma/migrations/0_init_master/migration.sql << 'EOF'
-- Baseline migration
-- The tenants table already exists in the database
-- This migration is marked as applied to establish baseline
EOF

# 5. Mark the migration as applied (without running it)
npx prisma migrate resolve --applied 0_init_master --schema=prisma/master.prisma

# 6. Verify it worked
npx prisma migrate status --schema=prisma/master.prisma
```

## Alternative: Use prisma migrate diff

If you prefer to generate the SQL from the current database state:

```bash
# Generate the SQL that represents current database state
npx prisma migrate diff \
  --from-empty \
  --to-schema-datamodel prisma/master.prisma \
  --script > prisma/migrations/0_init_master/migration.sql

# Then mark as applied
npx prisma migrate resolve --applied 0_init_master --schema=prisma/master.prisma
```

## After Setup

Once the baseline is established, future schema changes should use:
```bash
npm run master:migrate
```

This will create new migrations based on schema changes in `prisma/master.prisma`.

