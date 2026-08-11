-- Add Capital Gain % (admin input per industry + year)
ALTER TABLE "IndustryYearConstant"
  ADD COLUMN "capitalGainPct" DECIMAL(5,2);

-- Backfill from Excel model: inflation - 10.454
UPDATE "IndustryYearConstant"
SET "capitalGainPct" = GREATEST("inflationRate" - 10.454, 0)
WHERE "capitalGainPct" IS NULL;

ALTER TABLE "IndustryYearConstant"
  ALTER COLUMN "capitalGainPct" SET NOT NULL;
