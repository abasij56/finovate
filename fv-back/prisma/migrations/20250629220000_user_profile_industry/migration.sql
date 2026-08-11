-- UserIndustry join table + active industry on User
CREATE TABLE "UserIndustry" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "industryId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserIndustry_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "UserIndustry_userId_industryId_key" ON "UserIndustry"("userId", "industryId");
CREATE INDEX "UserIndustry_userId_idx" ON "UserIndustry"("userId");
CREATE INDEX "UserIndustry_industryId_idx" ON "UserIndustry"("industryId");

ALTER TABLE "UserIndustry" ADD CONSTRAINT "UserIndustry_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "UserIndustry" ADD CONSTRAINT "UserIndustry_industryId_fkey"
  FOREIGN KEY ("industryId") REFERENCES "Industry"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "User" ADD COLUMN "activeIndustryId" TEXT;
CREATE INDEX "User_activeIndustryId_idx" ON "User"("activeIndustryId");
ALTER TABLE "User" ADD CONSTRAINT "User_activeIndustryId_fkey"
  FOREIGN KEY ("activeIndustryId") REFERENCES "Industry"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Default industry for existing financial entries
INSERT INTO "Industry" ("id", "name", "createdAt", "updatedAt")
SELECT gen_random_uuid()::text, 'پیش‌فرض', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM "Industry" LIMIT 1);

-- Add industryId to PnlEntry
ALTER TABLE "PnlEntry" ADD COLUMN "industryId" TEXT;

UPDATE "PnlEntry"
SET "industryId" = (SELECT "id" FROM "Industry" ORDER BY "createdAt" ASC LIMIT 1)
WHERE "industryId" IS NULL;

ALTER TABLE "PnlEntry" ALTER COLUMN "industryId" SET NOT NULL;

DROP INDEX IF EXISTS "PnlEntry_userId_year_key";
CREATE UNIQUE INDEX "PnlEntry_userId_industryId_year_key" ON "PnlEntry"("userId", "industryId", "year");
CREATE INDEX "PnlEntry_industryId_idx" ON "PnlEntry"("industryId");

ALTER TABLE "PnlEntry" ADD CONSTRAINT "PnlEntry_industryId_fkey"
  FOREIGN KEY ("industryId") REFERENCES "Industry"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Add industryId to BalanceSheetEntry
ALTER TABLE "BalanceSheetEntry" ADD COLUMN "industryId" TEXT;

UPDATE "BalanceSheetEntry"
SET "industryId" = (SELECT "id" FROM "Industry" ORDER BY "createdAt" ASC LIMIT 1)
WHERE "industryId" IS NULL;

ALTER TABLE "BalanceSheetEntry" ALTER COLUMN "industryId" SET NOT NULL;

DROP INDEX IF EXISTS "BalanceSheetEntry_userId_year_key";
CREATE UNIQUE INDEX "BalanceSheetEntry_userId_industryId_year_key" ON "BalanceSheetEntry"("userId", "industryId", "year");
CREATE INDEX "BalanceSheetEntry_industryId_idx" ON "BalanceSheetEntry"("industryId");

ALTER TABLE "BalanceSheetEntry" ADD CONSTRAINT "BalanceSheetEntry_industryId_fkey"
  FOREIGN KEY ("industryId") REFERENCES "Industry"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Link users with existing entries to their industries
INSERT INTO "UserIndustry" ("id", "userId", "industryId", "createdAt")
SELECT gen_random_uuid()::text, sub."userId", sub."industryId", CURRENT_TIMESTAMP
FROM (
  SELECT DISTINCT "userId", "industryId" FROM "PnlEntry"
  UNION
  SELECT DISTINCT "userId", "industryId" FROM "BalanceSheetEntry"
) sub
ON CONFLICT ("userId", "industryId") DO NOTHING;
