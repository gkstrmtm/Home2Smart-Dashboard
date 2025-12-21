-- SIMPLIFIED PROBE - Run each section separately for clear results

-- ============================================
-- PART 1: Check which columns exist
-- ============================================
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'public' 
    AND table_name = 'h2s_tracking_visitors'
ORDER BY ordinal_position;

-- ============================================
-- PART 2: Check which columns backend tries to insert
-- ============================================
SELECT unnest(ARRAY[
    'visitor_id',
    'first_seen_at',
    'last_seen_at',
    'first_utm_source',
    'first_utm_medium',
    'first_utm_campaign',
    'first_utm_term',
    'first_utm_content',
    'first_referrer',
    'last_utm_source',
    'last_utm_medium',
    'last_utm_campaign',
    'last_utm_term',
    'last_utm_content',
    'last_referrer',
    'device_type',
    'customer_email',
    'customer_phone'
]) AS backend_column;

-- ============================================
-- PART 3: Find missing columns
-- ============================================
WITH backend_cols AS (
    SELECT unnest(ARRAY[
        'visitor_id', 'first_seen_at', 'last_seen_at',
        'first_utm_source', 'first_utm_medium', 'first_utm_campaign', 
        'first_utm_term', 'first_utm_content', 'first_referrer',
        'last_utm_source', 'last_utm_medium', 'last_utm_campaign',
        'last_utm_term', 'last_utm_content', 'last_referrer',
        'device_type', 'customer_email', 'customer_phone'
    ]) AS col_name
),
actual_cols AS (
    SELECT column_name
    FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'h2s_tracking_visitors'
)
SELECT bc.col_name AS missing_column
FROM backend_cols bc
LEFT JOIN actual_cols ac ON bc.col_name = ac.column_name
WHERE ac.column_name IS NULL;

-- ============================================
-- PART 4: Test simple insert (minimal fields)
-- ============================================
INSERT INTO h2s_tracking_visitors (
    visitor_id,
    first_seen_at,
    last_seen_at
) VALUES (
    'a3753242-f021-4c2a-a48d-970523f123cd'::uuid,
    NOW(),
    NOW()
)
ON CONFLICT (visitor_id) DO NOTHING
RETURNING visitor_id, first_seen_at;

-- ============================================
-- PART 5: Check RLS (if any policies exist)
-- ============================================
SELECT COUNT(*) AS rls_policy_count
FROM pg_policies
WHERE schemaname = 'public' 
    AND tablename = 'h2s_tracking_visitors';

