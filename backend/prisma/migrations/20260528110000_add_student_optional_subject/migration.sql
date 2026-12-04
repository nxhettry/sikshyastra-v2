-- CreateTable
CREATE TABLE "StudentOptionalSubject" (
    "studentId" TEXT NOT NULL,
    "subjectId" TEXT NOT NULL,
    "academicYear" TEXT NOT NULL,

    CONSTRAINT "StudentOptionalSubject_pkey" PRIMARY KEY ("studentId","subjectId","academicYear")
);

-- CreateIndex
CREATE INDEX "StudentOptionalSubject_studentId_academicYear_idx" ON "StudentOptionalSubject"("studentId","academicYear");

-- CreateIndex
CREATE INDEX "StudentOptionalSubject_subjectId_academicYear_idx" ON "StudentOptionalSubject"("subjectId","academicYear");

-- AddForeignKey
ALTER TABLE "StudentOptionalSubject" ADD CONSTRAINT "StudentOptionalSubject_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "StudentProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentOptionalSubject" ADD CONSTRAINT "StudentOptionalSubject_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "Subject"("id") ON DELETE CASCADE ON UPDATE CASCADE;
