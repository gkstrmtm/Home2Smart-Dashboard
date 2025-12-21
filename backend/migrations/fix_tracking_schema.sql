-- PART 2: Fix tracking schema - UUID-based, proper constraints, identity linking
-- Run this in Supabase SQL Editor

-- Step 1: Create identity linking table (email/phone -> customer_id)
CREATE TABLE IF NOT EXISTS "h2s_customer_identities" (
    "identity_id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "identity_type" TEXT NOT NULL, -- 'email' or 'phone'
    "identity_value_normalized" TEXT NOT NULL, -- normalized email/phone
    "customer_id" UUID NOT NULL,
    "first_seen_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "last_seen_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    
    -- Unique constraint: one identity value maps to one customer_id
    CONSTRAINT "h2s_customer_identities_unique" UNIQUE ("identity_type", "identity_value_normalized")
);

CREATE INDEX IF NOT EXISTS "h2s_customer_identities_customer_id_idx" 
    ON "h2s_customer_identities"("customer_id");
CREATE INDEX IF NOT EXISTS "h2s_customer_identities_identity_idx" 
    ON "h2s_customer_identities"("identity_type", "identity_value_normalized");

-- Step 2: Migrate h2s_tracking_visitors to UUID (if not already)
DO $$
BEGIN
    -- Check if visitor_id is already UUID type
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'h2s_tracking_visitors' 
        AND column_name = 'visitor_id' 
        AND data_type = 'text'
    ) THEN
        -- Convert TEXT to UUID
        -- First, ensure all existing visitor_ids are valid UUIDs
        -- If not, we'll need to handle migration differently
        ALTER TABLE "h2s_tracking_visitors" 
        ALTER COLUMN "visitor_id" TYPE UUID USING visitor_id::uuid;
    END IF;
    
    -- Ensure visitor_id is UUID type (create if table doesn't exist)
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'h2s_tracking_visitors' 
        AND column_name = 'visitor_id'
    ) THEN
        -- Table doesn't exist, create it with UUID
        CREATE TABLE "h2s_tracking_visitors" (
            "visitor_id" UUID PRIMARY KEY,
            "first_seen_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "last_seen_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "user_agent" TEXT,
            "ip_hash" TEXT, -- hashed IP for privacy
            "first_utm_source" TEXT,
            "first_utm_medium" TEXT,
            "first_utm_campaign" TEXT,
            "first_utm_term" TEXT,
            "first_utm_content" TEXT,
            "first_referrer" TEXT,
            "last_utm_source" TEXT,
            "last_utm_medium" TEXT,
            "last_utm_campaign" TEXT,
            "last_utm_term" TEXT,
            "last_utm_content" TEXT,
            "last_referrer" TEXT,
            "device_type" TEXT,
            "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
    END IF;
    
    -- Add missing columns if they don't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'h2s_tracking_visitors' AND column_name = 'user_agent'
    ) THEN
        ALTER TABLE "h2s_tracking_visitors" ADD COLUMN "user_agent" TEXT;
    END IF;
    
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'h2s_tracking_visitors' AND column_name = 'ip_hash'
    ) THEN
        ALTER TABLE "h2s_tracking_visitors" ADD COLUMN "ip_hash" TEXT;
    END IF;
END $$;

