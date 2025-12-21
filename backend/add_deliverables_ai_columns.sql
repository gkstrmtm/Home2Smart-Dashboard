-- Add AI Analysis columns to Deliverables table
-- Run this if the Deliverables table already exists

ALTER TABLE "Deliverables" 
ADD COLUMN IF NOT EXISTS "AI_Quality_Score" INTEGER,
ADD COLUMN IF NOT EXISTS "AI_Strengths" TEXT,
ADD COLUMN IF NOT EXISTS "AI_Improvements" TEXT,
ADD COLUMN IF NOT EXISTS "AI_Summary" TEXT,
ADD COLUMN IF NOT EXISTS "AI_Analysis_Raw" TEXT;

COMMENT ON COLUMN "Deliverables"."AI_Quality_Score" IS '0-100 quality assessment from AI';
COMMENT ON COLUMN "Deliverables"."AI_Strengths" IS 'JSON array of identified strengths';
COMMENT ON COLUMN "Deliverables"."AI_Improvements" IS 'JSON array of suggested improvements';
COMMENT ON COLUMN "Deliverables"."AI_Summary" IS 'Brief AI summary of the deliverable';
COMMENT ON COLUMN "Deliverables"."AI_Analysis_Raw" IS 'Full AI analysis response as JSON';









