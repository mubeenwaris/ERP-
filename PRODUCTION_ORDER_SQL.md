# Production Order SQL for pgAdmin

This file contains manual SQL statements to insert production orders directly into your Railway database using pgAdmin.

## ⚠️ Important Notes

1. **Column Names**: The database uses a mix of camelCase and snake_case:
   - camelCase: `orderNumber`, `productId`, `plantId`, `tenantId`, `createdById`, etc.
   - snake_case: `created_at`, `updated_at`, `warehouse_id`, `finished_at`, `quality_approved_at`, `actual_cost`, `cost_per_unit`

2. **Required IDs**: You'll need to get these IDs from your database:
   - `tenantId` - From master database `tenants` table
   - `productId` - From `products` table
   - `plantId` - From `plants` table
   - `createdById` - From `users` table (user who created the order)
   - `productionLineId` (optional) - From `production_lines` table
   - `warehouse_id` (optional) - From `warehouses` table

3. **Status Values**: Use one of these enum values:
   - `'PENDING'`, `'DRAFT'`, `'APPROVED'`, `'PLANNED'`, `'IN_PROGRESS'`, `'COMPLETED'`, `'CANCELLED'`, `'ON_HOLD'`

4. **Priority Values**: Use one of these enum values:
   - `'LOW'`, `'MEDIUM'`, `'HIGH'`, `'URGENT'`

---

## Step 1: Get Required IDs

Run these queries first to get the IDs you need:

```sql
-- Get Tenant ID (from MASTER database)
-- ⚠️ IMPORTANT: The tenants table is in the MASTER database, not the tenant database
-- If you're connected to the tenant database, you need to:
--   1. Connect to the master database separately, OR
--   2. Use a tenantId you already know from your application
-- The column name in the database is short_tenant_id (snake_case)
SELECT id, "short_tenant_id", name FROM tenants LIMIT 5;

-- Alternative: If you're already in the tenant database and know your tenantId,
-- you can skip this query and use the tenantId directly in the INSERT statements below

-- Get Product IDs
SELECT id, name, sku FROM products LIMIT 10;

-- Get Plant IDs
SELECT id, name, code FROM plants LIMIT 10;

-- Get User IDs (for createdById)
SELECT id, name, email FROM users LIMIT 10;

-- Get Production Line IDs (optional)
SELECT id, name, code, "plantId" FROM production_lines LIMIT 10;

-- Get Warehouse IDs (optional)
SELECT id, name, code FROM warehouses LIMIT 10;
```

---

## Step 2: Insert Production Order

### Basic Production Order (Minimal Required Fields)

```sql
-- Replace the placeholder values with actual IDs from Step 1
INSERT INTO "production_orders" (
    "id",
    "orderNumber",
    "title",
    "description",
    "status",
    "priority",
    "quantity",
    "actualQuantity",
    "completedQuantity",
    "scrapQuantity",
    "efficiency",
    "scheduledStartDate",
    "scheduledEndDate",
    "actualStartDate",
    "actualEndDate",
    "finished_at",
    "quality_approved_at",
    "actual_cost",
    "cost_per_unit",
    "notes",
    "tenantId",
    "productId",
    "plantId",
    "productionLineId",
    "warehouse_id",
    "createdById",
    "created_at",
    "updated_at"
) VALUES (
    gen_random_uuid(),  -- Generate new UUID for id
    'PO-2025-001',      -- Order number (must be unique)
    'Production Order for Widget A',  -- Title
    'Manufacturing 500 units of Widget A',  -- Description
    'DRAFT',            -- Status: PENDING, DRAFT, APPROVED, PLANNED, IN_PROGRESS, COMPLETED, CANCELLED, ON_HOLD
    'MEDIUM',           -- Priority: LOW, MEDIUM, HIGH, URGENT
    500.0,              -- Planned quantity
    0.0,                -- Actual quantity (default 0)
    0.0,                -- Completed quantity (default 0)
    0.0,                -- Scrap quantity (default 0)
    0.0,                -- Efficiency (default 0)
    '2025-02-15 08:00:00',  -- Scheduled start date
    '2025-02-20 17:00:00',  -- Scheduled end date
    NULL,               -- Actual start date (NULL for draft orders)
    NULL,               -- Actual end date (NULL for draft orders)
    NULL,               -- Finished at (NULL for draft orders)
    NULL,               -- Quality approved at (NULL for draft orders)
    NULL,               -- Actual cost (NULL for draft orders)
    NULL,               -- Cost per unit (NULL for draft orders)
    'Production notes here',  -- Notes (optional)
    8549,    -- Replace with actual tenantId
    'YOUR_PRODUCT_ID_HERE',   -- Replace with actual productId
    'YOUR_PLANT_ID_HERE',     -- Replace with actual plantId
    NULL,               -- Production line ID (optional, can be NULL)
    NULL,               -- Warehouse ID (optional, can be NULL)
    'YOUR_USER_ID_HERE',      -- Replace with actual createdById (user who created the order)
    CURRENT_TIMESTAMP,  -- Created at
    CURRENT_TIMESTAMP   -- Updated at
);
```

