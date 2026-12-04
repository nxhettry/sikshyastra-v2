-- CreateTable
CREATE TABLE "PromotionBatch" (
    "id" TEXT NOT NULL,
    "sourceClassId" TEXT,
    "sourceSectionId" TEXT,
    "targetClassId" TEXT,
    "targetSectionId" TEXT,
    "targetBatchId" TEXT,
    "academicYear" TEXT,
    "isGraduation" BOOLEAN NOT NULL DEFAULT false,
    "studentCount" INTEGER NOT NULL,
    "succeeded" INTEGER NOT NULL,
    "failed" INTEGER NOT NULL,
    "skipped" INTEGER NOT NULL,
    "rollNumberStrategy" TEXT NOT NULL DEFAULT 'clear',
    "reason" TEXT,
    "payload" JSONB NOT NULL,
    "results" JSONB NOT NULL,
    "runAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PromotionBatch_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PromotionBatch_targetClassId_academicYear_idx" ON "PromotionBatch"("targetClassId", "academicYear");

-- CreateIndex
CREATE INDEX "PromotionBatch_createdAt_idx" ON "PromotionBatch"("createdAt");

-- CreateIndex
CREATE INDEX "PromotionBatch_createdBy_idx" ON "PromotionBatch"("createdBy");
