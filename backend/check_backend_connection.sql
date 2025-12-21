-- ========================================
-- CHECK WHICH DATABASE BACKEND IS CONNECTING TO
-- This helps verify if backend is using the right database
-- ========================================

-- The backend uses either:
-- 1. SUPABASE_URL_DB1 + SUPABASE_SERVICE_KEY_DB1 (if set) = DB1 database
-- 2. SUPABASE_URL + SUPABASE_SERVICE_KEY (fallback) = Main database

-- Check current database connection details
SELECT 
    current_database() AS database_name,
    current_user AS connected_as_user,
    inet_server_addr() AS server_ip,
    inet_server_port() AS server_port;

-- List all databases this Supabase project can see
-- (This might be limited by permissions)
SELECT datname 
FROM pg_database 
WHERE datistemplate = false
ORDER BY datname;

-- Check if this is the main database or a separate DB1
-- (You'll need to compare this with your Vercel env vars)
SELECT 
    CASE 
        WHEN current_database() LIKE '%db1%' OR current_database() LIKE '%tracking%' THEN 'Likely DB1'
        WHEN current_database() = 'postgres' THEN 'Likely Main Database'
        ELSE 'Unknown'
    END AS database_type,
    current_database() AS actual_name;

-- Check connection string format (what backend would use)
SELECT 
    'postgresql://' || current_user || '@' || inet_server_addr() || ':' || inet_server_port() || '/' || current_database() AS connection_string_format;

