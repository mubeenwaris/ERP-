-- Quick fix SQL to remove location.type column from tenant database
-- Run this on your tenant database

-- Step 1: Drop the type column from locations table
ALTER TABLE "locations" DROP COLUMN IF EXISTS "type";

-- Step 2: Drop the LocationType enum if it exists and is not used elsewhere
DROP TYPE IF EXISTS "LocationType";

-- Verify the column is removed
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'locations' 
AND column_name = 'type';
-- Should return 0 rows

