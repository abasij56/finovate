-- Market firm balance sheet (Excel BalanceSheet). Distinct from user BalanceSheetEntry.
CREATE TABLE "FirmBalanceSheetEntry" (
    "id" TEXT NOT NULL,
    "firmId" TEXT NOT NULL,
    "fiscalYearId" TEXT NOT NULL,
    "accountTitle" TEXT NOT NULL,
    "layer1" TEXT NOT NULL,
    "layer2" TEXT NOT NULL,
    "layer3" TEXT NOT NULL,
    "value" DECIMAL(18,2) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FirmBalanceSheetEntry_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "FirmBalanceSheetEntry_firmId_fiscalYearId_accountTitle_layer1_layer2_layer3_key"
ON "FirmBalanceSheetEntry"("firmId", "fiscalYearId", "accountTitle", "layer1", "layer2", "layer3");

CREATE INDEX "FirmBalanceSheetEntry_firmId_idx" ON "FirmBalanceSheetEntry"("firmId");
CREATE INDEX "FirmBalanceSheetEntry_fiscalYearId_idx" ON "FirmBalanceSheetEntry"("fiscalYearId");
CREATE INDEX "FirmBalanceSheetEntry_accountTitle_idx" ON "FirmBalanceSheetEntry"("accountTitle");

ALTER TABLE "FirmBalanceSheetEntry"
ADD CONSTRAINT "FirmBalanceSheetEntry_firmId_fkey"
FOREIGN KEY ("firmId") REFERENCES "Firm"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "FirmBalanceSheetEntry"
ADD CONSTRAINT "FirmBalanceSheetEntry_fiscalYearId_fkey"
FOREIGN KEY ("fiscalYearId") REFERENCES "FiscalYear"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
