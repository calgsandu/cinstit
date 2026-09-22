import { cache } from "react";
import { and, desc, eq, isNull } from "drizzle-orm";
import type { Metadata } from "next";
import {
  ProductContent,
  ProductNotFound,
  ProductRecommendations,
  type ProductView,
} from "@/features/catalog";
import {
  getRecommendedProductsForVariantIds,
  getVariantDetailsById,
} from "@/features/catalog/server";
import { getWishlistSnapshot } from "@/features/commerce/server";
import { db } from "@/lib/db";
import {
  atribute,
  branduri,
  categorii,
  imaginiProduse,
  produse,
  subcategorii,
  valoriAtribute,
  varianteProduse,
  varianteProduseAtribute,
} from "@/lib/db/schema";
import { companyProfile } from "@/lib/site/compliance";
import { getExistingEffectiveUserId } from "@/lib/server/user-context";
import { safeJsonLd } from "@/lib/utils/normalizers";
import { getPriceSnapshot } from "@/lib/utils/price";
import { defaultSocialImage } from "@/lib/site/organization-json-ld";

export const revalidate = 3600;

type PageProps = {
  params: Promise<{
    slug: string;
  }>;
};

const getVariantMeta = cache(async (slug: string) => {
  const [row] = await db
    .select({
      variantId: varianteProduse.id,
      variantSlug: varianteProduse.slug,
      variantName: varianteProduse.nume,
      productName: produse.nume,
      productDescription: produse.descriere,
      metaTitle: produse.metaTitle,
      metaDescription: produse.metaDescription,
      categorySlug: categorii.slug,
      categoryName: categorii.nume,
      subcategorySlug: subcategorii.slug,
      subcategoryName: subcategorii.nume,
      brandName: branduri.nume,
    })
    .from(varianteProduse)
    .innerJoin(produse, eq(produse.id, varianteProduse.produsId))
    .leftJoin(subcategorii, eq(subcategorii.id, produse.subcategorieId))
    .leftJoin(categorii, eq(categorii.id, produse.categorieId))
    .leftJoin(branduri, eq(branduri.id, produse.brandId))
    .where(
      and(
        eq(varianteProduse.slug, slug),
        isNull(varianteProduse.deletedAt),
        isNull(produse.deletedAt),
      ),
    )
    .limit(1);
  return row ?? null;
});

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const meta = await getVariantMeta(slug);
  if (!meta) return {};

  const displayName = meta.variantName || meta.productName;
  const title = meta.metaTitle || displayName;
  const description =
    meta.metaDescription ||
    (meta.productDescription ? meta.productDescription.slice(0, 160) : null) ||
    `Cumpără ${displayName} la Cinstit. Livrare rapidă în Moldova.`;

  const [firstImage] = await db
    .select({ url: imaginiProduse.url })
    .from(imaginiProduse)
    .where(eq(imaginiProduse.variantaProdusId, meta.variantId))
    .orderBy(desc(imaginiProduse.estePrincipala), desc(imaginiProduse.createdAt))
    .limit(1);

  return {
    title,
    description,
    alternates: { canonical: `/product/${slug}` },
    openGraph: {
      title,
      description,
      url: `/product/${slug}`,
      type: "website",
      siteName: companyProfile.siteName,
      locale: "ro_RO",
      ...(firstImage?.url
        ? {
            images: [
              {
                url: firstImage.url,
                alt: displayName,
              },
            ],
          }
        : {
            images: [
              {
                url: defaultSocialImage,
                width: 1200,
                height: 630,
                alt: displayName,
              },
            ],
          }),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [firstImage?.url ?? defaultSocialImage],
    },
  };
}

// Importul tine unitatea in numele atributului, intre acolade: „Capacitate
// stocare{GB}". Asa ajungea si pe ecran. O scoatem din eticheta si o lipim de
// valoare, unde inseamna ceva: „Capacitate stocare: 512 GB".
const ATTRIBUTE_UNIT_PATTERN = /\s*\{([^}]+)\}\s*/;

const splitAttributeUnit = (name: string) => {
  const match = name.match(ATTRIBUTE_UNIT_PATTERN);
  if (!match) return { label: name.trim(), unit: null as string | null };
  return {
    label: name.replace(ATTRIBUTE_UNIT_PATTERN, " ").trim(),
    unit: match[1].trim() || null,
  };
};

const withUnit = (value: string, unit: string | null) => {
  const trimmed = value.trim();
  if (!unit || !trimmed) return trimmed;
  return trimmed.toLowerCase().endsWith(unit.toLowerCase()) ? trimmed : `${trimmed} ${unit}`;
};

