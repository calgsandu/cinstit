import { and, desc, eq, inArray, isNull, or, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  administrareStock,
  branduri,
  categorii,
  imaginiProduse,
  preturi,
  produse,
  subcategorii,
  varianteProduse,
} from "@/lib/db/schema";
import {
  applyRelevanceTiers,
  getFuzzyScore,
  normalizeText,
  tokenizeText,
  unique,
} from "@/features/catalog/search-ranking";
import { getPriceSnapshot } from "@/lib/utils/price";

export type SearchSuggestion = {
  id: string;
  title: string;
  slug: string;
  image: string;
  price: number;
  oldPrice?: number;
  isNew: boolean;
  isDiscounted: boolean;
  brand: string;
  category: string;
  subcategory: string;
};

// Prefiltrul SQL cade acum pe indexul trigram, nu pe un seq scan al catalogului,
// deci ne permitem un bazin de candidati mai mare inainte de scorul fuzzy din JS.
const MAX_CANDIDATES = 240;
const DEFAULT_LIMIT = 6;
const MAX_RESULTS = 60;


export async function searchProductSuggestions(
  rawQuery: string,
  limit = DEFAULT_LIMIT,
): Promise<SearchSuggestion[]> {
  const normalizedQuery = normalizeText(rawQuery);
  if (normalizedQuery.length < 2) return [];

  const tokens = unique(tokenizeText(normalizedQuery)).slice(0, 5);
  if (tokens.length === 0) return [];

  const prefixTokens = unique(
    tokens
      .filter((token) => token.length >= 3)
      .map((token) => token.slice(0, Math.min(3, token.length))),
  );

  // variante_produse.search_text concateneaza numele variantei, al produsului,
  // brandul, categoria, subcategoria, slug-ul si sku-ul (trigger + migrarea 0029)
  // si are index GIN trigram. Inainte cautam cu 12-35 de `like` peste 5 tabele,
  // ceea ce insemna seq scan pe tot catalogul la fiecare tasta.
  const searchConditions = unique([...tokens, ...prefixTokens]).map(
    (token) => sql`${varianteProduse.searchText} like ${`%${token}%`}`,
  );

  // Prefiltrul e un OR (ca sa supravietuiasca typo-urile), deci bazinul de
  // candidati se umplea cu produse prinse doar de un prefix de 3 litere
  // (`%pro%`, `%15%`) si, ordonat dupa createdAt, taia husele iPhone reale
  // inainte sa ajunga la scor. Numaram in SQL cate cuvinte intregi prinde
  // fiecare rand, ca bazinul sa contina intai potrivirile complete.
  const tokenHitCount = sql<number>`(${sql.join(
    tokens.map(
      (token) =>
        sql`(case when ${varianteProduse.searchText} like ${`%${token}%`} then 1 else 0 end)`,
    ),
    sql` + `,
  )})`;

  const candidateRows = await db
    .select({
      id: varianteProduse.id,
      title: varianteProduse.nume,
      slug: varianteProduse.slug,
      sku: varianteProduse.sku,
      isNew: varianteProduse.esteNou,
      productName: produse.nume,
      brand: branduri.nume,
      category: categorii.nume,
      subcategory: subcategorii.nume,
      createdAt: varianteProduse.createdAt,
    })
    .from(varianteProduse)
    .innerJoin(produse, eq(produse.id, varianteProduse.produsId))
    .leftJoin(subcategorii, eq(subcategorii.id, produse.subcategorieId))
    .leftJoin(categorii, eq(categorii.id, produse.categorieId))
    .leftJoin(branduri, eq(branduri.id, produse.brandId))
    .where(
      and(
        isNull(varianteProduse.deletedAt),
        isNull(produse.deletedAt),
        isNull(subcategorii.deletedAt),
        isNull(categorii.deletedAt),
        or(...searchConditions),
        varianteProduse.esteActiva,
      ),
    )
    .orderBy(desc(tokenHitCount), desc(varianteProduse.createdAt))
    .limit(MAX_CANDIDATES);

  if (candidateRows.length === 0) return [];

  const variantIds = candidateRows.map((item) => item.id);
  const [imageRows, priceRows, stockRows] = await Promise.all([
    db
      .select({
        variantId: imaginiProduse.variantaProdusId,
        url: imaginiProduse.url,
      })
      .from(imaginiProduse)
      .where(inArray(imaginiProduse.variantaProdusId, variantIds))
      .orderBy(desc(imaginiProduse.estePrincipala), desc(imaginiProduse.createdAt)),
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
      .orderBy(administrareStock.variantaProdusId, desc(administrareStock.createdAt)),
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

  const scored = candidateRows
    .filter((item) => (latestStockByVariant.get(item.id) ?? 0) > 0)
    .map((item) => {
      const priceSnapshot = getPriceSnapshot(pricesByVariant.get(item.id) ?? []);
      const relevance = getFuzzyScore(normalizedQuery, tokens, item);
      return {
        id: String(item.id),
        title: item.title,
        slug: item.slug,
        image: imageByVariant.get(item.id) ?? "/logoresized.png",
        price: priceSnapshot.price,
        oldPrice: priceSnapshot.oldPrice,
        isNew: Boolean(item.isNew),
        isDiscounted: priceSnapshot.isDiscounted,
        brand: item.brand ?? "",
        category: item.category ?? "",
        subcategory: item.subcategory ?? "",
        score: relevance.score,
        matchedTokens: relevance.matchedTokens,
      };
    });

  return applyRelevanceTiers(scored)
    .slice(0, Math.max(1, Math.min(MAX_RESULTS, Math.trunc(limit))))
    .map((item) => ({
      id: item.id,
      title: item.title,
      slug: item.slug,
      image: item.image,
      price: item.price,
      oldPrice: item.oldPrice,
      isNew: item.isNew,
      isDiscounted: item.isDiscounted,
      brand: item.brand,
      category: item.category,
      subcategory: item.subcategory,
    }));
}
