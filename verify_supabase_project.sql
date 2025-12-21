-- ========================================
-- VERIFY THIS IS THE CORRECT SUPABASE PROJECT
-- Run this in Supabase SQL Editor for: https://ulbzmgmxrqyipclrbohi.supabase.co
-- ========================================

-- 1. Confirm project URL (you should see this in Supabase dashboard)
SELECT 
    'Project URL: https://ulbzmgmxrqyipclrbohi.supabase.co' AS project_info,
    current_database() AS database_name;

-- 2. Verify tracking tables exist in THIS project
SELECT 
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM information_schema.tables 
            WHERE table_schema = 'public' 
            AND table_name = 'h2s_tracking_visitors'
        ) THEN '✅ EXISTS'
        ELSE '❌ MISSING'
    END AS visitors_table,
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM information_schema.tables 
            WHERE table_schema = 'public' 
            AND table_name = 'h2s_tracking_events'
        ) THEN '✅ EXISTS'
        ELSE '❌ MISSING'
    END AS events_table;

-- 3. If tables exist, show row counts
DO $$
DECLARE
    visitor_count INTEGER := 0;
    event_count INTEGER := 0;
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'h2s_tracking_visitors'
    ) THEN
        SELECT COUNT(*) INTO visitor_count FROM "h2s_tracking_visitors";
        RAISE NOTICE 'h2s_tracking_visitors: % rows', visitor_count;
    END IF;
    
    IF EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'h2s_tracking_events'
    ) THEN
        SELECT COUNT(*) INTO event_count FROM "h2s_tracking_events";
        RAISE NOTICE 'h2s_tracking_events: % rows', event_count;
    END IF;
    
    RAISE NOTICE '';
    RAISE NOTICE '✅ If you see row counts above, tables exist in THIS project';
    RAISE NOTICE '✅ Backend SUPABASE_URL should be: https://ulbzmgmxrqyipclrbohi.supabase.co';
END $$;

-- 4. Test visitor insert in THIS project
DO $$
DECLARE
    test_id UUID := '00000000-0000-4000-8000-000000000888'::uuid;
BEGIN
    -- Try insert
    INSERT INTO "h2s_tracking_visitors" (
        "visitor_id",
        "first_seen_at",
        "last_seen_at"
    ) VALUES (
        test_id,
        now(),
        now()
    ) ON CONFLICT ("visitor_id") DO UPDATE SET
        "last_seen_at" = now();
    
    RAISE NOTICE '✅ SUCCESS: Can insert visitors in this project';
    
    -- Clean up
    DELETE FROM "h2s_tracking_visitors" WHERE "visitor_id" = test_id;
    RAISE NOTICE '✅ Cleanup: Test visitor removed';
    
EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE '❌ ERROR: Cannot insert visitor - %', SQLERRM;
    RAISE NOTICE 'Error code: %', SQLSTATE;
END $$;

