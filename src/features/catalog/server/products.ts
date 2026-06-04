import { and, desc, eq, ilike, inArray, isNull, ne, not, sql } from "drizzle-orm";
import { z } from "zod";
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
  subcategoriiAtribute,
  valoriAtribute,
  varianteProduse,
  varianteProduseAtribute,
} from "@/lib/db/schema";
import type {
  Product,
  ProductVariant,
  VariantaDetalii,
} from "@/features/catalog/types";
import type { HomeTopProduct } from "@/features/catalog/components/ProductCard";
import { generateSlug } from "@/lib/utils/slug";
import { buildPaginationMeta, ensurePaginatedWindow } from "@/lib/pagination";
import {
  getApprovedImageUrlValidationMessage,
  isApprovedImageUrl,
} from "@/lib/security/media-sources";
import { parseOrThrow } from "@/lib/utils/normalizers";
import {
  ATTRIBUTE_NAME_MAX_LENGTH,
  ATTRIBUTE_SLUG_MAX_LENGTH,
  ATTRIBUTE_UNIT_MAX_LENGTH,
  ATTRIBUTE_VALUE_LABEL_MAX_LENGTH,
  ATTRIBUTE_VALUE_MAX_LENGTH,
  BRAND_NAME_MAX_LENGTH,
  IMAGE_ALT_MAX_LENGTH,
  PRODUCT_DESCRIPTION_MAX_LENGTH,
  PRODUCT_META_DESCRIPTION_MAX_LENGTH,
  PRODUCT_META_TITLE_MAX_LENGTH,
  PRODUCT_NAME_MAX_LENGTH,
  PRODUCT_SLUG_MAX_LENGTH,
  VARIANT_NAME_MAX_LENGTH,
  VARIANT_SKU_MAX_LENGTH,
  VARIANT_SLUG_MAX_LENGTH,
} from "@/lib/constants/catalog-field-limits";

export type AddProductWizardData = {
  existingProducts: {
    id: string;
    name: string;
    brand: string;
    subcategory: string;
    subcategoryId: string;
    variants: {
      id: string;
      name: string;
      slug: string;
      sku: string;
      isActive: boolean;
      isNew: boolean;
      isTop: boolean;
      stock: string;
      prices: { id: string; value: string; type: "standard" | "reducere" | "promo" }[];
      images: { id: string; url: string; alt: string; isPrimary: boolean }[];
      attributes: {
        attributeId: string;
        attributeName: string;
        attributeSlug: string;
        attributeSource: "existing";
        valueId: string;
        valueLabel: string;
        valueSlug: string;
        valueSource: "existing";
        valueType: "text" | "color" | "number" | "boolean";
        isFilterable: boolean;
        isVisible: boolean;
        value: string;
      }[];
    }[];
  }[];
  categories: { id: string; name: string }[];
  subcategories: Record<string, { id: string; name: string }[]>;
  brands: { id: string; name: string; logoUrl?: string | null }[];
  attributes: {
    id: string;
    name: string;
    slug: string;
    valueType: "text" | "color" | "number" | "boolean";
    isFilterable: boolean;
    isVisible: boolean;
    values: { id: string; label: string; value: string; slug: string }[];
  }[];
  attributesBySubcategory: Record<string, string[]>;
};

type SaveWizardAttributePayload = {
  attributeId?: number;
  value?: string;
  valueId?: number;
  newAttribute?: {
    name: string;
    slug: string;
    valueType: "text" | "color" | "number" | "boolean";
    isFilterable: boolean;
    isVisible: boolean;
  };
  newValue?: {
    label: string;
    value: string;
    slug: string;
    unit?: string;
  };
};

type SaveWizardVariantPayload = {
  variantId?: number;
  name: string;
  slug: string;
  sku: string;
  isActive: boolean;
  isNew: boolean;
  isTop: boolean;
  stock: number;
  prices: { value: number; type: "standard" | "reducere" | "promo" }[];
  images: { url: string; alt: string; isPrimary: boolean }[];
  attributes: SaveWizardAttributePayload[];
};

export type SaveWizardPayload =
  | {
      mode: "existing";
      productId: number;
      variants: SaveWizardVariantPayload[];
    }
  | {
      mode: "new";
      product: {
        categoryId: number;
        name: string;
        description?: string;
        metaTitle?: string;
        metaDescription?: string;
        slug: string;
        subcategoryId?: number;
        brandName?: string;
        brandLogoUrl?: string;
      };
      variants: SaveWizardVariantPayload[];
    };

type PaginatedData<T> = {
  items: T[];
  pagination: {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
  };
};

export type AdminBrand = {
  id: string;
  name: string;
  slug: string;
  logoUrl?: string | null;
  isActive: boolean;
  productCount: number;
};

const positiveIdSchema = z.coerce.number().int().positive("ID invalid.");
const optionalPositiveIdSchema = positiveIdSchema.optional();
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const nonEmptyStringSchema = z.string().trim().min(1, "Camp obligatoriu.");
const productNameSchema = nonEmptyStringSchema.max(PRODUCT_NAME_MAX_LENGTH);
const variantNameSchema = nonEmptyStringSchema.max(VARIANT_NAME_MAX_LENGTH);
const productSlugSchema = nonEmptyStringSchema.max(PRODUCT_SLUG_MAX_LENGTH).regex(slugPattern);
const variantSlugSchema = nonEmptyStringSchema.max(VARIANT_SLUG_MAX_LENGTH).regex(slugPattern);
const skuSchema = nonEmptyStringSchema.max(VARIANT_SKU_MAX_LENGTH);
const metaTitleSchema = z.string().trim().max(PRODUCT_META_TITLE_MAX_LENGTH).optional();
const metaDescriptionSchema = z.string().trim().max(PRODUCT_META_DESCRIPTION_MAX_LENGTH).optional();
const descriptionSchema = z.string().trim().max(PRODUCT_DESCRIPTION_MAX_LENGTH).optional();
const brandNameSchema = z.string().trim().max(BRAND_NAME_MAX_LENGTH).optional();
const brandLogoUrlSchema = z
  .string()
  .trim()
  .url("URL-ul logo-ului este invalid.")
  .max(2048, "URL-ul logo-ului este prea lung.")
  .refine(isApprovedImageUrl, getApprovedImageUrlValidationMessage())
  .optional();
const altSchema = nonEmptyStringSchema.max(IMAGE_ALT_MAX_LENGTH);
const currencySchema = nonEmptyStringSchema.max(10);
const attributeNameSchema = nonEmptyStringSchema.max(ATTRIBUTE_NAME_MAX_LENGTH);
const attributeSlugSchema = nonEmptyStringSchema.max(ATTRIBUTE_SLUG_MAX_LENGTH).regex(slugPattern);
const attributeValueLabelSchema = nonEmptyStringSchema.max(ATTRIBUTE_VALUE_LABEL_MAX_LENGTH);
const attributeValueSchema = nonEmptyStringSchema.max(ATTRIBUTE_VALUE_MAX_LENGTH);
const attributeUnitSchema = z.string().trim().max(ATTRIBUTE_UNIT_MAX_LENGTH).optional();
const attributeValueSlugSchema = nonEmptyStringSchema.max(ATTRIBUTE_SLUG_MAX_LENGTH).regex(slugPattern);
const priceValueSchema = z.coerce.number().positive().max(9999999999.99);
const stockNoteSchema = z.string().trim().optional();
const imageUrlSchema = z
  .string()
  .trim()
  .url("URL-ul imaginii este invalid.")
  .max(2048, "URL-ul imaginii este prea lung.")
  .refine(isApprovedImageUrl, getApprovedImageUrlValidationMessage());
const MAX_WIZARD_VARIANTS = 50;
const MAX_VARIANT_PRICES = 5;
const MAX_VARIANT_IMAGES = 20;
const MAX_VARIANT_ATTRIBUTES = 50;
const paginationInputSchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  pageSize: z.coerce.number().int().positive().optional(),
});
const saveWizardPayloadSchema = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("existing"),
    productId: positiveIdSchema,
    variants: z
      .array(
        z.object({
          variantId: optionalPositiveIdSchema,
          name: variantNameSchema,
          slug: variantSlugSchema,
          sku: skuSchema,
          isActive: z.boolean(),
          isNew: z.boolean(),
          isTop: z.boolean(),
          stock: z.coerce.number().int().min(0),
          prices: z
            .array(
              z.object({
                value: priceValueSchema,
                type: z.enum(["standard", "reducere", "promo"]),
              }),
            )
            .min(1)
            .max(MAX_VARIANT_PRICES),
          images: z
            .array(
            z.object({
              url: imageUrlSchema,
              alt: altSchema,
              isPrimary: z.boolean(),
            }),
            )
            .max(MAX_VARIANT_IMAGES),
          attributes: z
            .array(
            z.object({
              attributeId: optionalPositiveIdSchema,
              value: z.string().optional(),
              valueId: optionalPositiveIdSchema,
              newAttribute: z
                .object({
                  name: attributeNameSchema,
                  slug: attributeSlugSchema,
                  valueType: z.enum(["text", "color", "number", "boolean"]),
                  isFilterable: z.boolean(),
                  isVisible: z.boolean(),
                })
                .optional(),
              newValue: z
                .object({
                  label: attributeValueLabelSchema,
                  value: attributeValueSchema,
                  slug: attributeValueSlugSchema,
                  unit: attributeUnitSchema,
                })
                .optional(),
            }),
            )
            .max(MAX_VARIANT_ATTRIBUTES),
        }),
      )
      .min(1)
      .max(MAX_WIZARD_VARIANTS),
  }),
  z.object({
    mode: z.literal("new"),
    product: z.object({
      categoryId: positiveIdSchema,
      name: productNameSchema,
      description: descriptionSchema,
      metaTitle: metaTitleSchema,
      metaDescription: metaDescriptionSchema,
      slug: productSlugSchema,
      subcategoryId: optionalPositiveIdSchema,
      brandName: brandNameSchema,
      brandLogoUrl: brandLogoUrlSchema,
    }),
    variants: z
      .array(
        z.object({
          variantId: optionalPositiveIdSchema,
          name: variantNameSchema,
          slug: variantSlugSchema,
          sku: skuSchema,
          isActive: z.boolean(),
          isNew: z.boolean(),
          isTop: z.boolean(),
          stock: z.coerce.number().int().min(0),
          prices: z
            .array(
              z.object({
                value: priceValueSchema,
                type: z.enum(["standard", "reducere", "promo"]),
              }),
            )
            .min(1)
            .max(MAX_VARIANT_PRICES),
          images: z
            .array(
            z.object({
              url: imageUrlSchema,
              alt: altSchema,
              isPrimary: z.boolean(),
            }),
            )
            .max(MAX_VARIANT_IMAGES),
          attributes: z
            .array(
            z.object({
              attributeId: optionalPositiveIdSchema,
              value: z.string().optional(),
              valueId: optionalPositiveIdSchema,
              newAttribute: z
                .object({
                  name: attributeNameSchema,
                  slug: attributeSlugSchema,
                  valueType: z.enum(["text", "color", "number", "boolean"]),
                  isFilterable: z.boolean(),
                  isVisible: z.boolean(),
                })
                .optional(),
              newValue: z
                .object({
                  label: attributeValueLabelSchema,
                  value: attributeValueSchema,
                  slug: attributeValueSlugSchema,
                  unit: attributeUnitSchema,
                })
                .optional(),
            }),
            )
            .max(MAX_VARIANT_ATTRIBUTES),
        }),
      )
      .min(1)
      .max(MAX_WIZARD_VARIANTS),
  }),
]);
const updateProductBasicSchema = z.object({
  productId: positiveIdSchema,
  categoryId: positiveIdSchema,
  subcategoryId: optionalPositiveIdSchema,
  name: productNameSchema,
  slug: productSlugSchema,
  description: descriptionSchema,
  metaTitle: metaTitleSchema,
  metaDescription: metaDescriptionSchema,
});
const updateVariantMetaSchema = z.object({
  variantId: positiveIdSchema,
  name: variantNameSchema,
  slug: variantSlugSchema,
  sku: skuSchema,
  isActive: z.boolean(),
  isNew: z.boolean(),
  isTop: z.boolean(),
});
const saveVariantPriceSchema = z.object({
  variantId: positiveIdSchema,
  priceId: optionalPositiveIdSchema,
  tip: z.enum(["standard", "reducere", "promo"]),
  valoare: priceValueSchema,
  valuta: currencySchema,
  validDin: nonEmptyStringSchema,
  validPana: z.string().optional(),
});
const adjustVariantStockSchema = z.object({
  variantId: positiveIdSchema,
  delta: z.coerce.number().int().refine((value) => value !== 0),
  motiv: z.enum(["manual", "comanda", "retur", "import"]),
  nota: stockNoteSchema,
});
const saveVariantImageSchema = z.object({
  variantId: positiveIdSchema,
  imageId: optionalPositiveIdSchema,
  url: imageUrlSchema,
  alt: altSchema,
  isPrimary: z.boolean(),
});
const saveVariantAttributeSchema = z.object({
  variantId: positiveIdSchema,
  linkId: optionalPositiveIdSchema,
  attributeId: optionalPositiveIdSchema,
  valueId: optionalPositiveIdSchema,
  newAttribute: z
    .object({
      name: attributeNameSchema,
      slug: attributeSlugSchema,
      valueType: z.enum(["text", "color", "number", "boolean"]),
      isFilterable: z.boolean(),
      isVisible: z.boolean(),
    })
    .optional(),
  newValue: z
    .object({
      label: attributeValueLabelSchema,
      value: attributeValueSchema,
      slug: attributeValueSlugSchema,
      unit: attributeUnitSchema,
    })
    .optional(),
});

