-- Exam result workflow enhancements (idempotent)
-- This migration adds columns to support result entry workflow

-- Add result workflow state columns to Exam table
ALTER TABLE "Exam" ADD COLUMN IF NOT EXISTS "isCompleted" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Exam" ADD COLUMN IF NOT EXISTS "completedAt" TIMESTAMP(3);
ALTER TABLE "Exam" ADD COLUMN IF NOT EXISTS "completedBy" TEXT;
ALTER TABLE "Exam" ADD COLUMN IF NOT EXISTS "resultEntryEnabled" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Exam" ADD COLUMN IF NOT EXISTS "resultEntryEnabledAt" TIMESTAMP(3);
ALTER TABLE "Exam" ADD COLUMN IF NOT EXISTS "resultEntryEnabledBy" TEXT;
ALTER TABLE "Exam" ADD COLUMN IF NOT EXISTS "resultsPublishedAt" TIMESTAMP(3);
ALTER TABLE "Exam" ADD COLUMN IF NOT EXISTS "resultsLockedAt" TIMESTAMP(3);

-- Add result entry detail columns to ExamResult table
ALTER TABLE "ExamResult" ADD COLUMN IF NOT EXISTS "theoryMarks" DOUBLE PRECISION;
ALTER TABLE "ExamResult" ADD COLUMN IF NOT EXISTS "practicalMarks" DOUBLE PRECISION;
ALTER TABLE "ExamResult" ADD COLUMN IF NOT EXISTS "gradePoint" DOUBLE PRECISION;
ALTER TABLE "ExamResult" ADD COLUMN IF NOT EXISTS "attendanceStatus" TEXT;
ALTER TABLE "ExamResult" ADD COLUMN IF NOT EXISTS "passStatus" TEXT;

-- Create ExamResultAssignment table for assigning teachers to subjects per exam/class
CREATE TABLE IF NOT EXISTS "ExamResultAssignment" (
    "id" TEXT NOT NULL,
    "examId" TEXT NOT NULL,
    "classSectionId" TEXT NOT NULL,
    "subjectId" TEXT NOT NULL,
    "teacherId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Draft',
    "canEditSubmitted" BOOLEAN NOT NULL DEFAULT false,
    "submittedAt" TIMESTAMP(3),
    "reviewedAt" TIMESTAMP(3),
    "approvedAt" TIMESTAMP(3),
    "publishedAt" TIMESTAMP(3),
    "lockedAt" TIMESTAMP(3),
    "createdBy" TEXT,
    "updatedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ExamResultAssignment_pkey" PRIMARY KEY ("id")
);

-- Create unique index to prevent duplicate assignments
CREATE UNIQUE INDEX IF NOT EXISTS "ExamResultAssignment_examId_classSectionId_subjectId_key"
ON "ExamResultAssignment"("examId", "classSectionId", "subjectId");

-- Create indexes for common queries
CREATE INDEX IF NOT EXISTS "ExamResultAssignment_examId_teacherId_idx"
ON "ExamResultAssignment"("examId", "teacherId");

CREATE INDEX IF NOT EXISTS "ExamResultAssignment_examId_status_idx"
ON "ExamResultAssignment"("examId", "status");

-- Add foreign key constraint (safe if table doesn't exist or FK already exists)
DO $$
BEGIN
  -- Only add FK if table exists and FK doesn't exist
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'ExamResultAssignment')
    AND NOT EXISTS (
      SELECT 1
      FROM information_schema.table_constraints
      WHERE constraint_type = 'FOREIGN KEY'
        AND constraint_name = 'ExamResultAssignment_examId_fkey'
        AND table_name = 'ExamResultAssignment'
    )
  THEN
    ALTER TABLE "ExamResultAssignment"
      ADD CONSTRAINT "ExamResultAssignment_examId_fkey"
      FOREIGN KEY ("examId") REFERENCES "Exam"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