### Production Order with All Fields

```sql
INSERT INTO "production_orders" (
    "id",
    "orderNumber",
    "title",
    "description",
    "status",
    "priority",
    "quantity",
    "actualQuantity",
    "completedQuantity",
    "scrapQuantity",
    "efficiency",
    "scheduledStartDate",
    "scheduledEndDate",
    "actualStartDate",
    "actualEndDate",
    "finished_at",
    "quality_approved_at",
    "actual_cost",
    "cost_per_unit",
    "notes",
    "tenantId",
    "productId",
    "plantId",
    "productionLineId",
    "warehouse_id",
    "createdById",
    "created_at",
    "updated_at"
) VALUES (
    gen_random_uuid(),
    'PO-2025-002',
    'High Priority Widget Production',
    'Urgent production order for 1000 units of premium widgets',
    'APPROVED',
    'HIGH',
    1000.0,
    0.0,
    0.0,
    0.0,
    0.0,
    '2025-02-16 09:00:00',
    '2025-02-25 18:00:00',
    NULL,
    NULL,
    NULL,
    NULL,
    NULL,
    NULL,
    'This is a high-priority order that needs to be completed by end of month',
    'YOUR_TENANT_ID_HERE',
    'YOUR_PRODUCT_ID_HERE',
    'YOUR_PLANT_ID_HERE',
    'YOUR_PRODUCTION_LINE_ID_HERE',  -- Optional, can be NULL
    'YOUR_WAREHOUSE_ID_HERE',         -- Optional, can be NULL
    'YOUR_USER_ID_HERE',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
);
```

### Completed Production Order (with actual dates and quantities)

```sql
INSERT INTO "production_orders" (
    "id",
    "orderNumber",
    "title",
    "description",
    "status",
    "priority",
    "quantity",
    "actualQuantity",
    "completedQuantity",
    "scrapQuantity",
    "efficiency",
    "scheduledStartDate",
    "scheduledEndDate",
    "actualStartDate",
    "actualEndDate",
    "finished_at",
    "quality_approved_at",
    "actual_cost",
    "cost_per_unit",
    "notes",
    "tenantId",
    "productId",
    "plantId",
    "productionLineId",
    "warehouse_id",
    "createdById",
    "created_at",
    "updated_at"
) VALUES (
    gen_random_uuid(),
    'PO-2025-003',
    'Completed Widget Batch',
    'Production order for 750 units - completed successfully',
    'COMPLETED',
    'MEDIUM',
    750.0,
    745.0,              -- Actual quantity produced
    745.0,              -- Completed quantity
    5.0,                -- Scrap quantity
    99.33,              -- Efficiency percentage
    '2025-01-15 08:00:00',
    '2025-01-20 17:00:00',
    '2025-01-15 08:30:00',  -- Actual start date
    '2025-01-20 16:45:00',  -- Actual end date
    '2025-01-20 16:45:00',  -- Finished at
    '2025-01-20 17:00:00',  -- Quality approved at
    15000.00,           -- Actual cost
    20.13,              -- Cost per unit
    'Production completed successfully with minimal waste',
    'YOUR_TENANT_ID_HERE',
    'YOUR_PRODUCT_ID_HERE',
    'YOUR_PLANT_ID_HERE',
    'YOUR_PRODUCTION_LINE_ID_HERE',
    'YOUR_WAREHOUSE_ID_HERE',
    'YOUR_USER_ID_HERE',
    '2025-01-10 10:00:00',  -- Created at (earlier date)
    '2025-01-20 17:00:00'   -- Updated at (when completed)
);
```

