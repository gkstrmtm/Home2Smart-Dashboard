-- Add new columns to existing Training_Resources table
ALTER TABLE "Training_Resources" 
ADD COLUMN IF NOT EXISTS "Skills_Taught" TEXT,
ADD COLUMN IF NOT EXISTS "Difficulty_Level" TEXT DEFAULT 'BEGINNER',
ADD COLUMN IF NOT EXISTS "Estimated_Minutes" INTEGER;

-- CreateTable: Training_Completions
CREATE TABLE IF NOT EXISTS "Training_Completions" (
    "Completion_ID" TEXT NOT NULL,
    "Resource_ID" TEXT NOT NULL,
    "Completed_By" TEXT NOT NULL,
    "Completed_At" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "Notes_Learned" TEXT,
    "Comprehension_Rating" INTEGER,
    "Time_Spent_Minutes" INTEGER,
    "AI_Extracted_Concepts" TEXT,
    "AI_Knowledge_Gaps" TEXT,
    "AI_Confidence_Score" INTEGER,
    "AI_Analysis_Raw" TEXT,

    CONSTRAINT "Training_Completions_pkey" PRIMARY KEY ("Completion_ID")
);

-- CreateTable: VA_Knowledge_Profile
CREATE TABLE IF NOT EXISTS "VA_Knowledge_Profile" (
    "Profile_ID" TEXT NOT NULL,
    "VA_Name" TEXT NOT NULL,
    "Skill_Competencies" TEXT,
    "Total_Trainings_Completed" INTEGER NOT NULL DEFAULT 0,
    "Total_Learning_Hours" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "Overall_Mastery_Score" INTEGER,
    "Top_Skill_Gaps" TEXT,
    "Recommended_Trainings" TEXT,
    "Last_Analyzed_At" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "Created_At" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "Updated_At" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VA_Knowledge_Profile_pkey" PRIMARY KEY ("Profile_ID")
);

-- CreateTable: Training_Analytics
CREATE TABLE IF NOT EXISTS "Training_Analytics" (
    "Analytics_ID" TEXT NOT NULL,
    "VA_Name" TEXT NOT NULL,
    "Analysis_Date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "Category" TEXT,
    "Videos_Completed" INTEGER NOT NULL DEFAULT 0,
    "Total_Videos_In_Category" INTEGER NOT NULL DEFAULT 0,
    "Avg_Comprehension" DOUBLE PRECISION,
    "Avg_AI_Confidence" DOUBLE PRECISION,
    "Completions_Last_7_Days" INTEGER NOT NULL DEFAULT 0,
    "Completions_Last_30_Days" INTEGER NOT NULL DEFAULT 0,
    "Strongest_Skills" TEXT,
    "Weakest_Skills" TEXT,
    "Suggested_Next_Steps" TEXT,

    CONSTRAINT "Training_Analytics_pkey" PRIMARY KEY ("Analytics_ID")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Training_Completions_Completed_By_idx" ON "Training_Completions"("Completed_By");
CREATE INDEX IF NOT EXISTS "Training_Completions_Resource_ID_idx" ON "Training_Completions"("Resource_ID");
CREATE UNIQUE INDEX IF NOT EXISTS "VA_Knowledge_Profile_VA_Name_key" ON "VA_Knowledge_Profile"("VA_Name");
CREATE INDEX IF NOT EXISTS "Training_Analytics_VA_Name_idx" ON "Training_Analytics"("VA_Name");
CREATE INDEX IF NOT EXISTS "Training_Analytics_Category_idx" ON "Training_Analytics"("Category");

-- AddForeignKey (only if not exists)
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'Training_Completions_Resource_ID_fkey'
    ) THEN
        ALTER TABLE "Training_Completions" 
        ADD CONSTRAINT "Training_Completions_Resource_ID_fkey" 
        FOREIGN KEY ("Resource_ID") 
        REFERENCES "Training_Resources"("Resource_ID") 
        ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;
