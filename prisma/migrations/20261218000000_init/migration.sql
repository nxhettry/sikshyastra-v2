-- CreateEnum
CREATE TYPE "language" AS ENUM ('en', 'ne');

-- CreateEnum
CREATE TYPE "calendar_display" AS ENUM ('BS', 'AD');

-- CreateEnum
CREATE TYPE "day_of_week" AS ENUM ('SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT');

-- CreateEnum
CREATE TYPE "platform_role" AS ENUM ('OWNER', 'STAFF');

-- CreateEnum
CREATE TYPE "school_status" AS ENUM ('ONBOARDING', 'ACTIVE', 'GRACE', 'READ_ONLY', 'SUSPENDED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "institution_type" AS ENUM ('CONSTITUENT', 'PARTNERSHIP', 'TECS', 'PRIVATE_AFFILIATED');

-- CreateEnum
CREATE TYPE "invoice_status" AS ENUM ('DRAFT', 'ISSUED', 'PAID', 'VOID');

-- CreateEnum
CREATE TYPE "support_session_status" AS ENUM ('REQUESTED', 'APPROVED', 'ACTIVE', 'ENDED', 'DENIED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "job_status" AS ENUM ('QUEUED', 'RUNNING', 'DONE', 'FAILED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "notification_channel" AS ENUM ('SMS', 'PUSH', 'EMAIL', 'IN_APP');

-- CreateEnum
CREATE TYPE "notification_status" AS ENUM ('QUEUED', 'SENT', 'DELIVERED', 'FAILED', 'SKIPPED');

-- CreateEnum
CREATE TYPE "import_status" AS ENUM ('VALIDATING', 'PREVIEW', 'COMMITTING', 'DONE', 'FAILED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "user_kind" AS ENUM ('STAFF', 'STUDENT', 'GUARDIAN', 'EXTERNAL');

-- CreateEnum
CREATE TYPE "user_status" AS ENUM ('INVITED', 'ACTIVE', 'LOCKED', 'DISABLED');

-- CreateEnum
CREATE TYPE "permission_scope" AS ENUM ('SCHOOL', 'DEPARTMENT', 'ASSIGNED', 'OWN');

-- CreateEnum
CREATE TYPE "otp_purpose" AS ENUM ('PASSWORD_RESET', 'PHONE_VERIFY', 'LOGIN_2FA_SMS');

-- CreateTable
CREATE TABLE "platform_users" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" "platform_role" NOT NULL,
    "password_hash" TEXT NOT NULL,
    "totp_secret_enc" BYTEA NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "last_login_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "platform_users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "platform_sessions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "platform_user_id" UUID NOT NULL,
    "token_hash" BYTEA NOT NULL,
    "expires_at" TIMESTAMPTZ NOT NULL,
    "last_seen_at" TIMESTAMPTZ NOT NULL,
    "ip" INET,
    "user_agent" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "platform_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "plans" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "modules" TEXT[],
    "student_cap" INTEGER,
    "storage_cap_mb" INTEGER,
    "sms_per_month" INTEGER NOT NULL DEFAULT 0,
    "price_per_year" DECIMAL(14,2) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "schools" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "slug" TEXT NOT NULL,
    "status" "school_status" NOT NULL DEFAULT 'ONBOARDING',
    "plan_id" UUID NOT NULL,
    "renewal_on" DATE,
    "grace_days" INTEGER NOT NULL DEFAULT 15,
    "extra_modules" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "student_cap_override" INTEGER,
    "name_en" TEXT NOT NULL,
    "name_ne" TEXT,
    "short_name" TEXT,
    "ctevt_code" TEXT,
    "institution_type" "institution_type",
    "established_bs_year" SMALLINT,
    "pan" TEXT,
    "registration_no" TEXT,
    "motto" TEXT,
    "province_id" SMALLINT,
    "district_id" SMALLINT,
    "local_level_id" INTEGER,
    "ward" SMALLINT,
    "address_line" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "website" TEXT,
    "logo_file_id" UUID,
    "default_language" "language" NOT NULL DEFAULT 'en',
    "calendar_display" "calendar_display" NOT NULL DEFAULT 'BS',
    "is_demo" BOOLEAN NOT NULL DEFAULT false,
    "suspended_reason" TEXT,
    "archived_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "schools_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "school_domains" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "school_id" UUID NOT NULL,
    "host" TEXT NOT NULL,
    "verified_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "school_domains_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "school_modules" (
    "school_id" UUID NOT NULL,
    "module_key" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL,
    "enabled_at" TIMESTAMPTZ,
    "setup_completed_at" TIMESTAMPTZ,
    "updated_by_platform" UUID,
    "updated_by_user" UUID,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "school_modules_pkey" PRIMARY KEY ("school_id","module_key")
);

-- CreateTable
CREATE TABLE "platform_invoices" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "invoice_no" TEXT NOT NULL,
    "school_id" UUID NOT NULL,
    "status" "invoice_status" NOT NULL DEFAULT 'DRAFT',
    "period_from" DATE NOT NULL,
    "period_to" DATE NOT NULL,
    "lines" JSONB NOT NULL,
    "subtotal" DECIMAL(14,2) NOT NULL,
    "discount" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "vat" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "total" DECIMAL(14,2) NOT NULL,
    "issued_on" DATE,
    "due_on" DATE,
    "file_id" UUID,
    "notes" TEXT,
    "created_by" UUID NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "platform_invoices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "platform_invoice_payments" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "invoice_id" UUID NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "paid_on" DATE NOT NULL,
    "method" TEXT NOT NULL,
    "reference" TEXT,
    "recorded_by" UUID NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "platform_invoice_payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "support_sessions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "school_id" UUID NOT NULL,
    "platform_user_id" UUID NOT NULL,
    "status" "support_session_status" NOT NULL,
    "reason" TEXT NOT NULL,
    "can_write" BOOLEAN NOT NULL DEFAULT false,
    "requested_minutes" INTEGER NOT NULL,
    "approved_by_user" UUID,
    "emergency_approved_by" UUID,
    "starts_at" TIMESTAMPTZ,
    "ends_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "support_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "platform_changelog" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "published_on" DATE NOT NULL,
    "module_key" TEXT,
    "title_en" TEXT NOT NULL,
    "title_ne" TEXT,
    "body_en" TEXT NOT NULL,
    "body_ne" TEXT,
    "audience" TEXT[],
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "platform_changelog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "platform_activity_log" (
    "id" BIGSERIAL NOT NULL,
    "platform_user_id" UUID,
    "action" TEXT NOT NULL,
    "school_id" UUID,
    "entity" TEXT,
    "entity_id" TEXT,
    "data" JSONB,
    "ip" INET,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "platform_activity_log_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "geo_provinces" (
    "id" SMALLINT NOT NULL,
    "name_en" TEXT NOT NULL,
    "name_ne" TEXT NOT NULL,

    CONSTRAINT "geo_provinces_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "geo_districts" (
    "id" SMALLINT NOT NULL,
    "province_id" SMALLINT NOT NULL,
    "name_en" TEXT NOT NULL,
    "name_ne" TEXT NOT NULL,

    CONSTRAINT "geo_districts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "geo_local_levels" (
    "id" INTEGER NOT NULL,
    "district_id" SMALLINT NOT NULL,
    "name_en" TEXT NOT NULL,
    "name_ne" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "wards" SMALLINT NOT NULL,

    CONSTRAINT "geo_local_levels_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "catalog_programmes" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" TEXT NOT NULL,
    "name_en" TEXT NOT NULL,
    "name_ne" TEXT,
    "level" TEXT NOT NULL,
    "trade" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "catalog_programmes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "catalog_curricula" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "programme_id" UUID NOT NULL,
    "revision_label" TEXT NOT NULL,
    "effective_from_bs_year" SMALLINT,
    "payload" JSONB NOT NULL,
    "source_file_id" UUID,
    "published_at" TIMESTAMPTZ,
    "superseded_by" UUID,

    CONSTRAINT "catalog_curricula_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "catalog_grading_schemes" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "payload" JSONB NOT NULL,

    CONSTRAINT "catalog_grading_schemes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "school_settings" (
    "school_id" UUID NOT NULL,
    "default_attendance_threshold" DECIMAL(5,2) NOT NULL DEFAULT 75,
    "attendance_mode" TEXT NOT NULL DEFAULT 'PERIOD',
    "marks_autolock_days" SMALLINT NOT NULL DEFAULT 7,
    "retotaling_window_days" SMALLINT NOT NULL DEFAULT 7,
    "eligibility_requires_fee_clearance" BOOLEAN NOT NULL DEFAULT false,
    "week_off" "day_of_week"[] DEFAULT ARRAY['SAT']::"day_of_week"[],
    "guardian_policy" TEXT NOT NULL DEFAULT 'CONSENT',
    "totp_required_roles" TEXT[] DEFAULT ARRAY['school_admin', 'principal', 'accountant']::TEXT[],
    "fee_due_days" SMALLINT NOT NULL DEFAULT 15,
    "receipt_footer" TEXT,
    "print_header" JSONB,
    "sms_sender_name" TEXT,
    "notify_absence" BOOLEAN NOT NULL DEFAULT false,
    "notify_fee_due" BOOLEAN NOT NULL DEFAULT true,
    "version" INTEGER NOT NULL DEFAULT 1,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" UUID,

    CONSTRAINT "school_settings_pkey" PRIMARY KEY ("school_id")
);

-- CreateTable
CREATE TABLE "files" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "school_id" UUID NOT NULL,
    "object_key" TEXT NOT NULL,
    "sha256" BYTEA NOT NULL,
    "mime" TEXT NOT NULL,
    "size_bytes" INTEGER NOT NULL,
    "original_name" TEXT NOT NULL,
    "owner_entity" TEXT NOT NULL,
    "owner_id" UUID NOT NULL,
    "purpose" TEXT,
    "variants" JSONB,
    "uploaded_by" UUID,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMPTZ,

    CONSTRAINT "files_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "activity_log" (
    "id" BIGSERIAL NOT NULL,
    "school_id" UUID NOT NULL,
    "actor_user_id" UUID,
    "actor_platform_user_id" UUID,
    "support_session_id" UUID,
    "action" TEXT NOT NULL,
    "entity" TEXT,
    "entity_id" TEXT,
    "before" JSONB,
    "after" JSONB,
    "reason" TEXT,
    "ip" INET,
    "request_id" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "activity_log_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "idempotency_keys" (
    "school_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "key" TEXT NOT NULL,
    "route" TEXT NOT NULL,
    "request_hash" BYTEA NOT NULL,
    "response_status" SMALLINT,
    "response_body" JSONB,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "idempotency_keys_pkey" PRIMARY KEY ("school_id","user_id","key")
);

-- CreateTable
CREATE TABLE "number_sequences" (
    "school_id" UUID NOT NULL,
    "key" TEXT NOT NULL,
    "last_number" INTEGER NOT NULL,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "number_sequences_pkey" PRIMARY KEY ("school_id","key")
);

-- CreateTable
CREATE TABLE "number_formats" (
    "school_id" UUID NOT NULL,
    "kind" TEXT NOT NULL,
    "template" TEXT NOT NULL,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" UUID,

    CONSTRAINT "number_formats_pkey" PRIMARY KEY ("school_id","kind")
);

-- CreateTable
CREATE TABLE "jobs" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "school_id" UUID,
    "type" TEXT NOT NULL,
    "status" "job_status" NOT NULL DEFAULT 'QUEUED',
    "payload" JSONB NOT NULL,
    "progress" JSONB,
    "result" JSONB,
    "error" TEXT,
    "dedupe_key" TEXT,
    "run_after" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "attempts" SMALLINT NOT NULL DEFAULT 0,
    "max_attempts" SMALLINT NOT NULL DEFAULT 5,
    "lease_expires_at" TIMESTAMPTZ,
    "started_at" TIMESTAMPTZ,
    "finished_at" TIMESTAMPTZ,
    "requested_by" UUID,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "jobs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notification_templates" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "school_id" UUID,
    "key" TEXT NOT NULL,
    "channel" "notification_channel" NOT NULL,
    "language" "language" NOT NULL,
    "body" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" UUID,

    CONSTRAINT "notification_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" BIGSERIAL NOT NULL,
    "school_id" UUID NOT NULL,
    "recipient_user_id" UUID,
    "recipient_address" TEXT,
    "channel" "notification_channel" NOT NULL,
    "template_key" TEXT NOT NULL,
    "language" "language" NOT NULL,
    "payload" JSONB NOT NULL,
    "rendered" TEXT,
    "status" "notification_status" NOT NULL DEFAULT 'QUEUED',
    "send_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "provider_ref" TEXT,
    "segments" SMALLINT,
    "error" TEXT,
    "source_entity" TEXT,
    "source_id" UUID,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sent_at" TIMESTAMPTZ,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notification_reads" (
    "school_id" UUID NOT NULL,
    "notification_id" BIGINT NOT NULL,
    "read_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notification_reads_pkey" PRIMARY KEY ("notification_id")
);

-- CreateTable
CREATE TABLE "import_batches" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "school_id" UUID NOT NULL,
    "kind" TEXT NOT NULL,
    "status" "import_status" NOT NULL,
    "file_id" UUID NOT NULL,
    "content_hash" BYTEA NOT NULL,
    "options" JSONB,
    "total_rows" INTEGER,
    "valid_rows" INTEGER,
    "committed_rows" INTEGER,
    "job_id" UUID,
    "created_by" UUID NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "import_batches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "import_rows" (
    "id" BIGSERIAL NOT NULL,
    "school_id" UUID NOT NULL,
    "batch_id" UUID NOT NULL,
    "row_number" INTEGER NOT NULL,
    "data" JSONB NOT NULL,
    "errors" JSONB,
    "result_entity_id" UUID,

    CONSTRAINT "import_rows_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "print_preferences" (
    "school_id" UUID NOT NULL,
    "doc_kind" TEXT NOT NULL,
    "variant" TEXT NOT NULL DEFAULT 'modern',
    "paper_size" TEXT NOT NULL DEFAULT 'A4',
    "options" JSONB NOT NULL DEFAULT '{}',
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" UUID,

    CONSTRAINT "print_preferences_pkey" PRIMARY KEY ("school_id","doc_kind")
);

