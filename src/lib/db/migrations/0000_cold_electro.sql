CREATE TYPE "public"."motiv_stoc" AS ENUM('manual', 'comanda', 'retur', 'import');--> statement-breakpoint
CREATE TYPE "public"."status_comanda" AS ENUM('in_asteptare', 'platita', 'in_livrare', 'finalizata', 'anulata', 'in_retur');--> statement-breakpoint
CREATE TYPE "public"."status_livrare" AS ENUM('pregatire', 'expediata', 'livrata', 'retur');--> statement-breakpoint
CREATE TYPE "public"."status_plata" AS ENUM('initiata', 'reusita', 'esuat');--> statement-breakpoint
CREATE TYPE "public"."tip_pret" AS ENUM('standard', 'reducere', 'promo');--> statement-breakpoint
CREATE TABLE "administrare_stock" (
	"id" serial PRIMARY KEY NOT NULL,
	"varianta_produs_id" integer NOT NULL,
	"comanda_id" integer,
	"user_id" text,
	"delta" integer NOT NULL,
	"motiv" "motiv_stoc" NOT NULL,
	"stoc_actual" integer NOT NULL,
	"nota" text,
	"created_at" timestamp with time zone DEFAULT now(),
	CONSTRAINT "administrare_stock_delta_nonzero" CHECK ("administrare_stock"."delta" <> 0),
	CONSTRAINT "administrare_stock_stoc_nonnegative" CHECK ("administrare_stock"."stoc_actual" >= 0)
);
--> statement-breakpoint
CREATE TABLE "adrese_comenzi" (
	"id" serial PRIMARY KEY NOT NULL,
	"comanda_id" integer NOT NULL,
	"strada" varchar(255) NOT NULL,
	"oras" varchar(100) NOT NULL,
	"regiune" varchar(100),
	"cod_postal" varchar(20),
	"tara" varchar(100) DEFAULT 'MD',
	"created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "atribute" (
	"id" serial PRIMARY KEY NOT NULL,
	"nume" varchar(100) NOT NULL,
	"slug" varchar(100) NOT NULL,
	"este_filtrabil" boolean DEFAULT true,
	"este_vizibil" boolean DEFAULT true,
	"created_at" timestamp with time zone DEFAULT now(),
	CONSTRAINT "atribute_nume_unique" UNIQUE("nume"),
	CONSTRAINT "atribute_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "branduri" (
	"id" serial PRIMARY KEY NOT NULL,
	"nume" varchar(255) NOT NULL,
	"slug" varchar(255) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now(),
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "categorii" (
	"id" serial PRIMARY KEY NOT NULL,
	"nume" varchar(255) NOT NULL,
	"slug" varchar(255) NOT NULL,
	"icon" text,
	"imagine" text,
	"meta_title" varchar(255),
	"meta_description" varchar(500),
	"created_at" timestamp with time zone DEFAULT now(),
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "comenzi" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text,
	"email_vizitator" varchar(255),
	"telefon" varchar(20),
	"este_guest" boolean DEFAULT false,
	"subtotal" numeric(12, 2),
	"taxa" numeric(12, 2),
	"discount" numeric(12, 2),
	"total" numeric(12, 2),
	"status" "status_comanda" DEFAULT 'in_asteptare',
	"created_at" timestamp with time zone DEFAULT now(),
	CONSTRAINT "comenzi_subtotal_nonnegative" CHECK ("comenzi"."subtotal" is null or "comenzi"."subtotal" >= 0),
	CONSTRAINT "comenzi_taxa_nonnegative" CHECK ("comenzi"."taxa" is null or "comenzi"."taxa" >= 0),
	CONSTRAINT "comenzi_discount_nonnegative" CHECK ("comenzi"."discount" is null or "comenzi"."discount" >= 0),
	CONSTRAINT "comenzi_total_nonnegative" CHECK ("comenzi"."total" is null or "comenzi"."total" >= 0)
);
--> statement-breakpoint
CREATE TABLE "cosuri" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"telefon" varchar(20),
	"created_at" timestamp with time zone DEFAULT now(),
	CONSTRAINT "cosuri_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
CREATE TABLE "dorinte" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now(),
	CONSTRAINT "dorinte_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
CREATE TABLE "dorinte_items" (
	"id" serial PRIMARY KEY NOT NULL,
	"dorinte_id" integer NOT NULL,
	"varianta_produs_id" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now(),
	CONSTRAINT "dorinte_items_dorinte_id_varianta_produs_id_unique" UNIQUE("dorinte_id","varianta_produs_id")
);
--> statement-breakpoint
CREATE TABLE "imagini_produse" (
	"id" serial PRIMARY KEY NOT NULL,
	"varianta_produs_id" integer NOT NULL,
	"url" text NOT NULL,
	"alt" varchar(255) NOT NULL,
	"este_principala" boolean DEFAULT false,
	"created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "iteme_comanda" (
	"id" serial PRIMARY KEY NOT NULL,
	"comanda_id" integer NOT NULL,
	"varianta_produs_id" integer NOT NULL,
	"cantitate" integer NOT NULL,
	"pret_unitar" numeric(12, 2) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now(),
	"nume_produs_snapshot" varchar(255) NOT NULL,
	"sku_produs_snapshot" varchar(100) NOT NULL,
	CONSTRAINT "iteme_comanda_cantitate_positive" CHECK ("iteme_comanda"."cantitate" > 0),
	CONSTRAINT "iteme_comanda_pret_unitar_positive" CHECK ("iteme_comanda"."pret_unitar" > 0)
);
--> statement-breakpoint
CREATE TABLE "iteme_cos" (
	"id" serial PRIMARY KEY NOT NULL,
	"cos_id" integer NOT NULL,
	"varianta_produs_id" integer NOT NULL,
	"cantitate" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now(),
	CONSTRAINT "iteme_cos_cos_id_varianta_produs_id_unique" UNIQUE("cos_id","varianta_produs_id"),
	CONSTRAINT "iteme_cos_cantitate_positive" CHECK ("iteme_cos"."cantitate" > 0)
);
--> statement-breakpoint
CREATE TABLE "livrari" (
	"id" serial PRIMARY KEY NOT NULL,
	"comanda_id" integer NOT NULL,
	"metoda" varchar(100),
	"curier" varchar(100),
	"telefon" varchar(20),
	"tracking_code" varchar(255),
	"cost" numeric(12, 2),
	"status" "status_livrare" DEFAULT 'pregatire'
);
--> statement-breakpoint
CREATE TABLE "plati" (
	"id" serial PRIMARY KEY NOT NULL,
	"comanda_id" integer NOT NULL,
	"metoda" varchar(100),
	"status" "status_plata",
	"valoare" numeric(12, 2),
	"raspuns_raw" text,
	"created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "preturi" (
	"id" serial PRIMARY KEY NOT NULL,
	"varianta_produs_id" integer NOT NULL,
	"valoare" numeric(12, 2) NOT NULL,
	"valuta" varchar(10) DEFAULT 'MDL',
	"tip" "tip_pret" NOT NULL,
	"valid_din" timestamp with time zone DEFAULT now(),
	"valid_pana" timestamp with time zone,
	"created_by" text,
	"created_at" timestamp with time zone DEFAULT now(),
	CONSTRAINT "preturi_valoare_positive" CHECK ("preturi"."valoare" > 0),
	CONSTRAINT "preturi_valid_interval" CHECK ("preturi"."valid_pana" is null or "preturi"."valid_pana" >= "preturi"."valid_din")
);
--> statement-breakpoint
CREATE TABLE "produse" (
	"id" serial PRIMARY KEY NOT NULL,
	"brand_id" integer,
	"subcategorie_id" integer NOT NULL,
	"nume" varchar(255) NOT NULL,
	"descriere" text,
	"slug" varchar(255) NOT NULL,
	"meta_title" varchar(255),
	"meta_description" varchar(500),
	"created_at" timestamp with time zone DEFAULT now(),
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "subcategorii" (
	"id" serial PRIMARY KEY NOT NULL,
	"categorie_id" integer NOT NULL,
	"nume" varchar(255) NOT NULL,
	"slug" varchar(255) NOT NULL,
	"meta_title" varchar(255),
	"meta_description" varchar(500),
	"created_at" timestamp with time zone DEFAULT now(),
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "subcategorii_atribute" (
	"id" serial PRIMARY KEY NOT NULL,
	"subcategorie_id" integer NOT NULL,
	"atribut_id" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now(),
	CONSTRAINT "subcategorii_atribute_subcategorie_id_atribut_id_unique" UNIQUE("subcategorie_id","atribut_id")
);
--> statement-breakpoint
CREATE TABLE "valori_atribute" (
	"id" serial PRIMARY KEY NOT NULL,
	"atribut_id" integer NOT NULL,
	"valoare" varchar(100) NOT NULL,
	"slug" varchar(100) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now(),
	CONSTRAINT "valori_atribute_atribut_id_slug_unique" UNIQUE("atribut_id","slug")
);
--> statement-breakpoint
CREATE TABLE "variante_produse" (
	"id" serial PRIMARY KEY NOT NULL,
	"produs_id" integer NOT NULL,
	"slug" varchar(255) NOT NULL,
	"sku" varchar(100),
	"este_activa" boolean DEFAULT true,
	"este_nou" boolean DEFAULT false,
	"este_top" boolean DEFAULT false,
	"created_at" timestamp with time zone DEFAULT now(),
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "variante_produse_atribute" (
	"id" serial PRIMARY KEY NOT NULL,
	"varianta_produs_id" integer NOT NULL,
	"atribut_id" integer NOT NULL,
	"valoare_atribut_id" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now(),
	CONSTRAINT "variante_produse_atribute_varianta_produs_id_atribut_id_unique" UNIQUE("varianta_produs_id","atribut_id"),
	CONSTRAINT "variante_produse_atribute_varianta_produs_id_valoare_atribut_id_unique" UNIQUE("varianta_produs_id","valoare_atribut_id")
);
--> statement-breakpoint
ALTER TABLE "administrare_stock" ADD CONSTRAINT "administrare_stock_varianta_produs_id_variante_produse_id_fk" FOREIGN KEY ("varianta_produs_id") REFERENCES "public"."variante_produse"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "administrare_stock" ADD CONSTRAINT "administrare_stock_comanda_id_comenzi_id_fk" FOREIGN KEY ("comanda_id") REFERENCES "public"."comenzi"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "adrese_comenzi" ADD CONSTRAINT "adrese_comenzi_comanda_id_comenzi_id_fk" FOREIGN KEY ("comanda_id") REFERENCES "public"."comenzi"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dorinte_items" ADD CONSTRAINT "dorinte_items_dorinte_id_dorinte_id_fk" FOREIGN KEY ("dorinte_id") REFERENCES "public"."dorinte"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dorinte_items" ADD CONSTRAINT "dorinte_items_varianta_produs_id_variante_produse_id_fk" FOREIGN KEY ("varianta_produs_id") REFERENCES "public"."variante_produse"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "imagini_produse" ADD CONSTRAINT "imagini_produse_varianta_produs_id_variante_produse_id_fk" FOREIGN KEY ("varianta_produs_id") REFERENCES "public"."variante_produse"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "iteme_comanda" ADD CONSTRAINT "iteme_comanda_comanda_id_comenzi_id_fk" FOREIGN KEY ("comanda_id") REFERENCES "public"."comenzi"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "iteme_comanda" ADD CONSTRAINT "iteme_comanda_varianta_produs_id_variante_produse_id_fk" FOREIGN KEY ("varianta_produs_id") REFERENCES "public"."variante_produse"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "iteme_cos" ADD CONSTRAINT "iteme_cos_cos_id_cos.IMuri_id_fk" FOREIGN KEY ("cos_id") REFERENCES "public"."cosuri"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "iteme_cos" ADD CONSTRAINT "iteme_cos_varianta_produs_id_variante_produse_id_fk" FOREIGN KEY ("varianta_produs_id") REFERENCES "public"."variante_produse"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "livrari" ADD CONSTRAINT "livrari_comanda_id_comenzi_id_fk" FOREIGN KEY ("comanda_id") REFERENCES "public"."comenzi"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "plati" ADD CONSTRAINT "plati_comanda_id_comenzi_id_fk" FOREIGN KEY ("comanda_id") REFERENCES "public"."comenzi"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "preturi" ADD CONSTRAINT "preturi_varianta_produs_id_variante_produse_id_fk" FOREIGN KEY ("varianta_produs_id") REFERENCES "public"."variante_produse"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "produse" ADD CONSTRAINT "produse_brand_id_branduri_id_fk" FOREIGN KEY ("brand_id") REFERENCES "public"."branduri"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "produse" ADD CONSTRAINT "produse_subcategorie_id_subcategorii_id_fk" FOREIGN KEY ("subcategorie_id") REFERENCES "public"."subcategorii"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subcategorii" ADD CONSTRAINT "subcategorii_categorie_id_categorii_id_fk" FOREIGN KEY ("categorie_id") REFERENCES "public"."categorii"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subcategorii_atribute" ADD CONSTRAINT "subcategorii_atribute_subcategorie_id_subcategorii_id_fk" FOREIGN KEY ("subcategorie_id") REFERENCES "public"."subcategorii"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subcategorii_atribute" ADD CONSTRAINT "subcategorii_atribute_atribut_id_atribute_id_fk" FOREIGN KEY ("atribut_id") REFERENCES "public"."atribute"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "valori_atribute" ADD CONSTRAINT "valori_atribute_atribut_id_atribute_id_fk" FOREIGN KEY ("atribut_id") REFERENCES "public"."atribute"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "variante_produse" ADD CONSTRAINT "variante_produse_produs_id_produse_id_fk" FOREIGN KEY ("produs_id") REFERENCES "public"."produse"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "variante_produse_atribute" ADD CONSTRAINT "variante_produse_atribute_varianta_produs_id_variante_produse_id_fk" FOREIGN KEY ("varianta_produs_id") REFERENCES "public"."variante_produse"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "variante_produse_atribute" ADD CONSTRAINT "variante_produse_atribute_atribut_id_atribute_id_fk" FOREIGN KEY ("atribut_id") REFERENCES "public"."atribute"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "variante_produse_atribute" ADD CONSTRAINT "variante_produse_atribute_valoare_atribut_id_valori_atribute_id_fk" FOREIGN KEY ("valoare_atribut_id") REFERENCES "public"."valori_atribute"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "branduri_nume_unique" ON "branduri" USING btree ("nume") WHERE "branduri"."deleted_at" is null;--> statement-breakpoint
CREATE UNIQUE INDEX "branduri_slug_unique" ON "branduri" USING btree ("slug") WHERE "branduri"."deleted_at" is null;--> statement-breakpoint
CREATE UNIQUE INDEX "categorii_slug_unique" ON "categorii" USING btree ("slug") WHERE "categorii"."deleted_at" is null;--> statement-breakpoint
CREATE UNIQUE INDEX "produse_slug_unique" ON "produse" USING btree ("slug") WHERE "produse"."deleted_at" is null;--> statement-breakpoint
CREATE UNIQUE INDEX "subcategorii_categorie_id_slug_unique" ON "subcategorii" USING btree ("categorie_id","slug") WHERE "subcategorii"."deleted_at" is null;--> statement-breakpoint
CREATE UNIQUE INDEX "variante_produse_slug_unique" ON "variante_produse" USING btree ("slug") WHERE "variante_produse"."deleted_at" is null;--> statement-breakpoint
CREATE UNIQUE INDEX "variante_produse_sku_unique" ON "variante_produse" USING btree ("sku") WHERE "variante_produse"."deleted_at" is null;