-- Test Sale Creation Verification Queries
-- Run these queries after creating a sale to verify everything worked correctly

-- 1. Check the most recent sale
SELECT 
  s.id,
  s.sale_number,
  s.status,
  s.payment_status,
  s.total_amount,
  s.amount_paid,
  c.name as customer_name,
  w.name as warehouse_name,
  u.name as created_by,
  s.created_at
FROM sales s
LEFT JOIN customers c ON s.customer_id = c.id
LEFT JOIN warehouses w ON s.warehouse_id = w.id
LEFT JOIN users u ON s.created_by = u.id
ORDER BY s.created_at DESC
LIMIT 5;

-- 2. Check sale items for the most recent sale
SELECT 
  si.id,
  si.item_name,
  si.quantity,
  si.unit_price,
  si.total_price,
  p.name as product_name
FROM sale_items si
LEFT JOIN products p ON si.product_id = p.id
WHERE si.sale_id = (SELECT id FROM sales ORDER BY created_at DESC LIMIT 1);

-- 3. Check stock ledger entries for the sale
SELECT 
  sl.id,
  sl.transaction_type,
  sl.quantity,
  sl.reference_type,
  sl.opening_qty,
  sl.closing_qty,
  sl.remarks,
  p.name as product_name,
  w.name as warehouse_name,
  b.batch_number,
  sl.created_at
FROM stock_ledgers sl
LEFT JOIN products p ON sl.product_id = p.id
LEFT JOIN warehouses w ON sl.warehouse_id = w.id
LEFT JOIN batches b ON sl.batch_id = b.id
WHERE sl.reference_type = 'SALE'
ORDER BY sl.created_at DESC
LIMIT 10;

-- 4. Check warehouse stock balances
SELECT 
  wsb.id,
  w.name as warehouse_name,
  p.name as product_name,
  b.batch_number,
  wsb.quantity,
  wsb.reserved_quantity,
  wsb.available_quantity,
  wsb.last_updated
FROM warehouse_stock_balances wsb
JOIN warehouses w ON wsb.warehouse_id = w.id
JOIN products p ON wsb.product_id = p.id
LEFT JOIN batches b ON wsb.batch_id = b.id
ORDER BY wsb.last_updated DESC
LIMIT 10;

-- 5. Check batch consumption (FIFO verification)
SELECT 
  b.batch_number,
  p.name as product_name,
  w.name as warehouse_name,
  b.quantity as total_quantity,
  b.consumed_quantity,
  b.available_qty,
  b.status,
  b.received_date,
  b.expiry_date
FROM batches b
JOIN products p ON b.product_id = p.id
JOIN warehouses w ON b.warehouse_id = w.id
ORDER BY b.received_date ASC
LIMIT 20;
