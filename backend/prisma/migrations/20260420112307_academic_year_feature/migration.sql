-- CreateTable
CREATE TABLE "AcademicYear" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "englishStartDate" TIMESTAMP(3) NOT NULL,
    "englishEndDate" TIMESTAMP(3) NOT NULL,
    "nepaliStartDate" JSONB NOT NULL,
    "nepaliEndDate" JSONB NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'upcoming',
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "description" TEXT,
    "feeRules" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "admissionStartDate" TIMESTAMP(3),
    "admissionEndDate" TIMESTAMP(3),
    "admissionNepaliStartDate" JSONB,
    "admissionNepaliEndDate" JSONB,
    "createdBy" TEXT NOT NULL,
    "updatedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AcademicYear_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AcademicYear_title_key" ON "AcademicYear"("title");

-- CreateIndex
CREATE INDEX "AcademicYear_status_isDefault_idx" ON "AcademicYear"("status", "isDefault");

-- CreateIndex
CREATE INDEX "AcademicYear_englishStartDate_englishEndDate_idx" ON "AcademicYear"("englishStartDate", "englishEndDate");

-- CreateIndex
CREATE INDEX "AcademicYear_admissionStartDate_admissionEndDate_status_idx" ON "AcademicYear"("admissionStartDate", "admissionEndDate", "status");
