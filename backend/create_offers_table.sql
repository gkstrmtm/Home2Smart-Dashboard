-- Offers Table for Home2Smart Offer Builder
-- Stores offer drafts, variants, and performance data

CREATE TABLE IF NOT EXISTS "Offers" (
    "Offer_ID" TEXT NOT NULL PRIMARY KEY,
    "Created_By" TEXT NOT NULL,
    "Created_At" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "Updated_At" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "SKU_ID" TEXT,
    "Status" TEXT NOT NULL DEFAULT 'DRAFT', -- DRAFT, ACTIVE, ARCHIVED
    "Guardrail_Status" TEXT, -- PASS, BORDERLINE, FAIL
    "Profit_Per_Job" DECIMAL(10, 2),
    "Margin_Pct" DECIMAL(5, 4),
    "Message_Context" JSONB, -- Full messageContext object (executive_summary, objections, etc.)
    "Economics" JSONB, -- Full offer economics (prices, costs, guardrails)
    "AI_Analysis" JSONB, -- AI quality analysis results
    "Performance_Data" JSONB -- Performance tracking (if available)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS "Offers_Created_By_idx" ON "Offers"("Created_By");
CREATE INDEX IF NOT EXISTS "Offers_Status_idx" ON "Offers"("Status");
CREATE INDEX IF NOT EXISTS "Offers_SKU_ID_idx" ON "Offers"("SKU_ID");
CREATE INDEX IF NOT EXISTS "Offers_Created_At_idx" ON "Offers"("Created_At" DESC);

-- Comments
COMMENT ON TABLE "Offers" IS 'Stores offer drafts and variants from the Offer Builder tool';
COMMENT ON COLUMN "Offers"."Message_Context" IS 'JSONB containing executive_summary, objections, proof, urgency, platform copy, etc.';
COMMENT ON COLUMN "Offers"."Economics" IS 'JSONB containing pricing, costs, guardrails, and profitability data';
COMMENT ON COLUMN "Offers"."AI_Analysis" IS 'JSONB containing AI quality analysis results (objection strength, urgency believability, etc.)';
COMMENT ON COLUMN "Offers"."Performance_Data" IS 'JSONB for tracking offer performance (conversions, revenue, etc.) if available';


