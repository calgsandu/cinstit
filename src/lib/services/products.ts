import { and, desc, eq, inArray, isNull, ne, sql } from "drizzle-orm";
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
} from "@/components/admin/products/types";
import { generateSlug } from "@/components/admin/products/utils";

export type AddProductWizardData = {
  existingProducts: {
    id: string;
    name: string;
    brand: string;
    subcategory: string;
    subcategoryId: string;
  }[];
  categories: { id: string; name: string }[];
  subcategories: Record<string, { id: string; name: string }[]>;
  brands: { id: string; name: string }[];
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
        name: string;
        description?: string;
        metaTitle?: string;
        metaDescription?: string;
        slug: string;
        subcategoryId: number;
        brandName?: string;
      };
      variants: SaveWizardVariantPayload[];
    };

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

const ensureBrand = async (client: any, brandName?: string) => {
  const normalized = brandName?.trim();
  if (!normalized) return null;

  const lowerName = normalized.toLowerCase();
  const existing = await client
    .select({ id: branduri.id, nume: branduri.nume })
    .from(branduri)
    .where(isNull(branduri.deletedAt));
  const match = (existing as { id: number; nume: string }[]).find(
    (row: { id: number; nume: string }) => row.nume.toLowerCase() === lowerName,
  );
  if (match) return match.id;

  const baseSlug = generateSlug(normalized) || "brand";
  let slug = baseSlug;
  let suffix = 1;
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const [slugUsed] = await client
      .select({ id: branduri.id })
      .from(branduri)
      .where(and(eq(branduri.slug, slug), isNull(branduri.deletedAt)))
      .limit(1);
    if (!slugUsed) break;
    suffix += 1;
    slug = `${baseSlug}-${suffix}`;
  }

  const [created] = await client
    .insert(branduri)
    .values({ nume: normalized, slug })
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
    });
    variantsByProduct.set(row.produsId, bucket);
  });

  return variantsByProduct;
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
      categoryId: categorii.id,
      categoryName: categorii.nume,
      subcategoryId: subcategorii.id,
      subcategoryName: subcategorii.nume,
      brandName: branduri.nume,
    })
    .from(produse)
    .leftJoin(subcategorii, eq(subcategorii.id, produse.subcategorieId))
    .leftJoin(categorii, eq(categorii.id, subcategorii.categorieId))
    .leftJoin(branduri, eq(branduri.id, produse.brandId))
    .orderBy(desc(produse.createdAt));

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
      and(
        inArray(varianteProduse.produsId, productIds),
        isNull(varianteProduse.deletedAt),
      ),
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