-- CreateTable
CREATE TABLE "user_changelog_reads" (
    "school_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "changelog_id" UUID NOT NULL,
    "read_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_changelog_reads_pkey" PRIMARY KEY ("user_id","changelog_id")
);

-- CreateTable
CREATE TABLE "setup_checklists" (
    "school_id" UUID NOT NULL,
    "module_key" TEXT NOT NULL,
    "step_key" TEXT NOT NULL,
    "completed_at" TIMESTAMPTZ,
    "completed_by" UUID,

    CONSTRAINT "setup_checklists_pkey" PRIMARY KEY ("school_id","module_key","step_key")
);

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "school_id" UUID NOT NULL,
    "kind" "user_kind" NOT NULL,
    "status" "user_status" NOT NULL DEFAULT 'INVITED',
    "name_en" TEXT NOT NULL,
    "name_ne" TEXT,
    "username" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "password_hash" TEXT,
    "password_changed_at" TIMESTAMPTZ,
    "must_change_password" BOOLEAN NOT NULL DEFAULT false,
    "totp_secret_enc" BYTEA,
    "totp_enabled_at" TIMESTAMPTZ,
    "totp_last_step" BIGINT,
    "failed_logins" SMALLINT NOT NULL DEFAULT 0,
    "locked_until" TIMESTAMPTZ,
    "language" "language",
    "calendar_display" "calendar_display",
    "nepali_digits" BOOLEAN NOT NULL DEFAULT false,
    "photo_file_id" UUID,
    "last_login_at" TIMESTAMPTZ,
    "disabled_reason" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by" UUID,
    "updated_by" UUID,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sessions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "school_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "token_hash" BYTEA NOT NULL,
    "client" TEXT NOT NULL,
    "expires_at" TIMESTAMPTZ NOT NULL,
    "idle_expires_at" TIMESTAMPTZ NOT NULL,
    "support_session_id" UUID,
    "ip" INET,
    "user_agent" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_seen_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revoked_at" TIMESTAMPTZ,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "login_attempts" (
    "id" BIGSERIAL NOT NULL,
    "school_id" UUID,
    "identifier_hash" BYTEA NOT NULL,
    "user_id" UUID,
    "ip" INET NOT NULL,
    "success" BOOLEAN NOT NULL,
    "reason" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "login_attempts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "one_time_codes" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "school_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "purpose" "otp_purpose" NOT NULL,
    "channel" TEXT NOT NULL,
    "code_hash" BYTEA NOT NULL,
    "attempts" SMALLINT NOT NULL DEFAULT 0,
    "expires_at" TIMESTAMPTZ NOT NULL,
    "used_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "one_time_codes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "roles" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "school_id" UUID NOT NULL,
    "preset_key" TEXT,
    "name_en" TEXT NOT NULL,
    "name_ne" TEXT,
    "is_locked" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by" UUID,
    "updated_by" UUID,

    CONSTRAINT "roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "role_permissions" (
    "school_id" UUID NOT NULL,
    "role_id" UUID NOT NULL,
    "permission_key" TEXT NOT NULL,
    "scope" "permission_scope" NOT NULL,

    CONSTRAINT "role_permissions_pkey" PRIMARY KEY ("role_id","permission_key")
);

