INSERT INTO tenants (id, name, status, short_tenant_id, subdomain, "databaseName", "databaseUrl", "subscriptionType", email, "isActive", "isSuspended") 
VALUES (8549, 'Main Tenant', true, '8549', 'main', 'inventory', 'postgresql://postgres:password@inventory_db:5432/inventory?schema=public', 'MONTHLY', 'admin@inventory.com', true, false) 
ON CONFLICT (id) DO UPDATE SET short_tenant_id = '8549', status = true, "isActive" = true;
