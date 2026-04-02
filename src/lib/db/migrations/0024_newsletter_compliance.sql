alter table "abonati_newsletter"
  add column if not exists "subscribed_at" timestamp with time zone,
  add column if not exists "consent_source" varchar(100),
  add column if not exists "consent_text_version" varchar(80),
  add column if not exists "consent_ip_hash" varchar(64),
  add column if not exists "consent_user_agent" varchar(512),
  add column if not exists "unsubscribed_at" timestamp with time zone,
  add column if not exists "unsubscribe_source" varchar(100);

update "abonati_newsletter"
set
  "subscribed_at" = coalesce("subscribed_at", "created_at", now()),
  "consent_source" = coalesce("consent_source", 'legacy_newsletter_import'),
  "consent_text_version" = coalesce("consent_text_version", 'newsletter-v1-legacy')
where
  "subscribed_at" is null
  or "consent_source" is null
  or "consent_text_version" is null;

alter table "abonati_newsletter"
  alter column "subscribed_at" set default now(),
  alter column "subscribed_at" set not null,
  alter column "consent_source" set default 'site_newsletter_form',
  alter column "consent_source" set not null,
  alter column "consent_text_version" set default 'newsletter-v1',
  alter column "consent_text_version" set not null;
