-- Adds an optional per-school grading scale stored as JSON on SchoolProfile.
-- Shape: jsonb array of { min: number (0–100), grade: string, gpa: number }.
-- Read order is descending by `min`; first band whose `min` is ≤ percentage wins.
ALTER TABLE "SchoolProfile" ADD COLUMN "gradingScale" JSONB;
