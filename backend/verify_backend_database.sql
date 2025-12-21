-- ========================================
-- VERIFY BACKEND IS USING THIS DATABASE
-- This creates a test record that the backend can query
-- ========================================

-- Create a test marker that the backend can check
INSERT INTO "h2s_tracking_visitors" (
    "visitor_id",
    "first_seen_at",
    "last_seen_at"
) VALUES (
    '00000000-0000-4000-8000-000000000999'::uuid,  -- Test marker ID
    now(),
    now()
) ON CONFLICT ("visitor_id") DO UPDATE SET
    "last_seen_at" = now(),
    "updated_at" = now()
RETURNING 
    "visitor_id",
    "first_seen_at",
    current_database() AS database_name;

-- Verify it exists
SELECT 
    '✅ Test marker created in database: ' || current_database() AS status,
    "visitor_id",
    "first_seen_at"
FROM "h2s_tracking_visitors"
WHERE "visitor_id" = '00000000-0000-4000-8000-000000000999'::uuid;

-- Instructions for backend test
SELECT 
    'Backend should query for visitor_id: 00000000-0000-4000-8000-000000000999' AS instruction,
    'If backend finds it, it''s using THIS database' AS note,
    'If backend doesn''t find it, it''s using a DIFFERENT database' AS warning;

