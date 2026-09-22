import {
  pgTable,
  foreignKey,
  unique,
  uniqueIndex,
  index,
  check,
  serial,
  integer,
  timestamp,
  varchar,
  numeric,
  text,
  boolean,
  jsonb,
  pgEnum,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import {
  ATTRIBUTE_NAME_MAX_LENGTH,
  ATTRIBUTE_SLUG_MAX_LENGTH,
  ATTRIBUTE_UNIT_MAX_LENGTH,
  ATTRIBUTE_VALUE_LABEL_MAX_LENGTH,
  ATTRIBUTE_VALUE_MAX_LENGTH,
  BRAND_NAME_MAX_LENGTH,
  BRAND_SLUG_MAX_LENGTH,
  IMAGE_ALT_MAX_LENGTH,
  PRODUCT_META_DESCRIPTION_MAX_LENGTH,
  PRODUCT_META_TITLE_MAX_LENGTH,
  PRODUCT_NAME_MAX_LENGTH,
  PRODUCT_SLUG_MAX_LENGTH,
  VARIANT_NAME_MAX_LENGTH,
  VARIANT_SKU_MAX_LENGTH,
  VARIANT_SLUG_MAX_LENGTH,
} from "@/lib/constants/catalog-field-limits";

export const motivStoc = pgEnum("motiv_stoc", [
  "manual",
  "comanda",
  "retur",
  "import",
]);
export const statusComanda = pgEnum("status_comanda", [
  "in_asteptare",
  "platita",
  "in_livrare",
  "finalizata",
  "anulata",
  "in_retur",
]);
export const statusLivrare = pgEnum("status_livrare", [
  "pregatire",
  "expediata",
  "livrata",
  "retur",
]);
export const statusPlata = pgEnum("status_plata", [
  "initiata",
  "in_asteptare",
  "procesare",
  "autorizata",
  "reusita",
  "anulata",
  "esuat",
  "expirata",
  "rambursata",
  "partial_rambursata",
  "suspecta",
]);
export const tipPret = pgEnum("tip_pret", ["standard", "reducere", "promo"]);
export const tipAdresa = pgEnum("tip_adresa", ["user", "snapshot"]);
export const tipValoareAtribut = pgEnum("tip_valoare_atribut", [
  "text",
  "color",
  "number",
  "boolean",
]);
export const tipMutatiePublica = pgEnum("tip_mutatie_publica", [
  "rate_limit",
  "idempotency",
]);
export const tipPremiuJoc = pgEnum("tip_premiu_joc", [
  "discount_procent",
  "discount_fix",
  "produs",
]);
export const statusSesiuneJoc = pgEnum("status_sesiune_joc", [
  "activa",
  "validata",
  "respinsa",
]);
export const statusPremiuJoc = pgEnum("status_premiu_joc", [
  "activ",
  "folosit",
  "expirat",
]);
// Scopul reducerii: tot cosul sau doar produsele alese (in joc_reguli_produse).
export const aplicarePremiuJoc = pgEnum("aplicare_premiu_joc", [
  "toate",
  "produse",
]);

export const abonatiNewsletter = pgTable(
  "abonati_newsletter",
  {
    id: serial().primaryKey().notNull(),
    email: varchar({ length: 255 }).notNull(),
    subscribedAt: timestamp("subscribed_at", {
      withTimezone: true,
      mode: "string",
    }).defaultNow().notNull(),
    consentSource: varchar("consent_source", { length: 100 })
      .default("site_newsletter_form")
      .notNull(),
    consentTextVersion: varchar("consent_text_version", { length: 80 })
      .default("newsletter-v1")
      .notNull(),
    consentIpHash: varchar("consent_ip_hash", { length: 64 }),
    consentUserAgent: varchar("consent_user_agent", { length: 512 }),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).defaultNow(),
    welcomeEmailSentAt: timestamp("welcome_email_sent_at", {
      withTimezone: true,
      mode: "string",
    }),
    unsubscribedAt: timestamp("unsubscribed_at", {
      withTimezone: true,
      mode: "string",
    }),
    unsubscribeSource: varchar("unsubscribe_source", { length: 100 }),
  },
  (table) => [uniqueIndex("abonati_newsletter_email_unique").on(table.email)],
);

export const emailuriBunVenitCont = pgTable(
  "emailuri_bun_venit_cont",
  {
    id: serial().primaryKey().notNull(),
    userId: text("user_id").notNull(),
    email: varchar({ length: 255 }),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).defaultNow(),
    sentAt: timestamp("sent_at", {
      withTimezone: true,
      mode: "string",
    }),
  },
  (table) => [uniqueIndex("emailuri_bun_venit_cont_user_id_unique").on(table.userId)],
);

export const jurnalMutatiiPublice = pgTable(
  "jurnal_mutatii_publice",
  {
    id: serial().primaryKey().notNull(),
    scope: varchar({ length: 100 }).notNull(),
    action: varchar({ length: 120 }).notNull(),
    entryType: tipMutatiePublica("entry_type").notNull(),
    clientKeyHash: varchar("client_key_hash", { length: 64 }).notNull(),
    rateLimitKey: varchar("rate_limit_key", { length: 120 }).notNull().default("global"),
    fingerprint: varchar({ length: 64 }),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).defaultNow(),
    expiresAt: timestamp("expires_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
  },
  (table) => [
    index("jurnal_mutatii_publice_expires_at_idx").on(table.expiresAt),
    index("jurnal_mutatii_publice_rate_limit_client_idx").on(
      table.entryType,
      table.scope,
      table.action,
      table.clientKeyHash,
      table.createdAt,
    ),
    index("jurnal_mutatii_publice_rate_limit_global_idx").on(
      table.entryType,
      table.scope,
      table.action,
      table.rateLimitKey,
      table.createdAt,
    ),
    uniqueIndex("jurnal_mutatii_publice_fingerprint_unique")
      .on(table.scope, table.action, table.fingerprint)
      .where(sql`${table.entryType} = 'idempotency' and ${table.fingerprint} is not null`),
  ],
);

