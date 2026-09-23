import { and, desc, eq, inArray, isNull, or, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  branduri,
  categorii,
  imaginiProduse,
  preturi,
  produse,
  subcategorii,
  varianteProduse,
} from "@/lib/db/schema";
import {
  ACCESSORY_HEAD_NOUNS,
  applyRelevanceTiers,
  getFuzzyScore,
  matchesQueryPhrase,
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
  inStock: boolean;
};

// Prefiltrul SQL cade acum pe indexul trigram, nu pe un seq scan al catalogului,
// deci ne permitem un bazin de candidati mai mare inainte de scorul fuzzy din JS.
const MAX_CANDIDATES = 240;
const DEFAULT_LIMIT = 6;
const MAX_RESULTS = 120;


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
  // Un cuvant la inceput de cuvant valoreaza 2 ("17" in "iPhone 17"), unul
  // prins in mijloc 1 ("17" in "1710W"), iar prefixul de 3 litere tot 1, ca un
  // typo ("iphne 17") sa tina iPhone-urile inaintea cafetierelor de 1710W.
  // Tokenii sunt doar litere si cifre (tokenizeText), deci sunt siguri in regex.
  const tokenHitCount = sql<number>`(${sql.join(
    [
      ...tokens.map(
        (token) =>
          sql`(case when ${varianteProduse.searchText} ~ ${`(^|[^[:alnum:]])${token}`} then 2 when ${varianteProduse.searchText} like ${`%${token}%`} then 1 else 0 end)`,
      ),
      ...prefixTokens
        .filter((prefix) => !tokens.includes(prefix))
        .map(
          (prefix) =>
            sql`(case when ${varianteProduse.searchText} like ${`%${prefix}%`} then 1 else 0 end)`,
        ),
    ],
    sql` + `,
  )})`;

  // Acelasi semnal de accesoriu ca in getFuzzyScore, dar aplicat bazinului:
  // "iphone" prinde ~1400 de variante, majoritatea huse, iar cele 240 luate
  // dupa createdAt nu mai contineau aproape niciun telefon de sortat.
  const queryAsksAccessory = tokens.some((token) => ACCESSORY_HEAD_NOUNS.has(token));
  const accessoryLast = queryAsksAccessory
    ? []
    : [sql`(case when translate(lower(split_part(${varianteProduse.nume}, ' ', 1)), 'ăâîșşțţ', 'aaissstt') in (${sql.join(
        [...ACCESSORY_HEAD_NOUNS].map((noun) => sql`${noun}`),
        sql`, `,
      )}) or lower(${varianteProduse.nume}) like '% pentru %' then 1 else 0 end)`];

  // Fraza exacta intra prima in bazin, altfel „iphone 12" il umplea cu
  // iPhone-uri de 12GB si modelul cautat nu mai ajungea la scor.
  const phraseHit =
    tokens.length > 1
      ? [desc(sql`${varianteProduse.searchText} ~ ${`(^|[^[:alnum:]])${tokens.join("[^[:alnum:]]+")}([^[:alnum:]]|$)`}`)]
      : [];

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
      inStock: sql<boolean>`${varianteProduse.stocCurent} > 0`,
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
    // Epuizatele raman gasibile, dar dupa cele in stoc din acelasi nivel de
    // potrivire, ca sa nu umple bazinul (inainte „iphone" arata 1 telefon in
    // stoc din 62). stoc_curent e intretinut de trigger (migrarea 0028).
    .orderBy(
      ...phraseHit,
      desc(tokenHitCount),
      ...accessoryLast,
      desc(sql`${varianteProduse.stocCurent} > 0`),
      desc(varianteProduse.createdAt),
    )
    .limit(MAX_CANDIDATES);

  if (candidateRows.length === 0) return [];

  const variantIds = candidateRows.map((item) => item.id);
  const [imageRows, priceRows] = await Promise.all([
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

  const scored = candidateRows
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
        inStock: Boolean(item.inStock),
      };
    });

  const ranked = applyRelevanceTiers(scored);
  // Sortare stabila in patru grupe: fraza exacta in stoc, fraza exacta
  // epuizata, restul in stoc, restul epuizat. Relevanta ramane ordinea din grupa.
  const group = (item: (typeof ranked)[number]) =>
    (matchesQueryPhrase(tokens, item.title) ? 0 : 2) + (item.inStock ? 0 : 1);
  return ranked
    .map((item, index) => ({ item, index, group: group(item) }))
    .sort((left, right) => left.group - right.group || left.index - right.index)
    .map(({ item }) => item)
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
      inStock: item.inStock,
    }));
}