-- CreateTable
CREATE TABLE "user_roles" (
    "school_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "role_id" UUID NOT NULL,
    "granted_by" UUID,
    "granted_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_roles_pkey" PRIMARY KEY ("user_id","role_id")
);

-- CreateTable
CREATE TABLE "push_subscriptions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "school_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "endpoint" TEXT NOT NULL,
    "p256dh" TEXT NOT NULL,
    "auth" TEXT NOT NULL,
    "user_agent" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_used_at" TIMESTAMPTZ,

    CONSTRAINT "push_subscriptions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_notification_prefs" (
    "school_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "template_key" TEXT NOT NULL,
    "channels" "notification_channel"[],

    CONSTRAINT "user_notification_prefs_pkey" PRIMARY KEY ("user_id","template_key")
);

-- CreateIndex
CREATE UNIQUE INDEX "platform_users_email_key" ON "platform_users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "platform_sessions_token_hash_key" ON "platform_sessions"("token_hash");

-- CreateIndex
CREATE INDEX "platform_sessions_platform_user_id_idx" ON "platform_sessions"("platform_user_id");

-- CreateIndex
CREATE UNIQUE INDEX "plans_code_key" ON "plans"("code");

-- CreateIndex
CREATE UNIQUE INDEX "schools_slug_key" ON "schools"("slug");