export const jurnalMutatiiAdmine = pgTable(
  "jurnal_mutatii_admine",
  {
    id: serial().primaryKey().notNull(),
    scope: varchar({ length: 100 }).notNull(),
    action: varchar({ length: 120 }).notNull(),
    entryType: tipMutatiePublica("entry_type").notNull(),
    clientKeyHash: varchar("client_key_hash", { length: 64 }).notNull(),
    rateLimitKey: varchar("rate_limit_key", { length: 120 }).notNull().default("global"),
    fingerprint: varchar({ length: 64 }),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).defaultNow(),
    expiresAt: timestamp("expires_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
  },
  (table) => [
    index("jurnal_mutatii_admine_expires_at_idx").on(table.expiresAt),
    index("jurnal_mutatii_admine_rate_limit_client_idx").on(
      table.entryType,
      table.scope,
      table.action,
      table.clientKeyHash,
      table.createdAt,
    ),
    index("jurnal_mutatii_admine_rate_limit_global_idx").on(
      table.entryType,
      table.scope,
      table.action,
      table.rateLimitKey,
      table.createdAt,
    ),
    uniqueIndex("jurnal_mutatii_admine_fingerprint_unique")
      .on(table.scope, table.action, table.fingerprint)
      .where(sql`${table.entryType} = 'idempotency' and ${table.fingerprint} is not null`),
  ],
);

export const userSecurityState = pgTable(
  "user_security_state",
  {
    userId: text("user_id").primaryKey().notNull(),
    role: varchar({ length: 20 }).notNull().default("user"),
    banned: boolean().notNull().default(false),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).defaultNow(),
    updatedAt: timestamp("updated_at", {
      withTimezone: true,
      mode: "string",
    }).defaultNow(),
    updatedBy: text("updated_by"),
  },
  (table) => [
    check(
      "user_security_state_role_check",
      sql`${table.role} in ('admin', 'user')`,
    ),
    index("user_security_state_role_idx").on(table.role),
    index("user_security_state_banned_idx").on(table.banned),
  ],
);

export const adminAuditLog = pgTable(
  "admin_audit_log",
  {
    id: serial().primaryKey().notNull(),
    actorUserId: text("actor_user_id"),
    action: varchar({ length: 120 }).notNull(),
    targetType: varchar("target_type", { length: 80 }).notNull(),
    targetId: varchar("target_id", { length: 255 }),
    beforeJson: jsonb("before_json"),
    afterJson: jsonb("after_json"),
    ipHash: varchar("ip_hash", { length: 64 }),
    userAgent: varchar("user_agent", { length: 512 }),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).defaultNow(),
  },
  (table) => [
    index("admin_audit_log_actor_user_id_idx").on(table.actorUserId, table.createdAt),
    index("admin_audit_log_action_idx").on(table.action, table.createdAt),
    index("admin_audit_log_target_idx").on(table.targetType, table.targetId, table.createdAt),
  ],
);

export const guestCodVerifications = pgTable(
  "guest_cod_verifications",
  {
    id: serial().primaryKey().notNull(),
    checkoutOwnerId: text("checkout_owner_id").notNull(),
    email: varchar({ length: 255 }).notNull(),
    codeHash: varchar("code_hash", { length: 128 }).notNull(),
    attempts: integer().notNull().default(0),
    sendCount: integer("send_count").notNull().default(1),
    expiresAt: timestamp("expires_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
    verifiedAt: timestamp("verified_at", {
      withTimezone: true,
      mode: "string",
    }),
    consumedAt: timestamp("consumed_at", {
      withTimezone: true,
      mode: "string",
    }),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).defaultNow(),
  },
  (table) => [
    check("guest_cod_verifications_attempts_nonnegative", sql`${table.attempts} >= 0`),
    check("guest_cod_verifications_send_count_positive", sql`${table.sendCount} > 0`),
    index("guest_cod_verifications_email_created_at_idx").on(table.email, table.createdAt),
    index("guest_cod_verifications_checkout_owner_created_at_idx").on(
      table.checkoutOwnerId,
      table.createdAt,
    ),
    index("guest_cod_verifications_expires_at_idx").on(table.expiresAt),
  ],
);

export const itemeCos = pgTable(
  "iteme_cos",
  {
    id: serial().primaryKey().notNull(),
    cosId: integer("cos_id").notNull(),
    variantaProdusId: integer("varianta_produs_id").notNull(),
    cantitate: integer().notNull(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).defaultNow(),
  },
  (table) => [
    check("iteme_cos_cantitate_positive", sql`${table.cantitate} > 0`),
    index("iteme_cos_cos_id_idx").on(table.cosId),
    index("iteme_cos_varianta_produs_id_idx").on(table.variantaProdusId),
    foreignKey({
      columns: [table.cosId],
      foreignColumns: [cosuri.id],
      name: "iteme_cos_cos_id_cos.IMuri_id_fk",
    }).onDelete("cascade"),
    foreignKey({
      columns: [table.variantaProdusId],
      foreignColumns: [varianteProduse.id],
      name: "iteme_cos_varianta_produs_id_variante_produse_id_fk",
    }).onDelete("cascade"),
    unique("iteme_cos_cos_id_varianta_produs_id_unique").on(
      table.cosId,
      table.variantaProdusId,
    ),
  ],
);

