-- CreateEnum
CREATE TYPE "OrgPermission" AS ENUM ('DATA_ENTRY', 'DASHBOARD_VIEW', 'ANALYSIS_VIEW', 'AI_USE', 'MEMBERS_MANAGE');

-- CreateTable
CREATE TABLE "MemberPermission" (
    "id" TEXT NOT NULL,
    "memberId" TEXT NOT NULL,
    "permission" "OrgPermission" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MemberPermission_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "MemberPermission_memberId_permission_key" ON "MemberPermission"("memberId", "permission");
CREATE INDEX "MemberPermission_memberId_idx" ON "MemberPermission"("memberId");

ALTER TABLE "MemberPermission"
  ADD CONSTRAINT "MemberPermission_memberId_fkey"
  FOREIGN KEY ("memberId") REFERENCES "OrganizationMember"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Existing MEMBERs get a sensible default set (everything except MEMBERS_MANAGE)
INSERT INTO "MemberPermission" ("id", "memberId", "permission", "createdAt")
SELECT gen_random_uuid()::text, m."id", p.permission, CURRENT_TIMESTAMP
FROM "OrganizationMember" m
CROSS JOIN (
  SELECT 'DATA_ENTRY'::"OrgPermission" AS permission
  UNION ALL SELECT 'DASHBOARD_VIEW'::"OrgPermission"
  UNION ALL SELECT 'ANALYSIS_VIEW'::"OrgPermission"
  UNION ALL SELECT 'AI_USE'::"OrgPermission"
) p
WHERE m."role" = 'MEMBER'
ON CONFLICT DO NOTHING;
