SELECT 
    product_id, 
    batch_id, 
    quantity 
FROM warehouse_stock_balances 
WHERE warehouse_id = '1815e696-dfd6-443a-a0cf-c903dc6ce607'
ORDER BY product_id, batch_id NULLS FIRST;
