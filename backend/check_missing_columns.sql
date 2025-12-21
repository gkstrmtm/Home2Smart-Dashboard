-- Check which columns CODE tries to insert that DON'T exist in table

SELECT 
    'MISSING COLUMN' AS issue,
    code_col.column_name,
    'Code tries to insert this but table does not have it' AS description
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
) AS code_col(column_name)
WHERE code_col.column_name NOT IN (
    SELECT column_name 
    FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'h2s_tracking_visitors'
);

-- If this returns empty, then all columns exist
-- If it returns rows, those are the missing columns causing the insert to fail

