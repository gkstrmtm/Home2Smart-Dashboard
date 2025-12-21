-- FIND THE EXACT MISMATCH - What code inserts vs what table has

-- 1. Show what columns the CODE tries to insert (from line 450-467)
SELECT 
    'CODE TRIES TO INSERT' AS source,
    column_name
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
) AS code_cols(column_name)
ORDER BY column_name;

-- 2. Show what columns the TABLE actually has
SELECT 
    'TABLE HAS' AS source,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns
WHERE table_schema = 'public' 
    AND table_name = 'h2s_tracking_visitors'
ORDER BY column_name;

-- 3. Find columns CODE tries to insert that DON'T exist in table
SELECT 
    code_cols.column_name AS missing_column,
    'CODE TRIES TO INSERT THIS BUT TABLE DOES NOT HAVE IT' AS issue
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
) AS code_cols(column_name)
WHERE code_cols.column_name NOT IN (
    SELECT column_name 
    FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'h2s_tracking_visitors'
);

-- 4. Find columns TABLE has that CODE doesn't insert (might be OK if nullable or has default)
SELECT 
    table_cols.column_name AS extra_column,
    table_cols.data_type,
    table_cols.is_nullable,
    table_cols.column_default
FROM information_schema.columns table_cols
WHERE table_schema = 'public' 
    AND table_name = 'h2s_tracking_visitors'
    AND column_name NOT IN (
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
    )
ORDER BY table_cols.column_name;

