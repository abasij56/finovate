-- Market firm P&L (Excel Profit & Loss). Distinct from user PnlEntry.
CREATE TABLE "FirmPnlEntry" (
    "id" TEXT NOT NULL,
    "firmId" TEXT NOT NULL,
    "fiscalYearId" TEXT NOT NULL,
    "accountTitle" TEXT NOT NULL,
    "layer1" TEXT NOT NULL,
    "layer2" TEXT NOT NULL,
    "value" DECIMAL(18,2) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FirmPnlEntry_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "FirmPnlEntry_firmId_fiscalYearId_accountTitle_layer1_layer2_key"
ON "FirmPnlEntry"("firmId", "fiscalYearId", "accountTitle", "layer1", "layer2");

CREATE INDEX "FirmPnlEntry_firmId_idx" ON "FirmPnlEntry"("firmId");
CREATE INDEX "FirmPnlEntry_fiscalYearId_idx" ON "FirmPnlEntry"("fiscalYearId");
CREATE INDEX "FirmPnlEntry_accountTitle_idx" ON "FirmPnlEntry"("accountTitle");

ALTER TABLE "FirmPnlEntry"
ADD CONSTRAINT "FirmPnlEntry_firmId_fkey"
FOREIGN KEY ("firmId") REFERENCES "Firm"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "FirmPnlEntry"
ADD CONSTRAINT "FirmPnlEntry_fiscalYearId_fkey"
FOREIGN KEY ("fiscalYearId") REFERENCES "FiscalYear"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
