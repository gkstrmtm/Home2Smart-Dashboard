-- Add missing columns to Training_Resources table
ALTER TABLE "Training_Resources" 
ADD COLUMN IF NOT EXISTS "Skills_Taught" TEXT,
ADD COLUMN IF NOT EXISTS "Difficulty_Level" TEXT DEFAULT 'BEGINNER',
ADD COLUMN IF NOT EXISTS "Estimated_Minutes" INTEGER;

-- Also create the TrainingCompletion table if it doesn't exist
CREATE TABLE IF NOT EXISTS "Training_Completion" (
    "Completion_ID" TEXT NOT NULL,
    "Resource_ID" TEXT NOT NULL,
    "Completed_By" TEXT NOT NULL,
    "Completed_At" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "Notes" TEXT,
    "Time_Spent_Minutes" INTEGER,
    "Quiz_Score" INTEGER,
    
    CONSTRAINT "Training_Completion_pkey" PRIMARY KEY ("Completion_ID")
);

-- Add foreign key constraint
ALTER TABLE "Training_Completion" 
DROP CONSTRAINT IF EXISTS "Training_Completion_Resource_ID_fkey";

ALTER TABLE "Training_Completion" 
ADD CONSTRAINT "Training_Completion_Resource_ID_fkey" 
FOREIGN KEY ("Resource_ID") REFERENCES "Training_Resources"("Resource_ID") 
ON DELETE RESTRICT ON UPDATE CASCADE;
