import { cache, Suspense } from "react";
import { and, desc, eq, isNotNull, isNull, sql } from "drizzle-orm";
import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import {
  ProductContent,
  ProductPageLoadingSkeleton,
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
import {
  buildVariantSelectors,
  splitAttributeUnit,
  withUnit,
  type VariantSelectorRow,
} from "@/features/catalog/variant-selectors";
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
      liveVariantCount: sql<number>`(
        select count(*)::int from variante_produse sibling
        where sibling.produs_id = ${produse.id} and sibling.deleted_at is null
      )`,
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
        // Inactiv (fara pret/imagine) = 404, ca in cos, checkout si sitemap.
        eq(varianteProduse.esteActiva, true),
      ),
    )
    .limit(1);
  return row ?? null;
});

// Dublurile de varianta (acelasi nume, alt cod de furnizor) au fost sterse
// logic; linkurile lor vechi, deja indexate, trimit la varianta pastrata.
const getReplacementSlug = cache(async (slug: string) => {
  const [deleted] = await db
    .select({ nume: varianteProduse.nume })
    .from(varianteProduse)
    .where(and(eq(varianteProduse.slug, slug), isNotNull(varianteProduse.deletedAt)))
    .limit(1);
  if (!deleted) return null;

  const [live] = await db
    .select({ slug: varianteProduse.slug })
    .from(varianteProduse)
    .innerJoin(produse, eq(produse.id, varianteProduse.produsId))
    .where(
      and(
        sql`lower(${varianteProduse.nume}) = lower(${deleted.nume})`,
        isNull(varianteProduse.deletedAt),
        isNull(produse.deletedAt),
      ),
    )
    .limit(1);
  return live?.slug ?? null;
});

const getDetails = cache((variantId: number) => getVariantDetailsById(variantId));

const priceFormat = new Intl.NumberFormat("ro-MD", { maximumFractionDigits: 2 });

const snapshotFor = (details: NonNullable<Awaited<ReturnType<typeof getDetails>>>) =>
  getPriceSnapshot(
    details.preturi.map((price) => ({
      tip: price.tip,
      valoare: Number(price.valoare),
      validDin: price.validDin,
      validPana: price.validPana,
      createdAt: price.validDin,
    })),
  );

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const meta = await getVariantMeta(slug);
  if (!meta) {
    // Metadata se rezolva inainte de streaming pentru crawlere, deci aici
    // redirectul iese ca 308 real; din pagina ar iesi 200 + meta refresh.
    const replacement = await getReplacementSlug(slug);
    if (replacement) permanentRedirect(`/product/${replacement}`);
    notFound();
  }
  const details = await getDetails(meta.variantId);
  if (!details) notFound();

  const displayName = meta.variantName || meta.productName;
  // Meta-urile stau pe produs; la un produs cu mai multe variante ar da
  // titlul unei singure culori/memorii pe toate paginile lui.
  const ownMeta = meta.liveVariantCount <= 1;
  const price = priceFormat.format(snapshotFor(details).price);
  const inStock = details.stoc.curent > 0;
  // Layout-ul adauga „| Cinstit".
  const title =
    (ownMeta && meta.metaTitle) ||
    `${displayName} – ${price} lei${inStock ? "" : " (stoc epuizat)"}`;
  const keySpecs = details.atribute
    .slice(0, 3)
    .map((attribute) => {
      const { label, unit } = splitAttributeUnit(attribute.atribut.nume);
      return `${label}: ${withUnit(attribute.valoare.eticheta, unit)}`;
    })
    .join(", ");
  const description =
    (ownMeta && meta.metaDescription) ||
    `${displayName} la ${price} lei.${keySpecs ? ` ${keySpecs}.` : ""} Livrare în toată Moldova, retur 14 zile.`;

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

// 404/308 se decid aici, inainte de <Suspense>: dupa el raspunsul a pornit
// deja cu 200 (de aceea ruta nu mai are loading.tsx).
export default async function ProductPage({ params }: PageProps) {
  const { slug } = await params;

  const variantMeta = await getVariantMeta(slug);

  if (!variantMeta) {
    const replacement = await getReplacementSlug(slug);
    if (replacement) permanentRedirect(`/product/${replacement}`);
    notFound();
  }

  return (
    <Suspense fallback={<ProductPageLoadingSkeleton />}>
      <ProductBody variantMeta={variantMeta} />
    </Suspense>
  );
}

async function ProductBody({
  variantMeta,
}: {
  variantMeta: NonNullable<Awaited<ReturnType<typeof getVariantMeta>>>;
}) {
  const [details, userId] = await Promise.all([
    getDetails(variantMeta.variantId),
    getExistingEffectiveUserId(),
  ]);
  if (!details) notFound();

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

  const priceSnapshot = snapshotFor(details);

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
        eq(varianteProduse.esteActiva, true),
        isNull(atribute.deletedAt),
        isNull(valoriAtribute.deletedAt),
      ),
    );

  const variantSelectors = buildVariantSelectors(
    productSelectorRows as VariantSelectorRow[],
    variantMeta.variantSlug,
  );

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

  const categoryHref = variantMeta.categorySlug
    ? `/categorie/${variantMeta.categorySlug}`
    : null;
  const subcategoryHref =
    categoryHref && variantMeta.subcategorySlug
      ? `${categoryHref}/${variantMeta.subcategorySlug}`
      : null;
  // Doar stramosii: ultimul nivel ar repeta titlul h1 aflat imediat dedesubt si
  // pe telefon impingea pretul cu un rand. Traseul complet ramane in JSON-LD.
  const ancestors = [
    ...(categoryHref && variantMeta.categoryName
      ? [{ label: variantMeta.categoryName, href: categoryHref }]
      : []),
    ...(subcategoryHref && variantMeta.subcategoryName
      ? [{ label: variantMeta.subcategoryName, href: subcategoryHref }]
      : []),
  ];
  const breadcrumbItems: Array<{ label: string; href?: string }> = [
    { label: "Acasă", href: "/" },
    ...ancestors,
  ];
  const productUrl = `${companyProfile.websiteUrl}/product/${product.slug}`;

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
            url: productUrl,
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
              url: productUrl,
              itemCondition: "https://schema.org/NewCondition",
              seller: { "@type": "Organization", name: companyProfile.siteName },
              // Termenul e cel publicat pe /livrare-si-retur; costul de livrare
              // nu e fix pe site, deci shippingDetails lipseste intentionat.
              hasMerchantReturnPolicy: {
                "@type": "MerchantReturnPolicy",
                applicableCountry: "MD",
                returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
                merchantReturnDays: 14,
                returnFees: "https://schema.org/ReturnFeesCustomerResponsibility",
                // /livrare-si-retur: clientul expediaza produsul inapoi.
                returnMethod: "https://schema.org/ReturnByMail",
              },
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
              ...ancestors.map((item, index) => ({
                "@type": "ListItem",
                position: index + 2,
                name: item.label,
                item: `${companyProfile.websiteUrl}${item.href}`,
              })),
              {
                "@type": "ListItem",
                position: ancestors.length + 2,
                name: product.title,
              },
            ],
          }),
        }}
      />
    </main>
  );
}
