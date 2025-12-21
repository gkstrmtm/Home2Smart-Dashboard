-- Funnel Tracking System - Database Migration
-- Add tables for Meta Pixel events, funnel tracking, stats, revenue, cohorts

-- Meta Pixel Events table
CREATE TABLE IF NOT EXISTS "Meta_Pixel_Events" (
    "Event_ID" TEXT NOT NULL,
    "Event_Type" TEXT NOT NULL, -- PageView, ViewContent, Lead, Contact, Purchase, etc.
    "Event_Time" TIMESTAMP(3) NOT NULL,
    "User_ID" TEXT, -- Meta Pixel user ID
    "Session_ID" TEXT,
    "Page_URL" TEXT,
    "Page_Title" TEXT,
    "Content_Name" TEXT,
    "Content_Category" TEXT,
    "Value" DECIMAL(10, 2), -- Event value (for Purchase, etc.)
    "Currency" TEXT DEFAULT 'USD',
    "UTM_Source" TEXT,
    "UTM_Medium" TEXT,
    "UTM_Campaign" TEXT,
    "UTM_Term" TEXT,
    "UTM_Content" TEXT,
    "Device_Type" TEXT, -- mobile, desktop, tablet
    "Browser" TEXT,
    "IP_Address" TEXT,
    "Raw_Data" TEXT, -- JSON of full event payload
    "Created_At" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Meta_Pixel_Events_pkey" PRIMARY KEY ("Event_ID")
);

-- Funnel Stages table (tracks user progression)
CREATE TABLE IF NOT EXISTS "Funnel_Stages" (
    "Stage_ID" TEXT NOT NULL,
    "User_ID" TEXT NOT NULL,
    "Session_ID" TEXT NOT NULL,
    "Stage_Name" TEXT NOT NULL, -- visitor, browser, engaged, lead, customer
    "Stage_Entered_At" TIMESTAMP(3) NOT NULL,
    "Stage_Exited_At" TIMESTAMP(3),
    "Conversion_Value" DECIMAL(10, 2),
    "UTM_Source" TEXT,
    "UTM_Medium" TEXT,
    "UTM_Campaign" TEXT,
    "Created_At" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Funnel_Stages_pkey" PRIMARY KEY ("Stage_ID")
);

-- Revenue Transactions table
CREATE TABLE IF NOT EXISTS "Revenue_Transactions" (
    "Transaction_ID" TEXT NOT NULL,
    "User_ID" TEXT,
    "Session_ID" TEXT,
    "Transaction_Date" TIMESTAMP(3) NOT NULL,
    "Amount" DECIMAL(10, 2) NOT NULL,
    "Currency" TEXT DEFAULT 'USD',
    "Product_Service" TEXT,
    "Payment_Method" TEXT,
    "UTM_Source" TEXT,
    "UTM_Medium" TEXT,
    "UTM_Campaign" TEXT,
    "Created_At" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Revenue_Transactions_pkey" PRIMARY KEY ("Transaction_ID")
);

-- User Cohorts table (for cohort analysis)
CREATE TABLE IF NOT EXISTS "User_Cohorts" (
    "Cohort_ID" TEXT NOT NULL,
    "User_ID" TEXT NOT NULL,
    "Cohort_Date" DATE NOT NULL, -- First visit date
    "First_UTM_Source" TEXT,
    "First_UTM_Medium" TEXT,
    "First_UTM_Campaign" TEXT,
    "First_Transaction_Date" DATE,
    "Total_Revenue" DECIMAL(10, 2) DEFAULT 0,
    "Total_Transactions" INTEGER DEFAULT 0,
    "Last_Activity_Date" DATE,
    "Created_At" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_Cohorts_pkey" PRIMARY KEY ("Cohort_ID")
);

-- Tracking Health table (monitors tracking system health)
CREATE TABLE IF NOT EXISTS "Tracking_Health" (
    "Health_ID" TEXT NOT NULL,
    "Check_Date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "Meta_Pixel_Status" TEXT, -- healthy, degraded, down
    "Events_Last_24h" INTEGER DEFAULT 0,
    "Events_Last_Hour" INTEGER DEFAULT 0,
    "Last_Event_Time" TIMESTAMP(3),
    "Error_Count" INTEGER DEFAULT 0,
    "Last_Error" TEXT,
    "Notes" TEXT,

    CONSTRAINT "Tracking_Health_pkey" PRIMARY KEY ("Health_ID")
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS "Meta_Pixel_Events_Event_Time_idx" ON "Meta_Pixel_Events"("Event_Time");
CREATE INDEX IF NOT EXISTS "Meta_Pixel_Events_Event_Type_idx" ON "Meta_Pixel_Events"("Event_Type");
CREATE INDEX IF NOT EXISTS "Meta_Pixel_Events_User_ID_idx" ON "Meta_Pixel_Events"("User_ID");
CREATE INDEX IF NOT EXISTS "Meta_Pixel_Events_Session_ID_idx" ON "Meta_Pixel_Events"("Session_ID");

CREATE INDEX IF NOT EXISTS "Funnel_Stages_User_ID_idx" ON "Funnel_Stages"("User_ID");
CREATE INDEX IF NOT EXISTS "Funnel_Stages_Stage_Name_idx" ON "Funnel_Stages"("Stage_Name");
CREATE INDEX IF NOT EXISTS "Funnel_Stages_Stage_Entered_At_idx" ON "Funnel_Stages"("Stage_Entered_At");

CREATE INDEX IF NOT EXISTS "Revenue_Transactions_Transaction_Date_idx" ON "Revenue_Transactions"("Transaction_Date");
CREATE INDEX IF NOT EXISTS "Revenue_Transactions_User_ID_idx" ON "Revenue_Transactions"("User_ID");

CREATE INDEX IF NOT EXISTS "User_Cohorts_Cohort_Date_idx" ON "User_Cohorts"("Cohort_Date");
CREATE INDEX IF NOT EXISTS "User_Cohorts_User_ID_idx" ON "User_Cohorts"("User_ID");

COMMENT ON TABLE "Meta_Pixel_Events" IS 'Stores all Meta Pixel tracking events';
COMMENT ON TABLE "Funnel_Stages" IS 'Tracks user progression through funnel stages';
COMMENT ON TABLE "Revenue_Transactions" IS 'Records all revenue-generating transactions';
COMMENT ON TABLE "User_Cohorts" IS 'Tracks user cohorts for cohort analysis';
COMMENT ON TABLE "Tracking_Health" IS 'Monitors tracking system health and status';








