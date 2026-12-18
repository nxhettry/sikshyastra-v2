-- Constraints Prisma cannot express (docs/design/02-schema 01–03 table Notes).
-- Partial and expression unique indexes, CHECKs, append-only and invariant triggers.

----------------------------------------------------------------
-- Shared: append-only guard
----------------------------------------------------------------

CREATE FUNCTION "reject_change"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION '% is append-only', TG_TABLE_NAME USING HINT = 'append_only';
END $$;

----------------------------------------------------------------
-- 01 Platform
----------------------------------------------------------------

ALTER TABLE "platform_users"
  ADD CONSTRAINT "platform_users_email_chk" CHECK ("email" = lower("email") AND "email" LIKE '%_@_%');

-- The console must always keep one active OWNER.
CREATE FUNCTION "keep_one_platform_owner"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM "platform_users" WHERE "role" = 'OWNER' AND "is_active") THEN
    RAISE EXCEPTION 'At least one active platform OWNER is required' USING HINT = 'last_owner';
  END IF;
  RETURN NULL;
END $$;

CREATE CONSTRAINT TRIGGER "platform_users_keep_owner"
  AFTER UPDATE OR DELETE ON "platform_users"
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION "keep_one_platform_owner"();

ALTER TABLE "plans"
  ADD CONSTRAINT "plans_caps_chk"
    CHECK (("student_cap" IS NULL OR "student_cap" > 0)
       AND ("storage_cap_mb" IS NULL OR "storage_cap_mb" > 0)
       AND "sms_per_month" >= 0 AND "price_per_year" >= 0);

ALTER TABLE "schools"
  ADD CONSTRAINT "schools_slug_chk" CHECK ("slug" ~ '^[a-z0-9]([a-z0-9-]{1,28})[a-z0-9]$' AND "slug" NOT LIKE '%--%'),
  ADD CONSTRAINT "schools_grace_days_chk" CHECK ("grace_days" BETWEEN 0 AND 90),
  ADD CONSTRAINT "schools_student_cap_chk" CHECK ("student_cap_override" IS NULL OR "student_cap_override" > 0),
  ADD CONSTRAINT "schools_ward_chk" CHECK ("ward" IS NULL OR "ward" BETWEEN 1 AND 35),
  ADD CONSTRAINT "schools_bs_year_chk" CHECK ("established_bs_year" IS NULL OR "established_bs_year" BETWEEN 1950 AND 2200),
  ADD CONSTRAINT "schools_pan_chk" CHECK ("pan" IS NULL OR "pan" ~ '^[0-9]{9}$'),
  ADD CONSTRAINT "schools_suspended_reason_chk" CHECK ("status" <> 'SUSPENDED' OR "suspended_reason" IS NOT NULL),
  ADD CONSTRAINT "schools_archived_chk" CHECK (("status" = 'ARCHIVED') = ("archived_at" IS NOT NULL));

ALTER TABLE "school_domains"
  ADD CONSTRAINT "school_domains_host_chk" CHECK ("host" = lower("host") AND "host" ~ '^[a-z0-9.-]+\.[a-z]{2,}$');

ALTER TABLE "platform_invoices"
  ADD CONSTRAINT "platform_invoices_period_chk" CHECK ("period_to" >= "period_from"),
  ADD CONSTRAINT "platform_invoices_amounts_chk"
    CHECK ("subtotal" >= 0 AND "discount" >= 0 AND "vat" >= 0 AND "discount" <= "subtotal"
       AND "total" = "subtotal" - "discount" + "vat"),
  ADD CONSTRAINT "platform_invoices_issued_chk" CHECK ("status" = 'DRAFT' OR "issued_on" IS NOT NULL),
  ADD CONSTRAINT "platform_invoices_lines_chk" CHECK (jsonb_typeof("lines") = 'array');

ALTER TABLE "platform_invoice_payments"
  ADD CONSTRAINT "platform_invoice_payments_amount_chk" CHECK ("amount" > 0),
  ADD CONSTRAINT "platform_invoice_payments_method_chk" CHECK ("method" IN ('bank', 'cash', 'cheque', 'other'));

