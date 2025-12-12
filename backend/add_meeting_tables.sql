-- Meeting Tracker System - Database Migration
-- Add Meetings, Meeting_Attendees, Calendar_Integrations tables

-- Create Meetings table
CREATE TABLE IF NOT EXISTS "Meetings" (
    "Meeting_ID" TEXT NOT NULL,
    "Candidate_ID" TEXT,
    "Meeting_Type" TEXT NOT NULL,
    "Scheduled_At" TIMESTAMP(3) NOT NULL,
    "Duration_Minutes" INTEGER NOT NULL DEFAULT 30,
    "Status" TEXT NOT NULL DEFAULT 'SCHEDULED',
    "Meeting_URL" TEXT,
    "Join_URL" TEXT,
    "Calendar_Event_ID" TEXT,
    "Provider" TEXT NOT NULL DEFAULT 'CALENDLY',
    "Scheduled_By" TEXT NOT NULL,
    "Meeting_Notes" TEXT,
    "Outcome" TEXT,
    "Outcome_Notes" TEXT,
    "Reminder_Sent" BOOLEAN DEFAULT FALSE,
    "Confirmation_Sent" BOOLEAN DEFAULT FALSE,
    "Created_At" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "Updated_At" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "Completed_At" TIMESTAMP(3),
    "Cancelled_At" TIMESTAMP(3),
    "Cancelled_Reason" TEXT,

    CONSTRAINT "Meetings_pkey" PRIMARY KEY ("Meeting_ID")
);

-- Create Meeting_Attendees table
CREATE TABLE IF NOT EXISTS "Meeting_Attendees" (
    "Attendee_ID" TEXT NOT NULL,
    "Meeting_ID" TEXT NOT NULL,
    "Attendee_Name" TEXT NOT NULL,
    "Attendee_Email" TEXT,
    "Role" TEXT,
    "RSVP_Status" TEXT DEFAULT 'PENDING',

    CONSTRAINT "Meeting_Attendees_pkey" PRIMARY KEY ("Attendee_ID")
);

-- Create Calendar_Integrations table
CREATE TABLE IF NOT EXISTS "Calendar_Integrations" (
    "Config_ID" TEXT NOT NULL,
    "Provider" TEXT NOT NULL,
    "API_Key" TEXT,
    "Access_Token" TEXT,
    "Refresh_Token" TEXT,
    "Calendar_ID" TEXT,
    "Webhook_URL" TEXT,
    "Webhook_Secret" TEXT,
    "Active" BOOLEAN DEFAULT TRUE,
    "Created_At" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "Updated_At" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Calendar_Integrations_pkey" PRIMARY KEY ("Config_ID")
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS "Meetings_Candidate_ID_idx" ON "Meetings"("Candidate_ID");
CREATE INDEX IF NOT EXISTS "Meetings_Scheduled_At_idx" ON "Meetings"("Scheduled_At");
CREATE INDEX IF NOT EXISTS "Meetings_Status_idx" ON "Meetings"("Status");
CREATE INDEX IF NOT EXISTS "Meetings_Provider_idx" ON "Meetings"("Provider");

-- Add foreign key constraints
ALTER TABLE "Meetings" 
    ADD CONSTRAINT "Meetings_Candidate_ID_fkey" 
    FOREIGN KEY ("Candidate_ID") 
    REFERENCES "Candidate_Master"("Candidate_ID") 
    ON DELETE SET NULL 
    ON UPDATE CASCADE;

ALTER TABLE "Meeting_Attendees" 
    ADD CONSTRAINT "Meeting_Attendees_Meeting_ID_fkey" 
    FOREIGN KEY ("Meeting_ID") 
    REFERENCES "Meetings"("Meeting_ID") 
    ON DELETE CASCADE 
    ON UPDATE CASCADE;

-- Insert sample Calendly configuration (update with real values)
INSERT INTO "Calendar_Integrations" (
    "Config_ID",
    "Provider",
    "API_Key",
    "Active",
    "Created_At",
    "Updated_At"
) VALUES (
    'CALENDLY_CONFIG_001',
    'CALENDLY',
    NULL, -- Will be set via environment variable
    TRUE,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
) ON CONFLICT ("Config_ID") DO NOTHING;
