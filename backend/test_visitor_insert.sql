-- ========================================
-- TEST VISITOR INSERT
-- Run this to test if visitor insert works
-- ========================================

-- Generate a test UUID
DO $$
DECLARE
    test_visitor_id UUID := gen_random_uuid();
    test_timestamp TIMESTAMP WITH TIME ZONE := now();
BEGIN
    -- Try to insert a visitor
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
            test_visitor_id,
            test_timestamp,
            test_timestamp,
            'test_source',
            'test_campaign',
            'test_source',
            'test_campaign',
            '(direct)',
            'desktop'
        );
        
        RAISE NOTICE '✅ SUCCESS: Visitor inserted with ID: %', test_visitor_id;
        
        -- Verify it was inserted
        IF EXISTS (SELECT 1 FROM "h2s_tracking_visitors" WHERE "visitor_id" = test_visitor_id) THEN
            RAISE NOTICE '✅ VERIFIED: Visitor exists in table';
        ELSE
            RAISE NOTICE '❌ ERROR: Visitor was not found after insert';
        END IF;
        
        -- Try to insert an event referencing this visitor
        BEGIN
            INSERT INTO "h2s_tracking_events" (
                "event_id",
                "event_type",
                "visitor_id",
                "session_id",
                "occurred_at",
                "page_url",
                "page_path"
            ) VALUES (
                gen_random_uuid(),
                'page_view',
                test_visitor_id,
                gen_random_uuid()::text,
                test_timestamp,
                'https://home2smart.com/test',
                '/test'
            );
            
            RAISE NOTICE '✅ SUCCESS: Event inserted successfully';
            
            -- Clean up test data
            DELETE FROM "h2s_tracking_events" WHERE "visitor_id" = test_visitor_id;
            DELETE FROM "h2s_tracking_visitors" WHERE "visitor_id" = test_visitor_id;
            RAISE NOTICE '✅ CLEANUP: Test data removed';
            
        EXCEPTION WHEN OTHERS THEN
            RAISE NOTICE '❌ ERROR inserting event: %', SQLERRM;
            -- Clean up visitor even if event insert failed
            DELETE FROM "h2s_tracking_visitors" WHERE "visitor_id" = test_visitor_id;
        END;
        
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE '❌ ERROR inserting visitor: %', SQLERRM;
        RAISE NOTICE 'Error code: %', SQLSTATE;
    END;
END $$;

