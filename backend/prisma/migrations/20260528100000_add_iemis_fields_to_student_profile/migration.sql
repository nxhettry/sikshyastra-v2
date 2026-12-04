-- CreateEnum
CREATE TYPE "IemisCasteEthnicity" AS ENUM ('DALIT', 'JANAJATI', 'BRAHMIN_CHHETRI', 'MADHESI', 'MUSLIM', 'OTHER');

-- CreateEnum
CREATE TYPE "IemisDisabilityType" AS ENUM ('NONE', 'PHYSICAL', 'VISUAL', 'HEARING', 'INTELLECTUAL', 'MULTIPLE');

-- CreateEnum
CREATE TYPE "IemisScholarshipType" AS ENUM ('NONE', 'DALIT', 'FEMALE', 'MARGINALIZED', 'MARTYR_CHILD', 'MERIT_BASED');

-- AlterTable: drop old text column, add new enum column + all new IEMIS fields
ALTER TABLE "StudentProfile"
  DROP COLUMN IF EXISTS "casteEthnicity",
  ADD COLUMN "casteEthnicity"   "IemisCasteEthnicity"  NOT NULL DEFAULT 'OTHER',
  ADD COLUMN "motherTongue"     TEXT                    DEFAULT 'Nepali',
  ADD COLUMN "disabilityType"   "IemisDisabilityType"   NOT NULL DEFAULT 'NONE',
  ADD COLUMN "hasEcdExperience" BOOLEAN                 NOT NULL DEFAULT false,
  ADD COLUMN "scholarshipType"  "IemisScholarshipType"  NOT NULL DEFAULT 'NONE',
  ADD COLUMN "province"         TEXT,
  ADD COLUMN "district"         TEXT,
  ADD COLUMN "municipality"     TEXT,
  ADD COLUMN "wardNumber"       INTEGER;