const parseNumeric = (value: unknown, fallback = 0) => {
  if (typeof value === "number") return value;
  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
  }
  return fallback;
};

const nowIso = () => new Date().toISOString();

const prettifySlug = (value: string) =>
  value
    .split("-")
    .filter(Boolean)
    .map((token) => token.charAt(0).toUpperCase() + token.slice(1))
    .join(" ");

const getActivePriceValue = (
  priceRows: {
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
  const candidates = priceRows
    .filter((row) => {
      const start = new Date(row.validDin ?? 0).getTime();
      const end = row.validPana ? new Date(row.validPana).getTime() : Infinity;
      return start <= now && now <= end;
    })
    .sort((a, b) => {
      const byPriority = (priority[b.tip] ?? 0) - (priority[a.tip] ?? 0);
      if (byPriority !== 0) return byPriority;
      const byValidFrom =
        new Date(b.validDin ?? 0).getTime() -
        new Date(a.validDin ?? 0).getTime();
      if (byValidFrom !== 0) return byValidFrom;
      return (
        new Date(b.createdAt ?? b.validDin ?? 0).getTime() -
        new Date(a.createdAt ?? a.validDin ?? 0).getTime()
      );
    });

  return parseNumeric(candidates[0]?.valoare, 0);
};

const ensureUniqueProductSlug = async (slug: string, excludeId?: number) => {
  const [row] = await db
    .select({ id: produse.id })
    .from(produse)
    .where(
      and(
        eq(produse.slug, slug),
        isNull(produse.deletedAt),
        excludeId ? ne(produse.id, excludeId) : sql`true`,
      ),
    )
    .limit(1);
  if (row) {
    throw new Error("Slug-ul produsului este deja folosit.");
  }
};

const ensureUniqueBrand = async ({
  name,
  slug,
  excludeId,
}: {
  name: string;
  slug: string;
  excludeId?: number;
}) => {
  const [nameRow] = await db
    .select({ id: branduri.id })
    .from(branduri)
    .where(
      and(
        eq(branduri.nume, name),
        isNull(branduri.deletedAt),
        excludeId ? ne(branduri.id, excludeId) : sql`true`,
      ),
    )
    .limit(1);
  if (nameRow) {
    throw new Error("Exista deja un brand activ cu acest nume.");
  }

  const [slugRow] = await db
    .select({ id: branduri.id })
    .from(branduri)
    .where(
      and(
        eq(branduri.slug, slug),
        isNull(branduri.deletedAt),
        excludeId ? ne(branduri.id, excludeId) : sql`true`,
      ),
    )
    .limit(1);
  if (slugRow) {
    throw new Error("Slug-ul brandului este deja folosit.");
  }
};

const ensureUniqueVariantIdentity = async ({
  slug,
  sku,
  excludeId,
}: {
  slug: string;
  sku: string;
  excludeId?: number;
}) => {
  const [slugRow] = await db
    .select({ id: varianteProduse.id })
    .from(varianteProduse)
    .where(
      and(
        eq(varianteProduse.slug, slug),
        isNull(varianteProduse.deletedAt),
        excludeId ? ne(varianteProduse.id, excludeId) : sql`true`,
      ),
    )
    .limit(1);
  if (slugRow) {
    throw new Error("Slug-ul variantei este deja folosit.");
  }

  if (!sku) return;

  const [skuRow] = await db
    .select({ id: varianteProduse.id })
    .from(varianteProduse)
    .where(
      and(
        eq(varianteProduse.sku, sku),
        isNull(varianteProduse.deletedAt),
        excludeId ? ne(varianteProduse.id, excludeId) : sql`true`,
      ),
    )
    .limit(1);
  if (skuRow) {
    throw new Error("SKU-ul variantei este deja folosit.");
  }
};

type BrandClient = Pick<typeof db, "select" | "insert" | "update">;

const ensureBrand = async (
  client: BrandClient,
  brandName?: string,
  brandLogoUrl?: string,
) => {
  const normalized = brandName?.trim();
  if (!normalized) return null;

  const lowerName = normalized.toLowerCase();
  const existing = await client
    .select({ id: branduri.id, nume: branduri.nume, logoUrl: branduri.logoUrl })
    .from(branduri)
    .where(isNull(branduri.deletedAt));
  const match = (
    existing as { id: number; nume: string; logoUrl: string | null }[]
  ).find(
    (row: { id: number; nume: string; logoUrl: string | null }) =>
      row.nume.toLowerCase() === lowerName,
  );
  if (match) {
    if (!match.logoUrl && brandLogoUrl?.trim()) {
      await client
        .update(branduri)
        .set({ logoUrl: brandLogoUrl.trim() })
        .where(eq(branduri.id, match.id));
    }
    return match.id;
  }

  const baseSlug = generateSlug(normalized) || "brand";
  let slug = baseSlug;
  let suffix = 1;
  let shouldCheckNext = true;
  while (shouldCheckNext) {
    const [existingSlug] = await client
      .select({ id: branduri.id })
      .from(branduri)
      .where(and(eq(branduri.slug, slug), isNull(branduri.deletedAt)))
      .limit(1);
    if (!existingSlug) {
      shouldCheckNext = false;
      continue;
    }
    suffix += 1;
    slug = `${baseSlug}-${suffix}`;
  }

  const [created] = await client
    .insert(branduri)
    .values({
      nume: normalized,
      slug,
      logoUrl: brandLogoUrl?.trim() || null,
    })
    .returning({ id: branduri.id });

  if (!created) {
    throw new Error("Nu s-a putut crea brandul.");
  }

  return created.id;
};

const mapVariantRows = ({
  variantRows,
  stockRows,
  imageRows,
  priceRows,
}: {
  variantRows: {
    id: number;
    produsId: number;
    nume: string;
    slug: string;
    sku: string | null;
    deletedAt: string | null;
    createdAt: string | null;
  }[];
  stockRows: {
    variantaProdusId: number;
    stocActual: number;
    createdAt: string | null;
  }[];
  imageRows: {
    variantaProdusId: number;
    url: string;
  }[];
  priceRows: {
    variantaProdusId: number;
    tip: "standard" | "reducere" | "promo";
    valoare: string | number;
    validDin: string | null;
    validPana: string | null;
    createdAt: string | null;
  }[];
}) => {
  const latestStockByVariant = new Map<number, number>();
  stockRows
    .sort(
      (a, b) =>
        new Date(b.createdAt ?? 0).getTime() -
        new Date(a.createdAt ?? 0).getTime(),
    )
    .forEach((row) => {
      if (!latestStockByVariant.has(row.variantaProdusId)) {
        latestStockByVariant.set(row.variantaProdusId, row.stocActual);
      }
    });

  const imageByVariant = new Map<number, string>();
  imageRows.forEach((row) => {
    if (!imageByVariant.has(row.variantaProdusId)) {
      imageByVariant.set(row.variantaProdusId, row.url);
    }
  });

  const pricesByVariant = new Map<number, typeof priceRows>();
  priceRows.forEach((row) => {
    const bucket = pricesByVariant.get(row.variantaProdusId) ?? [];
    bucket.push(row);
    pricesByVariant.set(row.variantaProdusId, bucket);
  });

  const variantsByProduct = new Map<number, ProductVariant[]>();
  variantRows.forEach((row) => {
    const bucket = variantsByProduct.get(row.produsId) ?? [];
    const variantPrices = pricesByVariant.get(row.id) ?? [];
    bucket.push({
      id: String(row.id),
      dbId: row.id,
      image: imageByVariant.get(row.id) ?? "",
      name: row.nume,
      slug: row.slug,
      stock: latestStockByVariant.get(row.id) ?? 0,
      price: getActivePriceValue(variantPrices),
      sku: row.sku ?? "—",
      status: row.deletedAt ? "Inactiv" : "Activ",
    });
    variantsByProduct.set(row.produsId, bucket);
  });

  return variantsByProduct;
};

const buildProductsFromRows = async (
  productRows: {
    id: number;
    slug: string;
    nume: string;
    descriere: string | null;
    metaTitle: string | null;
    metaDescription: string | null;
    deletedAt: string | null;
    categoryId: number | null;
    categoryName: string | null;
    subcategoryId: number | null;
    subcategoryName: string | null;
    brandName: string | null;
  }[],
): Promise<Product[]> => {
  if (productRows.length === 0) return [];

  const productIds = productRows.map((row) => row.id);

  const variantRows = await db
    .select({
      id: varianteProduse.id,
      produsId: varianteProduse.produsId,
      nume: varianteProduse.nume,
      slug: varianteProduse.slug,
      sku: varianteProduse.sku,
      deletedAt: varianteProduse.deletedAt,
      createdAt: varianteProduse.createdAt,
    })
    .from(varianteProduse)
    .where(
      inArray(varianteProduse.produsId, productIds),
    );

  const variantIds = variantRows.map((row) => row.id);
  const [stockRows, imageRows, priceRows] = variantIds.length
    ? await Promise.all([
        db
          .select({
            variantaProdusId: administrareStock.variantaProdusId,
            stocActual: administrareStock.stocActual,
            createdAt: administrareStock.createdAt,
          })
          .from(administrareStock)
          .where(inArray(administrareStock.variantaProdusId, variantIds)),
        db
          .select({
            variantaProdusId: imaginiProduse.variantaProdusId,
            url: imaginiProduse.url,
          })
          .from(imaginiProduse)
          .where(inArray(imaginiProduse.variantaProdusId, variantIds))
          .orderBy(
            desc(imaginiProduse.estePrincipala),
            desc(imaginiProduse.createdAt),
          ),
        db
          .select({
            variantaProdusId: preturi.variantaProdusId,
            tip: preturi.tip,
            valoare: preturi.valoare,
            validDin: preturi.validDin,
            validPana: preturi.validPana,
            createdAt: preturi.createdAt,
          })
          .from(preturi)
          .where(inArray(preturi.variantaProdusId, variantIds)),
      ])
    : [[], [], []];

  const variantsByProduct = mapVariantRows({
    variantRows,
    stockRows,
    imageRows,
    priceRows,
  });

  return productRows.map((row) => ({
    id: String(row.id),
    dbId: row.id,
    name: row.nume,
    slug: row.slug,
    description: row.descriere ?? undefined,
    metaTitle: row.metaTitle ?? undefined,
    metaDescription: row.metaDescription ?? undefined,
    category: row.categoryName ?? "Fara categorie",
    categoryId: String(row.categoryId ?? ""),
    subcategory: row.subcategoryName ?? "Fara subcategorie",
    subcategoryId: String(row.subcategoryId ?? ""),
    brand: row.brandName ?? "Fara brand",
    status: row.deletedAt ? "Inactiv" : "Activ",
    variants: variantsByProduct.get(row.id) ?? [],
  }));
};

export const getProductsListData = async (): Promise<Product[]> => {
  const productRows = await db
    .select({
      id: produse.id,
      slug: produse.slug,
      nume: produse.nume,
      descriere: produse.descriere,
      metaTitle: produse.metaTitle,
      metaDescription: produse.metaDescription,
      deletedAt: produse.deletedAt,
      categoryId: produse.categorieId,
      categoryName: categorii.nume,
      subcategoryId: subcategorii.id,
      subcategoryName: subcategorii.nume,
      brandName: branduri.nume,
    })
    .from(produse)
    .leftJoin(
      subcategorii,
      and(
        eq(subcategorii.id, produse.subcategorieId),
        isNull(subcategorii.deletedAt),
      ),
    )
    .leftJoin(
      categorii,
      and(eq(categorii.id, produse.categorieId), isNull(categorii.deletedAt)),
    )
    .leftJoin(branduri, eq(branduri.id, produse.brandId))
    .orderBy(desc(produse.createdAt));

  return buildProductsFromRows(productRows);
};

export const getAdminBrandsData = async (): Promise<AdminBrand[]> => {
  const rows = await db
    .select({
      id: branduri.id,
      name: branduri.nume,
      slug: branduri.slug,
      logoUrl: branduri.logoUrl,
      deletedAt: branduri.deletedAt,
      productCount: sql<number>`count(${produse.id})`,
    })
    .from(branduri)
    .leftJoin(
      produse,
      and(eq(produse.brandId, branduri.id), isNull(produse.deletedAt)),
    )
    .groupBy(branduri.id)
    .orderBy(branduri.nume);

  return rows.map((row) => ({
    id: String(row.id),
    name: row.name,
    slug: row.slug,
    logoUrl: row.logoUrl,
    isActive: !row.deletedAt,
    productCount: Number(row.productCount ?? 0),
  }));
};

export const createBrand = async (payload: {
  name: string;
  slug: string;
  logoUrl?: string;
}) => {
  const name = payload.name.trim();
  const slug = payload.slug.trim();
  await ensureUniqueBrand({ name, slug });

  const [created] = await db
    .insert(branduri)
    .values({
      nume: name,
      slug,
      logoUrl: payload.logoUrl?.trim() || null,
    })
    .returning({ id: branduri.id });

  if (!created) {
    throw new Error("Brandul nu a putut fi creat.");
  }

  return { id: created.id };
};

export const updateBrand = async (payload: {
  brandId: number;
  name: string;
  slug: string;
  logoUrl?: string;
}) => {
  const name = payload.name.trim();
  const slug = payload.slug.trim();
  await ensureUniqueBrand({ name, slug, excludeId: payload.brandId });

  const [updated] = await db
    .update(branduri)
    .set({
      nume: name,
      slug,
      logoUrl: payload.logoUrl?.trim() || null,
    })
    .where(eq(branduri.id, payload.brandId))
    .returning({ id: branduri.id });

  if (!updated) {
    throw new Error("Brandul nu a putut fi actualizat.");
  }

  return { id: updated.id };
};

export const softDeleteBrand = async (brandId: number) => {
  const [updated] = await db
    .update(branduri)
    .set({ deletedAt: nowIso() })
    .where(and(eq(branduri.id, brandId), isNull(branduri.deletedAt)))
    .returning({ id: branduri.id });

  if (!updated) {
    throw new Error("Brandul nu a putut fi dezactivat.");
  }

  return { id: updated.id };
};

export const restoreBrand = async (brandId: number) => {
  const [brandRow] = await db
    .select({ id: branduri.id, nume: branduri.nume, slug: branduri.slug })
    .from(branduri)
    .where(eq(branduri.id, brandId))
    .limit(1);

  if (!brandRow) {
    throw new Error("Brandul nu exista.");
  }

  await ensureUniqueBrand({
    name: brandRow.nume,
    slug: brandRow.slug,
    excludeId: brandId,
  });

  const [updated] = await db
    .update(branduri)
    .set({ deletedAt: null })
    .where(eq(branduri.id, brandId))
    .returning({ id: branduri.id });

  if (!updated) {
    throw new Error("Brandul nu a putut fi restaurat.");
  }

  return { id: updated.id };
};

export const hardDeleteBrand = async (brandId: number) => {
  try {
    const [deleted] = await db
      .delete(branduri)
      .where(and(eq(branduri.id, brandId), sql`${branduri.deletedAt} is not null`))
      .returning({ id: branduri.id });

    if (!deleted) {
      throw new Error(
        "Brandul trebuie sa fie dezactivat inainte de stergerea definitiva.",
      );
    }

    return { id: deleted.id };
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: string }).code === "23503"
    ) {
      throw new Error(
        "Brandul nu poate fi sters definitiv deoarece este folosit de produse existente.",
      );
    }

    throw error;
  }
};

