-- School fee head catalog. Built-in heads are seeded for every school; heads
-- that fee rules stored under a shared key with their own label (e.g. "Lab Fee"
-- under "extra") become custom heads, and schemes targeting the shared key
-- also target the new ones so no scholarship stops applying.
CREATE TABLE "FeeHead" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "isSystem" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdBy" TEXT,
    "updatedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "FeeHead_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "FeeHead_schoolId_key_key" ON "FeeHead"("schoolId", "key");
CREATE INDEX "FeeHead_schoolId_isActive_idx" ON "FeeHead"("schoolId", "isActive");
ALTER TABLE "FeeHead" ADD CONSTRAINT "FeeHead_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TEMP TABLE system_heads ("key" TEXT, "label" TEXT, "sortOrder" INTEGER);
INSERT INTO system_heads VALUES
  ('admission', 'Admission Fee', 1),
  ('tuition', 'Tuition Fee', 2),
  ('exam', 'Exam Fee', 3),
  ('uniform', 'Uniform Fee', 4),
  ('sports', 'Sports Fee', 5),
  ('transport', 'Transport Fee', 6),
  ('extra', 'Extra Fee', 7),
  ('other', 'Other Fee', 8);

INSERT INTO "FeeHead" ("id", "schoolId", "key", "label", "isSystem", "sortOrder", "updatedAt")
SELECT gen_random_uuid()::text, s."id", h."key", h."label", true, h."sortOrder", CURRENT_TIMESTAMP
FROM "School" s CROSS JOIN system_heads h
ON CONFLICT ("schoolId", "key") DO NOTHING;

CREATE TEMP TABLE head_split AS
SELECT DISTINCT
  r."schoolId",
  h->>'headKey' AS from_key,
  trim(h->>'label') AS label,
  left(trim(BOTH '_' FROM regexp_replace(lower(trim(h->>'label')), '[^a-z0-9]+', '_', 'g')), 40) AS to_key
FROM "AccountingFeeRule" r
CROSS JOIN LATERAL jsonb_array_elements(
  CASE WHEN jsonb_typeof(r."heads"::jsonb) = 'array' THEN r."heads"::jsonb ELSE '[]'::jsonb END
) AS h
JOIN system_heads sh ON sh."key" = h->>'headKey'
WHERE coalesce(trim(h->>'label'), '') <> ''
  AND lower(trim(h->>'label')) NOT IN (lower(sh."label"), lower(sh."key"), lower(sh."key") || ' fee');

DELETE FROM head_split WHERE to_key = '' OR to_key IS NULL;
UPDATE head_split SET to_key = 'head_' || to_key WHERE to_key ~ '^[0-9]';

INSERT INTO "FeeHead" ("id", "schoolId", "key", "label", "isSystem", "sortOrder", "updatedAt")
SELECT DISTINCT ON (hs."schoolId", hs.to_key)
  gen_random_uuid()::text, hs."schoolId", hs.to_key, hs.label, false, 100, CURRENT_TIMESTAMP
FROM head_split hs
ORDER BY hs."schoolId", hs.to_key, hs.label
ON CONFLICT ("schoolId", "key") DO NOTHING;

UPDATE "AccountingFeeRule" r
SET "heads" = (
  SELECT jsonb_agg(
    CASE WHEN hs.to_key IS NOT NULL THEN jsonb_set(e.h, '{headKey}', to_jsonb(hs.to_key)) ELSE e.h END
    ORDER BY e.ord
  )
  FROM jsonb_array_elements(r."heads"::jsonb) WITH ORDINALITY AS e(h, ord)
  LEFT JOIN head_split hs
    ON hs."schoolId" = r."schoolId" AND hs.from_key = e.h->>'headKey' AND hs.label = trim(e.h->>'label')
)
WHERE jsonb_typeof(r."heads"::jsonb) = 'array' AND jsonb_array_length(r."heads"::jsonb) > 0;

UPDATE "ScholarshipScheme" sc
SET "targetHeads" = ARRAY(
  SELECT DISTINCT k FROM unnest(
    sc."targetHeads" || coalesce((
      SELECT array_agg(DISTINCT hs.to_key)
      FROM head_split hs
      WHERE hs."schoolId" = sc."schoolId" AND hs.from_key = ANY(sc."targetHeads")
    ), ARRAY[]::text[])
  ) AS k
);

DROP TABLE head_split;
DROP TABLE system_heads;
