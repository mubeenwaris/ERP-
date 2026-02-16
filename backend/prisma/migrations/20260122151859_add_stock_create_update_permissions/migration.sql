-- Add missing stock.create and stock.update permissions
-- This migration adds the permissions and grants them to appropriate roles

-- Insert stock.create permission if it doesn't exist
INSERT INTO "permissions" ("id", "name", "module", "action", "description", "created_at")
SELECT 
  gen_random_uuid()::text,
  'stock.create',
  'stock',
  'create',
  'Create batches and stock entries',
  NOW()
WHERE NOT EXISTS (
  SELECT 1 FROM "permissions" WHERE "name" = 'stock.create'
);

-- Insert stock.update permission if it doesn't exist
INSERT INTO "permissions" ("id", "name", "module", "action", "description", "created_at")
SELECT 
  gen_random_uuid()::text,
  'stock.update',
  'stock',
  'update',
  'Update stock and batches',
  NOW()
WHERE NOT EXISTS (
  SELECT 1 FROM "permissions" WHERE "name" = 'stock.update'
);

-- Grant stock.create to ADMIN role
INSERT INTO "role_permissions" ("id", "role", "permission_id", "created_at")
SELECT 
  gen_random_uuid()::text,
  'ADMIN',
  (SELECT "id" FROM "permissions" WHERE "name" = 'stock.create'),
  NOW()
WHERE NOT EXISTS (
  SELECT 1 FROM "role_permissions" rp
  INNER JOIN "permissions" p ON rp."permission_id" = p."id"
  WHERE rp."role" = 'ADMIN' AND p."name" = 'stock.create'
);

-- Grant stock.update to ADMIN role
INSERT INTO "role_permissions" ("id", "role", "permission_id", "created_at")
SELECT 
  gen_random_uuid()::text,
  'ADMIN',
  (SELECT "id" FROM "permissions" WHERE "name" = 'stock.update'),
  NOW()
WHERE NOT EXISTS (
  SELECT 1 FROM "role_permissions" rp
  INNER JOIN "permissions" p ON rp."permission_id" = p."id"
  WHERE rp."role" = 'ADMIN' AND p."name" = 'stock.update'
);

-- Grant stock.create to MANAGER role
INSERT INTO "role_permissions" ("id", "role", "permission_id", "created_at")
SELECT 
  gen_random_uuid()::text,
  'MANAGER',
  (SELECT "id" FROM "permissions" WHERE "name" = 'stock.create'),
  NOW()
WHERE NOT EXISTS (
  SELECT 1 FROM "role_permissions" rp
  INNER JOIN "permissions" p ON rp."permission_id" = p."id"
  WHERE rp."role" = 'MANAGER' AND p."name" = 'stock.create'
);

-- Grant stock.update to MANAGER role
INSERT INTO "role_permissions" ("id", "role", "permission_id", "created_at")
SELECT 
  gen_random_uuid()::text,
  'MANAGER',
  (SELECT "id" FROM "permissions" WHERE "name" = 'stock.update'),
  NOW()
WHERE NOT EXISTS (
  SELECT 1 FROM "role_permissions" rp
  INNER JOIN "permissions" p ON rp."permission_id" = p."id"
  WHERE rp."role" = 'MANAGER' AND p."name" = 'stock.update'
);

-- Grant stock.create to WAREHOUSE_STAFF role
INSERT INTO "role_permissions" ("id", "role", "permission_id", "created_at")
SELECT 
  gen_random_uuid()::text,
  'WAREHOUSE_STAFF',
  (SELECT "id" FROM "permissions" WHERE "name" = 'stock.create'),
  NOW()
WHERE NOT EXISTS (
  SELECT 1 FROM "role_permissions" rp
  INNER JOIN "permissions" p ON rp."permission_id" = p."id"
  WHERE rp."role" = 'WAREHOUSE_STAFF' AND p."name" = 'stock.create'
);

-- Grant stock.update to WAREHOUSE_STAFF role
INSERT INTO "role_permissions" ("id", "role", "permission_id", "created_at")
SELECT 
  gen_random_uuid()::text,
  'WAREHOUSE_STAFF',
  (SELECT "id" FROM "permissions" WHERE "name" = 'stock.update'),
  NOW()
WHERE NOT EXISTS (
  SELECT 1 FROM "role_permissions" rp
  INNER JOIN "permissions" p ON rp."permission_id" = p."id"
  WHERE rp."role" = 'WAREHOUSE_STAFF' AND p."name" = 'stock.update'
);

