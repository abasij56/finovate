-- CreateTable
CREATE TABLE "IndustryYearConstant" (
    "id" TEXT NOT NULL,
    "industryId" TEXT NOT NULL,
    "fiscalYearId" TEXT NOT NULL,
    "evSale" DECIMAL(18,4) NOT NULL,
    "evOpProfit" DECIMAL(18,4) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "IndustryYearConstant_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "IndustryYearConstant_industryId_idx" ON "IndustryYearConstant"("industryId");

-- CreateIndex
CREATE INDEX "IndustryYearConstant_fiscalYearId_idx" ON "IndustryYearConstant"("fiscalYearId");

-- CreateIndex
CREATE UNIQUE INDEX "IndustryYearConstant_industryId_fiscalYearId_key" ON "IndustryYearConstant"("industryId", "fiscalYearId");

-- AddForeignKey
ALTER TABLE "IndustryYearConstant" ADD CONSTRAINT "IndustryYearConstant_industryId_fkey" FOREIGN KEY ("industryId") REFERENCES "Industry"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IndustryYearConstant" ADD CONSTRAINT "IndustryYearConstant_fiscalYearId_fkey" FOREIGN KEY ("fiscalYearId") REFERENCES "FiscalYear"("id") ON DELETE CASCADE ON UPDATE CASCADE;
