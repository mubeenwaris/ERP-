-- Add DRAFT status to MaterialRequestStatus enum
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_enum 
        WHERE enumlabel = 'DRAFT' 
        AND enumtypid = (SELECT oid FROM pg_type WHERE typname = 'MaterialRequestStatus')
    ) THEN
        ALTER TYPE "MaterialRequestStatus" ADD VALUE 'DRAFT';
    END IF;
END $$;