export const livrari = pgTable(
  "livrari",
  {
    id: serial().primaryKey().notNull(),
    comandaId: integer("comanda_id").notNull(),
    metoda: varchar({ length: 100 }),
    curier: varchar({ length: 100 }),
    telefon: varchar({ length: 20 }),
    trackingCode: varchar("tracking_code", { length: 255 }),
    cost: numeric({ precision: 12, scale: 2 }),
    status: statusLivrare().notNull().default("pregatire"),
  },
  (table) => [
    check("livrari_cost_nonnegative", sql`${table.cost} is null or ${table.cost} >= 0`),
    index("livrari_comanda_id_idx").on(table.comandaId),
    unique("livrari_comanda_id_unique").on(table.comandaId),
    foreignKey({
      columns: [table.comandaId],
      foreignColumns: [comenzi.id],
      name: "livrari_comanda_id_comenzi_id_fk",
    }).onDelete("restrict"),
  ],
);

export const preturi = pgTable(
  "preturi",
  {
    id: serial().primaryKey().notNull(),
    variantaProdusId: integer("varianta_produs_id").notNull(),
    valoare: numeric({ precision: 12, scale: 2 }).notNull(),
    valuta: varchar({ length: 10 }).notNull().default("MDL"),
    tip: tipPret().notNull(),
    validDin: timestamp("valid_din", {
      withTimezone: true,
      mode: "string",
    }).defaultNow(),
    validPana: timestamp("valid_pana", { withTimezone: true, mode: "string" }),
    createdBy: text("created_by"),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).defaultNow(),
  },
  (table) => [
    check("preturi_valoare_positive", sql`${table.valoare} > 0`),
    check(
      "preturi_valid_interval",
      sql`${table.validPana} is null or ${table.validPana} >= ${table.validDin}`,
    ),
    index("preturi_varianta_produs_id_idx").on(table.variantaProdusId),
    index("preturi_varianta_produs_id_tip_idx").on(
      table.variantaProdusId,
      table.tip,
    ),
    uniqueIndex("preturi_varianta_produs_id_tip_open_unique")
      .on(table.variantaProdusId, table.tip)
      .where(sql`${table.validPana} is null`),
    foreignKey({
      columns: [table.variantaProdusId],
      foreignColumns: [varianteProduse.id],
      name: "preturi_varianta_produs_id_variante_produse_id_fk",
    }).onDelete("cascade"),
  ],
);

export const subcategorii = pgTable(
  "subcategorii",
  {
    id: serial().primaryKey().notNull(),
    categorieId: integer("categorie_id").notNull(),
    nume: varchar({ length: 255 }).notNull(),
    slug: varchar({ length: 255 }).notNull(),
    metaTitle: varchar("meta_title", { length: 255 }),
    metaDescription: varchar("meta_description", { length: 500 }),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true, mode: "string" }),
  },
  (table) => [
    index("subcategorii_categorie_id_idx").on(table.categorieId),
    index("subcategorii_categorie_id_sort_order_idx").on(
      table.categorieId,
      table.sortOrder,
    ),
    foreignKey({
      columns: [table.categorieId],
      foreignColumns: [categorii.id],
      name: "subcategorii_categorie_id_categorii_id_fk",
    }).onDelete("cascade"),
    uniqueIndex("subcategorii_categorie_id_slug_unique")
      .on(table.categorieId, table.slug)
      .where(sql`${table.deletedAt} is null`),
  ],
);

export const varianteProduse = pgTable(
  "variante_produse",
  {
    id: serial().primaryKey().notNull(),
    produsId: integer("produs_id").notNull(),
    nume: varchar({ length: VARIANT_NAME_MAX_LENGTH }).notNull(),
    slug: varchar({ length: VARIANT_SLUG_MAX_LENGTH }).notNull(),
    sku: varchar({ length: VARIANT_SKU_MAX_LENGTH }),
    esteActiva: boolean("este_activa").notNull().default(true),
    esteNou: boolean("este_nou").notNull().default(false),
    esteTop: boolean("este_top").notNull().default(false),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true, mode: "string" }),
    // Denormalizari intretinute de triggere (migrarea 0028) ca rasfoirea unei
    // categorii sa se rezolve dintr-un index, nu dintr-un join + lateral de stoc.
    // NU le scrie din aplicatie: sursa adevarului ramane produse.categorie_id,
    // respectiv ultimul rand din administrare_stock.
    categorieId: integer("categorie_id"),
    stocCurent: integer("stoc_curent").notNull().default(0),
    searchText: text("search_text").notNull().default(""),
  },
  (table) => [
    index("variante_produse_produs_id_idx").on(table.produsId),
    index("variante_produse_browse_idx")
      .on(
        table.categorieId,
        sql`((${table.stocCurent} > 0)) desc`,
        sql`${table.createdAt} desc nulls last`,
        table.id.desc(),
      )
      .where(sql`${table.deletedAt} is null and ${table.esteActiva}`),
    index("variante_produse_top_live_idx")
      .on(table.createdAt.desc(), table.id.desc())
      .where(
        sql`${table.deletedAt} is null and ${table.esteActiva} and ${table.esteTop}`,
      ),
    index("variante_produse_live_produs_idx")
      .on(table.produsId, table.createdAt.desc(), table.id.desc())
      .where(sql`${table.deletedAt} is null and ${table.esteActiva}`),
    index("variante_produse_search_text_trgm_idx")
      .using("gin", sql`${table.searchText} gin_trgm_ops`),
    foreignKey({
      columns: [table.produsId],
      foreignColumns: [produse.id],
      name: "variante_produse_produs_id_produse_id_fk",
    }).onDelete("cascade"),
    uniqueIndex("variante_produse_slug_unique")
      .on(table.slug)
      .where(sql`${table.deletedAt} is null`),
    uniqueIndex("variante_produse_sku_unique")
      .on(table.sku)
      .where(sql`${table.deletedAt} is null`),
  ],
);