-- Step 3: Migrate h2s_tracking_events to proper schema
DO $$
BEGIN
    -- Check if event_id is UUID, if not convert
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'h2s_tracking_events' 
        AND column_name = 'event_id' 
        AND data_type = 'text'
    ) THEN
        -- Convert TEXT to UUID
        ALTER TABLE "h2s_tracking_events" 
        ALTER COLUMN "event_id" TYPE UUID USING event_id::uuid;
    END IF;
    
    -- Ensure visitor_id is UUID
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'h2s_tracking_events' 
        AND column_name = 'visitor_id' 
        AND data_type = 'text'
    ) THEN
        ALTER TABLE "h2s_tracking_events" 
        ALTER COLUMN "visitor_id" TYPE UUID USING visitor_id::uuid;
    END IF;
    
    -- Create table if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_name = 'h2s_tracking_events'
    ) THEN
        CREATE TABLE "h2s_tracking_events" (
            "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            "event_id" UUID NOT NULL DEFAULT gen_random_uuid(),
            "visitor_id" UUID NOT NULL,
            "event_name" TEXT NOT NULL,
            "event_ts" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            "properties" JSONB,
            "customer_id" UUID,
            "session_id" TEXT,
            "page_url" TEXT,
            "page_path" TEXT,
            "referrer" TEXT,
            "user_agent" TEXT,
            "utm_source" TEXT,
            "utm_medium" TEXT,
            "utm_campaign" TEXT,
            "utm_term" TEXT,
            "utm_content" TEXT,
            "revenue_amount" NUMERIC(10, 2),
            "order_id" UUID,
            "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            
            CONSTRAINT "h2s_tracking_events_visitor_id_fkey" 
                FOREIGN KEY ("visitor_id") 
                REFERENCES "h2s_tracking_visitors"("visitor_id") 
                ON DELETE CASCADE
        );
    END IF;
    
    -- Add missing columns
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'h2s_tracking_events' AND column_name = 'id'
    ) THEN
        ALTER TABLE "h2s_tracking_events" 
        ADD COLUMN "id" UUID DEFAULT gen_random_uuid();
        
        -- Make it primary key if event_id is currently primary key
        -- (This is complex, so we'll handle it separately if needed)
    END IF;
    
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'h2s_tracking_events' AND column_name = 'event_ts'
    ) THEN
        ALTER TABLE "h2s_tracking_events" 
        ADD COLUMN "event_ts" TIMESTAMPTZ DEFAULT NOW();
    END IF;
    
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'h2s_tracking_events' AND column_name = 'properties'
    ) THEN
        ALTER TABLE "h2s_tracking_events" 
        ADD COLUMN "properties" JSONB;
    END IF;
    
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'h2s_tracking_events' AND column_name = 'customer_id'
    ) THEN
        ALTER TABLE "h2s_tracking_events" 
        ADD COLUMN "customer_id" UUID;
    END IF;
END $$;

-- Step 4: Remove any unique constraints on visitor_id in events table
-- (Events table must allow multiple rows per visitor_id)
DO $$
DECLARE
    constraint_name TEXT;
BEGIN
    FOR constraint_name IN
        SELECT conname 
        FROM pg_constraint 
        WHERE conrelid = 'h2s_tracking_events'::regclass 
        AND contype = 'u'  -- unique constraint
        AND conkey::text LIKE '%visitor_id%'
    LOOP
        EXECUTE format('ALTER TABLE h2s_tracking_events DROP CONSTRAINT IF EXISTS %I', constraint_name);
    END LOOP;
END $$;

-- Step 5: Create indexes
CREATE INDEX IF NOT EXISTS "h2s_tracking_events_visitor_id_idx" 
    ON "h2s_tracking_events"("visitor_id");
CREATE INDEX IF NOT EXISTS "h2s_tracking_events_event_ts_idx" 
    ON "h2s_tracking_events"("event_ts");
CREATE INDEX IF NOT EXISTS "h2s_tracking_events_event_name_idx" 
    ON "h2s_tracking_events"("event_name");
CREATE INDEX IF NOT EXISTS "h2s_tracking_events_customer_id_idx" 
    ON "h2s_tracking_events"("customer_id");

-- Step 6: Helper function to normalize email/phone
CREATE OR REPLACE FUNCTION normalize_identity(
    identity_type TEXT,
    identity_value TEXT
) RETURNS TEXT AS $$
BEGIN
    IF identity_type = 'email' THEN
        RETURN LOWER(TRIM(identity_value));
    ELSIF identity_type = 'phone' THEN
        -- Remove all non-digit characters
        RETURN REGEXP_REPLACE(identity_value, '[^0-9]', '', 'g');
    ELSE
        RETURN NULL;
    END IF;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

COMMENT ON TABLE "h2s_customer_identities" IS 'Maps email/phone to customer_id for identity linking';
COMMENT ON TABLE "h2s_tracking_visitors" IS 'Tracks unique visitors (UUID-based)';
COMMENT ON TABLE "h2s_tracking_events" IS 'Stores all tracking events (allows multiple per visitor_id)';