export const getProductsListPageData = async ({
  page = 1,
  pageSize = 10,
  categoryId,
  subcategoryId,
  brandId,
  search,
}: {
  page?: number;
  pageSize?: number;
  categoryId?: number;
  subcategoryId?: number;
  brandId?: number;
  search?: string;
} = {}): Promise<
  PaginatedData<Product> & {
    categories: { id: string; name: string }[];
    subcategories: Record<string, { id: string; name: string }[]>;
    brands: { id: string; name: string }[];
  }
> => {
  const input = parseOrThrow(paginationInputSchema, { page, pageSize });

  const filterConditions = [
    categoryId ? eq(produse.categorieId, categoryId) : undefined,
    subcategoryId ? eq(produse.subcategorieId, subcategoryId) : undefined,
    brandId ? eq(produse.brandId, brandId) : undefined,
    search && search.trim()
      ? ilike(produse.nume, `%${search.trim()}%`)
      : undefined,
  ].filter((c): c is NonNullable<typeof c> => c !== undefined);
  const whereClause =
    filterConditions.length > 0 ? and(...filterConditions) : undefined;

  const [countRow] = await db
    .select({ total: sql<number>`count(*)` })
    .from(produse)
    .where(whereClause);
  const totalItems = Number(countRow?.total ?? 0);
  const pagination = buildPaginationMeta({
    page: input.page,
    pageSize: input.pageSize,
    totalItems,
  });

  const [productRows, categoriesRows, subcategoriesRows, brandsRows] =
    await Promise.all([
    db
      .select({
        id: produse.id,
        slug: produse.slug,
        nume: produse.nume,
        descriere: produse.descriere,
        metaTitle: produse.metaTitle,
        metaDescription: produse.metaDescription,
        deletedAt: produse.deletedAt,
        categoryId: produse.categorieId,
        categoryName: categorii.nume,
        subcategoryId: subcategorii.id,
        subcategoryName: subcategorii.nume,
        brandName: branduri.nume,
      })
      .from(produse)
      .leftJoin(
        subcategorii,
        and(
          eq(subcategorii.id, produse.subcategorieId),
          isNull(subcategorii.deletedAt),
        ),
      )
      .leftJoin(
        categorii,
        and(eq(categorii.id, produse.categorieId), isNull(categorii.deletedAt)),
      )
      .leftJoin(branduri, eq(branduri.id, produse.brandId))
      .where(whereClause)
      .orderBy(desc(produse.createdAt))
      .limit(pagination.pageSize)
      .offset(pagination.offset),
    db
      .select({ id: categorii.id, name: categorii.nume })
      .from(categorii)
      .where(isNull(categorii.deletedAt))
      .orderBy(categorii.nume),
    db
      .select({
        id: subcategorii.id,
        name: subcategorii.nume,
        categoryId: subcategorii.categorieId,
      })
      .from(subcategorii)
      .where(isNull(subcategorii.deletedAt))
      .orderBy(subcategorii.nume),
    db
      .select({ id: branduri.id, name: branduri.nume })
      .from(branduri)
      .where(isNull(branduri.deletedAt))
      .orderBy(branduri.nume),
  ]);

  const items = ensurePaginatedWindow(
    await buildProductsFromRows(productRows),
    pagination,
  );
  const subcategories = subcategoriesRows.reduce<
    Record<string, { id: string; name: string }[]>
  >((acc, row) => {
    const key = String(row.categoryId);
    const bucket = acc[key] ?? [];
    bucket.push({ id: String(row.id), name: row.name });
    acc[key] = bucket;
    return acc;
  }, {});

  return {
    items,
    categories: categoriesRows.map((row) => ({
      id: String(row.id),
      name: row.name,
    })),
    subcategories,
    brands: brandsRows.map((row) => ({
      id: String(row.id),
      name: row.name,
    })),
    pagination: {
      page: pagination.page,
      pageSize: pagination.pageSize,
      totalItems: pagination.totalItems,
      totalPages: pagination.totalPages,
    },
  };
};