export const getAddProductWizardData =
  async (): Promise<AddProductWizardData> => {
    const [
      existingProductsRows,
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
        .leftJoin(subcategorii, eq(subcategorii.id, produse.subcategorieId))
        .where(isNull(produse.deletedAt))
        .orderBy(produse.nume),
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

    return {
      existingProducts: existingProductsRows.map((row) => ({
        id: String(row.id),
        name: row.name,
        brand: row.brandName ?? "Fara brand",
        subcategory: row.subcategoryName ?? "Fara subcategorie",
        subcategoryId: String(row.subcategoryId ?? ""),
      })),
      categories: categoriesRows.map((row) => ({
        id: String(row.id),
        name: row.name,
      })),
      subcategories: subcategoriesMap,
      brands: brandsRows.map((row) => ({ id: String(row.id), name: row.name })),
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
  if (payload.variants.length === 0) {
    throw new Error("Adauga cel putin o varianta.");
  }

  return db.transaction(async (tx) => {
    let productId: number;
    let productSubcategoryId: number;

    if (payload.mode === "existing") {
      const [productRow] = await tx
        .select({
          id: produse.id,
          subcategoryId: produse.subcategorieId,
          deletedAt: produse.deletedAt,
        })
        .from(produse)
        .where(eq(produse.id, payload.productId))
        .limit(1);

      if (!productRow || productRow.deletedAt) {
        throw new Error("Produsul selectat nu exista sau este inactiv.");
      }

      productId = productRow.id;
      productSubcategoryId = productRow.subcategoryId;
    } else {
      await ensureUniqueProductSlug(payload.product.slug);

      const brandId = await ensureBrand(tx, payload.product.brandName);
      const [subcategoryRow] = await tx
        .select({ id: subcategorii.id, deletedAt: subcategorii.deletedAt })
        .from(subcategorii)
        .where(eq(subcategorii.id, payload.product.subcategoryId))
        .limit(1);

      if (!subcategoryRow || subcategoryRow.deletedAt) {
        throw new Error("Subcategoria selectata nu este valida.");
      }

      const [createdProduct] = await tx
        .insert(produse)
        .values({
          nume: payload.product.name.trim(),
          descriere: payload.product.description?.trim() || null,
          metaTitle: payload.product.metaTitle?.trim() || null,
          metaDescription: payload.product.metaDescription?.trim() || null,
          slug: payload.product.slug.trim(),
          subcategorieId: payload.product.subcategoryId,
          brandId,
        })
        .returning({ id: produse.id, subcategoryId: produse.subcategorieId });

      if (!createdProduct) {
        throw new Error("Nu s-a putut crea produsul.");
      }

      productId = createdProduct.id;
      productSubcategoryId = createdProduct.subcategoryId;
    }

    for (const variant of payload.variants) {
      await ensureUniqueVariantIdentity({
        slug: variant.slug.trim(),
        sku: variant.sku.trim(),
      });

      const uniquePriceTypes = new Set(
        variant.prices.map((price) => price.type),
      );
      if (uniquePriceTypes.size !== variant.prices.length) {
        throw new Error(
          "O varianta nu poate avea doua preturi active de acelasi tip.",
        );
      }

      const [createdVariant] = await tx
        .insert(varianteProduse)
        .values({
          produsId: productId,
          nume: variant.name.trim() || prettifySlug(variant.slug.trim()),
          slug: variant.slug.trim(),
          sku: variant.sku.trim(),
          esteActiva: variant.isActive,
          esteNou: variant.isNew,
          esteTop: variant.isTop,
          deletedAt: variant.isActive ? null : nowIso(),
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
            validDin: nowIso(),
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

      const imagesToSave = variant.images.filter(
        (image) => image.url.trim() !== "",
      );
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

      const variantAttributes = variant.attributes.filter(
        (attribute) =>
          (attribute.value?.trim() ?? "") !== "" || !!attribute.newValue,
      );
      if (variantAttributes.length > 0) {
        const linksToInsert: {
          variantaProdusId: number;
          atributId: number;
          valoareAtributId: number;
        }[] = [];

        for (const attribute of variantAttributes) {
          let finalAttributeId = attribute.attributeId;
          let finalValueId = attribute.valueId;

          if (attribute.newAttribute) {
            const [createdAttribute] = await tx
              .insert(atribute)
              .values({
                nume: attribute.newAttribute.name.trim(),
                slug: attribute.newAttribute.slug.trim(),
                tipValoare: attribute.newAttribute.valueType,
                esteFiltrabil: attribute.newAttribute.isFilterable,
                esteVizibil: attribute.newAttribute.isVisible,
              })
              .returning({ id: atribute.id });

            if (!createdAttribute) {
              throw new Error("Nu s-a putut crea atributul nou.");
            }
            finalAttributeId = createdAttribute.id;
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
            const [createdValue] = await tx
              .insert(valoriAtribute)
              .values({
                atributId: finalAttributeId,
                eticheta: attribute.newValue.label.trim(),
                valoare: attribute.newValue.value.trim(),
                slug: attribute.newValue.slug.trim(),
                unitate: attribute.newValue.unit?.trim() || null,
              })
              .returning({ id: valoriAtribute.id });

            if (!createdValue) {
              throw new Error("Nu s-a putut crea valoarea noua.");
            }
            finalValueId = createdValue.id;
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
            throw new Error(
              "Unele valori de atribut nu sunt valide pentru varianta.",
            );
          }

          await tx
            .insert(subcategoriiAtribute)
            .values({
              subcategorieId: productSubcategoryId,
              atributId: finalAttributeId,
            })
            .onConflictDoNothing();

          linksToInsert.push({
            variantaProdusId: createdVariant.id,
            atributId: finalAttributeId,
            valoareAtributId: finalValueId,
          });
        }

        await tx.insert(varianteProduseAtribute).values(linksToInsert);
      }
    }

    return { productId };
  });
};

export const softDeleteProduct = async (productId: number) => {
  const deletedAt = nowIso();
  await db.transaction(async (tx) => {
    await tx
      .update(varianteProduse)
      .set({ deletedAt })
      .where(
        and(
          eq(varianteProduse.produsId, productId),
          isNull(varianteProduse.deletedAt),
        ),
      );

    await tx
      .update(produse)
      .set({ deletedAt })
      .where(and(eq(produse.id, productId), isNull(produse.deletedAt)));
  });
};

export const updateProductBasic = async (payload: {
  productId: number;
  name: string;
  slug: string;
  description?: string;
  metaTitle?: string;
  metaDescription?: string;
}) => {
  await ensureUniqueProductSlug(payload.slug, payload.productId);
  const [updated] = await db
    .update(produse)
    .set({
      nume: payload.name.trim(),
      slug: payload.slug.trim(),
      descriere: payload.description?.trim() || null,
      metaTitle: payload.metaTitle?.trim() || null,
      metaDescription: payload.metaDescription?.trim() || null,
    })
    .where(and(eq(produse.id, payload.productId), isNull(produse.deletedAt)))
    .returning({ id: produse.id });

  if (!updated) {
    throw new Error("Produsul nu poate fi actualizat.");
  }
};

export const getVariantDetailsById = async (
  variantId: number,
): Promise<VariantaDetalii | null> => {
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
    .leftJoin(subcategorii, eq(subcategorii.id, produse.subcategorieId))
    .where(eq(varianteProduse.id, variantId))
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
      .where(eq(preturi.variantaProdusId, variantId))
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
      .where(eq(administrareStock.variantaProdusId, variantId))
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
      .where(eq(imaginiProduse.variantaProdusId, variantId))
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
        value: valoriAtribute.valoare,
        valueSlug: valoriAtribute.slug,
      })
      .from(varianteProduseAtribute)
      .innerJoin(atribute, eq(atribute.id, varianteProduseAtribute.atributId))
      .innerJoin(
        valoriAtribute,
        eq(valoriAtribute.id, varianteProduseAtribute.valoareAtributId),
      )
      .where(eq(varianteProduseAtribute.variantaProdusId, variantId)),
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

export const getVariantAttributeOptions = async (variantId: number) => {
  const [variantRow] = await db
    .select({
      subcategoryId: produse.subcategorieId,
    })
    .from(varianteProduse)
    .innerJoin(produse, eq(produse.id, varianteProduse.produsId))
    .where(eq(varianteProduse.id, variantId))
    .limit(1);

  if (!variantRow) return [];

  const linkedAttributeRows = await db
    .select({
      id: subcategoriiAtribute.atributId,
    })
    .from(subcategoriiAtribute)
    .where(eq(subcategoriiAtribute.subcategorieId, variantRow.subcategoryId));

  const linkedAttributeIds = new Set(linkedAttributeRows.map((row) => row.id));

  const attributeRows = await db
    .select({
      id: atribute.id,
      nume: atribute.nume,
      slug: atribute.slug,
      tipValoare: atribute.tipValoare,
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
    id: attribute.id,
    nume: attribute.nume,
    slug: attribute.slug,
    tipValoare: attribute.tipValoare,
    linkedToSubcategory: linkedAttributeIds.has(attribute.id),
    valori: valueRows
      .filter((value) => value.attributeId === attribute.id)
      .map((value) => ({
        id: value.id,
        valoare: value.value,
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
  await ensureUniqueVariantIdentity({
    slug: payload.slug.trim(),
    sku: payload.sku.trim(),
    excludeId: payload.variantId,
  });

  await db
    .update(varianteProduse)
    .set({
      nume: payload.name.trim(),
      slug: payload.slug.trim(),
      sku: payload.sku.trim(),
      esteActiva: payload.isActive,
      esteNou: payload.isNew,
      esteTop: payload.isTop,
      deletedAt: payload.isActive ? null : nowIso(),
    })
    .where(eq(varianteProduse.id, payload.variantId));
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
  const validFromDate = new Date(payload.validDin);
  if (Number.isNaN(validFromDate.getTime())) {
    throw new Error("Data de start este invalida.");
  }
  const validFrom = validFromDate.toISOString();

  const validToDate = payload.validPana ? new Date(payload.validPana) : null;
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
        eq(preturi.variantaProdusId, payload.variantId),
        eq(preturi.tip, payload.tip),
        payload.priceId ? ne(preturi.id, payload.priceId) : sql`true`,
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

  if (payload.priceId) {
    await db
      .update(preturi)
      .set({
        tip: payload.tip,
        valoare: String(payload.valoare),
        valuta: payload.valuta.trim() || "MDL",
        validDin: validFrom,
        validPana: validTo,
      })
      .where(
        and(
          eq(preturi.id, payload.priceId),
          eq(preturi.variantaProdusId, payload.variantId),
        ),
      );
    return;
  }

  await db.insert(preturi).values({
    variantaProdusId: payload.variantId,
    tip: payload.tip,
    valoare: String(payload.valoare),
    valuta: payload.valuta.trim() || "MDL",
    validDin: validFrom,
    validPana: validTo,
  });
};

export const closeVariantPrice = async (priceId: number, variantId: number) => {
  await db
    .update(preturi)
    .set({ validPana: nowIso() })
    .where(
      and(eq(preturi.id, priceId), eq(preturi.variantaProdusId, variantId)),
    );
};

export const adjustVariantStock = async (payload: {
  variantId: number;
  delta: number;
  motiv: "manual" | "comanda" | "retur" | "import";
  nota?: string;
}) => {
  if (!payload.delta || !Number.isFinite(payload.delta)) {
    throw new Error("Delta stoc invalid.");
  }

  await db.transaction(async (tx) => {
    const [variant] = await tx
      .select({ id: varianteProduse.id })
      .from(varianteProduse)
      .where(eq(varianteProduse.id, payload.variantId))
      .limit(1);
    if (!variant) {
      throw new Error("Varianta nu exista.");
    }

    await tx.execute(
      sql`select ${varianteProduse.id} from ${varianteProduse} where ${varianteProduse.id} = ${payload.variantId} for update`,
    );

    const [latest] = await tx
      .select({ stocActual: administrareStock.stocActual })
      .from(administrareStock)
      .where(eq(administrareStock.variantaProdusId, payload.variantId))
      .orderBy(desc(administrareStock.createdAt))
      .limit(1);
    const current = latest?.stocActual ?? 0;
    const next = current + payload.delta;
    if (next < 0) {
      throw new Error("Stocul nu poate deveni negativ.");
    }

    await tx.insert(administrareStock).values({
      variantaProdusId: payload.variantId,
      delta: payload.delta,
      motiv: payload.motiv,
      stocActual: next,
      nota: payload.nota?.trim() || null,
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
  await db.transaction(async (tx) => {
    if (payload.imageId) {
      await tx
        .update(imaginiProduse)
        .set({
          url: payload.url.trim(),
          alt: payload.alt.trim(),
          estePrincipala: payload.isPrimary,
        })
        .where(
          and(
            eq(imaginiProduse.id, payload.imageId),
            eq(imaginiProduse.variantaProdusId, payload.variantId),
          ),
        );
    } else {
      await tx.insert(imaginiProduse).values({
        variantaProdusId: payload.variantId,
        url: payload.url.trim(),
        alt: payload.alt.trim(),
        estePrincipala: payload.isPrimary,
      });
    }

    if (payload.isPrimary) {
      await tx
        .update(imaginiProduse)
        .set({ estePrincipala: false })
        .where(
          and(
            eq(imaginiProduse.variantaProdusId, payload.variantId),
            payload.imageId
              ? ne(imaginiProduse.id, payload.imageId)
              : sql`true`,
          ),
        );
    }
  });
};

export const deleteVariantImage = async (
  variantId: number,
  imageId: number,
) => {
  await db.transaction(async (tx) => {
    await tx
      .delete(imaginiProduse)
      .where(
        and(
          eq(imaginiProduse.id, imageId),
          eq(imaginiProduse.variantaProdusId, variantId),
        ),
      );

    const remaining = await tx
      .select({
        id: imaginiProduse.id,
        isPrimary: imaginiProduse.estePrincipala,
      })
      .from(imaginiProduse)
      .where(eq(imaginiProduse.variantaProdusId, variantId))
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
  const [variantRow] = await db
    .select({
      subcategoryId: produse.subcategorieId,
    })
    .from(varianteProduse)
    .innerJoin(produse, eq(produse.id, varianteProduse.produsId))
    .where(eq(varianteProduse.id, payload.variantId))
    .limit(1);
  if (!variantRow) {
    throw new Error("Varianta nu exista.");
  }

  await db.transaction(async (tx) => {
    let finalAttributeId = payload.attributeId;
    let finalValueId = payload.valueId;

    if (payload.newAttribute) {
      const [createdAttribute] = await tx
        .insert(atribute)
        .values({
          nume: payload.newAttribute.name.trim(),
          slug: payload.newAttribute.slug.trim(),
          tipValoare: payload.newAttribute.valueType,
          esteFiltrabil: payload.newAttribute.isFilterable,
          esteVizibil: payload.newAttribute.isVisible,
        })
        .returning({ id: atribute.id });

      if (!createdAttribute) {
        throw new Error("Nu s-a putut crea atributul nou.");
      }
      finalAttributeId = createdAttribute.id;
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

    if (payload.newValue) {
      const [createdValue] = await tx
        .insert(valoriAtribute)
        .values({
          atributId: finalAttributeId,
          eticheta: payload.newValue.label.trim(),
          valoare: payload.newValue.value.trim(),
          slug: payload.newValue.slug.trim(),
          unitate: payload.newValue.unit?.trim() || null,
        })
        .returning({ id: valoriAtribute.id });

      if (!createdValue) {
        throw new Error("Nu s-a putut crea valoarea noua.");
      }
      finalValueId = createdValue.id;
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

    await tx
      .insert(subcategoriiAtribute)
      .values({
        subcategorieId: variantRow.subcategoryId,
        atributId: finalAttributeId,
      })
      .onConflictDoNothing();

    if (payload.linkId) {
      await tx
        .update(varianteProduseAtribute)
        .set({
          atributId: finalAttributeId,
          valoareAtributId: finalValueId,
        })
        .where(
          and(
            eq(varianteProduseAtribute.id, payload.linkId),
            eq(varianteProduseAtribute.variantaProdusId, payload.variantId),
          ),
        );
      return;
    }

    await tx.insert(varianteProduseAtribute).values({
      variantaProdusId: payload.variantId,
      atributId: finalAttributeId,
      valoareAtributId: finalValueId,
    });
  });
};

export const deleteVariantAttribute = async (
  variantId: number,
  linkId: number,
) => {
  await db
    .delete(varianteProduseAtribute)
    .where(
      and(
        eq(varianteProduseAtribute.id, linkId),
        eq(varianteProduseAtribute.variantaProdusId, variantId),
      ),
    );
};
