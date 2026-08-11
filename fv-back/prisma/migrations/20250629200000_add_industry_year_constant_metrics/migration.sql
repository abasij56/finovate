-- AlterTable
ALTER TABLE "IndustryYearConstant" ADD COLUMN "inflationRate" DECIMAL(5,2) NOT NULL DEFAULT 0;
ALTER TABLE "IndustryYearConstant" ADD COLUMN "leveredBeta" DECIMAL(18,4) NOT NULL DEFAULT 0;
ALTER TABLE "IndustryYearConstant" ADD COLUMN "industryDe" DECIMAL(18,4) NOT NULL DEFAULT 0;
