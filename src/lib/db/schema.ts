import {
  pgTable,
  pgEnum,
  serial,
  text,
  varchar,
  boolean,
  integer,
  numeric,
  timestamp,
  unique,
} from "drizzle-orm/pg-core";


export const tipPretEnum = pgEnum("tip_pret", [
  "standard",
  "reducere",
  "promo",
]);

export const statusComandaEnum = pgEnum("status_comanda", [
  "in_asteptare",
  "platita",
  "in_livrare",
  "finalizata",
  "anulata",
  "in_retur",
]);

export const statusPlataEnum = pgEnum("status_plata", [
  "initiata",
  "reusita",
  "esuat",
]);

export const statusLivrareEnum = pgEnum("status_livrare", [
  "pregatire",
  "expediata",
  "livrata",
  "retur",
]);

export const motivStocEnum = pgEnum("motiv_stoc", [
  "manual",
  "comanda",
  "retur",
  "import",
]);

export const categorii = pgTable("categorii", {
  id: serial("id").primaryKey(),
  nume: varchar("nume", { length: 255 }).notNull(),
  slug: varchar("slug", { length: 255 }).notNull().unique(),
  icon: text("icon"),
  imagine: text("imagine"),

  metaTitle: varchar("meta_title", { length: 255 }),
  metaDescription: varchar("meta_description", { length: 500 }),

  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
});

