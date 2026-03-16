create table if not exists "abonati_newsletter" (
  "id" serial primary key not null,
  "email" varchar(255) not null,
  "created_at" timestamp with time zone default now(),
  "welcome_email_sent_at" timestamp with time zone
);

create unique index if not exists "abonati_newsletter_email_unique"
  on "abonati_newsletter" ("email");

create table if not exists "emailuri_bun_venit_cont" (
  "id" serial primary key not null,
  "user_id" text not null,
  "email" varchar(255),
  "created_at" timestamp with time zone default now(),
  "sent_at" timestamp with time zone
);

create unique index if not exists "emailuri_bun_venit_cont_user_id_unique"
  on "emailuri_bun_venit_cont" ("user_id");
