SELECT 
    'Batch NULL Sum' as type, 
    SUM(quantity) as val 
FROM warehouse_stock_balances 
WHERE warehouse_id = '1815e696-dfd6-443a-a0cf-c903dc6ce607' AND batch_id IS NULL
UNION ALL
SELECT 
    'All Sum' as type, 
    SUM(quantity) as val 
FROM warehouse_stock_balances 
WHERE warehouse_id = '1815e696-dfd6-443a-a0cf-c903dc6ce607'
UNION ALL
SELECT 
    'Batch NOT NULL Sum' as type, 
    SUM(quantity) as val 
FROM warehouse_stock_balances 
WHERE warehouse_id = '1815e696-dfd6-443a-a0cf-c903dc6ce607' AND batch_id IS NOT NULL;
