-- H2S Tracking System - Database Migration
-- Creates h2s_tracking_visitors and h2s_tracking_events tables
-- Run this in Supabase SQL Editor

-- Visitors table (must exist before events due to foreign key)
-- Use CREATE TABLE (not IF NOT EXISTS) to avoid conflicts if table exists with different schema
-- If table exists, you may need to ALTER TABLE to add missing columns

-- First, check if table exists and add missing columns if needed
DO $$
BEGIN
    -- Create table if it doesn't exist
    IF NOT EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'h2s_tracking_visitors') THEN
        CREATE TABLE "h2s_tracking_visitors" (
            "visitor_id" TEXT NOT NULL,
            "first_seen_at" TIMESTAMP(3) NOT NULL,
            "last_seen_at" TIMESTAMP(3) NOT NULL,
            "first_utm_source" TEXT,
            "first_utm_campaign" TEXT,
            "last_utm_source" TEXT,
            "last_utm_campaign" TEXT,
            "last_referrer" TEXT,
            "device_type" TEXT,
            "customer_email" TEXT,
            "customer_phone" TEXT,
            "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

            CONSTRAINT "h2s_tracking_visitors_pkey" PRIMARY KEY ("visitor_id")
        );
    ELSE
        -- Table exists - add missing columns if they don't exist
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'h2s_tracking_visitors' AND column_name = 'customer_email') THEN
            ALTER TABLE "h2s_tracking_visitors" ADD COLUMN "customer_email" TEXT;
        END IF;
        
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'h2s_tracking_visitors' AND column_name = 'customer_phone') THEN
            ALTER TABLE "h2s_tracking_visitors" ADD COLUMN "customer_phone" TEXT;
        END IF;
        
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'h2s_tracking_visitors' AND column_name = 'first_utm_source') THEN
            ALTER TABLE "h2s_tracking_visitors" ADD COLUMN "first_utm_source" TEXT;
        END IF;
        
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'h2s_tracking_visitors' AND column_name = 'first_utm_campaign') THEN
            ALTER TABLE "h2s_tracking_visitors" ADD COLUMN "first_utm_campaign" TEXT;
        END IF;
        
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'h2s_tracking_visitors' AND column_name = 'last_utm_source') THEN
            ALTER TABLE "h2s_tracking_visitors" ADD COLUMN "last_utm_source" TEXT;
        END IF;
        
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'h2s_tracking_visitors' AND column_name = 'last_utm_campaign') THEN
            ALTER TABLE "h2s_tracking_visitors" ADD COLUMN "last_utm_campaign" TEXT;
        END IF;
        
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'h2s_tracking_visitors' AND column_name = 'last_referrer') THEN
            ALTER TABLE "h2s_tracking_visitors" ADD COLUMN "last_referrer" TEXT;
        END IF;
        
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'h2s_tracking_visitors' AND column_name = 'device_type') THEN
            ALTER TABLE "h2s_tracking_visitors" ADD COLUMN "device_type" TEXT;
        END IF;
        
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'h2s_tracking_visitors' AND column_name = 'first_seen_at') THEN
            ALTER TABLE "h2s_tracking_visitors" ADD COLUMN "first_seen_at" TIMESTAMP(3);
        END IF;
        
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'h2s_tracking_visitors' AND column_name = 'last_seen_at') THEN
            ALTER TABLE "h2s_tracking_visitors" ADD COLUMN "last_seen_at" TIMESTAMP(3);
        END IF;
        
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'h2s_tracking_visitors' AND column_name = 'created_at') THEN
            ALTER TABLE "h2s_tracking_visitors" ADD COLUMN "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
        END IF;
        
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'h2s_tracking_visitors' AND column_name = 'updated_at') THEN
            ALTER TABLE "h2s_tracking_visitors" ADD COLUMN "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
        END IF;
    END IF;
END $$;

