-- TEST EXACT INSERT - What the code is trying to do

-- This is EXACTLY what the backend code tries to insert
DO $$
DECLARE
    test_visitor_id TEXT := 'a3753242-f021-4c2a-a48d-970523f123cd';
    test_timestamp TIMESTAMP WITH TIME ZONE := now();
    insert_data JSONB;
BEGIN
    -- This is the EXACT insertData object from the code (line 450-467)
    insert_data := jsonb_build_object(
        'visitor_id', test_visitor_id::uuid,
        'first_seen_at', test_timestamp,
        'last_seen_at', test_timestamp,
        'first_utm_source', NULL,
        'first_utm_medium', NULL,
        'first_utm_campaign', NULL,
        'first_utm_term', NULL,
        'first_utm_content', NULL,
        'first_referrer', NULL,
        'last_utm_source', NULL,
        'last_utm_medium', NULL,
        'last_utm_campaign', NULL,
        'last_utm_term', NULL,
        'last_utm_content', NULL,
        'last_referrer', '(direct)',
        'device_type', NULL
    );
    
    RAISE NOTICE 'Attempting insert with data: %', insert_data;
    
    BEGIN
        INSERT INTO "h2s_tracking_visitors" (
            visitor_id,
            first_seen_at,
            last_seen_at,
            first_utm_source,
            first_utm_medium,
            first_utm_campaign,
            first_utm_term,
            first_utm_content,
            first_referrer,
            last_utm_source,
            last_utm_medium,
            last_utm_campaign,
            last_utm_term,
            last_utm_content,
            last_referrer,
            device_type
        ) VALUES (
            (insert_data->>'visitor_id')::uuid,
            (insert_data->>'first_seen_at')::timestamptz,
            (insert_data->>'last_seen_at')::timestamptz,
            NULLIF(insert_data->>'first_utm_source', 'null'),
            NULLIF(insert_data->>'first_utm_medium', 'null'),
            NULLIF(insert_data->>'first_utm_campaign', 'null'),
            NULLIF(insert_data->>'first_utm_term', 'null'),
            NULLIF(insert_data->>'first_utm_content', 'null'),
            NULLIF(insert_data->>'first_referrer', 'null'),
            NULLIF(insert_data->>'last_utm_source', 'null'),
            NULLIF(insert_data->>'last_utm_medium', 'null'),
            NULLIF(insert_data->>'last_utm_campaign', 'null'),
            NULLIF(insert_data->>'last_utm_term', 'null'),
            NULLIF(insert_data->>'last_utm_content', 'null'),
            NULLIF(insert_data->>'last_referrer', 'null'),
            NULLIF(insert_data->>'device_type', 'null')
        );
        
        RAISE NOTICE '✅ SUCCESS: Insert worked!';
        
        -- Clean up
        DELETE FROM "h2s_tracking_visitors" WHERE visitor_id = test_visitor_id::uuid;
        
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE '❌ ERROR: %', SQLERRM;
        RAISE NOTICE 'Error Code: %', SQLSTATE;
        RAISE NOTICE 'Error Detail: %', PG_EXCEPTION_DETAIL;
        RAISE NOTICE 'Error Hint: %', PG_EXCEPTION_HINT;
    END;
END $$;

