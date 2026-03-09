ALTER TABLE "plati"
ADD COLUMN IF NOT EXISTS "provider_amount_reported" numeric(12, 2);

ALTER TABLE "plati"
ADD COLUMN IF NOT EXISTS "provider_currency_reported" varchar(3);