-- Events table (references visitors via foreign key)
DO $$
BEGIN
    IF NOT EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'h2s_tracking_events') THEN
        CREATE TABLE "h2s_tracking_events" (
            "event_id" TEXT NOT NULL,
            "event_type" TEXT NOT NULL,
            "event_name" TEXT,
            "visitor_id" TEXT NOT NULL,
            "session_id" TEXT,
            "occurred_at" TIMESTAMP(3) NOT NULL,
            "page_url" TEXT,
            "page_path" TEXT,
            "referrer" TEXT,
            "user_agent" TEXT,
            "utm_source" TEXT,
            "utm_medium" TEXT,
            "utm_campaign" TEXT,
            "utm_term" TEXT,
            "utm_content" TEXT,
            "element_id" TEXT,
            "element_text" TEXT,
            "metadata" TEXT,
            "revenue_amount" DECIMAL(10, 2),
            "order_id" TEXT,
            "customer_email" TEXT,
            "customer_phone" TEXT,
            "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

            CONSTRAINT "h2s_tracking_events_pkey" PRIMARY KEY ("event_id"),
            CONSTRAINT "h2s_tracking_events_visitor_id_fkey" FOREIGN KEY ("visitor_id") 
                REFERENCES "h2s_tracking_visitors"("visitor_id") 
                ON DELETE CASCADE
        );
    ELSE
        -- Table exists - add missing columns if they don't exist
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'h2s_tracking_events' AND column_name = 'customer_email') THEN
            ALTER TABLE "h2s_tracking_events" ADD COLUMN "customer_email" TEXT;
        END IF;
        
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'h2s_tracking_events' AND column_name = 'customer_phone') THEN
            ALTER TABLE "h2s_tracking_events" ADD COLUMN "customer_phone" TEXT;
        END IF;
        
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'h2s_tracking_events' AND column_name = 'revenue_amount') THEN
            ALTER TABLE "h2s_tracking_events" ADD COLUMN "revenue_amount" DECIMAL(10, 2);
        END IF;
        
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'h2s_tracking_events' AND column_name = 'order_id') THEN
            ALTER TABLE "h2s_tracking_events" ADD COLUMN "order_id" TEXT;
        END IF;
        
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'h2s_tracking_events' AND column_name = 'element_id') THEN
            ALTER TABLE "h2s_tracking_events" ADD COLUMN "element_id" TEXT;
        END IF;
        
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'h2s_tracking_events' AND column_name = 'element_text') THEN
            ALTER TABLE "h2s_tracking_events" ADD COLUMN "element_text" TEXT;
        END IF;
        
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'h2s_tracking_events' AND column_name = 'metadata') THEN
            ALTER TABLE "h2s_tracking_events" ADD COLUMN "metadata" TEXT;
        END IF;
        
        -- Add foreign key constraint if it doesn't exist
        IF NOT EXISTS (
            SELECT 1 FROM information_schema.table_constraints 
            WHERE constraint_name = 'h2s_tracking_events_visitor_id_fkey'
        ) THEN
            ALTER TABLE "h2s_tracking_events" 
            ADD CONSTRAINT "h2s_tracking_events_visitor_id_fkey" 
            FOREIGN KEY ("visitor_id") 
            REFERENCES "h2s_tracking_visitors"("visitor_id") 
            ON DELETE CASCADE;
        END IF;
    END IF;
END $$;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS "h2s_tracking_visitors_last_seen_at_idx" 
    ON "h2s_tracking_visitors"("last_seen_at");
CREATE INDEX IF NOT EXISTS "h2s_tracking_visitors_customer_email_idx" 
    ON "h2s_tracking_visitors"("customer_email");
CREATE INDEX IF NOT EXISTS "h2s_tracking_visitors_customer_phone_idx" 
    ON "h2s_tracking_visitors"("customer_phone");

CREATE INDEX IF NOT EXISTS "h2s_tracking_events_visitor_id_idx" 
    ON "h2s_tracking_events"("visitor_id");
CREATE INDEX IF NOT EXISTS "h2s_tracking_events_session_id_idx" 
    ON "h2s_tracking_events"("session_id");
CREATE INDEX IF NOT EXISTS "h2s_tracking_events_occurred_at_idx" 
    ON "h2s_tracking_events"("occurred_at");
CREATE INDEX IF NOT EXISTS "h2s_tracking_events_event_type_idx" 
    ON "h2s_tracking_events"("event_type");
CREATE INDEX IF NOT EXISTS "h2s_tracking_events_utm_campaign_idx" 
    ON "h2s_tracking_events"("utm_campaign");

COMMENT ON TABLE "h2s_tracking_visitors" IS 'Tracks unique visitors across sessions';
COMMENT ON TABLE "h2s_tracking_events" IS 'Stores all tracking events with visitor attribution';

