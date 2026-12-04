-- CreateTable
CREATE TABLE "Class" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "grade" TEXT NOT NULL,
    "academicYear" TEXT NOT NULL,
    "batchId" TEXT,
    "capacity" INTEGER NOT NULL DEFAULT 40,
    "classTeacher" TEXT,
    "description" TEXT,
    "parentClass" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Class_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Class_grade_academicYear_idx" ON "Class"("grade", "academicYear");

-- CreateIndex
CREATE INDEX "Class_batchId_isActive_idx" ON "Class"("batchId", "isActive");

-- CreateIndex
CREATE INDEX "Class_academicYear_isActive_idx" ON "Class"("academicYear", "isActive");

-- CreateIndex
CREATE INDEX "Class_classTeacher_isActive_idx" ON "Class"("classTeacher", "isActive");

-- CreateIndex
CREATE INDEX "Class_parentClass_isActive_idx" ON "Class"("parentClass", "isActive");
