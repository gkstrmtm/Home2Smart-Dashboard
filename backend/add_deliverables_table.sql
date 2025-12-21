-- Create Deliverables table for tracking submitted work items
-- Status: PENDING, APPROVED, REJECTED, PUBLISHED

CREATE TABLE IF NOT EXISTS "Deliverables" (
    "Deliverable_ID" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "Title" TEXT NOT NULL,
    "Description" TEXT NOT NULL,
    "File_Link" TEXT,
    "Submitted_By" TEXT NOT NULL,
    "Status" TEXT NOT NULL DEFAULT 'PENDING',
    "Reviewed_By" TEXT,
    "Review_Notes" TEXT,
    "Reviewed_At" TIMESTAMP WITH TIME ZONE,
    "Published_At" TIMESTAMP WITH TIME ZONE,
    
    -- AI Analysis fields
    "AI_Quality_Score" INTEGER,
    "AI_Strengths" TEXT,
    "AI_Improvements" TEXT,
    "AI_Summary" TEXT,
    "AI_Analysis_Raw" TEXT,
    
    "Created_At" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    "Updated_At" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Create indexes for common queries
CREATE INDEX IF NOT EXISTS "Deliverables_Status_idx" ON "Deliverables"("Status");
CREATE INDEX IF NOT EXISTS "Deliverables_Submitted_By_idx" ON "Deliverables"("Submitted_By");
CREATE INDEX IF NOT EXISTS "Deliverables_Created_At_idx" ON "Deliverables"("Created_At" DESC);

-- Add constraint to ensure valid status values (only if it doesn't exist)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'Deliverables_Status_check'
    ) THEN
        ALTER TABLE "Deliverables" 
        ADD CONSTRAINT "Deliverables_Status_check" 
        CHECK ("Status" IN ('PENDING', 'APPROVED', 'REJECTED', 'PUBLISHED'));
    END IF;
END $$;

-- Add trigger to update Updated_At timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW."Updated_At" = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Drop trigger if it exists, then create it
DROP TRIGGER IF EXISTS update_deliverables_updated_at ON "Deliverables";
CREATE TRIGGER update_deliverables_updated_at 
BEFORE UPDATE ON "Deliverables"
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

COMMENT ON TABLE "Deliverables" IS 'Tracks submitted deliverables through review and publication workflow';
COMMENT ON COLUMN "Deliverables"."Status" IS 'PENDING: awaiting review, APPROVED: approved but not published, REJECTED: rejected, PUBLISHED: approved and published to library';

