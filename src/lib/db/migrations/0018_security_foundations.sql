DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_enum e
    JOIN pg_type t ON t.oid = e.enumtypid
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE t.typname = 'status_plata'
      AND n.nspname = 'public'
      AND e.enumlabel = 'anulata'
  ) THEN
    ALTER TYPE "public"."status_plata" ADD VALUE 'anulata';
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS "jurnal_mutatii_admine" (
  "id" serial PRIMARY KEY NOT NULL,
  "scope" varchar(100) NOT NULL,
  "action" varchar(120) NOT NULL,
  "entry_type" "tip_mutatie_publica" NOT NULL,
  "client_key_hash" varchar(64) NOT NULL,
  "rate_limit_key" varchar(120) DEFAULT 'global' NOT NULL,
  "fingerprint" varchar(64),
  "created_at" timestamp with time zone DEFAULT now(),
  "expires_at" timestamp with time zone NOT NULL
);

CREATE INDEX IF NOT EXISTS "jurnal_mutatii_admine_expires_at_idx"
  ON "jurnal_mutatii_admine" USING btree ("expires_at");

CREATE INDEX IF NOT EXISTS "jurnal_mutatii_admine_rate_limit_client_idx"
  ON "jurnal_mutatii_admine" USING btree (
    "entry_type",
    "scope",
    "action",
    "client_key_hash",
    "created_at"
  );

CREATE INDEX IF NOT EXISTS "jurnal_mutatii_admine_rate_limit_global_idx"
  ON "jurnal_mutatii_admine" USING btree (
    "entry_type",
    "scope",
    "action",
    "rate_limit_key",
    "created_at"
  );

CREATE UNIQUE INDEX IF NOT EXISTS "jurnal_mutatii_admine_fingerprint_unique"
  ON "jurnal_mutatii_admine" USING btree ("scope", "action", "fingerprint")
  WHERE "jurnal_mutatii_admine"."entry_type" = 'idempotency'
    AND "jurnal_mutatii_admine"."fingerprint" IS NOT NULL;

CREATE TABLE IF NOT EXISTS "user_security_state" (
  "user_id" text PRIMARY KEY NOT NULL,
  "role" varchar(20) DEFAULT 'user' NOT NULL,
  "banned" boolean DEFAULT false NOT NULL,
  "created_at" timestamp with time zone DEFAULT now(),
  "updated_at" timestamp with time zone DEFAULT now(),
  "updated_by" text,
  CONSTRAINT "user_security_state_role_check" CHECK ("user_security_state"."role" in ('admin', 'user'))
);

CREATE INDEX IF NOT EXISTS "user_security_state_role_idx"
  ON "user_security_state" USING btree ("role");

CREATE INDEX IF NOT EXISTS "user_security_state_banned_idx"
  ON "user_security_state" USING btree ("banned");

CREATE TABLE IF NOT EXISTS "admin_audit_log" (
  "id" serial PRIMARY KEY NOT NULL,
  "actor_user_id" text,
  "action" varchar(120) NOT NULL,
  "target_type" varchar(80) NOT NULL,
  "target_id" varchar(255),
  "before_json" jsonb,
  "after_json" jsonb,
  "ip_hash" varchar(64),
  "user_agent" varchar(512),
  "created_at" timestamp with time zone DEFAULT now()
);

CREATE INDEX IF NOT EXISTS "admin_audit_log_actor_user_id_idx"
  ON "admin_audit_log" USING btree ("actor_user_id", "created_at");

CREATE INDEX IF NOT EXISTS "admin_audit_log_action_idx"
  ON "admin_audit_log" USING btree ("action", "created_at");

CREATE INDEX IF NOT EXISTS "admin_audit_log_target_idx"
  ON "admin_audit_log" USING btree ("target_type", "target_id", "created_at");

CREATE TABLE IF NOT EXISTS "guest_cod_verifications" (
  "id" serial PRIMARY KEY NOT NULL,
  "checkout_owner_id" text NOT NULL,
  "email" varchar(255) NOT NULL,
  "code_hash" varchar(128) NOT NULL,
  "attempts" integer DEFAULT 0 NOT NULL,
  "send_count" integer DEFAULT 1 NOT NULL,
  "expires_at" timestamp with time zone NOT NULL,
  "verified_at" timestamp with time zone,
  "consumed_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now(),
  CONSTRAINT "guest_cod_verifications_attempts_nonnegative" CHECK ("guest_cod_verifications"."attempts" >= 0),
  CONSTRAINT "guest_cod_verifications_send_count_positive" CHECK ("guest_cod_verifications"."send_count" > 0)
);

CREATE INDEX IF NOT EXISTS "guest_cod_verifications_email_created_at_idx"
  ON "guest_cod_verifications" USING btree ("email", "created_at");

CREATE INDEX IF NOT EXISTS "guest_cod_verifications_checkout_owner_created_at_idx"
  ON "guest_cod_verifications" USING btree ("checkout_owner_id", "created_at");

CREATE INDEX IF NOT EXISTS "guest_cod_verifications_expires_at_idx"
  ON "guest_cod_verifications" USING btree ("expires_at");
