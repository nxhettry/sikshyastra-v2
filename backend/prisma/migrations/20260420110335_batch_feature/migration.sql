-- CreateTable
CREATE TABLE "Batch" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "academicYearId" TEXT NOT NULL,
    "academicYear" TEXT NOT NULL,
    "description" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdBy" TEXT,
    "updatedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Batch_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Batch_academicYear_isActive_idx" ON "Batch"("academicYear", "isActive");

-- CreateIndex
CREATE INDEX "Batch_academicYearId_isActive_idx" ON "Batch"("academicYearId", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "Batch_academicYearId_name_key" ON "Batch"("academicYearId", "name");
