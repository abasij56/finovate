-- CreateTable
CREATE TABLE "FiscalYear" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "shamsiYear" INTEGER NOT NULL,
    "gregorianYear" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FiscalYear_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "FiscalYear_title_key" ON "FiscalYear"("title");

-- CreateIndex
CREATE UNIQUE INDEX "FiscalYear_shamsiYear_key" ON "FiscalYear"("shamsiYear");

-- CreateIndex
CREATE UNIQUE INDEX "FiscalYear_gregorianYear_key" ON "FiscalYear"("gregorianYear");

-- CreateIndex
CREATE INDEX "FiscalYear_title_idx" ON "FiscalYear"("title");

-- CreateIndex
CREATE INDEX "FiscalYear_shamsiYear_idx" ON "FiscalYear"("shamsiYear");

-- CreateIndex
CREATE INDEX "FiscalYear_gregorianYear_idx" ON "FiscalYear"("gregorianYear");
