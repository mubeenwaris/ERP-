-- Manual fix for tenant database: Remove location.type column
-- Run this directly on the tenant database

-- Step 1: Drop the type column from locations table (if it exists)
ALTER TABLE "locations" DROP COLUMN IF EXISTS "type";

-- Step 2: Drop the LocationType enum if it exists and is not used elsewhere
DROP TYPE IF EXISTS "LocationType";

-- Verify the column is removed
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'locations' 
AND column_name = 'type';
-- Should return 0 rows if successful