export const adrese = pgTable(
  "adrese",
  {
    id: serial().primaryKey().notNull(),
    userId: text("user_id"),
    tip: tipAdresa().notNull().default("user"),
    label: varchar({ length: 100 }),
    numeDestinatar: varchar("nume_destinatar", { length: 255 }),
    telefon: varchar({ length: 20 }),
    oras: varchar({ length: 100 }).notNull(),
    strada: varchar({ length: 255 }).notNull(),
    regiune: varchar({ length: 100 }),
    codPostal: varchar("cod_postal", { length: 20 }),
    tara: varchar({ length: 100 }).default("MD"),
    esteDefault: boolean("este_default").notNull().default(false),
    sursaAdresaId: integer("sursa_adresa_id"),
    lockedAt: timestamp("locked_at", { withTimezone: true, mode: "string" }),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).defaultNow(),
  },
  (table) => [
    check(
      "adrese_snapshot_locked_at",
      sql`${table.tip} <> 'snapshot' or ${table.lockedAt} is not null`,
    ),
    check(
      "adrese_user_requires_user_id",
      sql`${table.tip} <> 'user' or ${table.userId} is not null`,
    ),
    foreignKey({
      columns: [table.sursaAdresaId],
      foreignColumns: [table.id],
      name: "adrese_sursa_adresa_id_adrese_id_fk",
    }).onDelete("set null"),
    index("adrese_user_id_idx").on(table.userId),
    uniqueIndex("adrese_user_default_unique")
      .on(table.userId)
      .where(sql`${table.tip} = 'user' and ${table.esteDefault} = true`),
  ],
);

export const dorinteItems = pgTable(
  "dorinte_items",
  {
    id: serial().primaryKey().notNull(),
    dorinteId: integer("dorinte_id").notNull(),
    variantaProdusId: integer("varianta_produs_id").notNull(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).defaultNow(),
  },
  (table) => [
    index("dorinte_items_dorinte_id_idx").on(table.dorinteId),
    index("dorinte_items_varianta_produs_id_idx").on(table.variantaProdusId),
    foreignKey({
      columns: [table.dorinteId],
      foreignColumns: [dorinte.id],
      name: "dorinte_items_dorinte_id_dorinte_id_fk",
    }).onDelete("cascade"),
    foreignKey({
      columns: [table.variantaProdusId],
      foreignColumns: [varianteProduse.id],
      name: "dorinte_items_varianta_produs_id_variante_produse_id_fk",
    }).onDelete("cascade"),
    unique("dorinte_items_dorinte_id_varianta_produs_id_unique").on(
      table.dorinteId,
      table.variantaProdusId,
    ),
  ],
);

export const produse = pgTable(
  "produse",
  {
    id: serial().primaryKey().notNull(),
    brandId: integer("brand_id"),
    categorieId: integer("categorie_id"),
    subcategorieId: integer("subcategorie_id"),
    nume: varchar({ length: PRODUCT_NAME_MAX_LENGTH }).notNull(),
    descriere: text(),
    slug: varchar({ length: PRODUCT_SLUG_MAX_LENGTH }).notNull(),
    metaTitle: varchar("meta_title", { length: PRODUCT_META_TITLE_MAX_LENGTH }),
    metaDescription: varchar("meta_description", { length: PRODUCT_META_DESCRIPTION_MAX_LENGTH }),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true, mode: "string" }),
  },
  (table) => [
    index("produse_brand_id_idx").on(table.brandId),
    index("produse_categorie_id_idx").on(table.categorieId),
    index("produse_live_categorie_idx")
      .on(table.categorieId, table.id)
      .where(sql`${table.deletedAt} is null`),
    index("produse_subcategorie_id_idx").on(table.subcategorieId),
    foreignKey({
      columns: [table.brandId],
      foreignColumns: [branduri.id],
      name: "produse_brand_id_branduri_id_fk",
    }).onDelete("set null"),
    foreignKey({
      columns: [table.categorieId],
      foreignColumns: [categorii.id],
      name: "produse_categorie_id_categorii_id_fk",
    }).onDelete("restrict"),
    foreignKey({
      columns: [table.subcategorieId],
      foreignColumns: [subcategorii.id],
      name: "produse_subcategorie_id_subcategorii_id_fk",
    }).onDelete("restrict"),
    uniqueIndex("produse_slug_unique")
      .on(table.slug)
      .where(sql`${table.deletedAt} is null`),
  ],
);

export const itemeComanda = pgTable(
  "iteme_comanda",
  {
    id: serial().primaryKey().notNull(),
    comandaId: integer("comanda_id").notNull(),
    variantaProdusId: integer("varianta_produs_id").notNull(),
    cantitate: integer().notNull(),
    pretUnitar: numeric("pret_unitar", { precision: 12, scale: 2 }).notNull(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).defaultNow(),
    numeProdusSnapshot: varchar("nume_produs_snapshot", {
      length: PRODUCT_NAME_MAX_LENGTH,
    }).notNull(),
    skuProdusSnapshot: varchar("sku_produs_snapshot", {
      length: VARIANT_SKU_MAX_LENGTH,
    }).notNull(),
  },
  (table) => [
    check("iteme_comanda_cantitate_positive", sql`${table.cantitate} > 0`),
    check("iteme_comanda_pret_unitar_positive", sql`${table.pretUnitar} > 0`),
    index("iteme_comanda_comanda_id_idx").on(table.comandaId),
    index("iteme_comanda_varianta_produs_id_idx").on(table.variantaProdusId),
    foreignKey({
      columns: [table.comandaId],
      foreignColumns: [comenzi.id],
      name: "iteme_comanda_comanda_id_comenzi_id_fk",
    }).onDelete("restrict"),
    foreignKey({
      columns: [table.variantaProdusId],
      foreignColumns: [varianteProduse.id],
      name: "iteme_comanda_varianta_produs_id_variante_produse_id_fk",
    }).onDelete("restrict"),
  ],
);