export const getAddProductWizardData =
  async (): Promise<AddProductWizardData> => {
    const [
      existingProductsRows,
      existingVariantsRows,
      categoriesRows,
      subcategoriesRows,
      brandsRows,
      attributesRows,
      valueRows,
      subcategoryAttributeRows,
    ] = await Promise.all([
      db
        .select({
          id: produse.id,
          name: produse.nume,
          brandName: branduri.nume,
          subcategoryName: subcategorii.nume,
          subcategoryId: subcategorii.id,
        })
        .from(produse)
        .leftJoin(branduri, eq(branduri.id, produse.brandId))
        .leftJoin(
          subcategorii,
          and(
            eq(subcategorii.id, produse.subcategorieId),
            isNull(subcategorii.deletedAt),
          ),
        )
        .where(isNull(produse.deletedAt))
        .orderBy(produse.nume),
      db
        .select({
          productId: varianteProduse.produsId,
          id: varianteProduse.id,
          name: varianteProduse.nume,
          slug: varianteProduse.slug,
          sku: varianteProduse.sku,
          isNew: varianteProduse.esteNou,
          isTop: varianteProduse.esteTop,
          deletedAt: varianteProduse.deletedAt,
        })
        .from(varianteProduse)
        .innerJoin(produse, eq(produse.id, varianteProduse.produsId))
        .where(isNull(produse.deletedAt))
        .orderBy(varianteProduse.nume),
      db
        .select({ id: categorii.id, name: categorii.nume })
        .from(categorii)
        .where(isNull(categorii.deletedAt))
        .orderBy(categorii.nume),
      db
        .select({
          id: subcategorii.id,
          name: subcategorii.nume,
          categoryId: subcategorii.categorieId,
        })
        .from(subcategorii)
        .where(isNull(subcategorii.deletedAt))
        .orderBy(subcategorii.nume),
      db
        .select({ id: branduri.id, name: branduri.nume, logoUrl: branduri.logoUrl })
        .from(branduri)
        .where(isNull(branduri.deletedAt))
        .orderBy(branduri.nume),
      db
        .select({
          id: atribute.id,
          name: atribute.nume,
          slug: atribute.slug,
          valueType: atribute.tipValoare,
          isFilterable: atribute.esteFiltrabil,
          isVisible: atribute.esteVizibil,
        })
        .from(atribute)
        .where(isNull(atribute.deletedAt))
        .orderBy(atribute.nume),
      db
        .select({
          id: valoriAtribute.id,
          attributeId: valoriAtribute.atributId,
          label: valoriAtribute.eticheta,
          value: valoriAtribute.valoare,
          slug: valoriAtribute.slug,
        })
        .from(valoriAtribute)
        .where(isNull(valoriAtribute.deletedAt))
        .orderBy(valoriAtribute.valoare),
      db
        .select({
          subcategoryId: subcategoriiAtribute.subcategorieId,
          attributeId: subcategoriiAtribute.atributId,
        })
        .from(subcategoriiAtribute),
    ]);

    const valuesByAttribute = new Map<
      number,
      { id: string; label: string; value: string; slug: string }[]
    >();
    valueRows.forEach((row) => {
      const bucket = valuesByAttribute.get(row.attributeId) ?? [];
      bucket.push({
        id: String(row.id),
        label: row.label,
        value: row.value,
        slug: row.slug,
      });
      valuesByAttribute.set(row.attributeId, bucket);
    });

    const subcategoriesMap = subcategoriesRows.reduce<
      Record<string, { id: string; name: string }[]>
    >((acc, row) => {
      const key = String(row.categoryId);
      const bucket = acc[key] ?? [];
      bucket.push({ id: String(row.id), name: row.name });
      acc[key] = bucket;
      return acc;
    }, {});

    const attributesBySubcategory = subcategoryAttributeRows.reduce<
      Record<string, string[]>
    >((acc, row) => {
      const key = String(row.subcategoryId);
      const bucket = acc[key] ?? [];
      bucket.push(String(row.attributeId));
      acc[key] = bucket;
      return acc;
    }, {});

    const existingVariantIds = existingVariantsRows.map((row) => row.id);
    const [existingVariantPriceRows, existingVariantStockRows, existingVariantImageRows, existingVariantAttributeRows] =
      existingVariantIds.length > 0
        ? await Promise.all([
            db
              .select({
                variantId: preturi.variantaProdusId,
                value: preturi.valoare,
                type: preturi.tip,
                validDin: preturi.validDin,
                validPana: preturi.validPana,
                createdAt: preturi.createdAt,
              })
              .from(preturi)
              .where(inArray(preturi.variantaProdusId, existingVariantIds))
              .orderBy(desc(preturi.validDin), desc(preturi.createdAt)),
            db
              .select({
                variantId: administrareStock.variantaProdusId,
                currentStock: administrareStock.stocActual,
                createdAt: administrareStock.createdAt,
              })
              .from(administrareStock)
              .where(inArray(administrareStock.variantaProdusId, existingVariantIds))
              .orderBy(desc(administrareStock.createdAt)),
            db
              .select({
                id: imaginiProduse.id,
                variantId: imaginiProduse.variantaProdusId,
                url: imaginiProduse.url,
                alt: imaginiProduse.alt,
                isPrimary: imaginiProduse.estePrincipala,
                createdAt: imaginiProduse.createdAt,
              })
              .from(imaginiProduse)
              .where(inArray(imaginiProduse.variantaProdusId, existingVariantIds))
              .orderBy(desc(imaginiProduse.estePrincipala), desc(imaginiProduse.createdAt)),
            db
              .select({
                variantId: varianteProduseAtribute.variantaProdusId,
                attributeId: atribute.id,
                attributeName: atribute.nume,
                attributeSlug: atribute.slug,
                valueType: atribute.tipValoare,
                isFilterable: atribute.esteFiltrabil,
                isVisible: atribute.esteVizibil,
                valueId: valoriAtribute.id,
                valueLabel: valoriAtribute.eticheta,
                value: valoriAtribute.valoare,
                valueSlug: valoriAtribute.slug,
              })
              .from(varianteProduseAtribute)
              .innerJoin(atribute, eq(atribute.id, varianteProduseAtribute.atributId))
              .innerJoin(
                valoriAtribute,
                eq(valoriAtribute.id, varianteProduseAtribute.valoareAtributId),
              )
              .where(inArray(varianteProduseAtribute.variantaProdusId, existingVariantIds)),
          ])
        : [[], [], [], []];

    const nowMs = Date.now();
    const pricesByVariant = new Map<
      number,
      { id: string; value: string; type: "standard" | "reducere" | "promo" }[]
    >();
    const processedPriceTypeByVariant = new Set<string>();
    existingVariantPriceRows.forEach((row) => {
      const startMs = new Date(row.validDin ?? 0).getTime();
      const endMs = row.validPana ? new Date(row.validPana).getTime() : Infinity;
      if (startMs > nowMs || endMs < nowMs) return;

      const dedupeKey = `${row.variantId}:${row.type}`;
      if (processedPriceTypeByVariant.has(dedupeKey)) return;
      processedPriceTypeByVariant.add(dedupeKey);

      const bucket = pricesByVariant.get(row.variantId) ?? [];
      bucket.push({
        id: `existing-price-${row.variantId}-${row.type}`,
        value: String(row.value ?? ""),
        type: row.type,
      });
      pricesByVariant.set(row.variantId, bucket);
    });

    const stockByVariant = new Map<number, string>();
    existingVariantStockRows.forEach((row) => {
      if (stockByVariant.has(row.variantId)) return;
      stockByVariant.set(row.variantId, String(row.currentStock ?? 0));
    });

    const imagesByVariant = new Map<
      number,
      { id: string; url: string; alt: string; isPrimary: boolean }[]
    >();
    existingVariantImageRows.forEach((row, index) => {
      const bucket = imagesByVariant.get(row.variantId) ?? [];
      bucket.push({
        id: `existing-image-${row.id ?? `${row.variantId}-${index}`}`,
        url: row.url,
        alt: row.alt,
        isPrimary: !!row.isPrimary,
      });
      imagesByVariant.set(row.variantId, bucket);
    });

    const attributesByVariant = new Map<
      number,
      AddProductWizardData["existingProducts"][number]["variants"][number]["attributes"]
    >();
    existingVariantAttributeRows.forEach((row) => {
      const bucket = attributesByVariant.get(row.variantId) ?? [];
      bucket.push({
        attributeId: String(row.attributeId),
        attributeName: row.attributeName,
        attributeSlug: row.attributeSlug,
        attributeSource: "existing",
        valueId: String(row.valueId),
        valueLabel: row.valueLabel,
        valueSlug: row.valueSlug,
        valueSource: "existing",
        valueType: row.valueType,
        isFilterable: row.isFilterable ?? true,
        isVisible: row.isVisible ?? true,
        value: row.value,
      });
      attributesByVariant.set(row.variantId, bucket);
    });

    const variantsByProduct = existingVariantsRows.reduce<
      Record<string, AddProductWizardData["existingProducts"][number]["variants"]>
    >((acc, row) => {
      const key = String(row.productId);
      const bucket = acc[key] ?? [];
      const variantPrices = pricesByVariant.get(row.id) ?? [];
      bucket.push({
        id: String(row.id),
        name: row.name,
        slug: row.slug,
        sku: row.sku ?? "",
        isActive: !row.deletedAt,
        isNew: row.isNew ?? false,
        isTop: row.isTop ?? false,
        stock: stockByVariant.get(row.id) ?? "0",
        prices:
          variantPrices.length > 0
            ? variantPrices
            : [{ id: `existing-price-${row.id}-standard`, value: "", type: "standard" }],
        images: imagesByVariant.get(row.id) ?? [],
        attributes: attributesByVariant.get(row.id) ?? [],
      });
      acc[key] = bucket;
      return acc;
    }, {});

    return {
      existingProducts: existingProductsRows.map((row) => ({
        id: String(row.id),
        name: row.name,
        brand: row.brandName ?? "Fara brand",
        subcategory: row.subcategoryName ?? "Fara subcategorie",
        subcategoryId: String(row.subcategoryId ?? ""),
        variants: variantsByProduct[String(row.id)] ?? [],
      })),
      categories: categoriesRows.map((row) => ({
        id: String(row.id),
        name: row.name,
      })),
      subcategories: subcategoriesMap,
      brands: brandsRows.map((row) => ({
        id: String(row.id),
        name: row.name,
        logoUrl: row.logoUrl,
      })),
      attributes: attributesRows.map((row) => ({
        id: String(row.id),
        name: row.name,
        slug: row.slug,
        valueType: row.valueType,
        isFilterable: row.isFilterable ?? true,
        isVisible: row.isVisible ?? true,
        values: valuesByAttribute.get(row.id) ?? [],
      })),
      attributesBySubcategory,
    };
  };