---

## Step 3: Insert Production Order Materials (Optional)

If you want to add materials required for the production order:

```sql
-- First, get the production order ID you just created
SELECT id, "orderNumber" FROM "production_orders" WHERE "orderNumber" = 'PO-2025-001';

-- Get material (product) IDs that will be used as raw materials
SELECT id, name, sku FROM products WHERE "productType" = 'RAW_MATERIAL' LIMIT 10;

-- Get batch IDs (optional, if materials come from specific batches)
SELECT id, "batchNumber", "productId" FROM batches LIMIT 10;

-- Insert production order material
INSERT INTO "production_order_materials" (
    "id",
    "productionOrderId",
    "materialId",
    "requiredQuantity",
    "actualQuantity",
    "warehouse_id",
    "batchId",
    "created_at",
    "updated_at"
) VALUES (
    gen_random_uuid(),
    'YOUR_PRODUCTION_ORDER_ID_HERE',  -- From the production order you just created
    'YOUR_MATERIAL_PRODUCT_ID_HERE',  -- Product ID of the raw material
    100.0,                            -- Required quantity
    0.0,                              -- Actual quantity (default 0)
    'YOUR_WAREHOUSE_ID_HERE',         -- Optional: warehouse where material is stored
    NULL,                             -- Optional: batch ID if material comes from specific batch
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
);

-- Insert multiple materials for the same production order
INSERT INTO "production_order_materials" (
    "id",
    "productionOrderId",
    "materialId",
    "requiredQuantity",
    "actualQuantity",
    "warehouse_id",
    "batchId",
    "created_at",
    "updated_at"
) VALUES 
(
    gen_random_uuid(),
    'YOUR_PRODUCTION_ORDER_ID_HERE',
    'YOUR_MATERIAL_1_ID_HERE',
    50.0,
    0.0,
    'YOUR_WAREHOUSE_ID_HERE',
    NULL,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
),
(
    gen_random_uuid(),
    'YOUR_PRODUCTION_ORDER_ID_HERE',
    'YOUR_MATERIAL_2_ID_HERE',
    25.0,
    0.0,
    'YOUR_WAREHOUSE_ID_HERE',
    NULL,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
);
```

---

## Step 4: Verify Your Insert

After inserting, verify the data:

```sql
-- Check the production order
SELECT 
    id,
    "orderNumber",
    title,
    status,
    priority,
    quantity,
    "completedQuantity",
    "scheduledStartDate",
    "scheduledEndDate",
    "created_at"
FROM "production_orders"
WHERE "orderNumber" = 'PO-2025-001';

-- Check production order materials
SELECT 
    pom.id,
    pom."requiredQuantity",
    pom."actualQuantity",
    p.name as material_name,
    p.sku as material_sku
FROM "production_order_materials" pom
JOIN products p ON pom."materialId" = p.id
WHERE pom."productionOrderId" = 'YOUR_PRODUCTION_ORDER_ID_HERE';
```

---

## Example: Complete Production Order with Materials

Here's a complete example that you can adapt:

