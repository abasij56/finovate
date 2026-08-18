-- CreateEnum
CREATE TYPE "OrgMemberRole" AS ENUM ('OWNER', 'MEMBER');

-- CreateTable Organization
CREATE TABLE "Organization" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Organization_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Organization_name_idx" ON "Organization"("name");

-- CreateTable OrganizationMember
CREATE TABLE "OrganizationMember" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "role" "OrgMemberRole" NOT NULL DEFAULT 'MEMBER',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OrganizationMember_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "OrganizationMember_organizationId_userId_key" ON "OrganizationMember"("organizationId", "userId");
CREATE UNIQUE INDEX "OrganizationMember_userId_key" ON "OrganizationMember"("userId");
CREATE INDEX "OrganizationMember_organizationId_idx" ON "OrganizationMember"("organizationId");
CREATE INDEX "OrganizationMember_userId_idx" ON "OrganizationMember"("userId");

ALTER TABLE "OrganizationMember"
  ADD CONSTRAINT "OrganizationMember_organizationId_fkey"
  FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "OrganizationMember"
  ADD CONSTRAINT "OrganizationMember_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable OrganizationIndustry
CREATE TABLE "OrganizationIndustry" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "industryId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OrganizationIndustry_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "OrganizationIndustry_organizationId_industryId_key" ON "OrganizationIndustry"("organizationId", "industryId");
CREATE INDEX "OrganizationIndustry_organizationId_idx" ON "OrganizationIndustry"("organizationId");
CREATE INDEX "OrganizationIndustry_industryId_idx" ON "OrganizationIndustry"("industryId");

ALTER TABLE "OrganizationIndustry"
  ADD CONSTRAINT "OrganizationIndustry_organizationId_fkey"
  FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "OrganizationIndustry"
  ADD CONSTRAINT "OrganizationIndustry_industryId_fkey"
  FOREIGN KEY ("industryId") REFERENCES "Industry"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Add organizationId columns (nullable during backfill)
ALTER TABLE "PnlEntry" ADD COLUMN "organizationId" TEXT;
ALTER TABLE "BalanceSheetEntry" ADD COLUMN "organizationId" TEXT;

-- Map each CORPORATE user to a dedicated organization id
CREATE TEMP TABLE "_corp_org_map" (
  "userId" TEXT PRIMARY KEY,
  "organizationId" TEXT NOT NULL,
  "orgName" TEXT NOT NULL
);

INSERT INTO "_corp_org_map" ("userId", "organizationId", "orgName")
SELECT u."id",
       gen_random_uuid()::text,
       COALESCE(NULLIF(TRIM(u."fullName"), ''), u."email") || ' — سازمان'
FROM "User" u
INNER JOIN "Role" r ON r."id" = u."roleId"
WHERE r."name" = 'CORPORATE';

INSERT INTO "Organization" ("id", "name", "createdAt", "updatedAt")
SELECT m."organizationId", m."orgName", CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM "_corp_org_map" m;

INSERT INTO "OrganizationMember" ("id", "organizationId", "userId", "role", "isActive", "createdAt", "updatedAt")
SELECT gen_random_uuid()::text, m."organizationId", m."userId", 'OWNER', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM "_corp_org_map" m;

-- Also cover non-corporate users who somehow own financial rows
CREATE TEMP TABLE "_orphan_org_map" (
  "userId" TEXT PRIMARY KEY,
  "organizationId" TEXT NOT NULL
);

INSERT INTO "_orphan_org_map" ("userId", "organizationId")
SELECT DISTINCT x."userId", gen_random_uuid()::text
FROM (
  SELECT "userId" FROM "PnlEntry"
  UNION
  SELECT "userId" FROM "BalanceSheetEntry"
) x
WHERE NOT EXISTS (
  SELECT 1 FROM "OrganizationMember" om WHERE om."userId" = x."userId"
);

INSERT INTO "Organization" ("id", "name", "createdAt", "updatedAt")
SELECT m."organizationId", 'legacy-' || m."userId", CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM "_orphan_org_map" m;

INSERT INTO "OrganizationMember" ("id", "organizationId", "userId", "role", "isActive", "createdAt", "updatedAt")
SELECT gen_random_uuid()::text, m."organizationId", m."userId", 'OWNER', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM "_orphan_org_map" m;

-- Copy UserIndustry → OrganizationIndustry
INSERT INTO "OrganizationIndustry" ("id", "organizationId", "industryId", "createdAt")
SELECT gen_random_uuid()::text, om."organizationId", ui."industryId", CURRENT_TIMESTAMP
FROM "UserIndustry" ui
INNER JOIN "OrganizationMember" om ON om."userId" = ui."userId"
ON CONFLICT DO NOTHING;

-- Backfill organizationId on financial entries
UPDATE "PnlEntry" p
SET "organizationId" = om."organizationId"
FROM "OrganizationMember" om
WHERE om."userId" = p."userId";

UPDATE "BalanceSheetEntry" b
SET "organizationId" = om."organizationId"
FROM "OrganizationMember" om
WHERE om."userId" = b."userId";

-- Enforce NOT NULL + FKs + new uniques
ALTER TABLE "PnlEntry" ALTER COLUMN "organizationId" SET NOT NULL;
ALTER TABLE "BalanceSheetEntry" ALTER COLUMN "organizationId" SET NOT NULL;

ALTER TABLE "PnlEntry"
  ADD CONSTRAINT "PnlEntry_organizationId_fkey"
  FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "BalanceSheetEntry"
  ADD CONSTRAINT "BalanceSheetEntry_organizationId_fkey"
  FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

DROP INDEX IF EXISTS "PnlEntry_userId_industryId_year_key";
DROP INDEX IF EXISTS "BalanceSheetEntry_userId_industryId_year_key";

CREATE UNIQUE INDEX "PnlEntry_organizationId_industryId_year_key" ON "PnlEntry"("organizationId", "industryId", "year");
CREATE UNIQUE INDEX "BalanceSheetEntry_organizationId_industryId_year_key" ON "BalanceSheetEntry"("organizationId", "industryId", "year");

CREATE INDEX "PnlEntry_organizationId_idx" ON "PnlEntry"("organizationId");
CREATE INDEX "BalanceSheetEntry_organizationId_idx" ON "BalanceSheetEntry"("organizationId");

DROP TABLE IF EXISTS "_corp_org_map";
DROP TABLE IF EXISTS "_orphan_org_map";
