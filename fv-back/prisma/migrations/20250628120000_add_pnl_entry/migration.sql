-- CreateTable
CREATE TABLE "PnlEntry" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "revenue" DECIMAL(18,2) NOT NULL,
    "cogs" DECIMAL(18,2) NOT NULL,
    "sga" DECIMAL(18,2) NOT NULL,
    "opProfit" DECIMAL(18,2) NOT NULL,
    "depreciation" DECIMAL(18,2) NOT NULL,
    "taxRate" DECIMAL(5,2) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PnlEntry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PnlEntry_userId_idx" ON "PnlEntry"("userId");

-- CreateIndex
CREATE INDEX "PnlEntry_year_idx" ON "PnlEntry"("year");

-- CreateIndex
CREATE UNIQUE INDEX "PnlEntry_userId_year_key" ON "PnlEntry"("userId", "year");

-- AddForeignKey
ALTER TABLE "PnlEntry" ADD CONSTRAINT "PnlEntry_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