export const cosuri = pgTable(
  "cosuri",
  {
    id: serial().primaryKey().notNull(),
    userId: text("user_id").notNull(),
    telefon: varchar({ length: 20 }),
    selectedRewardCode: varchar("selected_reward_code", { length: 32 }),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).defaultNow(),
    updatedAt: timestamp("updated_at", {
      withTimezone: true,
      mode: "string",
    }).defaultNow(),
  },
  (table) => [unique("cosuri_user_id_unique").on(table.userId)],
);

export const categorii = pgTable(
  "categorii",
  {
    id: serial().primaryKey().notNull(),
    nume: varchar({ length: 255 }).notNull(),
    slug: varchar({ length: 255 }).notNull(),
    icon: text(),
    imagine: text(),
    metaTitle: varchar("meta_title", { length: 255 }),
    metaDescription: varchar("meta_description", { length: 500 }),
    sortOrder: integer("sort_order").notNull().default(0),
    afisataPeHome: boolean("afisata_pe_home").notNull().default(false),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true, mode: "string" }),
  },
  (table) => [
    uniqueIndex("categorii_slug_unique")
      .on(table.slug)
      .where(sql`${table.deletedAt} is null`),
    index("categorii_sort_order_idx").on(table.sortOrder),
  ],
);

export const branduri = pgTable(
  "branduri",
  {
    id: serial().primaryKey().notNull(),
    nume: varchar({ length: BRAND_NAME_MAX_LENGTH }).notNull(),
    slug: varchar({ length: BRAND_SLUG_MAX_LENGTH }).notNull(),
    logoUrl: varchar("logo_url", { length: 2048 }),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true, mode: "string" }),
  },
  (table) => [
    uniqueIndex("branduri_nume_unique")
      .on(table.nume)
      .where(sql`${table.deletedAt} is null`),
    uniqueIndex("branduri_slug_unique")
      .on(table.slug)
      .where(sql`${table.deletedAt} is null`),
  ],
);

export const administrareStock = pgTable(
  "administrare_stock",
  {
    id: serial().primaryKey().notNull(),
    variantaProdusId: integer("varianta_produs_id").notNull(),
    comandaId: integer("comanda_id"),
    userId: text("user_id"),
    delta: integer().notNull(),
    motiv: motivStoc().notNull(),
    stocActual: integer("stoc_actual").notNull(),
    nota: text(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).defaultNow(),
  },
  (table) => [
    check("administrare_stock_delta_nonzero", sql`${table.delta} <> 0`),
    check("administrare_stock_stoc_nonnegative", sql`${table.stocActual} >= 0`),
    index("administrare_stock_varianta_produs_id_idx").on(
      table.variantaProdusId,
    ),
    index("administrare_stock_varianta_produs_id_created_at_idx").on(
      table.variantaProdusId,
      table.createdAt,
    ),
    index("administrare_stock_comanda_id_idx").on(table.comandaId),
    foreignKey({
      columns: [table.variantaProdusId],
      foreignColumns: [varianteProduse.id],
      name: "administrare_stock_varianta_produs_id_variante_produse_id_fk",
    }).onDelete("cascade"),
    foreignKey({
      columns: [table.comandaId],
      foreignColumns: [comenzi.id],
      name: "administrare_stock_comanda_id_comenzi_id_fk",
    }).onDelete("set null"),
  ],
);

export const comenzi = pgTable(
  "comenzi",
  {
    id: serial().primaryKey().notNull(),
    publicId: varchar("public_id", { length: 64 }),
    userId: text("user_id"),
    checkoutOwnerId: text("checkout_owner_id"),
    emailVizitator: varchar("email_vizitator", { length: 255 }),
    telefon: varchar({ length: 20 }),
    esteGuest: boolean("este_guest").notNull().default(false),
    adresaId: integer("adresa_id").notNull(),
    subtotal: numeric({ precision: 12, scale: 2 }),
    taxa: numeric({ precision: 12, scale: 2 }),
    discount: numeric({ precision: 12, scale: 2 }),
    total: numeric({ precision: 12, scale: 2 }),
    status: statusComanda().notNull().default("in_asteptare"),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).defaultNow(),
  },
  (table) => [
    check(
      "comenzi_subtotal_nonnegative",
      sql`${table.subtotal} is null or ${table.subtotal} >= 0`,
    ),
    check(
      "comenzi_taxa_nonnegative",
      sql`${table.taxa} is null or ${table.taxa} >= 0`,
    ),
    check(
      "comenzi_discount_nonnegative",
      sql`${table.discount} is null or ${table.discount} >= 0`,
    ),
    check(
      "comenzi_total_nonnegative",
      sql`${table.total} is null or ${table.total} >= 0`,
    ),
    index("comenzi_user_id_idx").on(table.userId),
    index("comenzi_checkout_owner_id_idx").on(table.checkoutOwnerId),
    index("comenzi_adresa_id_idx").on(table.adresaId),
    index("comenzi_created_at_idx").on(table.createdAt),
    index("comenzi_status_created_at_idx").on(table.status, table.createdAt),
    uniqueIndex("comenzi_public_id_unique")
      .on(table.publicId)
      .where(sql`${table.publicId} is not null`),
    check(
      "comenzi_guest_consistency",
      sql`(
        (${table.esteGuest} = true and ${table.userId} is null and ${table.emailVizitator} is not null)
        or
        (${table.esteGuest} = false and ${table.userId} is not null)
      )`,
    ),
    foreignKey({
      columns: [table.adresaId],
      foreignColumns: [adrese.id],
      name: "comenzi_adresa_id_adrese_id_fk",
    }).onDelete("restrict"),
  ],
);