export const saveWizardProduct = async (payload: SaveWizardPayload) => {
  const input = parseOrThrow(saveWizardPayloadSchema, payload);
  if (input.variants.length === 0) {
    throw new Error("Adauga cel putin o varianta.");
  }

  return db.transaction(async (tx) => {
    let productId: number;
    let productSubcategoryId: number | null;

    if (input.mode === "existing") {
      const [productRow] = await tx
        .select({
          id: produse.id,
          subcategoryId: produse.subcategorieId,
          deletedAt: produse.deletedAt,
        })
        .from(produse)
        .where(eq(produse.id, input.productId))
        .limit(1);

      if (!productRow || productRow.deletedAt) {
        throw new Error("Produsul selectat nu exista sau este inactiv.");
      }

      productId = productRow.id;
      productSubcategoryId = productRow.subcategoryId;
    } else {
      await ensureUniqueProductSlug(input.product.slug);

      const brandId = await ensureBrand(
        tx,
        input.product.brandName,
        input.product.brandLogoUrl,
      );
      const [categoryRow] = await tx
        .select({ id: categorii.id, deletedAt: categorii.deletedAt })
        .from(categorii)
        .where(eq(categorii.id, input.product.categoryId))
        .limit(1);

      if (!categoryRow || categoryRow.deletedAt) {
        throw new Error("Categoria selectata nu este valida.");
      }

      if (input.product.subcategoryId) {
        const [subcategoryRow] = await tx
          .select({
            id: subcategorii.id,
            deletedAt: subcategorii.deletedAt,
            categoryId: subcategorii.categorieId,
          })
          .from(subcategorii)
          .where(eq(subcategorii.id, input.product.subcategoryId))
          .limit(1);

        if (!subcategoryRow || subcategoryRow.deletedAt) {
          throw new Error("Subcategoria selectata nu este valida.");
        }
        if (subcategoryRow.categoryId !== input.product.categoryId) {
          throw new Error("Subcategoria selectata nu apartine categoriei alese.");
        }
      }

      const [createdProduct] = await tx
        .insert(produse)
        .values({
          categorieId: input.product.categoryId,
          nume: input.product.name.trim(),
          descriere: input.product.description?.trim() || null,
          metaTitle: input.product.metaTitle?.trim() || null,
          metaDescription: input.product.metaDescription?.trim() || null,
          slug: input.product.slug.trim(),
          subcategorieId: input.product.subcategoryId ?? null,
          brandId,
        })
        .returning({ id: produse.id, subcategoryId: produse.subcategorieId });

      if (!createdProduct) {
        throw new Error("Nu s-a putut crea produsul.");
      }

      productId = createdProduct.id;
      productSubcategoryId = createdProduct.subcategoryId;
    }

    const saveVariantAttributes = async (
      variantId: number,
      attributes: SaveWizardAttributePayload[],
    ) => {
      const variantAttributes = attributes.filter(
        (attribute) =>
          (attribute.value?.trim() ?? "") !== "" || !!attribute.newValue,
      );
      if (variantAttributes.length === 0) return;

      const linksToInsert: {
        variantaProdusId: number;
        atributId: number;
        valoareAtributId: number;
      }[] = [];

      for (const attribute of variantAttributes) {
        let finalAttributeId = attribute.attributeId;
        let finalValueId = attribute.valueId;

        if (attribute.newAttribute) {
          const normalizedAttributeSlug = attribute.newAttribute.slug.trim();
          const [existingAttribute] = await tx
            .select({ id: atribute.id })
            .from(atribute)
            .where(
              and(
                eq(atribute.slug, normalizedAttributeSlug),
                isNull(atribute.deletedAt),
              ),
            )
            .limit(1);

          if (existingAttribute) {
            finalAttributeId = existingAttribute.id;
          } else {
            const [createdAttribute] = await tx
              .insert(atribute)
              .values({
                nume: attribute.newAttribute.name.trim(),
                slug: normalizedAttributeSlug,
                tipValoare: attribute.newAttribute.valueType,
                esteFiltrabil: attribute.newAttribute.isFilterable,
                esteVizibil: attribute.newAttribute.isVisible,
              })
              .returning({ id: atribute.id });

            if (!createdAttribute) {
              throw new Error("Nu s-a putut crea atributul nou.");
            }
            finalAttributeId = createdAttribute.id;
          }
        } else if (typeof finalAttributeId === "number") {
          const [attributeRow] = await tx
            .select({ id: atribute.id, deletedAt: atribute.deletedAt })
            .from(atribute)
            .where(eq(atribute.id, finalAttributeId))
            .limit(1);
          if (!attributeRow || attributeRow.deletedAt) {
            throw new Error("Atributul selectat nu este disponibil.");
          }
        }

        if (typeof finalAttributeId !== "number") {
          throw new Error("Atributul este invalid.");
        }

        if (attribute.newValue) {
          const normalizedValueSlug = attribute.newValue.slug.trim();
          const [existingValue] = await tx
            .select({ id: valoriAtribute.id })
            .from(valoriAtribute)
            .where(
              and(
                eq(valoriAtribute.atributId, finalAttributeId),
                eq(valoriAtribute.slug, normalizedValueSlug),
                isNull(valoriAtribute.deletedAt),
              ),
            )
            .limit(1);

          if (existingValue) {
            finalValueId = existingValue.id;
          } else {
            const [createdValue] = await tx
              .insert(valoriAtribute)
              .values({
                atributId: finalAttributeId,
                eticheta: attribute.newValue.label.trim(),
                valoare: attribute.newValue.value.trim(),
                slug: normalizedValueSlug,
                unitate: attribute.newValue.unit?.trim() || null,
              })
              .returning({ id: valoriAtribute.id });

            if (!createdValue) {
              throw new Error("Nu s-a putut crea valoarea noua.");
            }
            finalValueId = createdValue.id;
          }
        } else if (typeof finalValueId === "number") {
          const [valueRow] = await tx
            .select({
              attributeId: valoriAtribute.atributId,
              deletedAt: valoriAtribute.deletedAt,
            })
            .from(valoriAtribute)
            .where(eq(valoriAtribute.id, finalValueId))
            .limit(1);
          if (
            !valueRow ||
            valueRow.deletedAt ||
            valueRow.attributeId !== finalAttributeId
          ) {
            throw new Error("Valoarea selectata nu apartine atributului.");
          }
        } else {
          const valueLabel = attribute.value?.trim() ?? "";
          if (!valueLabel) {
            throw new Error("Valoarea atributului este invalida.");
          }
          const [matchedValue] = await tx
            .select({
              id: valoriAtribute.id,
            })
            .from(valoriAtribute)
            .where(
              and(
                eq(valoriAtribute.atributId, finalAttributeId),
                isNull(valoriAtribute.deletedAt),
                sql`lower(${valoriAtribute.valoare}) = lower(${valueLabel})`,
              ),
            )
            .limit(1);
          finalValueId = matchedValue?.id;
        }

        if (typeof finalValueId !== "number") {
          throw new Error("Unele valori de atribut nu sunt valide pentru varianta.");
        }

        if (productSubcategoryId) {
          await tx
            .insert(subcategoriiAtribute)
            .values({
              subcategorieId: productSubcategoryId,
              atributId: finalAttributeId,
            })
            .onConflictDoNothing();
        }

        linksToInsert.push({
          variantaProdusId: variantId,
          atributId: finalAttributeId,
          valoareAtributId: finalValueId,
        });
      }

      await tx.insert(varianteProduseAtribute).values(linksToInsert);
    };

    for (const variant of input.variants) {
      const normalizedSlug = variant.slug.trim();
      const normalizedSku = variant.sku.trim();
      const normalizedName = variant.name.trim() || prettifySlug(normalizedSlug);
      const nowMs = Date.now();
      const now = new Date(nowMs).toISOString();
      const closeAt = new Date(nowMs - 1).toISOString();

      const uniquePriceTypes = new Set(variant.prices.map((price) => price.type));
      if (uniquePriceTypes.size !== variant.prices.length) {
        throw new Error("O varianta nu poate avea doua preturi active de acelasi tip.");
      }

      const imagesToSave = variant.images.filter((image) => image.url.trim() !== "");

      if (input.mode === "existing" && typeof variant.variantId === "number") {
        const [existingVariant] = await tx
          .select({
            id: varianteProduse.id,
            productId: varianteProduse.produsId,
          })
          .from(varianteProduse)
          .where(eq(varianteProduse.id, variant.variantId))
          .limit(1);

        if (!existingVariant || existingVariant.productId !== productId) {
          throw new Error("Varianta selectata nu apartine produsului.");
        }

        await ensureUniqueVariantIdentity({
          slug: normalizedSlug,
          sku: normalizedSku,
          excludeId: existingVariant.id,
        });

        await tx
          .update(varianteProduse)
          .set({
            nume: normalizedName,
            slug: normalizedSlug,
            sku: normalizedSku,
            esteActiva: variant.isActive,
            esteNou: variant.isNew,
            esteTop: variant.isTop,
            deletedAt: variant.isActive ? null : now,
          })
          .where(eq(varianteProduse.id, existingVariant.id));

        await tx
          .update(preturi)
          .set({ validPana: closeAt })
          .where(
            and(
              eq(preturi.variantaProdusId, existingVariant.id),
              sql`${preturi.validDin} <= ${closeAt}`,
              sql`${preturi.validPana} is null or ${preturi.validPana} >= ${now}`,
            ),
          );

        await tx
          .delete(preturi)
          .where(
            and(
              eq(preturi.variantaProdusId, existingVariant.id),
              sql`${preturi.validDin} > ${now}`,
            ),
          );

        if (variant.prices.length > 0) {
          await tx.insert(preturi).values(
            variant.prices.map((price) => ({
              variantaProdusId: existingVariant.id,
              tip: price.type,
              valoare: String(price.value),
              valuta: "MDL",
              validDin: now,
              validPana: null,
            })),
          );
        }

        const [latestStock] = await tx
          .select({ currentStock: administrareStock.stocActual })
          .from(administrareStock)
          .where(eq(administrareStock.variantaProdusId, existingVariant.id))
          .orderBy(desc(administrareStock.createdAt))
          .limit(1);
        const currentStock = Number(latestStock?.currentStock ?? 0);
        const targetStock = Number.isFinite(variant.stock) ? variant.stock : 0;
        const delta = targetStock - currentStock;
        if (delta !== 0) {
          await tx.insert(administrareStock).values({
            variantaProdusId: existingVariant.id,
            delta,
            motiv: "manual",
            stocActual: targetStock,
            nota: "Ajustare stoc din wizard",
          });
        }

        await tx
          .delete(imaginiProduse)
          .where(eq(imaginiProduse.variantaProdusId, existingVariant.id));
        if (imagesToSave.length > 0) {
          const hasPrimary = imagesToSave.some((image) => image.isPrimary);
          await tx.insert(imaginiProduse).values(
            imagesToSave.map((image, index) => ({
              variantaProdusId: existingVariant.id,
              url: image.url.trim(),
              alt: image.alt.trim() || `Imagine varianta ${index + 1}`,
              estePrincipala: hasPrimary ? image.isPrimary : index === 0,
            })),
          );
        }

        await tx
          .delete(varianteProduseAtribute)
          .where(eq(varianteProduseAtribute.variantaProdusId, existingVariant.id));
        await saveVariantAttributes(existingVariant.id, variant.attributes);
        continue;
      }

      await ensureUniqueVariantIdentity({
        slug: normalizedSlug,
        sku: normalizedSku,
      });

      const [createdVariant] = await tx
        .insert(varianteProduse)
        .values({
          produsId: productId,
          nume: normalizedName,
          slug: normalizedSlug,
          sku: normalizedSku,
          esteActiva: variant.isActive,
          esteNou: variant.isNew,
          esteTop: variant.isTop,
          deletedAt: variant.isActive ? null : now,
        })
        .returning({ id: varianteProduse.id });

      if (!createdVariant) {
        throw new Error("Nu s-a putut crea varianta.");
      }

      if (variant.prices.length > 0) {
        await tx.insert(preturi).values(
          variant.prices.map((price) => ({
            variantaProdusId: createdVariant.id,
            tip: price.type,
            valoare: String(price.value),
            valuta: "MDL",
            validDin: now,
            validPana: null,
          })),
        );
      }

      const stockValue = Number.isFinite(variant.stock) ? variant.stock : 0;
      if (stockValue > 0) {
        await tx.insert(administrareStock).values({
          variantaProdusId: createdVariant.id,
          delta: stockValue,
          motiv: "manual",
          stocActual: stockValue,
          nota: "Stoc initial",
        });
      }

      if (imagesToSave.length > 0) {
        const hasPrimary = imagesToSave.some((image) => image.isPrimary);
        await tx.insert(imaginiProduse).values(
          imagesToSave.map((image, index) => ({
            variantaProdusId: createdVariant.id,
            url: image.url.trim(),
            alt: image.alt.trim() || `Imagine varianta ${index + 1}`,
            estePrincipala: hasPrimary ? image.isPrimary : index === 0,
          })),
        );
      }

      await saveVariantAttributes(createdVariant.id, variant.attributes);
    }

    return { productId };
  });
};

export const softDeleteProduct = async (productId: number) => {
  const parsedProductId = parseOrThrow(positiveIdSchema, productId);
  const deletedAt = nowIso();
  await db.transaction(async (tx) => {
    await tx
      .update(varianteProduse)
      .set({ deletedAt })
      .where(
        and(
          eq(varianteProduse.produsId, parsedProductId),
          isNull(varianteProduse.deletedAt),
        ),
      );

    await tx
      .update(produse)
      .set({ deletedAt })
      .where(and(eq(produse.id, parsedProductId), isNull(produse.deletedAt)))
      .returning({ id: produse.id })
      .then((rows) => {
        if (!rows[0]) {
          throw new Error("Produsul nu exista sau este deja sters.");
        }
      });
  });
};

export const restoreProduct = async (productId: number) => {
  const parsedProductId = parseOrThrow(positiveIdSchema, productId);
  await db.transaction(async (tx) => {
    await tx
      .update(produse)
      .set({ deletedAt: null })
      .where(and(eq(produse.id, parsedProductId), sql`${produse.deletedAt} is not null`))
      .returning({ id: produse.id })
      .then((rows) => {
        if (!rows[0]) {
          throw new Error("Produsul nu exista sau nu este sters.");
        }
      });

    await tx
      .update(varianteProduse)
      .set({ deletedAt: null })
      .where(
        and(
          eq(varianteProduse.produsId, parsedProductId),
          sql`${varianteProduse.deletedAt} is not null`,
        ),
      );
  });
};

export const hardDeleteProduct = async (productId: number) => {
  const parsedProductId = parseOrThrow(positiveIdSchema, productId);

  try {
    await db
      .delete(produse)
      .where(and(eq(produse.id, parsedProductId), sql`${produse.deletedAt} is not null`))
      .returning({ id: produse.id })
      .then((rows) => {
        if (!rows[0]) {
          throw new Error(
            "Produsul trebuie sa fie soft sters inainte de stergerea definitiva.",
          );
        }
      });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: string }).code === "23503"
    ) {
      throw new Error(
        "Produsul nu poate fi sters definitiv deoarece este referit in alte inregistrari.",
      );
    }
    throw error;
  }
};

export const softDeleteVariant = async (variantId: number) => {
  const parsedVariantId = parseOrThrow(positiveIdSchema, variantId);
  const deletedAt = nowIso();

  const [updated] = await db
    .update(varianteProduse)
    .set({ deletedAt })
    .where(and(eq(varianteProduse.id, parsedVariantId), isNull(varianteProduse.deletedAt)))
    .returning({ id: varianteProduse.id });

  if (!updated) {
    throw new Error("Varianta nu exista sau este deja stearsa.");
  }
};

export const restoreVariant = async (variantId: number) => {
  const parsedVariantId = parseOrThrow(positiveIdSchema, variantId);
  await db.transaction(async (tx) => {
    const [variantRow] = await tx
      .select({
        id: varianteProduse.id,
        productId: varianteProduse.produsId,
        deletedAt: varianteProduse.deletedAt,
      })
      .from(varianteProduse)
      .where(eq(varianteProduse.id, parsedVariantId))
      .limit(1);

    if (!variantRow || !variantRow.deletedAt) {
      throw new Error("Varianta nu exista sau nu este stearsa.");
    }

    const [productRow] = await tx
      .select({ deletedAt: produse.deletedAt })
      .from(produse)
      .where(eq(produse.id, variantRow.productId))
      .limit(1);

    if (!productRow) {
      throw new Error("Produsul parinte nu exista.");
    }
    if (productRow.deletedAt) {
      throw new Error(
        "Nu poti restabili varianta cat timp produsul parinte este soft sters.",
      );
    }

    await tx
      .update(varianteProduse)
      .set({ deletedAt: null })
      .where(eq(varianteProduse.id, parsedVariantId));
  });
};

