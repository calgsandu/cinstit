import {
  pgTable,
  foreignKey,
  unique,
  uniqueIndex,
  check,
  serial,
  integer,
  timestamp,
  varchar,
  numeric,
  text,
  boolean,
  pgEnum,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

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
  "reusita",
  "esuat",
]);
export const tipPret = pgEnum("tip_pret", ["standard", "reducere", "promo"]);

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
    foreignKey({
      columns: [table.cosId],
      foreignColumns: [cosuri.id],
      name: "iteme_cos_cos_id_cos.IMuri_id_fk",
    }).onDelete("cascade"),
    foreignKey({
      columns: [table.variantaProdusId],
      foreignColumns: [varianteProduse.id],
      name: "iteme_cos_varianta_produs_id_variante_produse_id_fk",
    }).onDelete("restrict"),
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
    status: statusLivrare().default("pregatire"),
  },
  (table) => [
    foreignKey({
      columns: [table.comandaId],
      foreignColumns: [comenzi.id],
      name: "livrari_comanda_id_comenzi_id_fk",
    }).onDelete("cascade"),
  ],
);

export const preturi = pgTable(
  "preturi",
  {
    id: serial().primaryKey().notNull(),
    variantaProdusId: integer("varianta_produs_id").notNull(),
    valoare: numeric({ precision: 12, scale: 2 }).notNull(),
    valuta: varchar({ length: 10 }).default("MDL"),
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
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true, mode: "string" }),
  },
  (table) => [
    foreignKey({
      columns: [table.categorieId],
      foreignColumns: [categorii.id],
      name: "subcategorii_categorie_id_categorii_id_fk",
    }).onDelete("restrict"),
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
    slug: varchar({ length: 255 }).notNull(),
    sku: varchar({ length: 100 }),
    esteActiva: boolean("este_activa").default(true),
    esteNou: boolean("este_nou").default(false),
    esteTop: boolean("este_top").default(false),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true, mode: "string" }),
  },
  (table) => [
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

export const adreseComenzi = pgTable(
  "adrese_comenzi",
  {
    id: serial().primaryKey().notNull(),
    comandaId: integer("comanda_id").notNull(),
    strada: varchar({ length: 255 }).notNull(),
    oras: varchar({ length: 100 }).notNull(),
    regiune: varchar({ length: 100 }),
    codPostal: varchar("cod_postal", { length: 20 }),
    tara: varchar({ length: 100 }).default("MD"),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).defaultNow(),
  },
  (table) => [
    foreignKey({
      columns: [table.comandaId],
      foreignColumns: [comenzi.id],
      name: "adrese_comenzi_comanda_id_comenzi_id_fk",
    }).onDelete("cascade"),
  ],
);

