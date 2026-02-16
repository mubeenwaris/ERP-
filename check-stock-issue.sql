-- Check stock availability for the product in the sale
-- Product ID: 0c473fd6-a191-4c6d-a898-7b042efb54c6
-- Warehouse ID: cb84c940-a0d7-4380-9725-b0c0d94d8e07

-- 1. Check warehouse details
SELECT 
    id,
    name,
    type,
    status,
    location
FROM warehouses
WHERE id = 'cb84c940-a0d7-4380-9725-b0c0d94d8e07';

-- 2. Check product details
SELECT 
    id,
    name,
    sku,
    status,
    selling_price,
    stock_quantity
FROM products
WHERE id = '0c473fd6-a191-4c6d-a898-7b042efb54c6';

-- 3. Check warehouse stock balance for this product
SELECT 
    wsb.id,
    w.name as warehouse_name,
    p.name as product_name,
    p.sku,
    wsb.quantity as total_quantity,
    wsb.reserved_quantity,
    wsb.available_quantity,
    wsb.last_updated
FROM warehouse_stock_balances wsb
JOIN warehouses w ON wsb.warehouse_id = w.id
JOIN products p ON wsb.product_id = p.id
WHERE wsb.warehouse_id = 'cb84c940-a0d7-4380-9725-b0c0d94d8e07'
  AND wsb.product_id = '0c473fd6-a191-4c6d-a898-7b042efb54c6';

-- 4. Check batches for this product in this warehouse
SELECT 
    b.id,
    b.batch_number,
    b.quantity as total_quantity,
    b.consumed_quantity,
    b.available_qty,
    b.status,
    b.received_date,
    b.expiry_date,
    CASE 
        WHEN b.expiry_date IS NOT NULL AND b.expiry_date < CURRENT_DATE THEN 'EXPIRED'
        ELSE 'VALID'
    END as batch_validity
FROM batches b
WHERE b.warehouse_id = 'cb84c940-a0d7-4380-9725-b0c0d94d8e07'
  AND b.product_id = '0c473fd6-a191-4c6d-a898-7b042efb54c6'
ORDER BY b.received_date ASC;

-- 5. Check all available stock for this product across all warehouses
SELECT 
    w.name as warehouse_name,
    w.type as warehouse_type,
    w.status as warehouse_status,
    SUM(wsb.available_quantity) as total_available
FROM warehouse_stock_balances wsb
JOIN warehouses w ON wsb.warehouse_id = w.id
WHERE wsb.product_id = '0c473fd6-a191-4c6d-a898-7b042efb54c6'
GROUP BY w.id, w.name, w.type, w.status
ORDER BY total_available DESC;
