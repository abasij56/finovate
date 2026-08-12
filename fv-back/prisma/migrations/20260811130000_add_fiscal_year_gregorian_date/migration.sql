-- Additive / non-destructive: existing FiscalYear rows keep working (gregorianDate NULL).
-- Matches Excel Date sheet DateCode (full Gregorian date).
ALTER TABLE "FiscalYear" ADD COLUMN "gregorianDate" DATE;

CREATE UNIQUE INDEX "FiscalYear_gregorianDate_key" ON "FiscalYear"("gregorianDate");
