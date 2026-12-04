-- Enforces at most one default AcademicYear per school at the database
-- level. The application already checks-then-sets in academic-year.service.ts,
-- but that's a TOCTOU race under concurrent requests; this partial unique
-- index is the backstop that makes the invariant actually hold. Prisma's
-- schema DSL has no syntax for a filtered/partial unique index, so this
-- constraint is hand-written and won't appear in schema.prisma itself —
-- it's still tracked and reproduced by this migration.
CREATE UNIQUE INDEX "AcademicYear_schoolId_isDefault_unique"
ON "AcademicYear" ("schoolId")
WHERE "isDefault" = true;