export const dorinte = pgTable(
  "dorinte",
  {
    id: serial().primaryKey().notNull(),
    userId: text("user_id").notNull(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).defaultNow(),
    updatedAt: timestamp("updated_at", {
      withTimezone: true,
      mode: "string",
    }).defaultNow(),
  },
  (table) => [unique("dorinte_user_id_unique").on(table.userId)],
);

export const imaginiProduse = pgTable(
  "imagini_produse",
  {
    id: serial().primaryKey().notNull(),
    variantaProdusId: integer("varianta_produs_id").notNull(),
    url: text().notNull(),
    alt: varchar({ length: IMAGE_ALT_MAX_LENGTH }).notNull(),
    estePrincipala: boolean("este_principala").default(false),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).defaultNow(),
  },
  (table) => [
    index("imagini_produse_varianta_produs_id_idx").on(table.variantaProdusId),
    index("imagini_produse_varianta_produs_id_created_at_idx").on(
      table.variantaProdusId,
      table.createdAt,
    ),
    uniqueIndex("imagini_produse_principala_unique")
      .on(table.variantaProdusId)
      .where(sql`${table.estePrincipala} = true`),
    foreignKey({
      columns: [table.variantaProdusId],
      foreignColumns: [varianteProduse.id],
      name: "imagini_produse_varianta_produs_id_variante_produse_id_fk",
    }).onDelete("cascade"),
  ],
);

export const plati = pgTable(
  "plati",
  {
    id: serial().primaryKey().notNull(),
    comandaId: integer("comanda_id").notNull(),
    provider: varchar({ length: 50 }).notNull().default("maib"),
    idempotencyKey: varchar("idempotency_key", { length: 64 }).notNull(),
    providerPayId: varchar("provider_pay_id", { length: 64 }),
    providerOrderId: varchar("provider_order_id", { length: 64 }),
    providerAmountReported: numeric("provider_amount_reported", {
      precision: 12,
      scale: 2,
    }),
    providerCurrencyReported: varchar("provider_currency_reported", { length: 3 }),
    metoda: varchar({ length: 100 }),
    status: statusPlata().notNull().default("initiata"),
    valoare: numeric({ precision: 12, scale: 2 }),
    amountMinor: integer("amount_minor").notNull(),
    currency: varchar({ length: 3 }).notNull().default("MDL"),
    clientIp: varchar("client_ip", { length: 64 }),
    payUrl: text("pay_url"),
    gatewayStatus: varchar("gateway_status", { length: 32 }),
    gatewayStatusCode: varchar("gateway_status_code", { length: 32 }),
    gatewayStatusMessage: varchar("gateway_status_message", { length: 255 }),
    threeDs: varchar("three_ds", { length: 32 }),
    rrn: varchar({ length: 32 }),
    approval: varchar({ length: 32 }),
    cardNumberMasked: varchar("card_number_masked", { length: 32 }),
    callbackSignature: varchar("callback_signature", { length: 128 }),
    signatureVerifiedAt: timestamp("signature_verified_at", {
      withTimezone: true,
      mode: "string",
    }),
    lastCallbackAt: timestamp("last_callback_at", {
      withTimezone: true,
      mode: "string",
    }),
    lastSyncedAt: timestamp("last_synced_at", {
      withTimezone: true,
      mode: "string",
    }),
    processedAt: timestamp("processed_at", {
      withTimezone: true,
      mode: "string",
    }),
    expiresAt: timestamp("expires_at", {
      withTimezone: true,
      mode: "string",
    }),
    refundAmount: numeric("refund_amount", { precision: 12, scale: 2 }),
    refundedAt: timestamp("refunded_at", {
      withTimezone: true,
      mode: "string",
    }),
    raspunsRaw: text("raspuns_raw"),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).defaultNow(),
  },
  (table) => [
    check("plati_valoare_nonnegative", sql`${table.valoare} is null or ${table.valoare} >= 0`),
    index("plati_comanda_id_idx").on(table.comandaId),
    index("plati_comanda_id_created_at_idx").on(table.comandaId, table.createdAt),
    index("plati_status_created_at_idx").on(table.status, table.createdAt),
    index("plati_provider_pay_id_idx").on(table.providerPayId),
    uniqueIndex("plati_idempotency_key_unique")
      .on(table.idempotencyKey)
      .where(sql`${table.idempotencyKey} is not null`),
    uniqueIndex("plati_provider_pay_id_unique")
      .on(table.providerPayId)
      .where(sql`${table.providerPayId} is not null`),
    foreignKey({
      columns: [table.comandaId],
      foreignColumns: [comenzi.id],
      name: "plati_comanda_id_comenzi_id_fk",
    }).onDelete("restrict"),
  ],
);

export const evenimentePlata = pgTable(
  "evenimente_plata",
  {
    id: serial().primaryKey().notNull(),
    plataId: integer("plata_id"),
    provider: varchar({ length: 50 }).notNull().default("maib"),
    eventType: varchar("event_type", { length: 32 }).notNull().default("callback"),
    eventKey: varchar("event_key", { length: 128 }).notNull(),
    providerPayId: varchar("provider_pay_id", { length: 64 }),
    signatureValida: boolean("signature_valida").notNull().default(false),
    sourceIp: varchar("source_ip", { length: 64 }),
    payload: text().notNull(),
    processingNote: text("processing_note"),
    processedAt: timestamp("processed_at", {
      withTimezone: true,
      mode: "string",
    }),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).defaultNow(),
  },
  (table) => [
    index("evenimente_plata_plata_id_idx").on(table.plataId),
    index("evenimente_plata_provider_pay_id_idx").on(table.providerPayId),
    uniqueIndex("evenimente_plata_event_key_unique").on(table.eventKey),
    foreignKey({
      columns: [table.plataId],
      foreignColumns: [plati.id],
      name: "evenimente_plata_plata_id_plati_id_fk",
    }).onDelete("set null"),
  ],
);

