-- CreateTable
CREATE TABLE "AiSetting" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "default_provider" TEXT NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AiSetting_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AiProviderConfig" (
    "id" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "is_enabled" BOOLEAN NOT NULL DEFAULT true,
    "api_key" TEXT,
    "base_url" TEXT,
    "model" TEXT,
    "fallback_model" TEXT,
    "max_retries" INTEGER,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AiProviderConfig_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AiTaskProviderOverride" (
    "id" TEXT NOT NULL,
    "task" TEXT NOT NULL,
    "provider" TEXT,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AiTaskProviderOverride_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AiProviderConfig_provider_key" ON "AiProviderConfig"("provider");

-- CreateIndex
CREATE UNIQUE INDEX "AiTaskProviderOverride_task_key" ON "AiTaskProviderOverride"("task");
