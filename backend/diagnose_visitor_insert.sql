-- ========================================
-- DIAGNOSE VISITOR INSERT ISSUE
-- This will test the exact insert the backend tries to do
-- ========================================

-- Test 1: Check if we can insert a visitor with the exact format the backend uses
DO $$
DECLARE
    test_visitor_id TEXT := 'a3753242-f021-4c2a-a48d-970523f123cd'; -- Example UUID from test
    test_timestamp TIMESTAMP WITH TIME ZONE := now();
    insert_result RECORD;
BEGIN
    RAISE NOTICE 'Testing visitor insert with UUID string: %', test_visitor_id;
    
    -- Try insert with TEXT UUID (what backend sends)
    BEGIN
        INSERT INTO "h2s_tracking_visitors" (
            "visitor_id",
            "first_seen_at",
            "last_seen_at",
            "first_utm_source",
            "first_utm_campaign",
            "last_utm_source",
            "last_utm_campaign",
            "last_referrer",
            "device_type"
        ) VALUES (
            test_visitor_id::uuid,  -- Cast TEXT to UUID
            test_timestamp,
            test_timestamp,
            NULL,
            NULL,
            NULL,
            NULL,
            '(direct)',
            NULL
        ) ON CONFLICT ("visitor_id") DO UPDATE SET
            "last_seen_at" = test_timestamp,
            "updated_at" = now()
        RETURNING * INTO insert_result;
        
        RAISE NOTICE '✅ SUCCESS: Visitor inserted/updated';
        RAISE NOTICE '   Visitor ID: %', insert_result.visitor_id;
        RAISE NOTICE '   First Seen: %', insert_result.first_seen_at;
        
        -- Clean up
        DELETE FROM "h2s_tracking_visitors" WHERE "visitor_id" = test_visitor_id::uuid;
        RAISE NOTICE '✅ Cleanup: Test visitor removed';
        
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE '❌ ERROR: %', SQLERRM;
        RAISE NOTICE '   Error Code: %', SQLSTATE;
        RAISE NOTICE '   Error Detail: %', PG_EXCEPTION_DETAIL;
        RAISE NOTICE '   Error Hint: %', PG_EXCEPTION_HINT;
    END;
END $$;

-- Test 2: Check current visitor count and recent inserts
SELECT 
    COUNT(*) AS total_visitors,
    MAX("last_seen_at") AS most_recent_visit,
    MIN("first_seen_at") AS oldest_visitor
FROM "h2s_tracking_visitors";

-- Test 3: Check if there are any constraint issues
SELECT 
    conname AS constraint_name,
    contype AS constraint_type,
    pg_get_constraintdef(oid) AS constraint_definition
FROM pg_constraint
WHERE conrelid = 'h2s_tracking_visitors'::regclass;

-- Test 4: Check table permissions for current user
SELECT 
    grantee,
    privilege_type
FROM information_schema.role_table_grants
WHERE table_schema = 'public'
    AND table_name = 'h2s_tracking_visitors';

-- Test 5: Verify the exact column types match what backend expects
SELECT 
    column_name,
    data_type,
    udt_name,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_schema = 'public'
    AND table_name = 'h2s_tracking_visitors'
    AND column_name IN ('visitor_id', 'first_seen_at', 'last_seen_at', 'first_utm_source', 'first_utm_campaign', 'last_utm_source', 'last_utm_campaign', 'last_referrer', 'device_type')
ORDER BY ordinal_position;

