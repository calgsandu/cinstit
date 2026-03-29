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

const MAX_CANDIDATES = 96;
const DEFAULT_LIMIT = 6;
const MAX_RESULTS = 48;

const normalizeText = (value: string) =>
  value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();

const tokenizeText = (value: string) =>
  normalizeText(value)
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);

const unique = <T,>(items: T[]) => Array.from(new Set(items));

const levenshteinDistance = (left: string, right: string) => {
  if (left === right) return 0;
  if (left.length === 0) return right.length;
  if (right.length === 0) return left.length;

  const previous = Array.from({ length: right.length + 1 }, (_, index) => index);
  const current = new Array<number>(right.length + 1).fill(0);

  for (let i = 1; i <= left.length; i += 1) {
    current[0] = i;
    for (let j = 1; j <= right.length; j += 1) {
      const cost = left[i - 1] === right[j - 1] ? 0 : 1;
      current[j] = Math.min(
        current[j - 1] + 1,
        previous[j] + 1,
        previous[j - 1] + cost,
      );
    }
    for (let j = 0; j <= right.length; j += 1) {
      previous[j] = current[j];
    }
  }

  return previous[right.length];
};

const getAllowedDistance = (value: string) => {
  if (value.length <= 4) return 1;
  if (value.length <= 8) return 2;
  return 3;
};

const getTokenMatchScore = (queryToken: string, candidateToken: string) => {
  if (!queryToken || !candidateToken) return 0;
  if (queryToken === candidateToken) return 36;

  const sharedPrefixLength = (() => {
    let index = 0;
    while (
      index < queryToken.length &&
      index < candidateToken.length &&
      queryToken[index] === candidateToken[index]
    ) {
      index += 1;
    }
    return index;
  })();

  let score = 0;

  if (candidateToken.startsWith(queryToken) || queryToken.startsWith(candidateToken)) {
    score = Math.max(score, 28);
  } else if (candidateToken.includes(queryToken) || queryToken.includes(candidateToken)) {
    score = Math.max(score, 20);
  }

  if (sharedPrefixLength >= Math.min(3, queryToken.length, candidateToken.length)) {
    score = Math.max(score, 18 + sharedPrefixLength * 2);
  }

  const distance = levenshteinDistance(queryToken, candidateToken);
  const allowedDistance = Math.max(getAllowedDistance(queryToken), getAllowedDistance(candidateToken));

  if (distance <= allowedDistance) {
    score = Math.max(score, 30 - distance * 6);
  }

  return score;
};

const getFuzzyScore = (
  query: string,
  tokens: string[],
  candidate: {
    title: string;
    productName: string;
    brand: string | null;
    category: string | null;
    subcategory: string | null;
    slug: string;
    sku: string | null;
  },
) => {
  const fields = [
    normalizeText(candidate.title),
    normalizeText(candidate.productName),
    normalizeText(candidate.brand ?? ""),
    normalizeText(candidate.category ?? ""),
    normalizeText(candidate.subcategory ?? ""),
    normalizeText(candidate.slug),
    normalizeText(candidate.sku ?? ""),
  ].filter(Boolean);
  const fieldTokens = unique(
    fields.flatMap((field) => field.split(/[^\p{L}\p{N}]+/u).filter(Boolean)),
  );
  const primary = fields[0] ?? "";
  const secondary = fields[1] ?? "";
  let score = 0;
  let matchedTokens = 0;
  let strongMatches = 0;

  if (primary === query) score += 300;
  if (secondary === query) score += 220;
  if (primary.startsWith(query)) score += 170;
  if (secondary.startsWith(query)) score += 130;
  if (primary.includes(query)) score += 110;
  if (secondary.includes(query)) score += 90;

  for (const token of tokens) {
    let bestTokenScore = 0;

    if (primary.startsWith(token)) score += 45;
    if (secondary.startsWith(token)) score += 32;
    if (primary.includes(token)) score += 24;
    if (secondary.includes(token)) score += 20;
    if (fields.some((field) => field.includes(token))) score += 10;

    for (const fieldToken of fieldTokens) {
      bestTokenScore = Math.max(bestTokenScore, getTokenMatchScore(token, fieldToken));
    }

    if (bestTokenScore >= 18) {
      matchedTokens += 1;
      score += bestTokenScore;
    }

    if (bestTokenScore >= 26) {
      strongMatches += 1;
    }
  }

  const nearestDistance = [primary, secondary]
    .filter((field) => field.length > 0)
    .reduce((best, field) => {
      const distance = levenshteinDistance(query, field.slice(0, query.length + 2));
      return Math.min(best, distance);
    }, Number.POSITIVE_INFINITY);

  if (Number.isFinite(nearestDistance)) {
    if (nearestDistance === 0) score += 60;
    else if (nearestDistance === 1) score += 40;
    else if (nearestDistance === 2) score += 18;
  }

  let cursor = 0;
  for (const character of query) {
    cursor = primary.indexOf(character, cursor);
    if (cursor === -1) break;
    score += 2;
    cursor += 1;
  }

  const minimumMatchedTokens =
    tokens.length <= 1 ? 1 : Math.max(1, Math.ceil(tokens.length * 0.6));

  if (matchedTokens < minimumMatchedTokens) {
    return 0;
  }

  if (!primary.includes(query) && !secondary.includes(query)) {
    if (tokens.length === 1 && strongMatches === 0 && score < 72) {
      return 0;
    }

    if (tokens.length > 1 && strongMatches === 0 && score < 96) {
      return 0;
    }
  }

  return score;
};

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

  const searchConditions = [
    ...tokens.flatMap((token) => {
      const likeToken = `%${token}%`;
      return [
        sql`lower(${varianteProduse.nume}) like ${likeToken}`,
        sql`lower(${produse.nume}) like ${likeToken}`,
        sql`lower(coalesce(${branduri.nume}, '')) like ${likeToken}`,
        sql`lower(${categorii.nume}) like ${likeToken}`,
        sql`lower(${subcategorii.nume}) like ${likeToken}`,
        sql`lower(${varianteProduse.slug}) like ${likeToken}`,
        sql`lower(coalesce(${varianteProduse.sku}, '')) like ${likeToken}`,
      ];
    }),
    ...prefixTokens.flatMap((token) => {
      const likeToken = `%${token}%`;
      return [
        sql`lower(${varianteProduse.nume}) like ${likeToken}`,
        sql`lower(${produse.nume}) like ${likeToken}`,
        sql`lower(coalesce(${branduri.nume}, '')) like ${likeToken}`,
        sql`lower(${varianteProduse.slug}) like ${likeToken}`,
        sql`lower(coalesce(${varianteProduse.sku}, '')) like ${likeToken}`,
      ];
    }),
  ];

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
    .orderBy(desc(varianteProduse.createdAt))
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

  return candidateRows
    .filter((item) => (latestStockByVariant.get(item.id) ?? 0) > 0)
    .map((item) => {
      const priceSnapshot = getPriceSnapshot(pricesByVariant.get(item.id) ?? []);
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
        score: getFuzzyScore(normalizedQuery, tokens, item),
      };
    })
    .filter((item) => item.score > 0)
    .sort((left, right) => right.score - left.score)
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