const normalizeHexColor = (value?: string | null) => {
  const input = value?.trim();
  if (!input) return null;
  const withHash = input.startsWith("#") ? input : `#${input}`;
  const valid = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(withHash);
  return valid ? withHash.toUpperCase() : null;
};

type VariantSelectorRow = {
  variantSlug: string;
  attributeName: string;
  attributeSlug: string;
  attributeType: "text" | "color" | "number" | "boolean";
  attributeIsSelector: boolean;
  valueLabel: string;
  value: string;
};


export default async function ProductPage({ params }: PageProps) {
  const { slug } = await params;

  const variantMeta = await getVariantMeta(slug);

  if (!variantMeta) {
    return <ProductNotFound />;
  }

  const [details, userId] = await Promise.all([
    getVariantDetailsById(variantMeta.variantId),
    getExistingEffectiveUserId(),
  ]);
  if (!details) {
    return <ProductNotFound />;
  }

  const wishlistSnapshot = userId
    ? await getWishlistSnapshot(userId)
    : { items: [] };
  const isWishlisted = wishlistSnapshot.items.some(
    (item) => item.variantId === variantMeta.variantId,
  );
  const wishlistedVariantIds = new Set(
    wishlistSnapshot.items.map((item) => item.variantId),
  );

  const variantImageRows = details.imagini ?? [];
  const parentProductImageRows =
    variantImageRows.length === 0
      ? await db
          .select({
            url: imaginiProduse.url,
            estePrincipala: imaginiProduse.estePrincipala,
          })
          .from(imaginiProduse)
          .innerJoin(
            varianteProduse,
            eq(varianteProduse.id, imaginiProduse.variantaProdusId),
          )
          .where(
            and(
              eq(varianteProduse.produsId, details.varianta.produsId),
              isNull(varianteProduse.deletedAt),
            ),
          )
          .orderBy(
            desc(imaginiProduse.estePrincipala),
            desc(imaginiProduse.createdAt),
          )
      : [];

  const imageRows = variantImageRows.length
    ? variantImageRows
    : parentProductImageRows;
  const galleryImages = imageRows
    .map((image) => image.url)
    .filter((url): url is string => Boolean(url?.trim()));
  const mainImage =
    imageRows.find((image) => image.estePrincipala && image.url)?.url ??
    galleryImages[0] ??
    "/logoresized.png";

  const priceSnapshot = getPriceSnapshot(
    details.preturi.map((price) => ({
      tip: price.tip,
      valoare: Number(price.valoare),
      validDin: price.validDin,
      validPana: price.validPana,
      createdAt: price.validDin,
    })),
  );

  const relatedProducts = await getRecommendedProductsForVariantIds({
    sourceVariantIds: [variantMeta.variantId],
    wishlistedVariantIds,
    limit: 8,
  });

  const productSelectorRows = await db
    .select({
      variantSlug: varianteProduse.slug,
      attributeName: atribute.nume,
      attributeSlug: atribute.slug,
      attributeType: atribute.tipValoare,
      attributeIsSelector: atribute.esteSelector,
      valueLabel: valoriAtribute.eticheta,
      value: valoriAtribute.valoare,
    })
    .from(varianteProduse)
    .innerJoin(
      varianteProduseAtribute,
      eq(varianteProduseAtribute.variantaProdusId, varianteProduse.id),
    )
    .innerJoin(atribute, eq(atribute.id, varianteProduseAtribute.atributId))
    .innerJoin(
      valoriAtribute,
      eq(valoriAtribute.id, varianteProduseAtribute.valoareAtributId),
    )
    .where(
      and(
        eq(varianteProduse.produsId, details.varianta.produsId),
        isNull(varianteProduse.deletedAt),
        isNull(atribute.deletedAt),
        isNull(valoriAtribute.deletedAt),
      ),
    );

  const selectorRows = productSelectorRows as VariantSelectorRow[];
  const variantAttributesMap = new Map<string, Map<string, VariantSelectorRow>>();
  const selectorValuesByAttribute = new Map<string, Set<string>>();

  for (const row of selectorRows) {
    const variantBucket = variantAttributesMap.get(row.variantSlug) ?? new Map();
    variantBucket.set(row.attributeSlug, row);
    variantAttributesMap.set(row.variantSlug, variantBucket);

    const valuesBucket =
      selectorValuesByAttribute.get(row.attributeSlug) ?? new Set<string>();
    valuesBucket.add(row.value);
    selectorValuesByAttribute.set(row.attributeSlug, valuesBucket);
  }

  const currentVariantAttributes =
    variantAttributesMap.get(variantMeta.variantSlug) ?? new Map();

  // Doua atribute pot imparti variantele exact la fel — „Culoare" (Albastru /
  // Neagra) si „Nuanta culoare" (Albastru / Negru) — si atunci pagina arata
  // doua selectoare care fac acelasi lucru. Pastram doar primul dintr-un grup
  // redundant, cu atributele de tip `color` puse in fata, ca alegerea ramasa sa
  // fie cea cu pastile colorate. Cel eliminat ramane in tabelul de specificatii.
  // Comparam gruparea variantelor, nu valorile: „Culoare" tine un hex, iar
  // „Nuanta culoare" un cuvant, deci sirurile brute nu s-ar potrivi niciodata.
  // Numerotam valorile in ordinea aparitiei si comparam sablonul rezultat.
  const partitionKey = (attributeSlug: string) => {
    const groupIds = new Map<string, number>();
    return Array.from(variantAttributesMap.keys())
      .sort()
      .map((variantSlug) => {
        const value = variantAttributesMap.get(variantSlug)?.get(attributeSlug)?.value ?? "";
        if (!groupIds.has(value)) groupIds.set(value, groupIds.size);
        return groupIds.get(value);
      })
      .join(",");
  };

  // Unirea produselor in variante a facut ca orice atribut care difera intre
  // variante sa devina selector — inclusiv „grafica integrata" sau „rezolutia
  // display-ului", care sunt diferente incidentale intre unitati, nu alegeri.
  // Selectoarele vin acum din atributele marcate `este_selector`. Daca niciunul
  // marcat nu difera, cadem inapoi pe vechea regula, ca variantele sa ramana
  // accesibile din pagina, nu doar din cautare.
  const allDiffering = Array.from(selectorValuesByAttribute.entries())
    .map(([attributeSlug, values]) => ({
      attributeSlug,
      values,
      row: selectorRows.find((row) => row.attributeSlug === attributeSlug),
    }))
    .filter((entry): entry is typeof entry & { row: VariantSelectorRow } => {
      if (!entry.row) return false;
      if (entry.row.attributeType === "color") return true;
      return entry.values.size > 1;
    });

  const flagged = allDiffering.filter((entry) => entry.row.attributeIsSelector);
  const candidateAttributes = (flagged.length > 0 ? flagged : allDiffering).sort((a, b) => {
    const aColor = a.row.attributeType === "color" ? 0 : 1;
    const bColor = b.row.attributeType === "color" ? 0 : 1;
    return aColor - bColor;
  });

  const seenPartitions = new Set<string>();
  const selectorAttributes = candidateAttributes
    .filter((entry) => {
      const key = partitionKey(entry.attributeSlug);
      if (seenPartitions.has(key)) return false;
      seenPartitions.add(key);
      return true;
    })
    .map((entry) => entry.row);

  const variantSelectors = selectorAttributes.map((attribute) => {
    const { label: attributeLabel, unit: attributeUnit } = splitAttributeUnit(
      attribute.attributeName,
    );
    const optionsMap = new Map<
      string,
      {
        label: string;
        value: string;
        variantSlug: string;
        isCurrent: boolean;
        hex?: string;
      }
    >();

    const distinctOptions = selectorRows.filter(
      (row) => row.attributeSlug === attribute.attributeSlug,
    );

    for (const optionRow of distinctOptions) {
      if (optionsMap.has(optionRow.value)) continue;

      const exactMatchVariant = Array.from(variantAttributesMap.entries()).find(
        ([, attributes]) => {
          const candidate = attributes.get(attribute.attributeSlug);
          if (!candidate || candidate.value !== optionRow.value) return false;

          for (const [selectedAttributeSlug, selectedAttribute] of currentVariantAttributes.entries()) {
            if (selectedAttributeSlug === attribute.attributeSlug) continue;
            const candidateAttribute = attributes.get(selectedAttributeSlug);
            if (!candidateAttribute || candidateAttribute.value !== selectedAttribute.value) {
              return false;
            }
          }

          return true;
        },
      );

      const fallbackVariant = variantAttributesMap.get(optionRow.variantSlug)
        ? optionRow.variantSlug
        : variantMeta.variantSlug;

      const hex = normalizeHexColor(optionRow.value);
      const shouldUseColor = optionRow.attributeType === "color" || Boolean(hex);

      optionsMap.set(optionRow.value, {
        label: withUnit(optionRow.valueLabel, attributeUnit),
        value: optionRow.value,
        variantSlug: exactMatchVariant?.[0] ?? fallbackVariant,
        isCurrent:
          (currentVariantAttributes.get(attribute.attributeSlug)?.value ?? "") ===
          optionRow.value,
        hex: shouldUseColor && hex ? hex : undefined,
      });
    }

    return {
      attributeName: attributeLabel,
      attributeSlug: attribute.attributeSlug,
      valueType: attribute.attributeType,
      options: Array.from(optionsMap.values()),
    };
  });

  const colorOptions = variantSelectors
    .find((group) => group.valueType === "color")
    ?.options.filter((option) => option.hex)
    .map((option) => ({
      hex: option.hex!,
      label: option.label,
      variantSlug: option.variantSlug,
      isCurrent: option.isCurrent,
    })) ?? [];

  const product: ProductView = {
    id: String(details.varianta.dbId),
    variantId: details.varianta.dbId,
    slug: variantMeta.variantSlug,
    title: details.varianta.nume,
    description: variantMeta.productDescription ?? undefined,
    price: String(priceSnapshot.price),
    oldPrice:
      typeof priceSnapshot.oldPrice === "number"
        ? String(priceSnapshot.oldPrice)
        : undefined,
    image: mainImage,
    images: galleryImages.length ? galleryImages : [mainImage],
    isNew: Boolean(details.varianta.esteNou),
    isDiscounted: priceSnapshot.isDiscounted,
    inStock: details.stoc.curent > 0,
    stockCount: details.stoc.curent,
    category: variantMeta.categorySlug ?? "",
    subcategory: variantMeta.subcategorySlug ?? "",
    brand: variantMeta.brandName ?? "",
    isWishlisted,
    colorOptions,
    variantSelectors,
    specifications: details.atribute.map((attribute) => {
      const { label, unit } = splitAttributeUnit(attribute.atribut.nume);
      return { label, value: withUnit(attribute.valoare.eticheta, unit) };
    }),
  };

  // Doar stramosii: ultimul nivel ar repeta titlul h1 aflat imediat dedesubt si
  // pe telefon impingea pretul cu un rand. Traseul complet ramane in JSON-LD.
  const breadcrumbItems: Array<{ label: string; href?: string }> = [
    { label: "Acasă", href: "/" },
    ...(variantMeta.categorySlug && variantMeta.categoryName
      ? [{ label: variantMeta.categoryName, href: `/categorie/${variantMeta.categorySlug}` }]
      : []),
  ];

  return (
    <main className="relative overflow-hidden bg-cinstit-secondary">
      {/* Decorul a fost redus la doua accente sus si unul jos: cele zece de
          dinainte concurau cu pretul si cu galeria. */}
      <div className="pointer-events-none absolute left-[2%] top-24 h-14 w-14 rounded-full border-[8px] border-cinstit-main/22 sm:h-16 sm:w-16 lg:left-[5%] lg:top-28 lg:h-20 lg:w-20 lg:border-[10px]" />
      <div className="pattern-confetti pointer-events-none absolute right-[3%] bottom-[28rem] h-16 w-16 rounded-[1.25rem] opacity-55 sm:h-18 sm:w-18 md:right-[7%] md:bottom-[30rem] md:h-24 md:w-24 md:rounded-[1.75rem]" />

      <div className="site-container relative py-10 md:py-14">
        <ProductContent product={product} breadcrumb={breadcrumbItems} />
        <div className="mt-14 md:mt-18 xl:mt-24">
          <ProductRecommendations products={relatedProducts} />
        </div>
      </div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: safeJsonLd({
            "@context": "https://schema.org",
            "@type": "Product",
            name: product.title,
            description: product.description,
            image: product.images,
            url: `${companyProfile.websiteUrl}/product/${product.slug}`,
            ...(details.varianta.sku ? { sku: details.varianta.sku } : {}),
            ...(product.brand ? { brand: { "@type": "Brand", name: product.brand } } : {}),
            ...(variantMeta.categoryName ? { category: variantMeta.categoryName } : {}),
            offers: {
              "@type": "Offer",
              price: product.price,
              priceCurrency: "MDL",
              availability: product.inStock
                ? "https://schema.org/InStock"
                : "https://schema.org/OutOfStock",
              url: `${companyProfile.websiteUrl}/product/${product.slug}`,
            },
          }),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: safeJsonLd({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Acasă", item: companyProfile.websiteUrl },
              ...(variantMeta.categorySlug && variantMeta.categoryName
                ? [
                    {
                      "@type": "ListItem",
                      position: 2,
                      name: variantMeta.categoryName,
                      item: `${companyProfile.websiteUrl}/categorie/${variantMeta.categorySlug}`,
                    },
                  ]
                : []),
              {
                "@type": "ListItem",
                position: variantMeta.categorySlug ? 3 : 2,
                name: product.title,
              },
            ],
          }),
        }}
      />
    </main>
  );
}
