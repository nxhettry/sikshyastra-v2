-- CreateTable
CREATE TABLE "ClassTest" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "classId" TEXT NOT NULL,
    "sectionId" TEXT,
    "subjectId" TEXT NOT NULL,
    "teacherId" TEXT NOT NULL,
    "academicYear" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "testDate" TIMESTAMP(3) NOT NULL,
    "fullMarks" DOUBLE PRECISION NOT NULL,
    "passMarks" DOUBLE PRECISION,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "weight" DOUBLE PRECISION,
    "notes" TEXT,
    "createdBy" TEXT,
    "updatedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ClassTest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ClassTestResult" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "classTestId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "marksObtained" DOUBLE PRECISION,
    "isAbsent" BOOLEAN NOT NULL DEFAULT false,
    "remarks" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ClassTestResult_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ClassTest_schoolId_idx" ON "ClassTest"("schoolId");

-- CreateIndex
CREATE INDEX "ClassTest_schoolId_classId_sectionId_testDate_idx" ON "ClassTest"("schoolId", "classId", "sectionId", "testDate");

-- CreateIndex
CREATE INDEX "ClassTest_schoolId_teacherId_testDate_idx" ON "ClassTest"("schoolId", "teacherId", "testDate");

-- CreateIndex
CREATE INDEX "ClassTest_schoolId_subjectId_academicYear_idx" ON "ClassTest"("schoolId", "subjectId", "academicYear");

-- CreateIndex
CREATE INDEX "ClassTestResult_schoolId_idx" ON "ClassTestResult"("schoolId");

-- CreateIndex
CREATE INDEX "ClassTestResult_schoolId_classTestId_idx" ON "ClassTestResult"("schoolId", "classTestId");

-- CreateIndex
CREATE INDEX "ClassTestResult_schoolId_studentId_idx" ON "ClassTestResult"("schoolId", "studentId");

-- CreateIndex
CREATE UNIQUE INDEX "ClassTestResult_classTestId_studentId_key" ON "ClassTestResult"("classTestId", "studentId");

-- AddForeignKey
ALTER TABLE "ClassTest" ADD CONSTRAINT "ClassTest_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClassTest" ADD CONSTRAINT "ClassTest_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "Subject"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClassTest" ADD CONSTRAINT "ClassTest_teacherId_fkey" FOREIGN KEY ("teacherId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClassTestResult" ADD CONSTRAINT "ClassTestResult_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClassTestResult" ADD CONSTRAINT "ClassTestResult_classTestId_fkey" FOREIGN KEY ("classTestId") REFERENCES "ClassTest"("id") ON DELETE CASCADE ON UPDATE CASCADE;