```sql
-- Step 1: Get IDs (run these first and note the IDs)
-- SELECT id FROM tenants LIMIT 1;  -- Use this tenantId
-- SELECT id FROM products WHERE "productType" = 'FINISHED_GOOD' LIMIT 1;  -- Use this productId
-- SELECT id FROM plants LIMIT 1;  -- Use this plantId
-- SELECT id FROM users LIMIT 1;  -- Use this createdById
-- SELECT id FROM warehouses LIMIT 1;  -- Use this warehouse_id (optional)

-- Step 2: Insert production order
DO $$
DECLARE
    v_po_id TEXT;
    v_tenant_id TEXT;
    v_product_id TEXT;
    v_plant_id TEXT;
    v_user_id TEXT;
    v_warehouse_id TEXT;
BEGIN
    -- Get IDs (replace these with your actual queries or hardcoded IDs)
    SELECT id INTO v_tenant_id FROM tenants LIMIT 1;
    SELECT id INTO v_product_id FROM products WHERE "productType" = 'FINISHED_GOOD' LIMIT 1;
    SELECT id INTO v_plant_id FROM plants LIMIT 1;
    SELECT id INTO v_user_id FROM users LIMIT 1;
    SELECT id INTO v_warehouse_id FROM warehouses LIMIT 1;
    
    -- Insert production order
    INSERT INTO "production_orders" (
        "id",
        "orderNumber",
        "title",
        "description",
        "status",
        "priority",
        "quantity",
        "scheduledStartDate",
        "scheduledEndDate",
        "tenantId",
        "productId",
        "plantId",
        "warehouse_id",
        "createdById",
        "created_at",
        "updated_at"
    ) VALUES (
        gen_random_uuid(),
        'PO-2025-' || TO_CHAR(NOW(), 'MM') || '-' || LPAD((SELECT COALESCE(MAX(CAST(SUBSTRING("orderNumber" FROM '[0-9]+$') AS INTEGER)), 0) + 1 FROM "production_orders" WHERE "orderNumber" LIKE 'PO-2025-%'), 3, '0'),
        'Sample Production Order',
        'Production order created via SQL',
        'DRAFT',
        'MEDIUM',
        500.0,
        CURRENT_TIMESTAMP + INTERVAL '1 day',
        CURRENT_TIMESTAMP + INTERVAL '7 days',
        v_tenant_id,
        v_product_id,
        v_plant_id,
        v_warehouse_id,
        v_user_id,
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
    ) RETURNING id INTO v_po_id;
    
    RAISE NOTICE 'Production Order created with ID: %', v_po_id;
END $$;
```

---

## Troubleshooting

### Error: "duplicate key value violates unique constraint"
- The `orderNumber` must be unique. Change it to a different value.

### Error: "violates foreign key constraint"
- One of your IDs (tenantId, productId, plantId, etc.) doesn't exist in the referenced table.
- Run the queries in Step 1 to verify all IDs exist.

### Error: "invalid input value for enum"
- Check that status is one of: `'PENDING'`, `'DRAFT'`, `'APPROVED'`, `'PLANNED'`, `'IN_PROGRESS'`, `'COMPLETED'`, `'CANCELLED'`, `'ON_HOLD'`
- Check that priority is one of: `'LOW'`, `'MEDIUM'`, `'HIGH'`, `'URGENT'`

### Column name errors
- Make sure you're using the exact column names as shown (mix of camelCase and snake_case)
- Use double quotes around column names: `"orderNumber"` not `orderNumber`

---

## Quick Reference: Column Types

- `id`: TEXT (UUID)
- `orderNumber`: TEXT (must be unique)
- `title`: TEXT
- `description`: TEXT
- `status`: ProductionOrderStatus enum
- `priority`: ProductionPriority enum
- `quantity`: DOUBLE PRECISION (Float)
- `actualQuantity`: DOUBLE PRECISION (default 0)
- `completedQuantity`: DOUBLE PRECISION (default 0)
- `scrapQuantity`: DOUBLE PRECISION (default 0)
- `efficiency`: DOUBLE PRECISION (default 0)
- `scheduledStartDate`: TIMESTAMP(3)
- `scheduledEndDate`: TIMESTAMP(3)
- `actualStartDate`: TIMESTAMP(3) (nullable)
- `actualEndDate`: TIMESTAMP(3) (nullable)
- `finished_at`: TIMESTAMP(3) (nullable)
- `quality_approved_at`: TIMESTAMP(3) (nullable)
- `actual_cost`: DECIMAL(12,2) (nullable)
- `cost_per_unit`: DECIMAL(10,2) (nullable)
- `notes`: TEXT (nullable)
- `tenantId`: TEXT (required)
- `productId`: TEXT (required)
- `plantId`: TEXT (required)
- `productionLineId`: TEXT (nullable)
- `warehouse_id`: TEXT (nullable)
- `createdById`: TEXT (required)
- `created_at`: TIMESTAMP(3) (default CURRENT_TIMESTAMP)
- `updated_at`: TIMESTAMP(3) (required)