export const campaniiHero = pgTable(
  "campanii_hero",
  {
    id: serial().primaryKey().notNull(),
    name: varchar({ length: 255 }).notNull(),
    href: varchar({ length: 2048 }),
    desktopImageUrl: varchar("desktop_image_url", { length: 2048 }),
    mobileImageUrl: varchar("mobile_image_url", { length: 2048 }),
    startsAt: timestamp("starts_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
    endsAt: timestamp("ends_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
    isEnabled: boolean("is_enabled").notNull().default(true),
    createdBy: text("created_by"),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).defaultNow(),
    updatedAt: timestamp("updated_at", {
      withTimezone: true,
      mode: "string",
    }).defaultNow(),
  },
  (table) => [
    check(
      "campanii_hero_has_image",
      sql`${table.desktopImageUrl} is not null or ${table.mobileImageUrl} is not null`,
    ),
    check(
      "campanii_hero_valid_interval",
      sql`${table.endsAt} >= ${table.startsAt}`,
    ),
    index("campanii_hero_is_enabled_starts_at_idx").on(table.isEnabled, table.startsAt),
    index("campanii_hero_sort_order_idx").on(table.sortOrder),
  ],
);

export const atribute = pgTable(
  "atribute",
  {
    id: serial().primaryKey().notNull(),
    nume: varchar({ length: ATTRIBUTE_NAME_MAX_LENGTH }).notNull(),
    slug: varchar({ length: ATTRIBUTE_SLUG_MAX_LENGTH }).notNull(),
    tipValoare: tipValoareAtribut("tip_valoare").notNull().default("text"),
    esteFiltrabil: boolean("este_filtrabil").default(true),
    esteVizibil: boolean("este_vizibil").default(true),
    // Doar atributele marcate aici ajung selectoare pe pagina de produs; restul
    // raman in tabelul de specificatii chiar daca difera intre variante.
    esteSelector: boolean("este_selector").notNull().default(false),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true, mode: "string" }),
  },
  (table) => [
    uniqueIndex("atribute_nume_unique")
      .on(table.nume)
      .where(sql`${table.deletedAt} is null`),
    uniqueIndex("atribute_slug_unique")
      .on(table.slug)
      .where(sql`${table.deletedAt} is null`),
  ],
);

export const valoriAtribute = pgTable(
  "valori_atribute",
  {
    id: serial().primaryKey().notNull(),
    atributId: integer("atribut_id").notNull(),
    eticheta: varchar("eticheta", { length: ATTRIBUTE_VALUE_LABEL_MAX_LENGTH }).notNull(),
    valoare: varchar({ length: ATTRIBUTE_VALUE_MAX_LENGTH }).notNull(),
    unitate: varchar("unitate", { length: ATTRIBUTE_UNIT_MAX_LENGTH }),
    slug: varchar({ length: ATTRIBUTE_SLUG_MAX_LENGTH }).notNull(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true, mode: "string" }),
  },
  (table) => [
    index("valori_atribute_atribut_id_idx").on(table.atributId),
    foreignKey({
      columns: [table.atributId],
      foreignColumns: [atribute.id],
      name: "valori_atribute_atribut_id_atribute_id_fk",
    }).onDelete("cascade"),
    uniqueIndex("valori_atribute_atribut_id_slug_unique")
      .on(table.atributId, table.slug)
      .where(sql`${table.deletedAt} is null`),
  ],
);

export const varianteProduseAtribute = pgTable(
  "variante_produse_atribute",
  {
    id: serial().primaryKey().notNull(),
    variantaProdusId: integer("varianta_produs_id").notNull(),
    atributId: integer("atribut_id").notNull(),
    valoareAtributId: integer("valoare_atribut_id").notNull(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).defaultNow(),
  },
  (table) => [
    index("variante_produse_atribute_varianta_produs_id_idx").on(
      table.variantaProdusId,
    ),
    index("variante_produse_atribute_atribut_id_idx").on(table.atributId),
    index("variante_produse_atribute_valoare_atribut_id_idx").on(
      table.valoareAtributId,
    ),
    foreignKey({
      columns: [table.variantaProdusId],
      foreignColumns: [varianteProduse.id],
      name: "variante_produse_atribute_varianta_produs_id_variante_produse_id_fk",
    }).onDelete("cascade"),
    foreignKey({
      columns: [table.atributId],
      foreignColumns: [atribute.id],
      name: "variante_produse_atribute_atribut_id_atribute_id_fk",
    }).onDelete("cascade"),
    foreignKey({
      columns: [table.valoareAtributId],
      foreignColumns: [valoriAtribute.id],
      name: "variante_produse_atribute_valoare_atribut_id_valori_atribute_id_fk",
    }).onDelete("cascade"),
    unique("variante_produse_atribute_varianta_produs_id_atribut_id_unique").on(
      table.variantaProdusId,
      table.atributId,
    ),
    unique(
      "variante_produse_atribute_varianta_produs_id_valoare_atribut_id_unique",
    ).on(table.variantaProdusId, table.valoareAtributId),
  ],
);

export const setariStorefront = pgTable(
  "setari_storefront",
  {
    id: integer().primaryKey().notNull().default(1),
    showDefaultHero: boolean("show_default_hero").notNull().default(true),
    jocActiv: boolean("joc_activ").notNull().default(true),
    jocPremiiPeZi: integer("joc_premii_pe_zi").notNull().default(1),
    updatedAt: timestamp("updated_at", {
      withTimezone: true,
      mode: "string",
    }).defaultNow(),
  },
);

