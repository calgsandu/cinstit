import type { MetadataRoute } from "next";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/lib/db";
import { categorii, varianteProduse, produse } from "@/lib/db/schema";
import { companyProfile } from "@/lib/site/compliance";

// Generated on-demand (cached 1h) rather than prerendered at build time: the
// product query is large and a slow/unreachable DB during build would fail the
// whole deploy for a non-critical route.
export const dynamic = "force-dynamic";
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = companyProfile.websiteUrl;

  const [categories, variants] = await Promise.all([
    db
      .select({ slug: categorii.slug, createdAt: categorii.createdAt })
      .from(categorii)
      .where(isNull(categorii.deletedAt)),
    db
      .select({ slug: varianteProduse.slug, createdAt: varianteProduse.createdAt })
      .from(varianteProduse)
      .innerJoin(produse, eq(produse.id, varianteProduse.produsId))
      .where(
        and(
          isNull(varianteProduse.deletedAt),
          isNull(produse.deletedAt),
          eq(varianteProduse.esteActiva, true),
        ),
      ),
  ]);

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: base, lastModified: new Date(), changeFrequency: "daily", priority: 1.0 },
    { url: `${base}/produse-top`, lastModified: new Date(), changeFrequency: "daily", priority: 0.8 },
    { url: `${base}/contact`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.4 },
    { url: `${base}/termeni-si-conditii`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.3 },
    { url: `${base}/politica-de-confidentialitate`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.3 },
    { url: `${base}/livrare-si-retur`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.4 },
  ];

  const categoryRoutes: MetadataRoute.Sitemap = categories.map((cat) => ({
    url: `${base}/categorie/${cat.slug}`,
    lastModified: cat.createdAt ? new Date(cat.createdAt) : new Date(),
    changeFrequency: "daily",
    priority: 0.8,
  }));

  const productRoutes: MetadataRoute.Sitemap = variants.map((v) => ({
    url: `${base}/product/${v.slug}`,
    lastModified: v.createdAt ? new Date(v.createdAt) : new Date(),
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  return [...staticRoutes, ...categoryRoutes, ...productRoutes];
}
