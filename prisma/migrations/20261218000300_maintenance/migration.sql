-- Per-school maintenance mode.
ALTER TABLE "schools" ADD COLUMN "maintenance_at" TIMESTAMPTZ,
                      ADD COLUMN "maintenance_message" TEXT;
ALTER TABLE "schools" ADD CONSTRAINT "schools_maintenance_message_chk"
  CHECK ("maintenance_message" IS NULL OR char_length("maintenance_message") <= 500);

-- Platform-wide switches; exactly one row.
CREATE TABLE "platform_settings" (
    "id" SMALLINT NOT NULL DEFAULT 1,
    "maintenance_at" TIMESTAMPTZ,
    "maintenance_message" TEXT,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" UUID,

    CONSTRAINT "platform_settings_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "platform_settings_singleton_chk" CHECK ("id" = 1),
    CONSTRAINT "platform_settings_maintenance_message_chk"
      CHECK ("maintenance_message" IS NULL OR char_length("maintenance_message") <= 500)
);
INSERT INTO "platform_settings" ("id") VALUES (1);
