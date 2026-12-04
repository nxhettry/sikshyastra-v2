-- CreateTable
CREATE TABLE "Logbook" (
    "id" TEXT NOT NULL,
    "teacherId" TEXT NOT NULL,
    "scheduleId" TEXT NOT NULL,
    "classId" TEXT NOT NULL,
    "sectionId" TEXT,
    "subjectId" TEXT NOT NULL,
    "sessionDate" TIMESTAMP(3) NOT NULL,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT NOT NULL,
    "duration" INTEGER NOT NULL,
    "unit" TEXT NOT NULL,
    "unitLabel" TEXT NOT NULL,
    "topic" TEXT NOT NULL,
    "topicLabel" TEXT NOT NULL,
    "methodology" TEXT NOT NULL,
    "methodologyOther" TEXT,
    "media" TEXT NOT NULL,
    "mediaOther" TEXT,
    "description" TEXT,
    "studentsPresent" INTEGER,
    "studentsAbsent" INTEGER,
    "roomNumber" TEXT,
    "status" TEXT NOT NULL DEFAULT 'Submitted',
    "isLateEntry" BOOLEAN NOT NULL DEFAULT false,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "attachments" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "homeworkAssigned" TEXT,
    "remarks" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Logbook_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Logbook_teacherId_sessionDate_idx" ON "Logbook"("teacherId", "sessionDate");

-- CreateIndex
CREATE INDEX "Logbook_classId_sessionDate_idx" ON "Logbook"("classId", "sessionDate");

-- CreateIndex
CREATE INDEX "Logbook_subjectId_sessionDate_idx" ON "Logbook"("subjectId", "sessionDate");

-- CreateIndex
CREATE INDEX "Logbook_teacherId_status_sessionDate_idx" ON "Logbook"("teacherId", "status", "sessionDate");

-- CreateIndex
CREATE INDEX "Logbook_sessionDate_status_idx" ON "Logbook"("sessionDate", "status");

-- AddForeignKey
ALTER TABLE "Logbook" ADD CONSTRAINT "Logbook_teacherId_fkey" FOREIGN KEY ("teacherId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Logbook" ADD CONSTRAINT "Logbook_scheduleId_fkey" FOREIGN KEY ("scheduleId") REFERENCES "Schedule"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Logbook" ADD CONSTRAINT "Logbook_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "Subject"("id") ON DELETE CASCADE ON UPDATE CASCADE;
