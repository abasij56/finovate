-- Market firm equity value (Excel EquityValue).
CREATE TABLE "FirmEquityValue" (
    "id" TEXT NOT NULL,
    "firmId" TEXT NOT NULL,
    "fiscalYearId" TEXT NOT NULL,
    "equityValue" DECIMAL(28,4) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FirmEquityValue_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "FirmEquityValue_firmId_fiscalYearId_key"
ON "FirmEquityValue"("firmId", "fiscalYearId");

CREATE INDEX "FirmEquityValue_firmId_idx" ON "FirmEquityValue"("firmId");
CREATE INDEX "FirmEquityValue_fiscalYearId_idx" ON "FirmEquityValue"("fiscalYearId");

ALTER TABLE "FirmEquityValue"
ADD CONSTRAINT "FirmEquityValue_firmId_fkey"
FOREIGN KEY ("firmId") REFERENCES "Firm"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "FirmEquityValue"
ADD CONSTRAINT "FirmEquityValue_fiscalYearId_fkey"
FOREIGN KEY ("fiscalYearId") REFERENCES "FiscalYear"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
