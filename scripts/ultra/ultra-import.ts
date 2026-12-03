import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  administrareStock,
  atribute,
  branduri,
  categorii,
  imaginiProduse,
  preturi,
  produse,
  subcategorii,
  varianteProduse,
} from "@/lib/db/schema";
// Direct din products.ts: barrel-ul @/features/catalog/server trage componente
// client (CSS react-toastify) pe care tsx nu le poate incarca.
import { createBrand, adjustVariantStock } from "@/features/catalog/server/products";
import type { MappedProduct } from "@/features/admin-products/import/ultra-mapping";
import { knownKeysPattern, splitSpecRun } from "@/features/catalog/spec-run";

// Cheile de specificatii stiute (numele atributelor), ca descrierea-rand a lui
// Ultra sa intre deja pe linii „Cheie: valoare". O singura citire pe proces.
let specKeys: Promise<RegExp> | null = null;
const getSpecKeys = () =>
  (specKeys ??= db
    .select({ nume: atribute.nume })
    .from(atribute)
    .then((rows) => knownKeysPattern(rows.map((r) => r.nume))));

export type ImportOutcome = "created" | "attached" | "updated" | "skipped" | "duplicate";

// Aceeasi regula ca la unirea din 2026-09-23: numele produsului-parinte e numele
// variantei fara ultimul segment dupa virgula (culoarea) si fara „8GB/256GB".
export const variantBaseName = (name: string) =>
  name
    .replace(/,[^,]*$/, "")
    .replace(/,?\s*\d+\s*GB\s*\/\s*\d+\s*(GB|TB)/gi, "")
    .trim();

// Ultra scrie uneori litere chirilice identice cu cele latine („Computerе" cu
// „е" rusesc, „ХМ 4625", „ААА"): categoria parea noua si se crea din nou, iar
// cautarea nu gasea codul. Le inlocuim doar in cuvinte cu litere latine/cifre
// sau scrise cu majuscule, ca textul rusesc real sa ramana detectabil.
const HOMOGLYPHS: Record<string, string> = Object.fromEntries(
  [..."АВЕКМНОРСТХаеорсх"].map((c, i) => [c, "ABEKMHOPCTXaeopcx"[i]]),
);
const CYRILLIC = /[\u0400-\u04FF]/;
export const foldHomoglyphs = (text: string) =>
  text.replace(/[\p{L}\p{N}_]+/gu, (word) => {
    if (!CYRILLIC.test(word)) return word;
    if ([...word].some((c) => CYRILLIC.test(c) && !(c in HOMOGLYPHS))) return word;
    if (!/[A-Za-z0-9]/.test(word) && word !== word.toUpperCase()) return word;
    return [...word].map((c) => HOMOGLYPHS[c] ?? c).join("");
  });
export const hasCyrillic = (text: string | null) => Boolean(text && CYRILLIC.test(text));

// Cheie de potrivire pentru categorii: fara diacritice, litere mici, chirilice folosite ca latine.
const matchKey = (name: string) =>
  foldHomoglyphs(name)
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

// Subcategorii pe care Ultra le trimite in engleza, cu perechea lor existenta.
const SUBCATEGORY_ALIASES: Record<string, string> = {
  "rowing machine": "Aparate de canotaj",
  "elliptical trainer": "Biciclete eliptice",
  "exercise bike": "Biciclete fitness",
  "weight bench": "Bănci pentru antrenament",
  "aparate de cafea": "Cafetiere",
  // comasate 2026-12-01: altfel importul le recreeaza goale la fiecare sync
  boxe: "Boxe Portabile",
  toner: "Cartuşe - Toner",
  hantle: "Gantere",
  "stair trainer": "Stepper",
  "cablu de telefonie": "Cabluri de rețea",
  "cablu optic": "Cabluri de rețea",
  "module de integrare": "Unități centrale, repetoare și module",
  "unitati de alimentare": "Unități centrale, repetoare și module",
  "culcusuri pentru animale": "Accesorii pentru animale",
  "scaune living": "Mobilier sufragerie",
  "panouri perforate": "Rafturi pentru depozitare",
  "dulapuri cupe": "Dulapuri",
  // Ultra pune aici lumini/filtre Reflecta, nu produse de curatare
  "accesorii curatare si protectie": "Iluminare și accesorii foto",
};