ALTER TABLE "support_sessions"
  ADD CONSTRAINT "support_sessions_minutes_chk" CHECK ("requested_minutes" BETWEEN 1 AND 240),
  ADD CONSTRAINT "support_sessions_window_chk" CHECK ("ends_at" IS NULL OR "starts_at" IS NULL OR "ends_at" > "starts_at");

CREATE TRIGGER "platform_activity_log_append_only"
  BEFORE UPDATE OR DELETE ON "platform_activity_log"
  FOR EACH ROW EXECUTE FUNCTION "reject_change"();
CREATE TRIGGER "platform_activity_log_no_truncate"
  BEFORE TRUNCATE ON "platform_activity_log"
  FOR EACH STATEMENT EXECUTE FUNCTION "reject_change"();

ALTER TABLE "geo_local_levels"
  ADD CONSTRAINT "geo_local_levels_kind_chk"
    CHECK ("kind" IN ('metropolitan', 'sub-metropolitan', 'municipality', 'rural municipality')),
  ADD CONSTRAINT "geo_local_levels_wards_chk" CHECK ("wards" BETWEEN 1 AND 35);

ALTER TABLE "catalog_programmes"
  ADD CONSTRAINT "catalog_programmes_level_chk"
    CHECK ("level" IN ('DIPLOMA', 'PRE_DIPLOMA', 'TSLC', 'SHORT_TERM', 'APPRENTICESHIP'));

----------------------------------------------------------------
-- 02 Core
----------------------------------------------------------------

ALTER TABLE "school_settings"
  ADD CONSTRAINT "school_settings_threshold_chk" CHECK ("default_attendance_threshold" BETWEEN 0 AND 100),
  ADD CONSTRAINT "school_settings_attendance_mode_chk" CHECK ("attendance_mode" IN ('DAILY', 'PERIOD')),
  ADD CONSTRAINT "school_settings_guardian_policy_chk" CHECK ("guardian_policy" IN ('FULL', 'CONSENT', 'FEES_ONLY')),
  ADD CONSTRAINT "school_settings_days_chk"
    CHECK ("marks_autolock_days" BETWEEN 0 AND 90 AND "retotaling_window_days" BETWEEN 0 AND 90
       AND "fee_due_days" BETWEEN 0 AND 365);

ALTER TABLE "files"
  ADD CONSTRAINT "files_size_chk" CHECK ("size_bytes" > 0 AND "size_bytes" <= 10485760),
  ADD CONSTRAINT "files_sha256_chk" CHECK (octet_length("sha256") = 32);

CREATE TRIGGER "activity_log_append_only"
  BEFORE UPDATE OR DELETE ON "activity_log"
  FOR EACH ROW EXECUTE FUNCTION "reject_change"();
CREATE TRIGGER "activity_log_no_truncate"
  BEFORE TRUNCATE ON "activity_log"
  FOR EACH STATEMENT EXECUTE FUNCTION "reject_change"();

ALTER TABLE "activity_log"
  ADD CONSTRAINT "activity_log_action_chk" CHECK ("action" ~ '^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$'),
  ADD CONSTRAINT "activity_log_support_actor_chk"
    CHECK ("support_session_id" IS NULL OR "actor_platform_user_id" IS NOT NULL);

ALTER TABLE "idempotency_keys"
  ADD CONSTRAINT "idempotency_keys_hash_chk" CHECK (octet_length("request_hash") = 32),
  ADD CONSTRAINT "idempotency_keys_key_chk" CHECK ("key" ~ '^[A-Za-z0-9_:.-]{8,128}$');

ALTER TABLE "number_sequences"
  ADD CONSTRAINT "number_sequences_last_chk" CHECK ("last_number" >= 0);

ALTER TABLE "jobs"
  ADD CONSTRAINT "jobs_attempts_chk" CHECK ("attempts" >= 0 AND "max_attempts" >= 1),
  ADD CONSTRAINT "jobs_type_chk" CHECK ("type" ~ '^[A-Z][A-Z0-9_]*$');

