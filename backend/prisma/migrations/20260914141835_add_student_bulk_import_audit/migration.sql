-- CreateTable
CREATE TABLE "StudentBulkImportBatch" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "mode" TEXT NOT NULL,
    "contentHash" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "totalRows" INTEGER NOT NULL,
    "succeeded" INTEGER NOT NULL DEFAULT 0,
    "failed" INTEGER NOT NULL DEFAULT 0,
    "createdBy" TEXT NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "StudentBulkImportBatch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StudentBulkImportRow" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "batchId" TEXT NOT NULL,
    "rowNumber" INTEGER NOT NULL,
    "status" TEXT NOT NULL,
    "studentUserId" TEXT,
    "admissionId" TEXT,
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StudentBulkImportRow_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "StudentBulkImportBatch_schoolId_status_idx" ON "StudentBulkImportBatch"("schoolId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "StudentBulkImportBatch_schoolId_id_key" ON "StudentBulkImportBatch"("schoolId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "StudentBulkImportBatch_schoolId_contentHash_key" ON "StudentBulkImportBatch"("schoolId", "contentHash");

-- CreateIndex
CREATE INDEX "StudentBulkImportRow_schoolId_batchId_status_idx" ON "StudentBulkImportRow"("schoolId", "batchId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "StudentBulkImportRow_schoolId_batchId_rowNumber_key" ON "StudentBulkImportRow"("schoolId", "batchId", "rowNumber");

-- AddForeignKey
ALTER TABLE "StudentBulkImportBatch" ADD CONSTRAINT "StudentBulkImportBatch_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentBulkImportRow" ADD CONSTRAINT "StudentBulkImportRow_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentBulkImportRow" ADD CONSTRAINT "StudentBulkImportRow_schoolId_batchId_fkey" FOREIGN KEY ("schoolId", "batchId") REFERENCES "StudentBulkImportBatch"("schoolId", "id") ON DELETE CASCADE ON UPDATE CASCADE;
