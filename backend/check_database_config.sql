-- ========================================
-- CHECK DATABASE CONFIGURATION
-- Run this to see which database you're connected to
-- ========================================

-- 1. Current database info
SELECT 
    current_database() AS current_database,
    current_user AS current_user,
    version() AS postgres_version;

-- 2. List all tables in public schema
SELECT 
    table_name,
    table_type
FROM information_schema.tables
WHERE table_schema = 'public'
ORDER BY table_name;

-- 3. Check if tracking tables exist
SELECT 
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM information_schema.tables 
            WHERE table_schema = 'public' 
            AND table_name = 'h2s_tracking_visitors'
        ) THEN '✅ EXISTS'
        ELSE '❌ MISSING'
    END AS visitors_table_status,
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM information_schema.tables 
            WHERE table_schema = 'public' 
            AND table_name = 'h2s_tracking_events'
        ) THEN '✅ EXISTS'
        ELSE '❌ MISSING'
    END AS events_table_status;

-- 4. Check table row counts (if tables exist)
SELECT 
    'h2s_tracking_visitors' AS table_name,
    COUNT(*) AS row_count
FROM information_schema.tables
WHERE table_schema = 'public' AND table_name = 'h2s_tracking_visitors'
UNION ALL
SELECT 
    'h2s_tracking_events' AS table_name,
    COUNT(*) AS row_count
FROM information_schema.tables
WHERE table_schema = 'public' AND table_name = 'h2s_tracking_events';

-- 5. If tables exist, get actual row counts
DO $$
DECLARE
    visitor_count INTEGER;
    event_count INTEGER;
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'h2s_tracking_visitors'
    ) THEN
        SELECT COUNT(*) INTO visitor_count FROM "h2s_tracking_visitors";
        RAISE NOTICE 'h2s_tracking_visitors: % rows', visitor_count;
    ELSE
        RAISE NOTICE 'h2s_tracking_visitors: TABLE DOES NOT EXIST';
    END IF;
    
    IF EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'h2s_tracking_events'
    ) THEN
        SELECT COUNT(*) INTO event_count FROM "h2s_tracking_events";
        RAISE NOTICE 'h2s_tracking_events: % rows', event_count;
    ELSE
        RAISE NOTICE 'h2s_tracking_events: TABLE DOES NOT EXIST';
    END IF;
END $$;