export const hardDeleteVariant = async (variantId: number) => {
  const parsedVariantId = parseOrThrow(positiveIdSchema, variantId);

  try {
    const [deleted] = await db
      .delete(varianteProduse)
      .where(and(eq(varianteProduse.id, parsedVariantId), sql`${varianteProduse.deletedAt} is not null`))
      .returning({ id: varianteProduse.id });

    if (!deleted) {
      throw new Error(
        "Varianta trebuie sa fie soft stearsa inainte de stergerea definitiva.",
      );
    }
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: string }).code === "23503"
    ) {
      throw new Error(
        "Varianta nu poate fi stearsa definitiv deoarece este referita in alte inregistrari.",
      );
    }
    throw error;
  }
};

export const updateProductBasic = async (payload: {
  productId: number;
  categoryId: number;
  subcategoryId?: number;
  name: string;
  slug: string;
  description?: string;
  metaTitle?: string;
  metaDescription?: string;
}) => {
  const input = parseOrThrow(updateProductBasicSchema, payload);
  await ensureUniqueProductSlug(input.slug, input.productId);
  const [categoryRow] = await db
    .select({ id: categorii.id, deletedAt: categorii.deletedAt })
    .from(categorii)
    .where(eq(categorii.id, input.categoryId))
    .limit(1);

  if (!categoryRow || categoryRow.deletedAt) {
    throw new Error("Categoria selectata nu este valida.");
  }

  let subcategoryId: number | null = null;
  if (typeof input.subcategoryId === "number") {
    const [subcategoryRow] = await db
      .select({
        id: subcategorii.id,
        deletedAt: subcategorii.deletedAt,
        categoryId: subcategorii.categorieId,
      })
      .from(subcategorii)
      .where(eq(subcategorii.id, input.subcategoryId))
      .limit(1);

    if (!subcategoryRow || subcategoryRow.deletedAt) {
      throw new Error("Subcategoria selectata nu este valida.");
    }
    if (subcategoryRow.categoryId !== input.categoryId) {
      throw new Error("Subcategoria selectata nu apartine categoriei alese.");
    }
    subcategoryId = subcategoryRow.id;
  }

  const [updated] = await db
    .update(produse)
    .set({
      categorieId: input.categoryId,
      nume: input.name.trim(),
      slug: input.slug.trim(),
      descriere: input.description?.trim() || null,
      metaTitle: input.metaTitle?.trim() || null,
      metaDescription: input.metaDescription?.trim() || null,
      subcategorieId: subcategoryId,
    })
    .where(and(eq(produse.id, input.productId), isNull(produse.deletedAt)))
    .returning({ id: produse.id });

  if (!updated) {
    throw new Error("Produsul nu poate fi actualizat.");
  }
};

export const getVariantDetailsById = async (
  variantId: number,
): Promise<VariantaDetalii | null> => {
  const parsedVariantId = parseOrThrow(positiveIdSchema, variantId);
  const [variantRow] = await db
    .select({
      id: varianteProduse.id,
      produsId: varianteProduse.produsId,
      slug: varianteProduse.slug,
      variantName: varianteProduse.nume,
      sku: varianteProduse.sku,
      esteActiva: varianteProduse.esteActiva,
      esteNou: varianteProduse.esteNou,
      esteTop: varianteProduse.esteTop,
      createdAt: varianteProduse.createdAt,
      deletedAt: varianteProduse.deletedAt,
      productName: produse.nume,
      brandId: branduri.id,
      brandName: branduri.nume,
      subcategoryId: subcategorii.id,
      subcategoryName: subcategorii.nume,
    })
    .from(varianteProduse)
    .innerJoin(produse, eq(produse.id, varianteProduse.produsId))
    .leftJoin(branduri, eq(branduri.id, produse.brandId))
    .leftJoin(
      subcategorii,
      and(
        eq(subcategorii.id, produse.subcategorieId),
        isNull(subcategorii.deletedAt),
      ),
    )
    .where(eq(varianteProduse.id, parsedVariantId))
    .limit(1);

  if (!variantRow) return null;

  const [priceRows, stockRows, imageRows, attributeRows] = await Promise.all([
    db
      .select({
        id: preturi.id,
        variantaProdusId: preturi.variantaProdusId,
        tip: preturi.tip,
        valoare: preturi.valoare,
        valuta: preturi.valuta,
        validDin: preturi.validDin,
        validPana: preturi.validPana,
      })
      .from(preturi)
      .where(eq(preturi.variantaProdusId, parsedVariantId))
      .orderBy(desc(preturi.validDin)),
    db
      .select({
        id: administrareStock.id,
        variantaProdusId: administrareStock.variantaProdusId,
        delta: administrareStock.delta,
        motiv: administrareStock.motiv,
        stocActual: administrareStock.stocActual,
        nota: administrareStock.nota,
        createdAt: administrareStock.createdAt,
      })
      .from(administrareStock)
      .where(eq(administrareStock.variantaProdusId, parsedVariantId))
      .orderBy(desc(administrareStock.createdAt)),
    db
      .select({
        id: imaginiProduse.id,
        variantaProdusId: imaginiProduse.variantaProdusId,
        url: imaginiProduse.url,
        alt: imaginiProduse.alt,
        estePrincipala: imaginiProduse.estePrincipala,
      })
      .from(imaginiProduse)
      .where(eq(imaginiProduse.variantaProdusId, parsedVariantId))
      .orderBy(
        desc(imaginiProduse.estePrincipala),
        desc(imaginiProduse.createdAt),
      ),
    db
      .select({
        id: varianteProduseAtribute.id,
        attributeId: atribute.id,
        attributeName: atribute.nume,
        attributeSlug: atribute.slug,
        valueId: valoriAtribute.id,
        valueLabel: valoriAtribute.eticheta,
        value: valoriAtribute.valoare,
        valueSlug: valoriAtribute.slug,
      })
      .from(varianteProduseAtribute)
      .innerJoin(atribute, eq(atribute.id, varianteProduseAtribute.atributId))
      .innerJoin(
        valoriAtribute,
        eq(valoriAtribute.id, varianteProduseAtribute.valoareAtributId),
      )
      .where(eq(varianteProduseAtribute.variantaProdusId, parsedVariantId)),
  ]);

  return {
    varianta: {
      id: String(variantRow.id),
      dbId: variantRow.id,
      produsId: variantRow.produsId,
      produs: {
        id: variantRow.produsId,
        nume: variantRow.productName,
        brand: {
          id: variantRow.brandId ?? 0,
          nume: variantRow.brandName ?? "Fara brand",
        },
        subcategorie: {
          id: variantRow.subcategoryId ?? 0,
          nume: variantRow.subcategoryName ?? "Fara subcategorie",
        },
      },
      nume: variantRow.variantName,
      slug: variantRow.slug,
      sku: variantRow.sku ?? "",
      esteActiva: variantRow.esteActiva ?? true,
      esteNou: variantRow.esteNou ?? false,
      esteTop: variantRow.esteTop ?? false,
      createdAt: variantRow.createdAt ?? nowIso(),
      deletedAt: variantRow.deletedAt,
    },
    preturi: priceRows.map((row) => ({
      id: row.id,
      variantaProdusId: row.variantaProdusId,
      tip: row.tip,
      valoare: parseNumeric(row.valoare, 0),
      valuta: row.valuta ?? "MDL",
      validDin: row.validDin ?? nowIso(),
      validPana: row.validPana ?? undefined,
    })),
    atribute: attributeRows.map((row) => ({
      id: row.id,
      atribut: {
        id: row.attributeId,
        nume: row.attributeName,
        slug: row.attributeSlug,
      },
      valoare: {
        id: row.valueId,
        eticheta: row.valueLabel,
        valoare: row.value,
        slug: row.valueSlug,
      },
    })),
    imagini: imageRows.map((row) => ({
      ...row,
      estePrincipala: Boolean(row.estePrincipala),
    })),
    stoc: {
      curent: stockRows[0]?.stocActual ?? 0,
      istoric: stockRows.map((row) => ({
        ...row,
        nota: row.nota ?? undefined,
        createdAt: row.createdAt ?? nowIso(),
      })),
    },
  };
};

