import { and, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  administrareStock,
  categorii,
  imaginiProduse,
  preturi,
  produse,
  varianteProduse,
} from "@/lib/db/schema";

export type TopProduct = {
  id: string;
  title: string;
  description?: string | null;
  price: number;
  oldPrice?: number;
  image: string;
  isNew: boolean;
  isDiscounted: boolean;
  slug: string;
};

const parseNumeric = (value: string | number) => {
  if (typeof value === "number") return value;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const getPriceSnapshot = (
  variantPrices: {
    tip: "standard" | "reducere" | "promo";
    valoare: string | number;
    validDin: string | null;
    validPana: string | null;
    createdAt: string | null;
  }[],
) => {
  const now = Date.now();
  const priority: Record<string, number> = {
    standard: 1,
    reducere: 2,
    promo: 3,
  };

  const activePrices = variantPrices.filter((item) => {
    const start = new Date(item.validDin ?? 0).getTime();
    const end = item.validPana ? new Date(item.validPana).getTime() : Infinity;
    return start <= now && now <= end;
  });

  const sortedActive = activePrices.sort((left, right) => {
    const byPriority = (priority[right.tip] ?? 0) - (priority[left.tip] ?? 0);
    if (byPriority !== 0) return byPriority;
    const byValidFrom =
      new Date(right.validDin ?? 0).getTime() -
      new Date(left.validDin ?? 0).getTime();
    if (byValidFrom !== 0) return byValidFrom;
    return (
      new Date(right.createdAt ?? right.validDin ?? 0).getTime() -
      new Date(left.createdAt ?? left.validDin ?? 0).getTime()
    );
  });

  const sortedAllByDate = [...variantPrices].sort((left, right) => {
    const byValidFrom =
      new Date(right.validDin ?? 0).getTime() -
      new Date(left.validDin ?? 0).getTime();
    if (byValidFrom !== 0) return byValidFrom;
    return (
      new Date(right.createdAt ?? right.validDin ?? 0).getTime() -
      new Date(left.createdAt ?? left.validDin ?? 0).getTime()
    );
  });

  const current = sortedActive[0];
  const standard = sortedAllByDate.find((item) => item.tip === "standard");
  const currentValue = current ? parseNumeric(current.valoare) : 0;
  const standardValue = standard ? parseNumeric(standard.valoare) : undefined;
  const isDiscounted = Boolean(current && current.tip !== "standard");

  return {
    price: currentValue,
    oldPrice:
      isDiscounted && typeof standardValue === "number" ? standardValue : undefined,
    isDiscounted,
  };
};

// Cardul de produs afiseaza 2 randuri de descriere (line-clamp-2). Textele Ultra/Nex
// au cateva mii de caractere fiecare, iar la ~140 de carduri pe home asta insemna
// sute de KB de HTML degeaba.
const DESCRIPTION_MAX_LENGTH = 180;

const clampDescription = (value: string | null) => {
  if (!value) return value;
  const normalized = value.replace(/\s+/g, " ").trim();
  if (normalized.length <= DESCRIPTION_MAX_LENGTH) return normalized;
  return `${normalized.slice(0, DESCRIPTION_MAX_LENGTH).trimEnd()}…`;
};

type VariantRow = {
  id: number;
  title: string;
  slug: string;
  isNew: boolean | null;
  description: string | null;
};

/** Imbraca randurile de varianta cu imagine, pret activ si stoc. */
const hydrateVariants = async (
  variantRows: VariantRow[],
): Promise<TopProduct[]> => {
  if (variantRows.length === 0) return [];

  const variantIds = variantRows.map((item) => item.id);
  const [imageRows, priceRows, stockRows] = await Promise.all([
    db
      .selectDistinctOn([imaginiProduse.variantaProdusId], {
        variantId: imaginiProduse.variantaProdusId,
        url: imaginiProduse.url,
      })
      .from(imaginiProduse)
      .where(inArray(imaginiProduse.variantaProdusId, variantIds))
      .orderBy(
        imaginiProduse.variantaProdusId,
        desc(imaginiProduse.estePrincipala),
        desc(imaginiProduse.createdAt),
      ),
    db
      .select({
        variantId: preturi.variantaProdusId,
        tip: preturi.tip,
        valoare: preturi.valoare,
        validDin: preturi.validDin,
        validPana: preturi.validPana,
        createdAt: preturi.createdAt,
      })
      .from(preturi)
      .where(inArray(preturi.variantaProdusId, variantIds)),
    db
      .selectDistinctOn([administrareStock.variantaProdusId], {
        variantId: administrareStock.variantaProdusId,
        stock: administrareStock.stocActual,
      })
      .from(administrareStock)
      .where(inArray(administrareStock.variantaProdusId, variantIds))
      .orderBy(
        administrareStock.variantaProdusId,
        desc(administrareStock.createdAt),
        desc(administrareStock.id),
      ),
  ]);

  const imageByVariant = new Map<number, string>();
  imageRows.forEach((item) => {
    if (!imageByVariant.has(item.variantId)) {
      imageByVariant.set(item.variantId, item.url);
    }
  });

  const pricesByVariant = new Map<number, typeof priceRows>();
  priceRows.forEach((item) => {
    const bucket = pricesByVariant.get(item.variantId) ?? [];
    bucket.push(item);
    pricesByVariant.set(item.variantId, bucket);
  });

  const latestStockByVariant = new Map<number, number>();
  stockRows.forEach((item) => {
    latestStockByVariant.set(item.variantId, item.stock);
  });

  return variantRows
    .filter((item) => (latestStockByVariant.get(item.id) ?? 0) > 0)
    .map((item) => {
      const priceSnapshot = getPriceSnapshot(pricesByVariant.get(item.id) ?? []);
      return {
        id: String(item.id),
        title: item.title,
        description: clampDescription(item.description),
        price: priceSnapshot.price,
        oldPrice: priceSnapshot.oldPrice,
        image: imageByVariant.get(item.id) ?? "/logoresized.png",
        isNew: Boolean(item.isNew),
        isDiscounted: priceSnapshot.isDiscounted,
        slug: item.slug,
      };
    });
};

const liveVariantFilters = [
  isNull(varianteProduse.deletedAt),
  isNull(produse.deletedAt),
  varianteProduse.esteActiva,
];

export const getTopProducts = async (limit = 12): Promise<TopProduct[]> => {
  const normalizedLimit = Math.max(1, Math.min(24, Math.trunc(limit)));

  const variantRows = await db
    .select({
      id: varianteProduse.id,
      title: varianteProduse.nume,
      slug: varianteProduse.slug,
      isNew: varianteProduse.esteNou,
      description: produse.descriere,
    })
    .from(varianteProduse)
    .innerJoin(produse, eq(produse.id, varianteProduse.produsId))
    .where(and(...liveVariantFilters, varianteProduse.esteTop))
    .orderBy(desc(varianteProduse.createdAt))
    // ponytail: cerem mai multe randuri fiindca filtrul de stoc se aplica dupa hidratare.
    .limit(normalizedLimit * 3);

  return (await hydrateVariants(variantRows)).slice(0, normalizedLimit);
};

export type CategoryShowcase = {
  id: number;
  name: string;
  slug: string;
  products: TopProduct[];
};

/**
 * Randurile de categorie de pe home: categoriile bifate din admin, in ordinea
 * lor de sortare, fiecare cu ultimele variante adaugate care mai au stoc.
 */
export const getHomeCategoryShowcases = async (
  perCategory = 12,
): Promise<CategoryShowcase[]> => {
  const normalizedPerCategory = Math.max(4, Math.min(24, Math.trunc(perCategory)));

  const categoryRows = await db
    .select({
      id: categorii.id,
      name: categorii.nume,
      slug: categorii.slug,
    })
    .from(categorii)
    .where(and(isNull(categorii.deletedAt), categorii.afisataPeHome))
    .orderBy(categorii.sortOrder, categorii.id);

  if (categoryRows.length === 0) return [];

  const categoryIds = categoryRows.map((category) => category.id);
  // Cerem mai multe randuri per categorie fiindca filtrul de stoc se aplica
  // dupa hidratare, in hydrateVariants.
  const candidatesPerCategory = normalizedPerCategory * 3;

  const rankedRows = await db.execute<{
    id: number;
    title: string;
    slug: string;
    isNew: boolean;
    description: string | null;
    categorieId: number;
  }>(sql`
    select id, title, slug, is_new as "isNew", description, categorie_id as "categorieId"
    from (
      select
        v.id,
        v.nume as title,
        v.slug,
        v.este_nou as is_new,
        p.descriere as description,
        p.categorie_id,
        row_number() over (
          partition by p.categorie_id order by v.created_at desc, v.id desc
        ) as rn
      from variante_produse v
      join produse p on p.id = v.produs_id
      where v.deleted_at is null
        and p.deleted_at is null
        and v.este_activa
        and p.categorie_id in (${sql.join(categoryIds.map((id) => sql`${id}`), sql`, `)})
    ) ranked
    where rn <= ${candidatesPerCategory}
  `);

  const rows = rankedRows.rows;
  const categoryIdByVariantId = new Map(
    rows.map((row) => [String(row.id), row.categorieId]),
  );
  const hydrated = await hydrateVariants(rows);

  const productsByCategory = new Map<number, TopProduct[]>();
  hydrated.forEach((product) => {
    const categoryId = categoryIdByVariantId.get(product.id);
    if (categoryId === undefined) return;
    const bucket = productsByCategory.get(categoryId) ?? [];
    if (bucket.length >= normalizedPerCategory) return;
    bucket.push(product);
    productsByCategory.set(categoryId, bucket);
  });

  return categoryRows
    .map((category) => ({
      ...category,
      products: productsByCategory.get(category.id) ?? [],
    }))
    .filter((category) => category.products.length > 0);
};
