CREATE TABLE "MemberIndustryAccess" (
    "id" TEXT NOT NULL,
    "memberId" TEXT NOT NULL,
    "industryId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MemberIndustryAccess_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "MemberIndustryAccess_memberId_industryId_key" ON "MemberIndustryAccess"("memberId", "industryId");
CREATE INDEX "MemberIndustryAccess_memberId_idx" ON "MemberIndustryAccess"("memberId");
CREATE INDEX "MemberIndustryAccess_industryId_idx" ON "MemberIndustryAccess"("industryId");

ALTER TABLE "MemberIndustryAccess"
  ADD CONSTRAINT "MemberIndustryAccess_memberId_fkey"
  FOREIGN KEY ("memberId") REFERENCES "OrganizationMember"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "MemberIndustryAccess"
  ADD CONSTRAINT "MemberIndustryAccess_industryId_fkey"
  FOREIGN KEY ("industryId") REFERENCES "Industry"("id") ON DELETE CASCADE ON UPDATE CASCADE;
