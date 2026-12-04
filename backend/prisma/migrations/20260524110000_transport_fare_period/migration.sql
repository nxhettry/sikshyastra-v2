-- Add per-cell fare period to TransportRouteFare ("monthly" | "yearly").
-- Default existing rows to "monthly" so behaviour is unchanged until set.
ALTER TABLE "TransportRouteFare"
  ADD COLUMN "period" TEXT NOT NULL DEFAULT 'monthly';

-- Snapshot the period (and yearly-billed marker) on each subscription so the
-- billing engine has all the context it needs without re-resolving from fares.
ALTER TABLE "TransportSubscription"
  ADD COLUMN "period" TEXT NOT NULL DEFAULT 'monthly',
  ADD COLUMN "lastYearlyBilledYear" INTEGER;
