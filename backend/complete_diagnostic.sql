-- COMPLETE DIAGNOSTIC - Returns all info in one query

WITH 
-- 1. Table schema
schema_info AS (
    SELECT 
        json_agg(json_build_object(
            'column', column_name,
            'type', data_type,
            'nullable', is_nullable
        )) AS columns
    FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'h2s_tracking_visitors'
),
-- 2. Backend columns
backend_cols AS (
    SELECT unnest(ARRAY[
        'visitor_id', 'first_seen_at', 'last_seen_at',
        'first_utm_source', 'first_utm_medium', 'first_utm_campaign', 
        'first_utm_term', 'first_utm_content', 'first_referrer',
        'last_utm_source', 'last_utm_medium', 'last_utm_campaign',
        'last_utm_term', 'last_utm_content', 'last_referrer',
        'device_type', 'customer_email', 'customer_phone'
    ]) AS col_name
),
-- 3. Missing columns
missing_cols AS (
    SELECT json_agg(bc.col_name) AS missing
    FROM backend_cols bc
    LEFT JOIN information_schema.columns ac 
        ON bc.col_name = ac.column_name 
        AND ac.table_schema = 'public' 
        AND ac.table_name = 'h2s_tracking_visitors'
    WHERE ac.column_name IS NULL
),
-- 4. RLS info
rls_info AS (
    SELECT 
        (SELECT rowsecurity FROM pg_tables WHERE schemaname = 'public' AND tablename = 'h2s_tracking_visitors') AS rls_enabled,
        json_agg(json_build_object(
            'policy', policyname,
            'command', cmd,
            'roles', roles
        )) AS policies
    FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'h2s_tracking_visitors'
)
SELECT 
    (SELECT columns FROM schema_info) AS table_columns,
    (SELECT missing FROM missing_cols) AS missing_columns,
    (SELECT rls_enabled FROM rls_info) AS rls_enabled,
    (SELECT policies FROM rls_info) AS rls_policies;

