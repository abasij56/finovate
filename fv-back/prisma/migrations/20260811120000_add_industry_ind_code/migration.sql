-- Additive / non-destructive: existing Industry rows keep working (indCode NULL).
-- After deploy on live: fill indCode via admin UI (e.g. I-1) to match Excel IndDim.
ALTER TABLE "Industry" ADD COLUMN "indCode" TEXT;

CREATE UNIQUE INDEX "Industry_indCode_key" ON "Industry"("indCode");

CREATE INDEX "Industry_indCode_idx" ON "Industry"("indCode");