// Categorii Ultra comasate la noi; `sub` = subcategoria cand Ultra nu da una.
// Cheie „categorie / subcategorie" = plasare exacta, `sub` castiga mereu.
const CATEGORY_ALIASES: Record<string, { cat: string; sub?: string }> = {
  "audio, foto, video": { cat: "TV, Audio-Video, Hi-Fi" },
  "reportofoane digitale": { cat: "TV, Audio-Video, Hi-Fi", sub: "Reportofoane" },
  // mobilier Bofigo, aparut in Ultra 2026-12-02 cu nume interne in engleza
  "office desks": { cat: "Mobilier", sub: "Mobilier birou" },
  "10. furniture & garden / tv units": { cat: "Mobilier", sub: "Mobilier sufragerie" },
  "10. furniture & garden / garden swings": { cat: "Casă și Grădină", sub: "Mobilier de grădină" },
  "10. furniture & garden / garden chairs": { cat: "Casă și Grădină", sub: "Mobilier de grădină" },
  "10. furniture & garden / garden furniture sets": {
    cat: "Casă și Grădină",
    sub: "Mobilier de grădină",
  },
};

// Certificatele Ultra (cadou, instalare, promotionale) nu se vand pe Cinstit:
// sunt vouchere ale magazinului Ultra. Nu intra niciodata in productie.
const isBlockedProduct = (mapped: MappedProduct) =>
  [mapped.topCategoryName, mapped.subCategoryName].some(
    (name) => name && /^certificat/.test(matchKey(name)),
  ) || /^(certificat|gift card|card cadou)/.test(matchKey(mapped.productName));

// Doua scheme de nume pe cdn.ultra.md: <cod>-1.webp sau 1.webp. Ne oprim la
// prima poza lipsa (sunt numerotate consecutiv).
async function findUltraCdnImages(uuid: string, code: string): Promise<string[]> {
  const base = `https://cdn.ultra.md/images/webp/products/${uuid}/images/`;
  const exists = (url: string) =>
    fetch(url, { method: "HEAD", signal: AbortSignal.timeout(15_000) })
      .then((r) => r.ok)
      .catch(() => false);
  for (const name of [(i: number) => `${code}-${i}.webp`, (i: number) => `${i}.webp`]) {
    const urls: string[] = [];
    for (let i = 1; i <= 10 && (await exists(base + name(i))); i++) urls.push(base + name(i));
    if (urls.length) return urls;
  }
  return [];
}

async function ensureUniqueSlug(
  table: typeof produse | typeof varianteProduse | typeof categorii | typeof subcategorii,
  base: string,
): Promise<string> {
  let candidate = base || "item";
  let suffix = 1;
  for (;;) {
    const rows = await db
      .select({ id: table.id })
      .from(table)
      .where(eq(table.slug, candidate))
      .limit(1);
    if (rows.length === 0) return candidate;
    suffix += 1;
    candidate = `${base}-${suffix}`;
  }
}

export async function findOrCreateBrand(
  name: string | null,
  slug: string | null,
): Promise<number | null> {
  if (!name || !slug) return null;
  const [existing] = await db
    .select({ id: branduri.id })
    .from(branduri)
    .where(and(eq(branduri.slug, slug), isNull(branduri.deletedAt)))
    .limit(1);
  if (existing) return existing.id;
  const created = await createBrand({ name, slug });
  return created.id;
}

// Categoriile de top NU se creeaza din import: fiecare apare imediat in meniul
// magazinului, iar Ultra trimite si nume interne („10. Furniture & Garden",
// „Office Desks", 2026-12-02). Categorie necunoscuta → produs fara categorie,
// inactiv, pana il plasezi (alias in CATEGORY_ALIASES sau manual).
export async function findCategory(name: string | null): Promise<number | null> {
  if (!name) return null;
  // Match by NAME via matchKey (homoglyphs, diacritics, case), not slug.
  const key = matchKey(name);
  const existing = (
    await db
      .select({ id: categorii.id, nume: categorii.nume })
      .from(categorii)
      .where(isNull(categorii.deletedAt))
  ).find((row) => matchKey(row.nume) === key);
  if (!existing) console.warn(`Categorie Ultra necunoscuta, produs lasat inactiv: ${name}`);
  return existing?.id ?? null;
}

