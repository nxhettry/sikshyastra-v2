-- CreateTable
CREATE TABLE "ClassRoutine" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "classId" TEXT NOT NULL,
    "sectionId" TEXT,
    "academicYear" TEXT NOT NULL,
    "effectiveFrom" TIMESTAMP(3) NOT NULL,
    "effectiveUntil" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "notes" TEXT,
    "createdBy" TEXT,
    "updatedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ClassRoutine_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RoutineSlot" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "routineId" TEXT NOT NULL,
    "orderIndex" INTEGER NOT NULL,
    "label" TEXT NOT NULL,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT NOT NULL,
    "isBreak" BOOLEAN NOT NULL DEFAULT false,
    "breakType" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RoutineSlot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RoutinePeriod" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "routineId" TEXT NOT NULL,
    "slotId" TEXT NOT NULL,
    "dayOfWeek" TEXT NOT NULL,
    "subjectId" TEXT,
    "teacherId" TEXT,
    "roomNumber" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RoutinePeriod_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ClassRoutine_schoolId_idx" ON "ClassRoutine"("schoolId");

-- CreateIndex
CREATE INDEX "ClassRoutine_schoolId_classId_sectionId_isActive_idx" ON "ClassRoutine"("schoolId", "classId", "sectionId", "isActive");

-- CreateIndex
CREATE INDEX "ClassRoutine_schoolId_academicYear_isActive_idx" ON "ClassRoutine"("schoolId", "academicYear", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "ClassRoutine_schoolId_classId_sectionId_academicYear_key" ON "ClassRoutine"("schoolId", "classId", "sectionId", "academicYear");

-- CreateIndex
CREATE INDEX "RoutineSlot_schoolId_idx" ON "RoutineSlot"("schoolId");

-- CreateIndex
CREATE INDEX "RoutineSlot_schoolId_routineId_idx" ON "RoutineSlot"("schoolId", "routineId");

-- CreateIndex
CREATE UNIQUE INDEX "RoutineSlot_routineId_orderIndex_key" ON "RoutineSlot"("routineId", "orderIndex");

-- CreateIndex
CREATE INDEX "RoutinePeriod_schoolId_idx" ON "RoutinePeriod"("schoolId");

-- CreateIndex
CREATE INDEX "RoutinePeriod_schoolId_routineId_dayOfWeek_idx" ON "RoutinePeriod"("schoolId", "routineId", "dayOfWeek");

-- CreateIndex
CREATE INDEX "RoutinePeriod_schoolId_teacherId_dayOfWeek_idx" ON "RoutinePeriod"("schoolId", "teacherId", "dayOfWeek");

-- CreateIndex
CREATE INDEX "RoutinePeriod_schoolId_subjectId_idx" ON "RoutinePeriod"("schoolId", "subjectId");

-- CreateIndex
CREATE UNIQUE INDEX "RoutinePeriod_routineId_slotId_dayOfWeek_key" ON "RoutinePeriod"("routineId", "slotId", "dayOfWeek");

-- AddForeignKey
ALTER TABLE "ClassRoutine" ADD CONSTRAINT "ClassRoutine_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RoutineSlot" ADD CONSTRAINT "RoutineSlot_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RoutineSlot" ADD CONSTRAINT "RoutineSlot_routineId_fkey" FOREIGN KEY ("routineId") REFERENCES "ClassRoutine"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RoutinePeriod" ADD CONSTRAINT "RoutinePeriod_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RoutinePeriod" ADD CONSTRAINT "RoutinePeriod_routineId_fkey" FOREIGN KEY ("routineId") REFERENCES "ClassRoutine"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RoutinePeriod" ADD CONSTRAINT "RoutinePeriod_slotId_fkey" FOREIGN KEY ("slotId") REFERENCES "RoutineSlot"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RoutinePeriod" ADD CONSTRAINT "RoutinePeriod_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "Subject"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RoutinePeriod" ADD CONSTRAINT "RoutinePeriod_teacherId_fkey" FOREIGN KEY ("teacherId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
