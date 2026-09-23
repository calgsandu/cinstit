import { and, eq, inArray, isNull } from "drizzle-orm";
import { db, pool } from "@/lib/db";
import {
  atribute,
  categorii,
  subcategorii,
  subcategoriiAtribute,
} from "@/lib/db/schema";
import type {
  CategoryAttributeDefinition,
  CategoryBrandOption,
  CategoryPageInitialData,
  CategoryProductCard,
} from "@/features/catalog/components/CategoryPageClient";
import {
  CATEGORY_PAGE_SIZE,
  type CategoryQueryState,
} from "@/features/catalog/category-query-state";

type QueryBuilder = {
  params: unknown[];
  add: (value: unknown) => string;
};

const createQueryBuilder = (): QueryBuilder => {
  const params: unknown[] = [];
  return {
    params,
    add(value) {
      params.push(value);
      return `$${params.length}`;
    },
  };
};

const currentPriceLateral = `
  left join lateral (
    select
      current_price.valoare::numeric as price,
      standard_price.valoare::numeric as old_price,
      current_price.tip <> 'standard' as is_discounted
    from lateral (
      select pr.tip, pr.valoare
      from preturi pr
      where pr.varianta_produs_id = v.id
        and coalesce(pr.valid_din, '-infinity'::timestamptz) <= now()
        and coalesce(pr.valid_pana, 'infinity'::timestamptz) >= now()
      order by
        case pr.tip when 'promo' then 3 when 'reducere' then 2 else 1 end desc,
        pr.valid_din desc nulls last,
        pr.created_at desc nulls last
      limit 1
    ) current_price
    left join lateral (
      select pr.valoare
      from preturi pr
      where pr.varianta_produs_id = v.id and pr.tip = 'standard'
      order by pr.valid_din desc nulls last, pr.created_at desc nulls last
      limit 1
    ) standard_price on true
  ) price_snapshot on true
`;

// Subcategoria si brandul stau pe produs, deci filtrele pe ele au nevoie de
// join-uri. Fara ele ramanem doar pe variante_produse: la o categorie cu 8.800
// de produse, join-ul catre produse costa singur ~20 ms din query.
const needsProductJoins = (query: CategoryQueryState) =>
  query.subcategories.length > 0 || query.brands.length > 0;

const buildProductFilterSql = (
  categoryId: number,
  query: CategoryQueryState,
  builder: QueryBuilder,
  withProductJoins = true,
) => {
  const where = [
    // Coloana e tinuta in sinc de trigger (migrarea 0028); asa ordonarea si
    // filtrul intra pe variante_produse_browse_idx, fara sa scaneze categoria.
    `v.categorie_id = ${builder.add(categoryId)}`,
    "v.deleted_at is null",
    // Stergerea unui produs stinge si variantele lui (softDeleteProduct + trigger
    // produse_propaga_deleted_at), deci fara join-uri filtrul de mai sus e destul.
    ...(withProductJoins ? ["p.deleted_at is null"] : []),
    "v.este_activa = true",
  ];

  if (query.subcategories.length > 0) {
    where.push(`s.slug = any(${builder.add(query.subcategories)}::text[])`);
  }
  if (query.brands.length > 0) {
    where.push(`b.nume = any(${builder.add(query.brands)}::text[])`);
  }
  if (query.onlyNew) where.push("v.este_nou = true");
  if (query.onlyTop) where.push("v.este_top = true");
  if (query.onlyDiscounted) where.push("coalesce(price_snapshot.is_discounted, false)");
  if (query.minPrice != null) {
    where.push(`price_snapshot.price >= ${builder.add(query.minPrice)}::numeric`);
  }
  if (query.maxPrice != null) {
    where.push(`price_snapshot.price <= ${builder.add(query.maxPrice)}::numeric`);
  }

  Object.entries(query.attributeValues).forEach(([attributeId, valueIds]) => {
    where.push(`exists (
      select 1 from variante_produse_atribute selected_vpa
      where selected_vpa.varianta_produs_id = v.id
        and selected_vpa.atribut_id = ${builder.add(Number(attributeId))}
        and selected_vpa.valoare_atribut_id = any(${builder.add(valueIds.map(Number))}::int[])
    )`);
  });

  Object.entries(query.attributeRanges).forEach(([attributeId, range]) => {
    where.push(`exists (
      select 1
      from variante_produse_atribute selected_vpa
      join valori_atribute selected_va on selected_va.id = selected_vpa.valoare_atribut_id
      where selected_vpa.varianta_produs_id = v.id
        and selected_vpa.atribut_id = ${builder.add(Number(attributeId))}
        and selected_va.valoare ~ '^-?[0-9]+([.][0-9]+)?$'
        and selected_va.valoare::numeric between ${builder.add(range.min)}::numeric
          and ${builder.add(range.max)}::numeric
    )`);
  });

  return where.join("\n and ");
};