export const subcategoriiAtribute = pgTable(
  "subcategorii_atribute",
  {
    id: serial().primaryKey().notNull(),
    subcategorieId: integer("subcategorie_id").notNull(),
    atributId: integer("atribut_id").notNull(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).defaultNow(),
  },
  (table) => [
    index("subcategorii_atribute_subcategorie_id_idx").on(table.subcategorieId),
    index("subcategorii_atribute_atribut_id_idx").on(table.atributId),
    foreignKey({
      columns: [table.subcategorieId],
      foreignColumns: [subcategorii.id],
      name: "subcategorii_atribute_subcategorie_id_subcategorii_id_fk",
    }).onDelete("cascade"),
    foreignKey({
      columns: [table.atributId],
      foreignColumns: [atribute.id],
      name: "subcategorii_atribute_atribut_id_atribute_id_fk",
    }).onDelete("cascade"),
    unique("subcategorii_atribute_subcategorie_id_atribut_id_unique").on(
      table.subcategorieId,
      table.atributId,
    ),
  ],
);

export const jocReguliPremii = pgTable(
  "joc_reguli_premii",
  {
    id: serial().primaryKey().notNull(),
    scorMinim: integer("scor_minim").notNull(),
    tipPremiu: tipPremiuJoc("tip_premiu").notNull(),
    aplicaPe: aplicarePremiuJoc("aplica_pe").notNull().default("toate"),
    valoare: numeric({ precision: 12, scale: 2 }),
    // Legacy: produsul tinta cand exista o singura varianta. Sursa noua de
    // adevar e tabela joc_reguli_produse (suporta mai multe produse).
    variantaProdusId: integer("varianta_produs_id"),
    valabilitateZile: integer("valabilitate_zile").notNull().default(7),
    esteActiva: boolean("este_activa").notNull().default(true),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).defaultNow(),
    updatedAt: timestamp("updated_at", {
      withTimezone: true,
      mode: "string",
    }).defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true, mode: "string" }),
  },
  (table) => [
    index("joc_reguli_scor_idx").on(table.scorMinim),
    foreignKey({
      columns: [table.variantaProdusId],
      foreignColumns: [varianteProduse.id],
      name: "joc_reguli_varianta_fk",
    }).onDelete("set null"),
    check(
      "joc_reguli_valoare_pozitiva",
      sql`${table.valoare} is null or ${table.valoare} > 0`,
    ),
    // Reducerile (procent/fix) au nevoie de valoare; produs gratuit nu.
    check(
      "joc_reguli_valoare_pt_reducere",
      sql`${table.tipPremiu} = 'produs' or ${table.valoare} is not null`,
    ),
  ],
);

// Produsele tinta ale unei reguli cand aplica_pe = 'produse' (unul sau mai multe).
export const jocReguliProduse = pgTable(
  "joc_reguli_produse",
  {
    id: serial().primaryKey().notNull(),
    regulaId: integer("regula_id").notNull(),
    variantaProdusId: integer("varianta_produs_id").notNull(),
  },
  (table) => [
    unique("joc_reguli_produse_unique").on(
      table.regulaId,
      table.variantaProdusId,
    ),
    index("joc_reguli_produse_regula_idx").on(table.regulaId),
    foreignKey({
      columns: [table.regulaId],
      foreignColumns: [jocReguliPremii.id],
      name: "joc_reguli_produse_regula_fk",
    }).onDelete("cascade"),
    foreignKey({
      columns: [table.variantaProdusId],
      foreignColumns: [varianteProduse.id],
      name: "joc_reguli_produse_varianta_fk",
    }).onDelete("cascade"),
  ],
);

export const jocSesiuni = pgTable(
  "joc_sesiuni",
  {
    id: serial().primaryKey().notNull(),
    userId: text("user_id"),
    seed: varchar({ length: 64 }).notNull(),
    status: statusSesiuneJoc().notNull().default("activa"),
    scor: integer(),
    startedAt: timestamp("started_at", {
      withTimezone: true,
      mode: "string",
    })
      .defaultNow()
      .notNull(),
    finishedAt: timestamp("finished_at", {
      withTimezone: true,
      mode: "string",
    }),
    expiraLa: timestamp("expira_la", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
  },
  (table) => [
    index("joc_sesiuni_user_idx").on(table.userId),
    index("joc_sesiuni_leaderboard_idx").on(table.status, table.scor),
  ],
);

export const jocPremii = pgTable(
  "joc_premii",
  {
    id: serial().primaryKey().notNull(),
    userId: text("user_id").notNull(),
    regulaId: integer("regula_id").notNull(),
    sesiuneId: integer("sesiune_id").notNull(),
    cod: varchar({ length: 32 }).notNull(),
    status: statusPremiuJoc().notNull().default("activ"),
    expiraLa: timestamp("expira_la", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
    comandaId: integer("comanda_id"),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("joc_premii_sesiune_unique").on(table.sesiuneId),
    uniqueIndex("joc_premii_cod_unique").on(table.cod),
    index("joc_premii_user_created_idx").on(table.userId, table.createdAt),
    foreignKey({
      columns: [table.regulaId],
      foreignColumns: [jocReguliPremii.id],
      name: "joc_premii_regula_fk",
    }).onDelete("restrict"),
    foreignKey({
      columns: [table.sesiuneId],
      foreignColumns: [jocSesiuni.id],
      name: "joc_premii_sesiune_fk",
    }).onDelete("restrict"),
    foreignKey({
      columns: [table.comandaId],
      foreignColumns: [comenzi.id],
      name: "joc_premii_comanda_fk",
    }).onDelete("set null"),
  ],
);