export const subcategorii = pgTable(
  "subcategorii",
  {
    id: serial("id").primaryKey(),
    categorieId: integer("categorie_id").references(() => categorii.id).notNull(),
    nume: varchar("nume", { length: 255 }).notNull(),
    slug: varchar("slug", { length: 255 }).notNull(),

    metaTitle: varchar("meta_title", { length: 255 }),
    metaDescription: varchar("meta_description", { length: 500 }),

    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (t) => [
    unique().on(t.categorieId, t.slug),
  ]
);

export const branduri = pgTable("branduri", {
  id: serial("id").primaryKey(),
  nume: varchar("nume", { length: 255 }).notNull().unique(),
  slug: varchar("slug", { length: 255 }).notNull().unique(),

  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
});

export const produse = pgTable("produse", {
  id: serial("id").primaryKey(),

  brandId: integer("brand_id").references(() => branduri.id),
  subcategorieId: integer("subcategorie_id").references(() => subcategorii.id).notNull(),

  nume: varchar("nume", { length: 255 }).notNull(),
  descriere: text("descriere"),
  slug: varchar("slug", { length: 255 }).notNull().unique(),

  metaTitle: varchar("meta_title", { length: 255 }),
  metaDescription: varchar("meta_description", { length: 500 }),

  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
});

export const varianteProduse = pgTable("variante_produse", {
  id: serial("id").primaryKey(),
  produsId: integer("produs_id").references(() => produse.id).notNull(),

  slug: varchar("slug", { length: 255 }).notNull().unique(),
  sku: varchar("sku", { length: 100 }).unique(),

  esteActiva: boolean("este_activa").default(true),
  esteNou: boolean("este_nou").default(false),
  esteTop: boolean("este_top").default(false),

  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
});

export const preturi = pgTable("preturi", {
  id: serial("id").primaryKey(),
  variantaProdusId: integer("varianta_produs_id").references(
    () => varianteProduse.id
  ),

  valoare: numeric("valoare", { precision: 12, scale: 2 }).notNull(),
  valuta: varchar("valuta", { length: 10 }).default("MDL"),
  tip: tipPretEnum("tip").notNull(),

  validDin: timestamp("valid_din", { withTimezone: true }).defaultNow(),
  validPana: timestamp("valid_pana", { withTimezone: true }),

  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const imaginiProduse = pgTable(
  "imagini_produse",
  {
    id: serial("id").primaryKey(),
    variantaProdusId: integer("varianta_produs_id").references(
      () => varianteProduse.id
    ),

    url: text("url").notNull(),
    alt: varchar("alt", { length: 255 }).notNull(),
    estePrincipala: boolean("este_principala").default(false),

    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  },

);

export const administrareStock = pgTable("administrare_stock", {
  id: serial("id").primaryKey(),
  variantaProdusId: integer("varianta_produs_id").references(
    () => varianteProduse.id
  ),
  delta: integer("delta").notNull(),
  motiv: motivStocEnum("motiv").notNull(),
  stocActual: integer("stoc_actual").notNull(),

  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const atribute = pgTable("atribute", {
  id: serial("id").primaryKey(),

  nume: varchar("nume", { length: 100 }).notNull().unique(), // ex: Culoare, Marime, Aroma
  slug: varchar("slug", { length: 100 }).notNull().unique(),

  esteFiltrabil: boolean("este_filtrabil").default(true),
  esteVizibil: boolean("este_vizibil").default(true),

  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const valoriAtribute = pgTable(
  "valori_atribute",
  {
    id: serial("id").primaryKey(),

    atributId: integer("atribut_id")
      .references(() => atribute.id)
      .notNull(),

    valoare: varchar("valoare", { length: 100 }).notNull(), // ex: Rosu, L, Capsuni
    slug: varchar("slug", { length: 100 }).notNull(),

    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  },
  (t) => [
    unique().on(t.atributId, t.slug),
  ]
);

export const varianteProduseAtribute = pgTable(
  "variante_produse_atribute",
  {
    id: serial("id").primaryKey(),

    variantaProdusId: integer("varianta_produs_id")
      .references(() => varianteProduse.id)
      .notNull(),

    valoareAtributId: integer("valoare_atribut_id")
      .references(() => valoriAtribute.id)
      .notNull(),

    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  },
  (t) => [
    unique().on(t.variantaProdusId, t.valoareAtributId),
  ]
);


export const cosuri = pgTable("cosuri", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().unique(),

  telefon: varchar("telefon", { length: 20 }),

  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const itemeCos = pgTable(
  "iteme_cos",
  {
    id: serial("id").primaryKey(),
    cosId: integer("cos_id").references(() => cosuri.id).notNull(),
    variantaProdusId: integer("varianta_produs_id").references(
      () => varianteProduse.id
    ).notNull(),
    cantitate: integer("cantitate").notNull(),

    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  },
  (t) => [
    unique().on(t.cosId, t.variantaProdusId),
  ]
);

export const dorinte = pgTable("dorinte", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().unique(),

  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const dorinteItems = pgTable(
  "dorinte_items",
  {
    id: serial("id").primaryKey(),
    dorinteId: integer("dorinte_id").references(() => dorinte.id).notNull(),
    variantaProdusId: integer("varianta_produs_id").references(
      () => varianteProduse.id
    ).notNull(),

    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  },
  (t) => [
    unique().on(t.dorinteId, t.variantaProdusId),
  ]
);


export const comenzi = pgTable("comenzi", {
  id: serial("id").primaryKey(),

  userId: text("user_id"),
  emailVizitator: varchar("email_vizitator", { length: 255 }),
  telefon: varchar("telefon", { length: 20 }), 
  esteGuest: boolean("este_guest").default(false),

  subtotal: numeric("subtotal", { precision: 12, scale: 2 }),
  taxa: numeric("taxa", { precision: 12, scale: 2 }),
  discount: numeric("discount", { precision: 12, scale: 2 }),
  total: numeric("total", { precision: 12, scale: 2 }),

  status: statusComandaEnum("status").default("in_asteptare"),

  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const itemeComanda = pgTable("iteme_comanda", {
  id: serial("id").primaryKey(),
  comandaId: integer("comanda_id").references(() => comenzi.id).notNull(),
  variantaProdusId: integer("varianta_produs_id").references(
    () => varianteProduse.id
  ).notNull(),

  
  nume_produs_snapshot: varchar("nume_produs_snapshot", { length: 255 }).notNull(),
  sku_produs_snapshot: varchar("sku_produs_snapshot", { length: 100 }).notNull(),
  
  cantitate: integer("cantitate").notNull(),
  pretUnitar: numeric("pret_unitar", { precision: 12, scale: 2 }).notNull(),

  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const adreseComenzi = pgTable("adrese_comenzi", {
  id: serial("id").primaryKey(),
  comandaId: integer("comanda_id").references(() => comenzi.id).notNull(),

  strada: varchar("strada", { length: 255 }).notNull(),
  oras: varchar("oras", { length: 100 }).notNull(),
  regiune: varchar("regiune", { length: 100 }),
  codPostal: varchar("cod_postal", { length: 20 }),
  tara: varchar("tara", { length: 100 }).default("MD"),

  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const livrari = pgTable("livrari", {
  id: serial("id").primaryKey(),
  comandaId: integer("comanda_id").references(() => comenzi.id).notNull(),

  metoda: varchar("metoda", { length: 100 }),
  curier: varchar("curier", { length: 100 }),
  telefon: varchar("telefon", { length: 20 }),
  trackingCode: varchar("tracking_code", { length: 255 }),
  cost: numeric("cost", { precision: 12, scale: 2 }),

  status: statusLivrareEnum("status").default("pregatire"),
});

export const plati = pgTable("plati", {
  id: serial("id").primaryKey(),
  comandaId: integer("comanda_id").references(() => comenzi.id).notNull(),

  metoda: varchar("metoda", { length: 100 }),
  status: statusPlataEnum("status"),
  valoare: numeric("valoare", { precision: 12, scale: 2 }),
  raspunsRaw: text("raspuns_raw"),

  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});


export const reviewuri = pgTable(
  "reviewuri",
  {
    id: serial("id").primaryKey(),
    variantaProdusId: integer("varianta_produs_id").references(
      () => varianteProduse.id
    ),
    userId: text("user_id"),

    rating: integer("rating").notNull(),
    comentariu: text("comentariu"),

    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  },
  (t) => [
    unique().on(t.variantaProdusId, t.userId),
  ]
);