-- Verify the warehouse_id column was created correctly

-- Check column details
SELECT 
    column_name, 
    data_type, 
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'production_orders' 
AND column_name = 'warehouse_id';

-- Check foreign key constraint
SELECT 
    tc.constraint_name,
    tc.table_name,
    kcu.column_name,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
    ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage AS ccu
    ON ccu.constraint_name = tc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY'
    AND tc.table_name = 'production_orders'
    AND kcu.column_name = 'warehouse_id';

-- Check index
SELECT 
    indexname,
    indexdef
FROM pg_indexes
WHERE tablename = 'production_orders'
    AND indexname LIKE '%warehouse_id%';

