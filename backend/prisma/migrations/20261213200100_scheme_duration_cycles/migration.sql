-- Term / custom-date defaults are replaced by billing cycles (separate
-- migration: a new enum value can't be used in the transaction that adds it).
UPDATE "ScholarshipScheme" SET "defaultDuration" = 'BILLING_CYCLES' WHERE "defaultDuration" IN ('TERM', 'CUSTOM');