-- CreateIndex
CREATE INDEX "schools_status_idx" ON "schools"("status");

-- CreateIndex
CREATE UNIQUE INDEX "school_domains_host_key" ON "school_domains"("host");

-- CreateIndex
CREATE UNIQUE INDEX "school_domains_school_id_id_key" ON "school_domains"("school_id", "id");

-- CreateIndex
CREATE UNIQUE INDEX "platform_invoices_invoice_no_key" ON "platform_invoices"("invoice_no");

-- CreateIndex
CREATE INDEX "platform_invoices_school_id_period_from_idx" ON "platform_invoices"("school_id", "period_from");

-- CreateIndex
CREATE UNIQUE INDEX "platform_invoices_school_id_id_key" ON "platform_invoices"("school_id", "id");

-- CreateIndex
CREATE INDEX "platform_invoice_payments_invoice_id_idx" ON "platform_invoice_payments"("invoice_id");

-- CreateIndex
CREATE INDEX "support_sessions_school_id_created_at_idx" ON "support_sessions"("school_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "support_sessions_school_id_id_key" ON "support_sessions"("school_id", "id");

-- CreateIndex
CREATE INDEX "platform_changelog_published_on_idx" ON "platform_changelog"("published_on");

-- CreateIndex
CREATE INDEX "platform_activity_log_created_at_idx" ON "platform_activity_log"("created_at");

-- CreateIndex
CREATE INDEX "platform_activity_log_school_id_created_at_idx" ON "platform_activity_log"("school_id", "created_at");

-- CreateIndex
CREATE INDEX "geo_districts_province_id_idx" ON "geo_districts"("province_id");

-- CreateIndex
CREATE INDEX "geo_local_levels_district_id_idx" ON "geo_local_levels"("district_id");

-- CreateIndex
CREATE UNIQUE INDEX "catalog_programmes_code_key" ON "catalog_programmes"("code");

-- CreateIndex
CREATE UNIQUE INDEX "catalog_curricula_programme_id_revision_label_key" ON "catalog_curricula"("programme_id", "revision_label");

-- CreateIndex
CREATE UNIQUE INDEX "catalog_grading_schemes_code_key" ON "catalog_grading_schemes"("code");

-- CreateIndex
CREATE UNIQUE INDEX "files_object_key_key" ON "files"("object_key");

-- CreateIndex
CREATE INDEX "files_school_id_owner_entity_owner_id_idx" ON "files"("school_id", "owner_entity", "owner_id");

-- CreateIndex
CREATE INDEX "files_school_id_sha256_idx" ON "files"("school_id", "sha256");

-- CreateIndex
CREATE UNIQUE INDEX "files_school_id_id_key" ON "files"("school_id", "id");

-- CreateIndex
CREATE INDEX "activity_log_school_id_created_at_idx" ON "activity_log"("school_id", "created_at");

-- CreateIndex
CREATE INDEX "activity_log_school_id_entity_entity_id_idx" ON "activity_log"("school_id", "entity", "entity_id");

-- CreateIndex
CREATE INDEX "activity_log_school_id_actor_user_id_created_at_idx" ON "activity_log"("school_id", "actor_user_id", "created_at");

-- CreateIndex
CREATE INDEX "idempotency_keys_expires_at_idx" ON "idempotency_keys"("expires_at");

-- CreateIndex
CREATE INDEX "jobs_status_run_after_idx" ON "jobs"("status", "run_after");

-- CreateIndex
CREATE INDEX "jobs_school_id_type_created_at_idx" ON "jobs"("school_id", "type", "created_at");

-- CreateIndex
CREATE INDEX "notifications_school_id_created_at_idx" ON "notifications"("school_id", "created_at");

-- CreateIndex
CREATE INDEX "notifications_status_send_at_idx" ON "notifications"("status", "send_at");

-- CreateIndex
CREATE INDEX "notifications_school_id_recipient_user_id_created_at_idx" ON "notifications"("school_id", "recipient_user_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "notifications_school_id_id_key" ON "notifications"("school_id", "id");

-- CreateIndex
CREATE INDEX "import_batches_school_id_kind_created_at_idx" ON "import_batches"("school_id", "kind", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "import_batches_school_id_id_key" ON "import_batches"("school_id", "id");

-- CreateIndex
CREATE UNIQUE INDEX "import_rows_batch_id_row_number_key" ON "import_rows"("batch_id", "row_number");

-- CreateIndex
CREATE INDEX "users_school_id_kind_status_idx" ON "users"("school_id", "kind", "status");

-- CreateIndex
CREATE UNIQUE INDEX "users_school_id_id_key" ON "users"("school_id", "id");

-- CreateIndex
CREATE UNIQUE INDEX "sessions_token_hash_key" ON "sessions"("token_hash");

-- CreateIndex
CREATE INDEX "sessions_school_id_user_id_idx" ON "sessions"("school_id", "user_id");

-- CreateIndex
CREATE INDEX "sessions_expires_at_idx" ON "sessions"("expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "sessions_school_id_id_key" ON "sessions"("school_id", "id");

-- CreateIndex
CREATE INDEX "login_attempts_identifier_hash_created_at_idx" ON "login_attempts"("identifier_hash", "created_at");

-- CreateIndex
CREATE INDEX "login_attempts_ip_created_at_idx" ON "login_attempts"("ip", "created_at");

-- CreateIndex
CREATE INDEX "login_attempts_school_id_user_id_created_at_idx" ON "login_attempts"("school_id", "user_id", "created_at");

-- CreateIndex
CREATE INDEX "one_time_codes_school_id_user_id_purpose_idx" ON "one_time_codes"("school_id", "user_id", "purpose");

-- CreateIndex
CREATE UNIQUE INDEX "one_time_codes_school_id_id_key" ON "one_time_codes"("school_id", "id");

-- CreateIndex
CREATE UNIQUE INDEX "roles_school_id_id_key" ON "roles"("school_id", "id");

-- CreateIndex
CREATE UNIQUE INDEX "roles_school_id_name_en_key" ON "roles"("school_id", "name_en");

-- CreateIndex
CREATE INDEX "role_permissions_school_id_role_id_idx" ON "role_permissions"("school_id", "role_id");

-- CreateIndex
CREATE INDEX "user_roles_school_id_role_id_idx" ON "user_roles"("school_id", "role_id");

-- CreateIndex
CREATE UNIQUE INDEX "push_subscriptions_endpoint_key" ON "push_subscriptions"("endpoint");

-- CreateIndex
CREATE INDEX "push_subscriptions_school_id_user_id_idx" ON "push_subscriptions"("school_id", "user_id");

-- CreateIndex
CREATE UNIQUE INDEX "push_subscriptions_school_id_id_key" ON "push_subscriptions"("school_id", "id");

-- AddForeignKey
ALTER TABLE "platform_sessions" ADD CONSTRAINT "platform_sessions_platform_user_id_fkey" FOREIGN KEY ("platform_user_id") REFERENCES "platform_users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schools" ADD CONSTRAINT "schools_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "plans"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schools" ADD CONSTRAINT "schools_province_id_fkey" FOREIGN KEY ("province_id") REFERENCES "geo_provinces"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schools" ADD CONSTRAINT "schools_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "geo_districts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schools" ADD CONSTRAINT "schools_local_level_id_fkey" FOREIGN KEY ("local_level_id") REFERENCES "geo_local_levels"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schools" ADD CONSTRAINT "schools_id_logo_file_id_fkey" FOREIGN KEY ("id", "logo_file_id") REFERENCES "files"("school_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "school_domains" ADD CONSTRAINT "school_domains_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "school_modules" ADD CONSTRAINT "school_modules_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "school_modules" ADD CONSTRAINT "school_modules_updated_by_platform_fkey" FOREIGN KEY ("updated_by_platform") REFERENCES "platform_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "platform_invoices" ADD CONSTRAINT "platform_invoices_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "platform_invoices" ADD CONSTRAINT "platform_invoices_school_id_file_id_fkey" FOREIGN KEY ("school_id", "file_id") REFERENCES "files"("school_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "platform_invoices" ADD CONSTRAINT "platform_invoices_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "platform_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "platform_invoice_payments" ADD CONSTRAINT "platform_invoice_payments_invoice_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "platform_invoices"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "platform_invoice_payments" ADD CONSTRAINT "platform_invoice_payments_recorded_by_fkey" FOREIGN KEY ("recorded_by") REFERENCES "platform_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "support_sessions" ADD CONSTRAINT "support_sessions_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "support_sessions" ADD CONSTRAINT "support_sessions_platform_user_id_fkey" FOREIGN KEY ("platform_user_id") REFERENCES "platform_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "support_sessions" ADD CONSTRAINT "support_sessions_school_id_approved_by_user_fkey" FOREIGN KEY ("school_id", "approved_by_user") REFERENCES "users"("school_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "support_sessions" ADD CONSTRAINT "support_sessions_emergency_approved_by_fkey" FOREIGN KEY ("emergency_approved_by") REFERENCES "platform_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "platform_activity_log" ADD CONSTRAINT "platform_activity_log_platform_user_id_fkey" FOREIGN KEY ("platform_user_id") REFERENCES "platform_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "platform_activity_log" ADD CONSTRAINT "platform_activity_log_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "geo_districts" ADD CONSTRAINT "geo_districts_province_id_fkey" FOREIGN KEY ("province_id") REFERENCES "geo_provinces"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "geo_local_levels" ADD CONSTRAINT "geo_local_levels_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "geo_districts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog_curricula" ADD CONSTRAINT "catalog_curricula_programme_id_fkey" FOREIGN KEY ("programme_id") REFERENCES "catalog_programmes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog_curricula" ADD CONSTRAINT "catalog_curricula_superseded_by_fkey" FOREIGN KEY ("superseded_by") REFERENCES "catalog_curricula"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "school_settings" ADD CONSTRAINT "school_settings_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "files" ADD CONSTRAINT "files_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "files" ADD CONSTRAINT "files_school_id_uploaded_by_fkey" FOREIGN KEY ("school_id", "uploaded_by") REFERENCES "users"("school_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activity_log" ADD CONSTRAINT "activity_log_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activity_log" ADD CONSTRAINT "activity_log_school_id_actor_user_id_fkey" FOREIGN KEY ("school_id", "actor_user_id") REFERENCES "users"("school_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activity_log" ADD CONSTRAINT "activity_log_actor_platform_user_id_fkey" FOREIGN KEY ("actor_platform_user_id") REFERENCES "platform_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activity_log" ADD CONSTRAINT "activity_log_school_id_support_session_id_fkey" FOREIGN KEY ("school_id", "support_session_id") REFERENCES "support_sessions"("school_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "idempotency_keys" ADD CONSTRAINT "idempotency_keys_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "idempotency_keys" ADD CONSTRAINT "idempotency_keys_school_id_user_id_fkey" FOREIGN KEY ("school_id", "user_id") REFERENCES "users"("school_id", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "number_sequences" ADD CONSTRAINT "number_sequences_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "number_formats" ADD CONSTRAINT "number_formats_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_school_id_requested_by_fkey" FOREIGN KEY ("school_id", "requested_by") REFERENCES "users"("school_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification_templates" ADD CONSTRAINT "notification_templates_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_school_id_recipient_user_id_fkey" FOREIGN KEY ("school_id", "recipient_user_id") REFERENCES "users"("school_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification_reads" ADD CONSTRAINT "notification_reads_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification_reads" ADD CONSTRAINT "notification_reads_school_id_notification_id_fkey" FOREIGN KEY ("school_id", "notification_id") REFERENCES "notifications"("school_id", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "import_batches" ADD CONSTRAINT "import_batches_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "import_batches" ADD CONSTRAINT "import_batches_school_id_file_id_fkey" FOREIGN KEY ("school_id", "file_id") REFERENCES "files"("school_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "import_batches" ADD CONSTRAINT "import_batches_job_id_fkey" FOREIGN KEY ("job_id") REFERENCES "jobs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "import_batches" ADD CONSTRAINT "import_batches_school_id_created_by_fkey" FOREIGN KEY ("school_id", "created_by") REFERENCES "users"("school_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "import_rows" ADD CONSTRAINT "import_rows_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "import_rows" ADD CONSTRAINT "import_rows_school_id_batch_id_fkey" FOREIGN KEY ("school_id", "batch_id") REFERENCES "import_batches"("school_id", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "print_preferences" ADD CONSTRAINT "print_preferences_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_changelog_reads" ADD CONSTRAINT "user_changelog_reads_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_changelog_reads" ADD CONSTRAINT "user_changelog_reads_school_id_user_id_fkey" FOREIGN KEY ("school_id", "user_id") REFERENCES "users"("school_id", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_changelog_reads" ADD CONSTRAINT "user_changelog_reads_changelog_id_fkey" FOREIGN KEY ("changelog_id") REFERENCES "platform_changelog"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "setup_checklists" ADD CONSTRAINT "setup_checklists_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "setup_checklists" ADD CONSTRAINT "setup_checklists_school_id_completed_by_fkey" FOREIGN KEY ("school_id", "completed_by") REFERENCES "users"("school_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_school_id_photo_file_id_fkey" FOREIGN KEY ("school_id", "photo_file_id") REFERENCES "files"("school_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_school_id_user_id_fkey" FOREIGN KEY ("school_id", "user_id") REFERENCES "users"("school_id", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_school_id_support_session_id_fkey" FOREIGN KEY ("school_id", "support_session_id") REFERENCES "support_sessions"("school_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "login_attempts" ADD CONSTRAINT "login_attempts_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "login_attempts" ADD CONSTRAINT "login_attempts_school_id_user_id_fkey" FOREIGN KEY ("school_id", "user_id") REFERENCES "users"("school_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "one_time_codes" ADD CONSTRAINT "one_time_codes_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "one_time_codes" ADD CONSTRAINT "one_time_codes_school_id_user_id_fkey" FOREIGN KEY ("school_id", "user_id") REFERENCES "users"("school_id", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "roles" ADD CONSTRAINT "roles_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "role_permissions" ADD CONSTRAINT "role_permissions_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "role_permissions" ADD CONSTRAINT "role_permissions_school_id_role_id_fkey" FOREIGN KEY ("school_id", "role_id") REFERENCES "roles"("school_id", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_roles" ADD CONSTRAINT "user_roles_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_roles" ADD CONSTRAINT "user_roles_school_id_user_id_fkey" FOREIGN KEY ("school_id", "user_id") REFERENCES "users"("school_id", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_roles" ADD CONSTRAINT "user_roles_school_id_role_id_fkey" FOREIGN KEY ("school_id", "role_id") REFERENCES "roles"("school_id", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_roles" ADD CONSTRAINT "user_roles_school_id_granted_by_fkey" FOREIGN KEY ("school_id", "granted_by") REFERENCES "users"("school_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "push_subscriptions" ADD CONSTRAINT "push_subscriptions_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "push_subscriptions" ADD CONSTRAINT "push_subscriptions_school_id_user_id_fkey" FOREIGN KEY ("school_id", "user_id") REFERENCES "users"("school_id", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_notification_prefs" ADD CONSTRAINT "user_notification_prefs_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_notification_prefs" ADD CONSTRAINT "user_notification_prefs_school_id_user_id_fkey" FOREIGN KEY ("school_id", "user_id") REFERENCES "users"("school_id", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateIndex
CREATE UNIQUE INDEX "activity_log_school_id_id_key" ON "activity_log"("school_id", "id");

-- CreateIndex
CREATE UNIQUE INDEX "import_rows_school_id_id_key" ON "import_rows"("school_id", "id");

