-- PROBE EXACT SCHEMA - Find the mismatch

-- 1. Get EXACT column names and types for h2s_tracking_visitors
SELECT 
    column_name,
    data_type,
    udt_name,
    is_nullable,
    column_default,
    character_maximum_length
FROM information_schema.columns
WHERE table_schema = 'public' 
    AND table_name = 'h2s_tracking_visitors'
ORDER BY ordinal_position;

-- 2. Get EXACT column names for h2s_tracking_events
SELECT 
    column_name,
    data_type,
    udt_name,
    is_nullable
FROM information_schema.columns
WHERE table_schema = 'public' 
    AND table_name = 'h2s_tracking_events'
ORDER BY ordinal_position;

-- 3. Check what columns the code is trying to insert
-- Code tries to insert these into visitors:
-- visitor_id, first_seen_at, last_seen_at, first_utm_source, first_utm_medium, 
-- first_utm_campaign, first_utm_term, first_utm_content, first_referrer,
-- last_utm_source, last_utm_medium, last_utm_campaign, last_utm_term, 
-- last_utm_content, last_referrer, device_type, customer_email, customer_phone

-- 4. Find which columns DON'T exist
SELECT 
    'MISSING IN TABLE' AS status,
    column_name AS code_tries_to_insert
FROM (
    VALUES 
        ('visitor_id'),
        ('first_seen_at'),
        ('last_seen_at'),
        ('first_utm_source'),
        ('first_utm_medium'),
        ('first_utm_campaign'),
        ('first_utm_term'),
        ('first_utm_content'),
        ('first_referrer'),
        ('last_utm_source'),
        ('last_utm_medium'),
        ('last_utm_campaign'),
        ('last_utm_term'),
        ('last_utm_content'),
        ('last_referrer'),
        ('device_type'),
        ('customer_email'),
        ('customer_phone')
) AS code_columns(column_name)
WHERE column_name NOT IN (
    SELECT column_name 
    FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'h2s_tracking_visitors'
);