export async function findOrCreateSubcategory(
  parentCategoryId: number,
  name: string | null,
  slug: string | null,
): Promise<number | null> {
  if (!name || !slug) return null;
  name = SUBCATEGORY_ALIASES[matchKey(name)] ?? foldHomoglyphs(name);
  // Match by NAME within the parent category (see findCategory note).
  const key = matchKey(name);
  const existing = (
    await db
      .select({ id: subcategorii.id, nume: subcategorii.nume })
      .from(subcategorii)
      .where(
        and(
          eq(subcategorii.categorieId, parentCategoryId),
          isNull(subcategorii.deletedAt),
        ),
      )
  ).find((row) => matchKey(row.nume) === key);
  if (existing) return existing.id;
  const uniqueSlug = await ensureUniqueSlug(subcategorii, slug);
  const [created] = await db
    .insert(subcategorii)
    .values({ categorieId: parentCategoryId, nume: name, slug: uniqueSlug })
    .returning({ id: subcategorii.id });
  if (!created) throw new Error(`Nu s-a putut crea subcategoria ${name}.`);
  return created.id;
}

type PriceTip = "standard" | "reducere" | "promo";

// Upsert the single open price of a given type, or close it when valoare<=0.
export async function setOpenPrice(
  variantId: number,
  tip: PriceTip,
  valoare: number,
) {
  const [openPrice] = await db
    .select({ id: preturi.id })
    .from(preturi)
    .where(
      and(
        eq(preturi.variantaProdusId, variantId),
        eq(preturi.tip, tip),
        isNull(preturi.validPana),
      ),
    )
    .limit(1);

  if (valoare <= 0) {
    // No such price: close any existing open one (preturi.valoare must be > 0).
    if (openPrice) {
      await db
        .update(preturi)
        .set({ validPana: new Date().toISOString() })
        .where(eq(preturi.id, openPrice.id));
    }
    return;
  }

  const value = String(valoare);
  if (openPrice) {
    await db
      .update(preturi)
      .set({ valoare: value, valuta: "MDL" })
      .where(eq(preturi.id, openPrice.id));
    return;
  }
  await db.insert(preturi).values({
    variantaProdusId: variantId,
    valoare: value,
    valuta: "MDL",
    tip,
  });
}

export async function setImportStock(
  variantId: number,
  targetQuantity: number,
  nota = "Import B2B Ultra",
) {
  const [latest] = await db
    .select({ stocActual: administrareStock.stocActual })
    .from(administrareStock)
    .where(eq(administrareStock.variantaProdusId, variantId))
    .orderBy(desc(administrareStock.createdAt))
    .limit(1);
  const current = latest?.stocActual ?? 0;
  const delta = targetQuantity - current;
  if (delta === 0) return; // adjustVariantStock requires a non-zero delta
  await adjustVariantStock({
    variantId,
    delta,
    motiv: "import",
    nota,
  });
}

async function insertImages(
  variantId: number,
  urls: string[],
  altBase: string,
) {
  if (urls.length === 0) return;
  await db.insert(imaginiProduse).values(
    urls.map((url, index) => ({
      variantaProdusId: variantId,
      url,
      alt: `${altBase} ${index + 1}`.slice(0, 255),
      estePrincipala: index === 0,
    })),
  );
}

