INSERT INTO tenants (id, name, status, short_tenant_id, subdomain, "databaseName", "databaseUrl", "subscriptionType", email, "isActive", "isSuspended") 
VALUES (8549, 'Main Tenant', true, '8549', 'main', 'inventory', 'postgresql://postgres:password@inventory_db:5432/inventory?schema=public', 'MONTHLY', 'admin@inventory.com', true, false) 
ON CONFLICT (id) DO UPDATE SET short_tenant_id = '8549', status = true, "isActive" = true;

INSERT INTO users (id, name, email, password_hash, role, status) 
VALUES ('12a367af-34e9-4ca2-afb2-fdabe68f1a63', 'Mubeen Waris', 'mubeenwaris2003@gmail.com', '$2b$10$tV/NASiBi5TFx4B/nDkZD.0227xYV5YvxQWJlMB6WijNXsJ5PKE0', 'ADMIN', 'ACTIVE') 
ON CONFLICT (email) DO UPDATE SET password_hash = '$2b$10$tV/NASiBi5TFx4B/nDkZD.0227xYV5YvxQWJlMB6WijNXsJ5PKE0', status = 'ACTIVE';
