-- Create VA_Knowledge_Profiles table
CREATE TABLE IF NOT EXISTS "VA_Knowledge_Profiles" (
    "Profile_ID" TEXT NOT NULL DEFAULT gen_random_uuid()::text,
    "VA_Name" TEXT NOT NULL,
    "Skill_Competencies" JSONB DEFAULT '{}'::jsonb,
    "Top_Skill_Gaps" JSONB DEFAULT '[]'::jsonb,
    "Recommended_Trainings" JSONB DEFAULT '[]'::jsonb,
    "Last_Updated" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "Created_At" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT "VA_Knowledge_Profiles_pkey" PRIMARY KEY ("Profile_ID")
);

-- Create unique index on VA_Name
CREATE UNIQUE INDEX IF NOT EXISTS "VA_Knowledge_Profiles_VA_Name_key" ON "VA_Knowledge_Profiles"("VA_Name");

-- Create Training_Analytics table
CREATE TABLE IF NOT EXISTS "Training_Analytics" (
    "Analytics_ID" TEXT NOT NULL DEFAULT gen_random_uuid()::text,
    "VA_Name" TEXT NOT NULL,
    "Category" TEXT,
    "Analysis_Date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "Completion_Rate" DOUBLE PRECISION,
    "Average_Score" DOUBLE PRECISION,
    "Time_Investment_Minutes" INTEGER,
    "Skill_Improvements" JSONB DEFAULT '{}'::jsonb,
    "Recommended_Next_Steps" JSONB DEFAULT '[]'::jsonb,
    
    CONSTRAINT "Training_Analytics_pkey" PRIMARY KEY ("Analytics_ID")
);
