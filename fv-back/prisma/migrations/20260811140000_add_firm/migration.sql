-- Additive: new Firm table for Excel FirmDim (listed companies).
CREATE TABLE "Firm" (
    "id" TEXT NOT NULL,
    "firmCode" TEXT NOT NULL,
    "symbol" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "industryId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Firm_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Firm_firmCode_key" ON "Firm"("firmCode");

CREATE UNIQUE INDEX "Firm_symbol_key" ON "Firm"("symbol");

CREATE INDEX "Firm_industryId_idx" ON "Firm"("industryId");

CREATE INDEX "Firm_name_idx" ON "Firm"("name");

ALTER TABLE "Firm" ADD CONSTRAINT "Firm_industryId_fkey"
  FOREIGN KEY ("industryId") REFERENCES "Industry"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
