-- AlterTable: industry D/E as percent; add industry tax rate
ALTER TABLE "IndustryYearConstant"
  ALTER COLUMN "industryDe" TYPE DECIMAL(5,2)
  USING (
    CASE
      WHEN "industryDe" > 0 AND "industryDe" < 1 THEN "industryDe" * 100
      ELSE "industryDe"
    END
  );

ALTER TABLE "IndustryYearConstant"
  ADD COLUMN "industryTaxRate" DECIMAL(5,2) NOT NULL DEFAULT 22.5;
