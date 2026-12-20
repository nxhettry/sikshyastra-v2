-- "Remember this device": a remembered web session gets the longer lifetime (design §4.3).
ALTER TABLE "sessions" ADD COLUMN "remember" BOOLEAN NOT NULL DEFAULT false;