const getOrderSql = (sort: CategoryQueryState["sort"]) => {
  switch (sort) {
    case "price-asc":
      return "price_snapshot.price asc nulls last, v.id desc";
    case "price-desc":
      return "price_snapshot.price desc nulls last, v.id desc";
    case "newest":
      return "v.created_at desc nulls last, v.id desc";
    case "popular":
      return "v.este_top desc, v.created_at desc nulls last, v.id desc";
    default:
      return "v.created_at desc nulls last, v.id desc";
  }
};

type ProductIdRow = {
  id: number;
  total_count: string | number;
};

type ProductRow = {
  id: number;
  slug: string;
  name: string;
  is_new: boolean;
  is_top: boolean;
  created_at: string | null;
  subcategory_slug: string | null;
  brand_name: string | null;
  brand_logo_url: string | null;
  main_image: string | null;
  in_stock: boolean;
  price: string | number | null;
  old_price: string | number | null;
  is_discounted: boolean | null;
};

const getProductPage = async (
  categoryId: number,
  query: CategoryQueryState,
) => {
  const builder = createQueryBuilder();
  const withProductJoins = needsProductJoins(query);
  const whereSql = buildProductFilterSql(
    categoryId,
    query,
    builder,
    withProductJoins,
  );
  const offset = (query.page - 1) * CATEGORY_PAGE_SIZE;
  const limitPlaceholder = builder.add(CATEGORY_PAGE_SIZE);
  const offsetPlaceholder = builder.add(offset);
  const needsPriceSnapshot =
    query.onlyDiscounted ||
    query.minPrice != null ||
    query.maxPrice != null ||
    query.sort === "price-asc" ||
    query.sort === "price-desc";
  const idResult = await pool.query<ProductIdRow>(
    `
      select
        v.id,
        count(*) over() as total_count
      from variante_produse v
      ${
        withProductJoins
          ? `join produse p on p.id = v.produs_id
      left join subcategorii s on s.id = p.subcategorie_id and s.deleted_at is null
      left join branduri b on b.id = p.brand_id`
          : ""
      }
      ${needsPriceSnapshot ? currentPriceLateral : ""}
      where ${whereSql}
      order by (v.stoc_curent > 0) desc, ${getOrderSql(query.sort)}
      limit ${limitPlaceholder} offset ${offsetPlaceholder}
    `,
    builder.params,
  );

  const ids = idResult.rows.map((row) => row.id);
  if (ids.length === 0) return { rows: [], totalCount: 0 };

  const detailResult = await pool.query<ProductRow>(
    `
      select
        v.id,
        v.slug,
        v.nume as name,
        v.este_nou as is_new,
        v.este_top as is_top,
        v.created_at,
        s.slug as subcategory_slug,
        b.nume as brand_name,
        b.logo_url as brand_logo_url,
        (
          select i.url from imagini_produse i
          where i.varianta_produs_id = v.id
          order by i.este_principala desc, i.created_at desc
          limit 1
        ) as main_image,
        v.stoc_curent > 0 as in_stock,
        price_snapshot.price,
        price_snapshot.old_price,
        price_snapshot.is_discounted
      from variante_produse v
      join produse p on p.id = v.produs_id
      left join subcategorii s on s.id = p.subcategorie_id and s.deleted_at is null
      left join branduri b on b.id = p.brand_id
      ${currentPriceLateral}
      where v.id = any($1::int[])
      order by array_position($1::int[], v.id)
    `,
    [ids],
  );

  return {
    rows: detailResult.rows,
    totalCount: Number(idResult.rows[0]?.total_count ?? 0),
  };
};