// Ultra scrie „Negru | Alb", „Fără cooler | Tray", spatii duble. Culori/finisaje
// -> „Negru/Alb", restul -> virgula (aceeasi regula ca la curatarea din 2026-12-01).
const TECH_PART = /\d|tray|box|cooler|oem|wraith|radeon|graphics/i;
export const tidyName = (name: string) =>
  name
    .replace(/\s+/g, " ")
    .split(",")
    .map((seg) => {
      const parts = seg.split("|").map((p) => p.trim()).filter(Boolean);
      const slash = parts.every((p) => !TECH_PART.test(p) && p.split(" ").length <= 3);
      return parts.join(slash ? "/" : ", ");
    })
    .filter(Boolean)
    .join(", ")
    // "256GB Black MD" -> "256GB Black": eticheta de piata Ultra, nu model ("MD-203" ramane)
    .replace(/\s+MD(?=\s*(?:\(|$))/, "")
    .trim();

export async function upsertDraftProduct(
  rawMapped: MappedProduct,
  opts: { skipExisting?: boolean } = {},
): Promise<ImportOutcome> {
  const mapped: MappedProduct = {
    ...rawMapped,
    productName: tidyName(foldHomoglyphs(rawMapped.productName)),
    description: rawMapped.description
      ? splitSpecRun(foldHomoglyphs(rawMapped.description), await getSpecKeys())
      : rawMapped.description,
  };
  if (isBlockedProduct(mapped)) return "skipped";

  // Fara nume romanesc Ultra da numele rusesc. Produsul intra inactiv, de
  // tradus, iar un import ulterior nu suprascrie traducerea facuta in magazin.
  const russianName = hasCyrillic(mapped.productName);
  const russianDescription = hasCyrillic(mapped.description);
  // Match by SKU = Ultra ultra_code. SKU is uniquely indexed, and Ultra codes
  // are numeric while existing Cinstit SKUs are not (verified zero overlap), so
  // this never touches the shop's own products. Matching regardless of
  // este_activa is required: a previously-imported variant that has since been
  // activated must still be updated, not re-inserted (which would violate the
  // unique SKU index). Checked first so --skip-existing resumes cheaply.
  //
  // Includem si variantele sterse: dublurile scoase intentionat (acelasi nume,
  // alt cod Ultra) ar fi recreate la fiecare import, iar insertul ar cadea
  // oricum pe indexul unic de SKU.
  const [existingVariant] = await db
    .select({
      id: varianteProduse.id,
      produsId: varianteProduse.produsId,
      esteActiva: varianteProduse.esteActiva,
      deletedAt: varianteProduse.deletedAt,
      nume: varianteProduse.nume,
    })
    .from(varianteProduse)
    .where(eq(varianteProduse.sku, mapped.ultraCode))
    .limit(1);

  if (existingVariant?.deletedAt) return "skipped";

  // --skip-existing skips only ACTIVE products (already correctly priced). Draft
  // ones are re-processed so stragglers (imported before fixed_price logic) get
  // their retail price + activation applied.
  if (existingVariant && opts.skipExisting && existingVariant.esteActiva) {
    return "skipped";
  }

  // API-ul B2B trimite image_urls gol la ~40% din produse, desi ultra.md le
  // are pozele pe CDN (verificat 2026-12-01: 360 din 1133 recuperate).
  // Doar unde varianta n-are inca imagini: sync-ul periodic nu face HEAD-uri
  // pe CDN pentru mii de produse deja complete.
  const [{ images }] = existingVariant
    ? await db
        .select({ images: sql<number>`count(*)::int` })
        .from(imaginiProduse)
        .where(eq(imaginiProduse.variantaProdusId, existingVariant.id))
    : [{ images: 0 }];
  if (mapped.imageUrls.length === 0 && mapped.ultraUuid && images === 0) {
    mapped.imageUrls = await findUltraCdnImages(mapped.ultraUuid, mapped.ultraCode);
  }

  const brandId = await findOrCreateBrand(mapped.brandName, mapped.brandSlug);
  const pairAlias =
    CATEGORY_ALIASES[matchKey(`${mapped.topCategoryName ?? ""} / ${mapped.subCategoryName ?? ""}`)];
  const catAlias = pairAlias ?? CATEGORY_ALIASES[matchKey(mapped.topCategoryName ?? "")];
  const topCategoryId = await findCategory(catAlias?.cat ?? mapped.topCategoryName);
  const subName = pairAlias?.sub ?? mapped.subCategoryName ?? catAlias?.sub ?? null;
  const subCategoryId = topCategoryId
    ? await findOrCreateSubcategory(
        topCategoryId,
        subName,
        subName === mapped.subCategoryName ? mapped.subCategorySlug : "alias",
      )
    : null;

  if (existingVariant) {
    // Un produs cu mai multe variante (unit din culori/memorii) are numele si
    // descrierea lui; numele complet al variantei nu mai urca pe produs.
    const [{ liveVariants }] = await db
      .select({ liveVariants: sql<number>`count(*)::int` })
      .from(varianteProduse)
      .where(
        and(
          eq(varianteProduse.produsId, existingVariant.produsId),
          isNull(varianteProduse.deletedAt),
        ),
      );
    if (liveVariants === 1) {
      await db
        .update(produse)
        .set({
          // Numele se seteaza doar la creare: in magazin e tradus/redenumit
          // (Ultra da des numele in engleza sau rusa) si nu se rescrie.
          // Descrierea doar unde lipseste: sync-ul periodic nu rescrie ce s-a
          // editat in magazin.
          ...(russianDescription || !mapped.description
            ? {}
            : { descriere: sql`coalesce(nullif(${produse.descriere}, ''), ${mapped.description})` }),
          brandId,
          // Categoria se pune doar unde lipseste: cele corectate in magazin
          // (manual sau cu scripts/jev-check-categories.py) nu se rescriu.
          categorieId: sql`coalesce(${produse.categorieId}, ${topCategoryId})`,
          subcategorieId: sql`coalesce(${produse.subcategorieId}, ${subCategoryId})`,
        })
        .where(eq(produse.id, existingVariant.produsId));
    }
    // Imaginile curatate in admin nu se ating; o varianta fara nicio imagine
    // le primeste pe cele din Ultra (aparute intre timp).
    if (images === 0) {
      await insertImages(existingVariant.id, mapped.imageUrls, mapped.productName);
    }
    const hasImage = images > 0 || mapped.imageUrls.length > 0;
    const [placed] = await db
      .select({ categorieId: produse.categorieId })
      .from(produse)
      .where(eq(produse.id, existingVariant.produsId));
    await db
      .update(varianteProduse)
      .set({
        esteActiva:
          mapped.active &&
          hasImage &&
          !hasCyrillic(existingVariant.nume) &&
          placed?.categorieId != null,
      })
      .where(eq(varianteProduse.id, existingVariant.id));
    // Reducerile puse in magazin raman; sync-ul atinge doar pretul standard.
    await setOpenPrice(existingVariant.id, "standard", mapped.priceMdl);
    await setImportStock(existingVariant.id, mapped.quantity);
    return "updated";
  }

  // Acelasi nume ca o varianta vie = acelasi produs sub alt cod Ultra.
  const [sameName] = await db
    .select({ id: varianteProduse.id })
    .from(varianteProduse)
    .where(
      and(
        sql`lower(${varianteProduse.nume}) = lower(${mapped.productName})`,
        isNull(varianteProduse.deletedAt),
      ),
    )
    .limit(1);
  if (sameName) return "duplicate";

  const variantSlug = await ensureUniqueSlug(varianteProduse, mapped.productSlug);

  // O culoare/memorie noua a unui produs deja unit devine varianta lui.
  const baseName = variantBaseName(mapped.productName);
  const [parent] =
    baseName && baseName !== mapped.productName
      ? await db
          .select({ id: produse.id })
          .from(produse)
          .where(
            and(
              eq(produse.nume, baseName),
              brandId === null ? sql`${produse.brandId} is null` : eq(produse.brandId, brandId),
              subCategoryId === null
                ? sql`${produse.subcategorieId} is null`
                : eq(produse.subcategorieId, subCategoryId),
              isNull(produse.deletedAt),
            ),
          )
          .limit(1)
      : [];
  if (parent) {
    const [attached] = await db
      .insert(varianteProduse)
      .values({
        produsId: parent.id,
        nume: mapped.productName,
        slug: variantSlug,
        sku: mapped.ultraCode,
        // fara imagine produsul ar aparea cu placeholder: intra inactiv
        esteActiva: mapped.active && !russianName && mapped.imageUrls.length > 0,
      })
      .returning({ id: varianteProduse.id });
    if (!attached) throw new Error(`Nu s-a putut crea varianta ${mapped.ultraCode}.`);
    await setOpenPrice(attached.id, "standard", mapped.priceMdl);
    await setImportStock(attached.id, mapped.quantity);
    await insertImages(attached.id, mapped.imageUrls, mapped.productName);
    return "attached";
  }

  const productSlug = await ensureUniqueSlug(produse, mapped.productSlug);

  // Create product + variant atomically so a failed variant insert can never
  // leave an orphan product (the original cause of "products without variant").
  const createdVariantId = await db.transaction(async (tx) => {
    const [createdProduct] = await tx
      .insert(produse)
      .values({
        nume: mapped.productName,
        slug: productSlug,
        descriere: mapped.description,
        brandId,
        categorieId: topCategoryId,
        subcategorieId: subCategoryId,
      })
      .returning({ id: produse.id });
    if (!createdProduct) {
      throw new Error(`Nu s-a putut crea produsul ${mapped.ultraCode}.`);
    }
    const [createdVariant] = await tx
      .insert(varianteProduse)
      .values({
        produsId: createdProduct.id,
        nume: mapped.productName,
        slug: variantSlug,
        sku: mapped.ultraCode,
        // active when Ultra provides a retail price and a Romanian name
        // fara imagine produsul ar aparea cu placeholder: intra inactiv;
        // fara categorie (necunoscuta) nu s-ar vedea in nicio listare
        esteActiva:
          mapped.active && !russianName && mapped.imageUrls.length > 0 && topCategoryId !== null,
      })
      .returning({ id: varianteProduse.id });
    if (!createdVariant) {
      throw new Error(`Nu s-a putut crea varianta ${mapped.ultraCode}.`);
    }
    return createdVariant.id;
  });

  await setOpenPrice(createdVariantId, "standard", mapped.priceMdl);
  await setOpenPrice(createdVariantId, "reducere", 0); // promo not used
  await setImportStock(createdVariantId, mapped.quantity);
  await insertImages(createdVariantId, mapped.imageUrls, mapped.productName);
  return "created";
}
