-- CreateTable
CREATE TABLE "ClassNote" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "teacherId" TEXT NOT NULL,
    "classId" TEXT NOT NULL,
    "classLabel" TEXT NOT NULL,
    "sectionId" TEXT,
    "sectionLabel" TEXT,
    "subjectId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "attachments" JSONB NOT NULL DEFAULT '[]',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ClassNote_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ClassNote_schoolId_idx" ON "ClassNote"("schoolId");

-- CreateIndex
CREATE INDEX "ClassNote_schoolId_teacherId_createdAt_idx" ON "ClassNote"("schoolId", "teacherId", "createdAt");

-- CreateIndex
CREATE INDEX "ClassNote_schoolId_classId_createdAt_idx" ON "ClassNote"("schoolId", "classId", "createdAt");

-- CreateIndex
CREATE INDEX "ClassNote_schoolId_subjectId_createdAt_idx" ON "ClassNote"("schoolId", "subjectId", "createdAt");

-- AddForeignKey
ALTER TABLE "ClassNote" ADD CONSTRAINT "ClassNote_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClassNote" ADD CONSTRAINT "ClassNote_teacherId_fkey" FOREIGN KEY ("teacherId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClassNote" ADD CONSTRAINT "ClassNote_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "Subject"("id") ON DELETE CASCADE ON UPDATE CASCADE;
