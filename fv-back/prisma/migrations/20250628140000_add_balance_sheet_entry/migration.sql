-- CreateTable
CREATE TABLE "BalanceSheetEntry" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "cashAndEquivalent" DECIMAL(18,2) NOT NULL,
    "operationalReceivables" DECIMAL(18,2) NOT NULL,
    "inventory" DECIMAL(18,2) NOT NULL,
    "prePayment" DECIMAL(18,2) NOT NULL,
    "nonOperationalReceivables" DECIMAL(18,2) NOT NULL,
    "investments" DECIMAL(18,2) NOT NULL,
    "longTermInvestments" DECIMAL(18,2) NOT NULL,
    "operationalPayables" DECIMAL(18,2) NOT NULL,
    "preReceived" DECIMAL(18,2) NOT NULL,
    "nonOperationalPayables" DECIMAL(18,2) NOT NULL,
    "otherDebt" DECIMAL(18,2) NOT NULL,
    "loan" DECIMAL(18,2) NOT NULL,
    "shareholdersPayables" DECIMAL(18,2) NOT NULL,
    "equity" DECIMAL(18,2) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BalanceSheetEntry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "BalanceSheetEntry_userId_idx" ON "BalanceSheetEntry"("userId");

-- CreateIndex
CREATE INDEX "BalanceSheetEntry_year_idx" ON "BalanceSheetEntry"("year");

-- CreateIndex
CREATE UNIQUE INDEX "BalanceSheetEntry_userId_year_key" ON "BalanceSheetEntry"("userId", "year");

-- AddForeignKey
ALTER TABLE "BalanceSheetEntry" ADD CONSTRAINT "BalanceSheetEntry_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
