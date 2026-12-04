-- Add missing UserRole enum values required by role filters.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_type t
    WHERE t.typname = 'UserRole'
  ) THEN
    IF NOT EXISTS (
      SELECT 1
      FROM pg_enum e
      JOIN pg_type t ON e.enumtypid = t.oid
      WHERE t.typname = 'UserRole'
        AND lower(e.enumlabel) = lower('student')
    ) THEN
      ALTER TYPE "UserRole" ADD VALUE 'student';
    END IF;

    IF NOT EXISTS (
      SELECT 1
      FROM pg_enum e
      JOIN pg_type t ON e.enumtypid = t.oid
      WHERE t.typname = 'UserRole'
        AND lower(e.enumlabel) = lower('parent')
    ) THEN
      ALTER TYPE "UserRole" ADD VALUE 'parent';
    END IF;
  END IF;
END $$;