export const getCategoryPageData = async (
  slug: string,
  query: CategoryQueryState,
): Promise<CategoryPageInitialData | null> => {
  const [category] = await db
    .select({ id: categorii.id, slug: categorii.slug, name: categorii.nume })
    .from(categorii)
    .where(and(eq(categorii.slug, slug), isNull(categorii.deletedAt)))
    .limit(1);
  if (!category) return null;

  const subcategoryRows = await db
    .select({ id: subcategorii.id, slug: subcategorii.slug, name: subcategorii.nume })
    .from(subcategorii)
    .where(and(eq(subcategorii.categorieId, category.id), isNull(subcategorii.deletedAt)))
    .orderBy(subcategorii.sortOrder, subcategorii.nume);
  const validSubcategorySlugs = new Set(subcategoryRows.map((row) => row.slug));
  const selectedSubcategories = query.subcategories.filter((value) =>
    validSubcategorySlugs.has(value),
  );
  const hasSelectedSubcategory = selectedSubcategories.length > 0;
  const selectedSubcategoryIds =
    hasSelectedSubcategory
      ? subcategoryRows
          .filter((row) => selectedSubcategories.includes(row.slug))
          .map((row) => row.id)
      : [];

  const linkRows = hasSelectedSubcategory && selectedSubcategoryIds.length
    ? await db
        .select({
          subcategoryId: subcategoriiAtribute.subcategorieId,
          attributeId: subcategoriiAtribute.atributId,
        })
        .from(subcategoriiAtribute)
        .where(inArray(subcategoriiAtribute.subcategorieId, selectedSubcategoryIds))
    : [];
  const linkedAttributeIds = [...new Set(linkRows.map((row) => row.attributeId))];
  const linkedAttributeIdSet = new Set(linkedAttributeIds.map(String));
  const normalizedQuery: CategoryQueryState = {
    ...query,
    subcategories: selectedSubcategories,
    attributeValues: hasSelectedSubcategory
      ? Object.fromEntries(
          Object.entries(query.attributeValues).filter(([attributeId]) =>
            linkedAttributeIdSet.has(attributeId),
          ),
        )
      : {},
    attributeRanges: hasSelectedSubcategory
      ? Object.fromEntries(
          Object.entries(query.attributeRanges).filter(([attributeId]) =>
            linkedAttributeIdSet.has(attributeId),
          ),
        )
      : {},
  };

  const shouldLoadAttributeFilters =
    hasSelectedSubcategory && linkedAttributeIds.length > 0;

  const [productPage, attributeRows, attributeValueRows, brandResult, priceResult] =
    await Promise.all([
      getProductPage(category.id, normalizedQuery),
      shouldLoadAttributeFilters
        ? db
            .select({
              id: atribute.id,
              name: atribute.nume,
              slug: atribute.slug,
              valueType: atribute.tipValoare,
            })
            .from(atribute)
            .where(
              and(
                inArray(atribute.id, linkedAttributeIds),
                isNull(atribute.deletedAt),
                eq(atribute.esteFiltrabil, true),
              ),
            )
        : Promise.resolve([]),
      // Doar valorile pe care le au produsele din subcategorie: un atribut ca
      // „Tehnologie Inverter" are sute de valori in tot catalogul, iar cele
      // straine subcategoriei dadeau 0 rezultate si lungeau panoul de filtre.
      shouldLoadAttributeFilters
        ? pool
            .query<{
              id: number;
              attributeId: number;
              label: string;
              value: string;
              slug: string;
              count: number;
            }>(
              `select va.id, va.atribut_id as "attributeId", va.eticheta as label,
                 va.valoare as value, va.slug, count(distinct v.produs_id)::int as count
               from variante_produse v
               join produse p on p.id = v.produs_id and p.deleted_at is null
               join variante_produse_atribute vpa on vpa.varianta_produs_id = v.id
               join valori_atribute va on va.id = vpa.valoare_atribut_id and va.deleted_at is null
               where v.categorie_id = $1 and v.deleted_at is null and v.este_activa = true
                 and p.subcategorie_id = any($2::int[])
                 and vpa.atribut_id = any($3::int[])
               group by va.id`,
              [category.id, selectedSubcategoryIds, linkedAttributeIds],
            )
            .then((result) => result.rows)
        : Promise.resolve([]),
      pool.query<{ name: string; logo_url: string | null }>(
        `select distinct b.nume as name, b.logo_url
         from branduri b join produse p on p.brand_id = b.id
         where p.categorie_id = $1 and p.deleted_at is null
           and ($2::int[] is null or p.subcategorie_id = any($2::int[]))
         order by b.nume`,
        [category.id, hasSelectedSubcategory ? selectedSubcategoryIds : null],
      ),
      pool.query<{ min_price: string | number | null; max_price: string | number | null }>(
        `select min(price_snapshot.price) as min_price, max(price_snapshot.price) as max_price
         from variante_produse v
         join produse p on p.id = v.produs_id
         ${currentPriceLateral}
         where p.categorie_id = $1 and p.deleted_at is null
           and v.deleted_at is null and v.este_activa = true`,
        [category.id],
      ),
    ]);

  const totalProducts = productPage.totalCount;
  const totalPages = Math.max(1, Math.ceil(totalProducts / CATEGORY_PAGE_SIZE));
  const products: CategoryProductCard[] = productPage.rows.map((row) => ({
    id: String(row.id),
    title: row.name,
    price: Number(row.price ?? 0),
    oldPrice:
      row.is_discounted && row.old_price != null ? Number(row.old_price) : undefined,
    image: row.main_image ?? "/logoresized.png",
    isNew: Boolean(row.is_new),
    isDiscounted: Boolean(row.is_discounted),
    inStock: Boolean(row.in_stock),
    slug: row.slug,
    isTop: Boolean(row.is_top),
    createdAt: row.created_at ?? undefined,
    brand: row.brand_name ?? "Fara brand",
    subcategorySlug: row.subcategory_slug,
    attributes: [],
  }));

  const rangeByAttribute = new Map<string, { min: number; max: number }>();
  attributeValueRows.forEach((row) => {
    const numericValue = Number(row.value);
    if (!Number.isFinite(numericValue)) return;
    const key = String(row.attributeId);
    const previous = rangeByAttribute.get(key);
    rangeByAttribute.set(key, {
      min: previous ? Math.min(previous.min, numericValue) : numericValue,
      max: previous ? Math.max(previous.max, numericValue) : numericValue,
    });
  });

  const valuesByAttribute = new Map<string, CategoryAttributeDefinition["values"]>();
  attributeValueRows.forEach((row) => {
    const key = String(row.attributeId);
    const bucket = valuesByAttribute.get(key) ?? [];
    bucket.push({
      id: String(row.id),
      label: row.label,
      value: row.value,
      slug: row.slug,
      count: row.count,
    });
    valuesByAttribute.set(key, bucket);
  });
  const attributes: CategoryAttributeDefinition[] = attributeRows
    .map((row) => ({
      id: String(row.id),
      name: row.name,
      slug: row.slug,
      valueType: row.valueType,
      values: (valuesByAttribute.get(String(row.id)) ?? []).sort((a, b) =>
        a.label.localeCompare(b.label),
      ),
      range: rangeByAttribute.get(String(row.id)),
    }))
    .filter((attribute) =>
      attribute.valueType === "number" ? Boolean(attribute.range) : attribute.values.length > 0,
    )
    .sort((a, b) => a.name.localeCompare(b.name));

  const attributesBySubcategory: Record<string, string[]> = shouldLoadAttributeFilters
    ? Object.fromEntries(subcategoryRows.map((row) => [row.slug, []]))
    : {};
  const slugBySubcategoryId = new Map(subcategoryRows.map((row) => [row.id, row.slug]));
  linkRows.forEach((row) => {
    const subcategorySlug = slugBySubcategoryId.get(row.subcategoryId);
    if (subcategorySlug) {
      attributesBySubcategory[subcategorySlug].push(String(row.attributeId));
    }
  });

  const priceRow = priceResult.rows[0];
  const minPrice = Math.max(0, Math.floor(Number(priceRow?.min_price ?? 0)));
  const maxPrice = Math.max(minPrice, Math.ceil(Number(priceRow?.max_price ?? minPrice)));
  const brands: CategoryBrandOption[] = brandResult.rows.map((row) => ({
    name: row.name,
    logoUrl: row.logo_url,
  }));

  return {
    category: {
      slug: category.slug,
      label: category.name,
      subcategories: subcategoryRows.map((row) => ({ slug: row.slug, label: row.name })),
    },
    products,
    brands,
    minPrice,
    maxPrice,
    attributes,
    attributesBySubcategory,
    serverListing: {
      query: normalizedQuery,
      totalProducts,
      totalPages,
      page: Math.min(normalizedQuery.page, totalPages),
    },
  };
};
