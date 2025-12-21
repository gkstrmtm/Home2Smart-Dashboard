-- Check RLS policies that might be blocking inserts

-- Show all RLS policies on h2s_tracking_visitors
SELECT 
    policyname,
    permissive,
    roles,
    cmd AS command,
    qual AS using_expression,
    with_check AS with_check_expression
FROM pg_policies
WHERE schemaname = 'public' 
    AND tablename = 'h2s_tracking_visitors'
ORDER BY policyname;

-- Check if RLS is enabled on the table
SELECT 
    tablename,
    rowsecurity AS rls_enabled
FROM pg_tables
WHERE schemaname = 'public' 
    AND tablename = 'h2s_tracking_visitors';

-- Check if service role can bypass RLS (should be able to)
SELECT 
    rolname,
    rolbypassrls AS can_bypass_rls
FROM pg_roles
WHERE rolname IN ('service_role', 'postgres', 'anon', 'authenticated');