export const adreseUser = pgTable(
  "adrese_user",
  {
    id: serial().primaryKey().notNull(),
    userId: text("user_id").notNull(),
    label: varchar({ length: 100 }),
    oras: varchar({ length: 100 }).notNull(),
    strada: varchar({ length: 255 }).notNull(),
    esteDefault: boolean("este_default").default(false),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).defaultNow(),
  },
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
    foreignKey({
      columns: [table.dorinteId],
      foreignColumns: [dorinte.id],
      name: "dorinte_items_dorinte_id_dorinte_id_fk",
    }).onDelete("cascade"),
    foreignKey({
      columns: [table.variantaProdusId],
      foreignColumns: [varianteProduse.id],
      name: "dorinte_items_varianta_produs_id_variante_produse_id_fk",
    }).onDelete("restrict"),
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
    subcategorieId: integer("subcategorie_id").notNull(),
    nume: varchar({ length: 255 }).notNull(),
    descriere: text(),
    slug: varchar({ length: 255 }).notNull(),
    metaTitle: varchar("meta_title", { length: 255 }),
    metaDescription: varchar("meta_description", { length: 500 }),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true, mode: "string" }),
  },
  (table) => [
    foreignKey({
      columns: [table.brandId],
      foreignColumns: [branduri.id],
      name: "produse_brand_id_branduri_id_fk",
    }).onDelete("set null"),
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
      length: 255,
    }).notNull(),
    skuProdusSnapshot: varchar("sku_produs_snapshot", {
      length: 100,
    }).notNull(),
  },
  (table) => [
    check("iteme_comanda_cantitate_positive", sql`${table.cantitate} > 0`),
    check("iteme_comanda_pret_unitar_positive", sql`${table.pretUnitar} > 0`),
    foreignKey({
      columns: [table.comandaId],
      foreignColumns: [comenzi.id],
      name: "iteme_comanda_comanda_id_comenzi_id_fk",
    }).onDelete("cascade"),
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
    createdAt: timestamp("created_at", {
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
  ],
);

export const branduri = pgTable(
  "branduri",
  {
    id: serial().primaryKey().notNull(),
    nume: varchar({ length: 255 }).notNull(),
    slug: varchar({ length: 255 }).notNull(),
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

export const comenzi = pgTable("comenzi", {
  id: serial().primaryKey().notNull(),
  userId: text("user_id"),
  emailVizitator: varchar("email_vizitator", { length: 255 }),
  telefon: varchar({ length: 20 }),
  esteGuest: boolean("este_guest").default(false),
  subtotal: numeric({ precision: 12, scale: 2 }),
  taxa: numeric({ precision: 12, scale: 2 }),
  discount: numeric({ precision: 12, scale: 2 }),
  total: numeric({ precision: 12, scale: 2 }),
  status: statusComanda().default("in_asteptare"),
  createdAt: timestamp("created_at", {
    withTimezone: true,
    mode: "string",
  }).defaultNow(),
},
(table)=>[
  check("comenzi_subtotal_nonnegative", sql`${table.subtotal} is null or ${table.subtotal} >= 0`),
  check("comenzi_taxa_nonnegative", sql`${table.taxa} is null or ${table.taxa} >= 0`),
  check("comenzi_discount_nonnegative", sql`${table.discount} is null or ${table.discount} >= 0`),
  check("comenzi_total_nonnegative", sql`${table.total} is null or ${table.total} >= 0`),
]);

export const dorinte = pgTable(
  "dorinte",
  {
    id: serial().primaryKey().notNull(),
    userId: text("user_id").notNull(),
    createdAt: timestamp("created_at", {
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
    alt: varchar({ length: 255 }).notNull(),
    estePrincipala: boolean("este_principala").default(false),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).defaultNow(),
  },
  (table) => [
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
    metoda: varchar({ length: 100 }),
    status: statusPlata(),
    valoare: numeric({ precision: 12, scale: 2 }),
    raspunsRaw: text("raspuns_raw"),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).defaultNow(),
  },
  (table) => [
    foreignKey({
      columns: [table.comandaId],
      foreignColumns: [comenzi.id],
      name: "plati_comanda_id_comenzi_id_fk",
    }).onDelete("cascade"),
  ],
);

export const atribute = pgTable(
  "atribute",
  {
    id: serial().primaryKey().notNull(),
    nume: varchar({ length: 100 }).notNull(),
    slug: varchar({ length: 100 }).notNull(),
    esteFiltrabil: boolean("este_filtrabil").default(true),
    esteVizibil: boolean("este_vizibil").default(true),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).defaultNow(),
  },
  (table) => [
    unique("atribute_nume_unique").on(table.nume),
    unique("atribute_slug_unique").on(table.slug),
  ],
);

export const valoriAtribute = pgTable(
  "valori_atribute",
  {
    id: serial().primaryKey().notNull(),
    atributId: integer("atribut_id").notNull(),
    valoare: varchar({ length: 100 }).notNull(),
    slug: varchar({ length: 100 }).notNull(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).defaultNow(),
  },
  (table) => [
    foreignKey({
      columns: [table.atributId],
      foreignColumns: [atribute.id],
      name: "valori_atribute_atribut_id_atribute_id_fk",
    }).onDelete("cascade"),
    unique("valori_atribute_atribut_id_slug_unique").on(table.atributId, table.slug),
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