-- One live job per (type, dedupe_key).
CREATE UNIQUE INDEX "jobs_live_dedupe"
  ON "jobs" ("type", "dedupe_key")
  WHERE "dedupe_key" IS NOT NULL AND "status" IN ('QUEUED', 'RUNNING');

-- One template per key/channel/language per school, and one platform default (school_id NULL).
CREATE UNIQUE INDEX "notification_templates_school_uq"
  ON "notification_templates" ("school_id", "key", "channel", "language") WHERE "school_id" IS NOT NULL;
CREATE UNIQUE INDEX "notification_templates_default_uq"
  ON "notification_templates" ("key", "channel", "language") WHERE "school_id" IS NULL;

ALTER TABLE "notifications"
  ADD CONSTRAINT "notifications_recipient_chk"
    CHECK ("recipient_user_id" IS NOT NULL OR "recipient_address" IS NOT NULL),
  ADD CONSTRAINT "notifications_segments_chk" CHECK ("segments" IS NULL OR "segments" >= 0);

-- The same file cannot be imported twice.
CREATE UNIQUE INDEX "import_batches_done_content"
  ON "import_batches" ("school_id", "kind", "content_hash")
  WHERE "status" = 'DONE';

ALTER TABLE "import_rows"
  ADD CONSTRAINT "import_rows_number_chk" CHECK ("row_number" >= 1);

ALTER TABLE "print_preferences"
  ADD CONSTRAINT "print_preferences_paper_chk" CHECK ("paper_size" IN ('A4', 'A5', 'A3', 'LETTER', 'LEGAL', 'THERMAL_80'));

----------------------------------------------------------------
-- 03 Identity
----------------------------------------------------------------

ALTER TABLE "users"
  ADD CONSTRAINT "users_login_chk" CHECK (num_nonnulls("username", "phone", "email") >= 1),
  ADD CONSTRAINT "users_username_chk" CHECK ("username" IS NULL OR "username" ~ '^[A-Za-z0-9._-]{3,40}$'),
  ADD CONSTRAINT "users_phone_chk" CHECK ("phone" IS NULL OR "phone" ~ '^\+[1-9][0-9]{7,14}$'),
  ADD CONSTRAINT "users_email_chk" CHECK ("email" IS NULL OR "email" LIKE '%_@_%'),
  ADD CONSTRAINT "users_failed_logins_chk" CHECK ("failed_logins" >= 0),
  ADD CONSTRAINT "users_active_password_chk" CHECK ("status" <> 'ACTIVE' OR "password_hash" IS NOT NULL);

CREATE UNIQUE INDEX "users_school_username_uq" ON "users" ("school_id", lower("username")) WHERE "username" IS NOT NULL;
CREATE UNIQUE INDEX "users_school_phone_uq" ON "users" ("school_id", "phone") WHERE "phone" IS NOT NULL;
CREATE UNIQUE INDEX "users_school_email_uq" ON "users" ("school_id", lower("email")) WHERE "email" IS NOT NULL;

ALTER TABLE "sessions"
  ADD CONSTRAINT "sessions_client_chk" CHECK ("client" IN ('WEB', 'PWA')),
  ADD CONSTRAINT "sessions_expiry_chk" CHECK ("expires_at" > "created_at" AND "idle_expires_at" <= "expires_at");

ALTER TABLE "login_attempts"
  ADD CONSTRAINT "login_attempts_hash_chk" CHECK (octet_length("identifier_hash") = 32);

ALTER TABLE "one_time_codes"
  ADD CONSTRAINT "one_time_codes_channel_chk" CHECK ("channel" IN ('SMS', 'EMAIL', 'LINK')),
  ADD CONSTRAINT "one_time_codes_attempts_chk" CHECK ("attempts" >= 0);

CREATE UNIQUE INDEX "roles_school_preset_uq" ON "roles" ("school_id", "preset_key") WHERE "preset_key" IS NOT NULL;

ALTER TABLE "role_permissions"
  ADD CONSTRAINT "role_permissions_key_chk" CHECK ("permission_key" ~ '^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$');
