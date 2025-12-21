-- Check if tables exist and their structure
-- Run this in Supabase SQL Editor to verify table structure

-- Check if h2s_tracking_visitors exists and show structure
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_name = 'h2s_tracking_visitors'
ORDER BY ordinal_position;

-- Check if h2s_tracking_events exists and show structure
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_name = 'h2s_tracking_events'
ORDER BY ordinal_position;

-- Check foreign key constraints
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
    AND tc.table_name = 'h2s_tracking_events';

-- Try a test insert to see what error we get
-- DO NOT RUN THIS IF YOU DON'T WANT TEST DATA
-- INSERT INTO "h2s_tracking_visitors" (
--     "visitor_id",
--     "first_seen_at",
--     "last_seen_at"
-- ) VALUES (
--     'test-visitor-' || extract(epoch from now()),
--     now(),
--     now()
-- );

