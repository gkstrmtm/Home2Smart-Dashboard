-- ========================================
-- DATABASE PROBE QUERIES
-- Run these in Supabase SQL Editor to diagnose tracking issues
-- ========================================

-- 1. Check if h2s_tracking_visitors table exists and show structure
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default,
    character_maximum_length
FROM information_schema.columns
WHERE table_schema = 'public' 
    AND table_name = 'h2s_tracking_visitors'
ORDER BY ordinal_position;

-- 2. Check if h2s_tracking_events table exists and show structure
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default,
    character_maximum_length
FROM information_schema.columns
WHERE table_schema = 'public' 
    AND table_name = 'h2s_tracking_events'
ORDER BY ordinal_position;

-- 3. Check foreign key constraints
SELECT
    tc.constraint_name,
    tc.table_name,
    kcu.column_name,
    ccu.table_schema AS foreign_table_schema,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
    ON tc.constraint_name = kcu.constraint_name
    AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage AS ccu
    ON ccu.constraint_name = tc.constraint_name
    AND ccu.table_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY'
    AND tc.table_schema = 'public'
    AND tc.table_name = 'h2s_tracking_events';

-- 4. Check current database name
SELECT current_database() AS database_name;

-- 5. Check if we can see any existing visitors (test read permission)
SELECT 
    COUNT(*) AS visitor_count,
    MIN(first_seen_at) AS oldest_visitor,
    MAX(last_seen_at) AS newest_visitor
FROM h2s_tracking_visitors;

-- 6. Check if we can see any existing events (test read permission)
SELECT 
    COUNT(*) AS event_count,
    MIN(occurred_at) AS oldest_event,
    MAX(occurred_at) AS newest_event
FROM h2s_tracking_events;

-- 7. Test visitor insert (this will fail if there are issues)
-- DO NOT RUN THIS IF YOU DON'T WANT TEST DATA
-- Uncomment to test:
/*
INSERT INTO "h2s_tracking_visitors" (
    "visitor_id",
    "first_seen_at",
    "last_seen_at"
) VALUES (
    '00000000-0000-4000-8000-000000000001'::uuid,
    now(),
    now()
) ON CONFLICT ("visitor_id") DO NOTHING
RETURNING "visitor_id", "first_seen_at";
*/

-- 8. Check table permissions (if you have access to pg_catalog)
SELECT 
    schemaname,
    tablename,
    tableowner
FROM pg_tables
WHERE schemaname = 'public' 
    AND tablename IN ('h2s_tracking_visitors', 'h2s_tracking_events');

-- 9. Check for row-level security policies (RLS)
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual
FROM pg_policies
WHERE schemaname = 'public' 
    AND tablename IN ('h2s_tracking_visitors', 'h2s_tracking_events');

-- 10. Test a simple query to verify connection
SELECT 
    'Database connection OK' AS status,
    current_database() AS database,
    version() AS postgres_version;