export const getRecommendedProductsForVariantIds = async ({
  sourceVariantIds,
  wishlistedVariantIds = new Set<number>(),
  limit = 8,
}: {
  sourceVariantIds: number[];
  wishlistedVariantIds?: Set<number>;
  limit?: number;
}): Promise<HomeTopProduct[]> => {
  const uniqueSourceVariantIds = Array.from(
    new Set(
      sourceVariantIds
        .map((value) => Number(value))
        .filter((value) => Number.isInteger(value) && value > 0),
    ),
  );

  if (uniqueSourceVariantIds.length === 0) return [];

  const sourceCategoryRows = await db
    .select({
      categorySlug: categorii.slug,
    })
    .from(varianteProduse)
    .innerJoin(produse, eq(produse.id, varianteProduse.produsId))
    .leftJoin(
      subcategorii,
      and(
        eq(subcategorii.id, produse.subcategorieId),
        isNull(subcategorii.deletedAt),
      ),
    )
    .leftJoin(
      categorii,
      and(eq(categorii.id, produse.categorieId), isNull(categorii.deletedAt)),
    )
    .where(
      and(
        inArray(varianteProduse.id, uniqueSourceVariantIds),
        isNull(varianteProduse.deletedAt),
        isNull(produse.deletedAt),
      ),
    );

  const categorySlugs = Array.from(
    new Set(
      sourceCategoryRows
        .map((row) => row.categorySlug)
        .filter((slug): slug is string => Boolean(slug)),
    ),
  );

  const sameCategoryCandidateRows =
    categorySlugs.length > 0
      ? await db
          .select({
            id: varianteProduse.id,
            title: varianteProduse.nume,
            slug: varianteProduse.slug,
            isNew: varianteProduse.esteNou,
            description: produse.descriere,
          })
          .from(varianteProduse)
          .innerJoin(produse, eq(produse.id, varianteProduse.produsId))
          .leftJoin(
            subcategorii,
            and(
              eq(subcategorii.id, produse.subcategorieId),
              isNull(subcategorii.deletedAt),
            ),
          )
          .leftJoin(
            categorii,
            and(eq(categorii.id, produse.categorieId), isNull(categorii.deletedAt)),
          )
          .where(
            and(
              inArray(categorii.slug, categorySlugs),
              not(inArray(varianteProduse.id, uniqueSourceVariantIds)),
              isNull(varianteProduse.deletedAt),
              isNull(produse.deletedAt),
              eq(varianteProduse.esteActiva, true),
            ),
          )
          .orderBy(desc(varianteProduse.esteTop), desc(varianteProduse.createdAt))
          .limit(Math.max(limit * 3, 18))
      : [];

  const fallbackCandidateRows = await db
    .select({
      id: varianteProduse.id,
      title: varianteProduse.nume,
      slug: varianteProduse.slug,
      isNew: varianteProduse.esteNou,
      description: produse.descriere,
    })
    .from(varianteProduse)
    .innerJoin(produse, eq(produse.id, varianteProduse.produsId))
    .leftJoin(
      categorii,
      and(eq(categorii.id, produse.categorieId), isNull(categorii.deletedAt)),
    )
    .where(
      and(
        categorySlugs.length > 0
          ? not(inArray(categorii.slug, categorySlugs))
          : undefined,
        not(inArray(varianteProduse.id, uniqueSourceVariantIds)),
        isNull(varianteProduse.deletedAt),
        isNull(produse.deletedAt),
        eq(varianteProduse.esteActiva, true),
      ),
    )
    .orderBy(sql`random()`)
    .limit(Math.max(limit * 3, 18));

  const candidateRows = [
    ...sameCategoryCandidateRows,
    ...fallbackCandidateRows.filter(
      (item) =>
        !sameCategoryCandidateRows.some(
          (sameCategoryItem) => sameCategoryItem.id === item.id,
        ),
    ),
  ];

  if (candidateRows.length === 0) return [];

  const getRecommendationPriceSnapshot = (
    prices: {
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

    const activePrices = prices.filter((item) => {
      const start = new Date(item.validDin ?? 0).getTime();
      const end = item.validPana ? new Date(item.validPana).getTime() : Infinity;
      return start <= now && now <= end;
    });

    const sortedActive = [...activePrices].sort((left, right) => {
      const byPriority = (priority[right.tip] ?? 0) - (priority[left.tip] ?? 0);
      if (byPriority !== 0) return byPriority;
      const byStart =
        new Date(right.validDin ?? 0).getTime() -
        new Date(left.validDin ?? 0).getTime();
      if (byStart !== 0) return byStart;
      return (
        new Date(right.createdAt ?? right.validDin ?? 0).getTime() -
        new Date(left.createdAt ?? left.validDin ?? 0).getTime()
      );
    });

    const sortedAll = [...prices].sort((left, right) => {
      const byStart =
        new Date(right.validDin ?? 0).getTime() -
        new Date(left.validDin ?? 0).getTime();
      if (byStart !== 0) return byStart;
      return (
        new Date(right.createdAt ?? right.validDin ?? 0).getTime() -
        new Date(left.createdAt ?? left.validDin ?? 0).getTime()
      );
    });

    const current = sortedActive[0];
    const standard = sortedAll.find((item) => item.tip === "standard");
    const price = current ? parseOrThrow(z.coerce.number(), current.valoare) : 0;
    const standardPrice =
      standard ? parseOrThrow(z.coerce.number(), standard.valoare) : undefined;
    const isDiscounted = Boolean(current && current.tip !== "standard");

    return {
      price,
      oldPrice: isDiscounted && typeof standardPrice === "number" ? standardPrice : undefined,
      isDiscounted,
    };
  };

  const candidateVariantIds = candidateRows.map((item) => item.id);
  const [imageRows, priceRows, stockRows] = await Promise.all([
    db
      .select({
        variantId: imaginiProduse.variantaProdusId,
        url: imaginiProduse.url,
      })
      .from(imaginiProduse)
      .where(inArray(imaginiProduse.variantaProdusId, candidateVariantIds))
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
      .where(inArray(preturi.variantaProdusId, candidateVariantIds)),
    db
      .select({
        variantId: administrareStock.variantaProdusId,
        stock: administrareStock.stocActual,
        createdAt: administrareStock.createdAt,
      })
      .from(administrareStock)
      .where(inArray(administrareStock.variantaProdusId, candidateVariantIds)),
  ]);

  const imageByVariant = new Map<number, string>();
  imageRows.forEach((row) => {
    if (!imageByVariant.has(row.variantId)) {
      imageByVariant.set(row.variantId, row.url);
    }
  });

  const pricesByVariant = new Map<number, typeof priceRows>();
  priceRows.forEach((row) => {
    const bucket = pricesByVariant.get(row.variantId) ?? [];
    bucket.push(row);
    pricesByVariant.set(row.variantId, bucket);
  });

  const latestStockByVariant = new Map<number, number>();
  [...stockRows]
    .sort(
      (left, right) =>
        new Date(right.createdAt ?? 0).getTime() -
        new Date(left.createdAt ?? 0).getTime(),
    )
    .forEach((row) => {
      if (!latestStockByVariant.has(row.variantId)) {
        latestStockByVariant.set(row.variantId, row.stock);
      }
    });

  const minRecommendationCount = Math.min(limit, 7);
  const sameCategoryInStockRows = sameCategoryCandidateRows.filter(
    (item) => (latestStockByVariant.get(item.id) ?? 0) > 0,
  );
  const fallbackInStockRows = fallbackCandidateRows.filter(
    (item) =>
      (latestStockByVariant.get(item.id) ?? 0) > 0 &&
      !sameCategoryCandidateRows.some(
        (sameCategoryItem) => sameCategoryItem.id === item.id,
      ),
  );
  const recommendationRows =
    sameCategoryInStockRows.length < minRecommendationCount
      ? [...sameCategoryInStockRows, ...fallbackInStockRows]
      : sameCategoryInStockRows;

  return recommendationRows
    .slice(0, limit)
    .map((item) => {
      const priceSnapshot = getRecommendationPriceSnapshot(
        pricesByVariant.get(item.id) ?? [],
      );
      return {
        id: String(item.id),
        title: item.title,
        description: item.description,
        price: priceSnapshot.price,
        oldPrice: priceSnapshot.oldPrice,
        image: imageByVariant.get(item.id) ?? "/logoresized.png",
        isNew: Boolean(item.isNew),
        isDiscounted: priceSnapshot.isDiscounted,
        slug: item.slug,
        isWishlisted: wishlistedVariantIds.has(item.id),
      } satisfies HomeTopProduct;
    });
};

export const getVariantAttributeOptions = async (variantId: number) => {
  const parsedVariantId = parseOrThrow(positiveIdSchema, variantId);
  const [variantRow] = await db
    .select({
      subcategoryId: produse.subcategorieId,
    })
    .from(varianteProduse)
    .innerJoin(produse, eq(produse.id, varianteProduse.produsId))
    .where(eq(varianteProduse.id, parsedVariantId))
    .limit(1);

  if (!variantRow) return [];

  const linkedAttributeRows = variantRow.subcategoryId
    ? await db
        .select({
          id: subcategoriiAtribute.atributId,
        })
        .from(subcategoriiAtribute)
        .where(eq(subcategoriiAtribute.subcategorieId, variantRow.subcategoryId))
    : [];

  const linkedAttributeIds = new Set(linkedAttributeRows.map((row) => row.id));

  const attributeRows = await db
    .select({
      id: atribute.id,
      nume: atribute.nume,
      slug: atribute.slug,
      tipValoare: atribute.tipValoare,
      esteFiltrabil: atribute.esteFiltrabil,
      esteVizibil: atribute.esteVizibil,
    })
    .from(atribute)
    .where(isNull(atribute.deletedAt))
    .orderBy(atribute.nume);

  if (attributeRows.length === 0) return [];

  const attributeIds = attributeRows.map((row) => row.id);
  const valueRows = await db
    .select({
      id: valoriAtribute.id,
      attributeId: valoriAtribute.atributId,
      label: valoriAtribute.eticheta,
      value: valoriAtribute.valoare,
      slug: valoriAtribute.slug,
    })
    .from(valoriAtribute)
    .where(
      and(
        inArray(valoriAtribute.atributId, attributeIds),
        isNull(valoriAtribute.deletedAt),
      ),
    );

  return attributeRows.map((attribute) => ({
    id: String(attribute.id),
    name: attribute.nume,
    slug: attribute.slug,
    valueType: attribute.tipValoare,
    isFilterable: attribute.esteFiltrabil ?? true,
    isVisible: attribute.esteVizibil ?? true,
    linkedToSubcategory: linkedAttributeIds.has(attribute.id),
    values: valueRows
      .filter((value) => value.attributeId === attribute.id)
      .map((value) => ({
        id: String(value.id),
        label: value.label,
        value: value.value,
        slug: value.slug,
      })),
  }));
};

export const updateVariantMeta = async (payload: {
  variantId: number;
  name: string;
  slug: string;
  sku: string;
  isActive: boolean;
  isNew: boolean;
  isTop: boolean;
}) => {
  const input = parseOrThrow(updateVariantMetaSchema, payload);
  await ensureUniqueVariantIdentity({
    slug: input.slug.trim(),
    sku: input.sku.trim(),
    excludeId: input.variantId,
  });

  const [updated] = await db
    .update(varianteProduse)
    .set({
      nume: input.name.trim(),
      slug: input.slug.trim(),
      sku: input.sku.trim(),
      esteActiva: input.isActive,
      esteNou: input.isNew,
      esteTop: input.isTop,
      deletedAt: input.isActive ? null : nowIso(),
    })
    .where(eq(varianteProduse.id, input.variantId))
    .returning({ id: varianteProduse.id });

  if (!updated) {
    throw new Error("Varianta nu a fost gasita sau nu poate fi actualizata.");
  }
};

export const saveVariantPrice = async (payload: {
  variantId: number;
  priceId?: number;
  tip: "standard" | "reducere" | "promo";
  valoare: number;
  valuta: string;
  validDin: string;
  validPana?: string;
}) => {
  const input = parseOrThrow(saveVariantPriceSchema, payload);
  const validFromDate = new Date(input.validDin);
  if (Number.isNaN(validFromDate.getTime())) {
    throw new Error("Data de start este invalida.");
  }
  const validFrom = validFromDate.toISOString();

  const validToDate = input.validPana ? new Date(input.validPana) : null;
  if (validToDate && Number.isNaN(validToDate.getTime())) {
    throw new Error("Data de sfarsit este invalida.");
  }
  const validTo = validToDate ? validToDate.toISOString() : null;

  if (validTo && new Date(validTo).getTime() < new Date(validFrom).getTime()) {
    throw new Error("Intervalul de pret este invalid.");
  }

  const sameTypeRows = await db
    .select({
      id: preturi.id,
      validDin: preturi.validDin,
      validPana: preturi.validPana,
    })
    .from(preturi)
    .where(
      and(
        eq(preturi.variantaProdusId, input.variantId),
        eq(preturi.tip, input.tip),
        input.priceId ? ne(preturi.id, input.priceId) : sql`true`,
      ),
    );

  const overlaps = (
    startA: string,
    endA: string | null,
    startB: string,
    endB: string | null,
  ) => {
    const a0 = new Date(startA).getTime();
    const a1 = endA ? new Date(endA).getTime() : Infinity;
    const b0 = new Date(startB).getTime();
    const b1 = endB ? new Date(endB).getTime() : Infinity;
    return a0 <= b1 && b0 <= a1;
  };

  const hasOverlap = sameTypeRows.some((row) =>
    overlaps(row.validDin ?? nowIso(), row.validPana, validFrom, validTo),
  );
  if (hasOverlap) {
    throw new Error("Exista deja un pret de acelasi tip in acelasi interval.");
  }

  if (input.priceId) {
    const [updated] = await db
      .update(preturi)
      .set({
        tip: input.tip,
        valoare: String(input.valoare),
        valuta: input.valuta.trim() || "MDL",
        validDin: validFrom,
        validPana: validTo,
      })
      .where(
        and(
          eq(preturi.id, input.priceId),
          eq(preturi.variantaProdusId, input.variantId),
        ),
      )
      .returning({ id: preturi.id });

    if (!updated) {
      throw new Error("Pretul nu a fost gasit sau nu poate fi actualizat.");
    }
    return;
  }

  await db.insert(preturi).values({
    variantaProdusId: input.variantId,
    tip: input.tip,
    valoare: String(input.valoare),
    valuta: input.valuta.trim() || "MDL",
    validDin: validFrom,
    validPana: validTo,
  });
};

export const closeVariantPrice = async (priceId: number, variantId: number) => {
  const parsed = parseOrThrow(
    z.object({ priceId: positiveIdSchema, variantId: positiveIdSchema }),
    { priceId, variantId },
  );
  const [price] = await db
    .select({
      validDin: preturi.validDin,
      validPana: preturi.validPana,
    })
    .from(preturi)
    .where(
      and(
        eq(preturi.id, parsed.priceId),
        eq(preturi.variantaProdusId, parsed.variantId),
      ),
    )
    .limit(1);

  if (!price) {
    throw new Error("Pretul nu a fost gasit sau nu poate fi inchis.");
  }

  const now = new Date();
  const validFrom = price.validDin ? new Date(price.validDin) : now;
  const validUntil = price.validPana ? new Date(price.validPana) : null;
  const closeAt =
    validUntil &&
    Number.isFinite(validUntil.getTime()) &&
    validUntil.getTime() <= now.getTime()
      ? validUntil
      : Number.isFinite(validFrom.getTime()) && validFrom.getTime() > now.getTime()
        ? validFrom
        : now;

  const [closed] = await db
    .update(preturi)
    .set({ validPana: closeAt.toISOString() })
    .where(
      and(
        eq(preturi.id, parsed.priceId),
        eq(preturi.variantaProdusId, parsed.variantId),
      ),
    )
    .returning({ id: preturi.id });
  if (!closed) {
    throw new Error("Pretul nu a fost gasit sau nu poate fi inchis.");
  }
};

export const adjustVariantStock = async (payload: {
  variantId: number;
  delta: number;
  motiv: "manual" | "comanda" | "retur" | "import";
  nota?: string;
}) => {
  const input = parseOrThrow(adjustVariantStockSchema, payload);
  if (!input.delta || !Number.isFinite(input.delta)) {
    throw new Error("Delta stoc invalid.");
  }

  await db.transaction(async (tx) => {
    const [variant] = await tx
      .select({ id: varianteProduse.id })
      .from(varianteProduse)
      .where(eq(varianteProduse.id, input.variantId))
      .limit(1);
    if (!variant) {
      throw new Error("Varianta nu exista.");
    }

    await tx.execute(
      sql`select ${varianteProduse.id} from ${varianteProduse} where ${varianteProduse.id} = ${input.variantId} for update`,
    );

    const [latest] = await tx
      .select({ stocActual: administrareStock.stocActual })
      .from(administrareStock)
      .where(eq(administrareStock.variantaProdusId, input.variantId))
      .orderBy(desc(administrareStock.createdAt))
      .limit(1);
    const current = latest?.stocActual ?? 0;
    const next = current + input.delta;
    if (next < 0) {
      throw new Error("Stocul nu poate deveni negativ.");
    }

    await tx.insert(administrareStock).values({
      variantaProdusId: input.variantId,
      delta: input.delta,
      motiv: input.motiv,
      stocActual: next,
      nota: input.nota?.trim() || null,
    });
  });
};

export const saveVariantImage = async (payload: {
  variantId: number;
  imageId?: number;
  url: string;
  alt: string;
  isPrimary: boolean;
}) => {
  const input = parseOrThrow(saveVariantImageSchema, payload);
  await db.transaction(async (tx) => {
    let targetImageId = input.imageId;

    if (input.isPrimary) {
      await tx
        .update(imaginiProduse)
        .set({ estePrincipala: false })
        .where(
          and(
            eq(imaginiProduse.variantaProdusId, input.variantId),
            targetImageId ? ne(imaginiProduse.id, targetImageId) : sql`true`,
          ),
        );
    }

    if (input.imageId) {
      const [updatedImage] = await tx
        .update(imaginiProduse)
        .set({
          url: input.url.trim(),
          alt: input.alt.trim(),
          estePrincipala: input.isPrimary,
        })
        .where(
          and(
            eq(imaginiProduse.id, input.imageId),
            eq(imaginiProduse.variantaProdusId, input.variantId),
          ),
        )
        .returning({ id: imaginiProduse.id });
      if (!updatedImage) {
        throw new Error("Imaginea nu a fost gasita pentru varianta selectata.");
      }
    } else {
      const [createdImage] = await tx
        .insert(imaginiProduse)
        .values({
          variantaProdusId: input.variantId,
          url: input.url.trim(),
          alt: input.alt.trim(),
          estePrincipala: input.isPrimary,
        })
        .returning({ id: imaginiProduse.id });
      targetImageId = createdImage?.id;
    }

    const images = await tx
      .select({
        id: imaginiProduse.id,
        isPrimary: imaginiProduse.estePrincipala,
      })
      .from(imaginiProduse)
      .where(eq(imaginiProduse.variantaProdusId, input.variantId))
      .orderBy(desc(imaginiProduse.createdAt), desc(imaginiProduse.id));

    if (images.length === 0) return;

    const primaryIds = images
      .filter((image) => Boolean(image.isPrimary))
      .map((image) => image.id);

    if (primaryIds.length === 0) {
      const fallbackId = targetImageId ?? images[0].id;
      await tx
        .update(imaginiProduse)
        .set({ estePrincipala: true })
        .where(
          and(
            eq(imaginiProduse.id, fallbackId),
            eq(imaginiProduse.variantaProdusId, input.variantId),
          ),
        );
      return;
    }

    if (primaryIds.length > 1) {
      const keepPrimaryId = targetImageId && primaryIds.includes(targetImageId)
        ? targetImageId
        : primaryIds[0];

      await tx
        .update(imaginiProduse)
        .set({ estePrincipala: false })
        .where(
          and(
            eq(imaginiProduse.variantaProdusId, input.variantId),
            ne(imaginiProduse.id, keepPrimaryId),
            inArray(imaginiProduse.id, primaryIds),
          ),
        );
    }
  });
};

export const deleteVariantImage = async (
  variantId: number,
  imageId: number,
) => {
  const parsed = parseOrThrow(
    z.object({ variantId: positiveIdSchema, imageId: positiveIdSchema }),
    { variantId, imageId },
  );
  await db.transaction(async (tx) => {
    await tx
      .delete(imaginiProduse)
      .where(
        and(
          eq(imaginiProduse.id, parsed.imageId),
          eq(imaginiProduse.variantaProdusId, parsed.variantId),
        ),
      );

    const remaining = await tx
      .select({
        id: imaginiProduse.id,
        isPrimary: imaginiProduse.estePrincipala,
      })
      .from(imaginiProduse)
      .where(eq(imaginiProduse.variantaProdusId, parsed.variantId))
      .orderBy(desc(imaginiProduse.createdAt));

    if (remaining.length > 0 && !remaining.some((row) => row.isPrimary)) {
      await tx
        .update(imaginiProduse)
        .set({ estePrincipala: true })
        .where(eq(imaginiProduse.id, remaining[0].id));
    }
  });
};

export const saveVariantAttribute = async (payload: {
  variantId: number;
  linkId?: number;
  attributeId?: number;
  valueId?: number;
  newAttribute?: {
    name: string;
    slug: string;
    valueType: "text" | "color" | "number" | "boolean";
    isFilterable: boolean;
    isVisible: boolean;
  };
  newValue?: {
    label: string;
    value: string;
    slug: string;
    unit?: string;
  };
}) => {
  const input = parseOrThrow(saveVariantAttributeSchema, payload);
  const [variantRow] = await db
    .select({
      subcategoryId: produse.subcategorieId,
    })
    .from(varianteProduse)
    .innerJoin(produse, eq(produse.id, varianteProduse.produsId))
    .where(eq(varianteProduse.id, input.variantId))
    .limit(1);
  if (!variantRow) {
    throw new Error("Varianta nu exista.");
  }

  await db.transaction(async (tx) => {
    let finalAttributeId = input.attributeId;
    let finalValueId = input.valueId;

    if (input.newAttribute) {
      const normalizedAttributeSlug = input.newAttribute.slug.trim();
      const [existingAttribute] = await tx
        .select({ id: atribute.id })
        .from(atribute)
        .where(
          and(
            eq(atribute.slug, normalizedAttributeSlug),
            isNull(atribute.deletedAt),
          ),
        )
        .limit(1);

      if (existingAttribute) {
        finalAttributeId = existingAttribute.id;
      } else {
        const [createdAttribute] = await tx
          .insert(atribute)
          .values({
            nume: input.newAttribute.name.trim(),
            slug: normalizedAttributeSlug,
            tipValoare: input.newAttribute.valueType,
            esteFiltrabil: input.newAttribute.isFilterable,
            esteVizibil: input.newAttribute.isVisible,
          })
          .returning({ id: atribute.id });

        if (!createdAttribute) {
          throw new Error("Nu s-a putut crea atributul nou.");
        }
        finalAttributeId = createdAttribute.id;
      }
    } else if (typeof finalAttributeId === "number") {
      const [attributeRow] = await tx
        .select({ id: atribute.id, deletedAt: atribute.deletedAt })
        .from(atribute)
        .where(eq(atribute.id, finalAttributeId))
        .limit(1);
      if (!attributeRow || attributeRow.deletedAt) {
        throw new Error("Atributul selectat nu este disponibil.");
      }
    }

    if (typeof finalAttributeId !== "number") {
      throw new Error("Atributul este invalid.");
    }

    if (input.newValue) {
      const normalizedValueSlug = input.newValue.slug.trim();
      const [existingValue] = await tx
        .select({ id: valoriAtribute.id })
        .from(valoriAtribute)
        .where(
          and(
            eq(valoriAtribute.atributId, finalAttributeId),
            eq(valoriAtribute.slug, normalizedValueSlug),
            isNull(valoriAtribute.deletedAt),
          ),
        )
        .limit(1);

      if (existingValue) {
        finalValueId = existingValue.id;
      } else {
        const [createdValue] = await tx
          .insert(valoriAtribute)
          .values({
            atributId: finalAttributeId,
            eticheta: input.newValue.label.trim(),
            valoare: input.newValue.value.trim(),
            slug: normalizedValueSlug,
            unitate: input.newValue.unit?.trim() || null,
          })
          .returning({ id: valoriAtribute.id });

        if (!createdValue) {
          throw new Error("Nu s-a putut crea valoarea noua.");
        }
        finalValueId = createdValue.id;
      }
    } else if (typeof finalValueId === "number") {
      const [valueRow] = await tx
        .select({
          attributeId: valoriAtribute.atributId,
          deletedAt: valoriAtribute.deletedAt,
        })
        .from(valoriAtribute)
        .where(eq(valoriAtribute.id, finalValueId))
        .limit(1);
      if (
        !valueRow ||
        valueRow.deletedAt ||
        valueRow.attributeId !== finalAttributeId
      ) {
        throw new Error("Valoarea selectata nu apartine atributului.");
      }
    }

    if (typeof finalValueId !== "number") {
      throw new Error("Valoarea este invalida.");
    }

    if (variantRow.subcategoryId) {
      await tx
        .insert(subcategoriiAtribute)
        .values({
          subcategorieId: variantRow.subcategoryId,
          atributId: finalAttributeId,
        })
        .onConflictDoNothing();
    }

    if (input.linkId) {
      const [updated] = await tx
        .update(varianteProduseAtribute)
        .set({
          atributId: finalAttributeId,
          valoareAtributId: finalValueId,
        })
        .where(
          and(
            eq(varianteProduseAtribute.id, input.linkId),
            eq(varianteProduseAtribute.variantaProdusId, input.variantId),
          ),
        )
        .returning({ id: varianteProduseAtribute.id });

      if (!updated) {
        throw new Error(
          "Legatura atributului nu a fost gasita sau nu poate fi actualizata.",
        );
      }
      return;
    }

    await tx.insert(varianteProduseAtribute).values({
      variantaProdusId: input.variantId,
      atributId: finalAttributeId,
      valoareAtributId: finalValueId,
    });
  });
};

export const deleteVariantAttribute = async (
  variantId: number,
  linkId: number,
) => {
  const parsed = parseOrThrow(
    z.object({ variantId: positiveIdSchema, linkId: positiveIdSchema }),
    { variantId, linkId },
  );
  const [deleted] = await db
    .delete(varianteProduseAtribute)
    .where(
      and(
        eq(varianteProduseAtribute.id, parsed.linkId),
        eq(varianteProduseAtribute.variantaProdusId, parsed.variantId),
      ),
    )
    .returning({ id: varianteProduseAtribute.id });

  if (!deleted) {
    throw new Error("Legatura atributului nu a fost gasita sau este deja stearsa.");
  }
};

export type SiblingVariantImages = {
  variantId: number;
  name: string;
  slug: string;
  images: { url: string; alt: string }[];
};

export async function getSiblingVariantImages(
  variantId: number,
): Promise<SiblingVariantImages[]> {
  const [current] = await db
    .select({ produsId: varianteProduse.produsId })
    .from(varianteProduse)
    .where(eq(varianteProduse.id, variantId))
    .limit(1);

  if (!current) return [];

  const siblings = await db
    .select({
      id: varianteProduse.id,
      nume: varianteProduse.nume,
      slug: varianteProduse.slug,
    })
    .from(varianteProduse)
    .where(
      and(
        eq(varianteProduse.produsId, current.produsId),
        ne(varianteProduse.id, variantId),
        isNull(varianteProduse.deletedAt),
      ),
    );

  if (siblings.length === 0) return [];

  const siblingIds = siblings.map((s) => s.id);
  const images = await db
    .select({
      variantaProdusId: imaginiProduse.variantaProdusId,
      url: imaginiProduse.url,
      alt: imaginiProduse.alt,
    })
    .from(imaginiProduse)
    .where(inArray(imaginiProduse.variantaProdusId, siblingIds))
    .orderBy(
      desc(imaginiProduse.estePrincipala),
      desc(imaginiProduse.createdAt),
    );

  return siblings
    .map((s) => ({
      variantId: s.id,
      name: s.nume,
      slug: s.slug,
      images: images
        .filter((img) => img.variantaProdusId === s.id)
        .map((img) => ({ url: img.url, alt: img.alt })),
    }))
    .filter((s) => s.images.length > 0);
}
