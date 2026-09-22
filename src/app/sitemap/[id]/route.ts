import { and, asc, eq, isNull } from "drizzle-orm";
import { db } from "@/lib/db";
import { categorii, varianteProduse, produse } from "@/lib/db/schema";
import { companyProfile } from "@/lib/site/compliance";
import { SITEMAP_CHUNK_SIZE, siteBase, urlset } from "@/lib/site/sitemap";

export const revalidate = 3600;

const STATIC_PATHS: [path: string, changefreq: string, priority: number][] = [
  ["", "daily", 1.0],
  ["/produse-top", "daily", 0.8],
  ["/contact", "monthly", 0.4],
  ["/termeni-si-conditii", "monthly", 0.3],
  ["/politica-de-confidentialitate", "monthly", 0.3],
  ["/livrare-si-retur", "monthly", 0.4],
];

function xml(body: string) {
  return new Response(body, {
    headers: {
      "Content-Type": "application/xml",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const chunk = Number(id.replace(/\.xml$/, ""));
  if (!Number.isInteger(chunk) || chunk < 0) return new Response("Not found", { status: 404 });

  const base = siteBase(companyProfile.websiteUrl);

  if (chunk === 0) {
    const categories = await db
      .select({ slug: categorii.slug, createdAt: categorii.createdAt })
      .from(categorii)
      .where(isNull(categorii.deletedAt));

    return xml(
      urlset([
        // No lastmod: these change on deploy, and stamping now() on every
        // fetch is what makes Google discard lastmod for the whole sitemap.
        ...STATIC_PATHS.map(([path, changefreq, priority]) => ({
          loc: `${base}${path}`,
          changefreq,
          priority,
        })),
        ...categories.map((c) => ({
          loc: `${base}/categorie/${c.slug}`,
          lastmod: c.createdAt ? new Date(c.createdAt).toISOString() : undefined,
          changefreq: "daily",
          priority: 0.8,
        })),
      ]),
    );
  }

  // Ordered by id so a row added between chunk fetches cannot shift a URL out
  // of every page.
  const variants = await db
    .select({ slug: varianteProduse.slug, createdAt: varianteProduse.createdAt })
    .from(varianteProduse)
    .innerJoin(produse, eq(produse.id, varianteProduse.produsId))
    .where(
      and(
        isNull(varianteProduse.deletedAt),
        isNull(produse.deletedAt),
        eq(varianteProduse.esteActiva, true),
      ),
    )
    .orderBy(asc(varianteProduse.id))
    .limit(SITEMAP_CHUNK_SIZE)
    .offset((chunk - 1) * SITEMAP_CHUNK_SIZE);

  if (variants.length === 0) return new Response("Not found", { status: 404 });

  return xml(
    urlset(
      variants.map((v) => ({
        loc: `${base}/product/${v.slug}`,
        lastmod: v.createdAt ? new Date(v.createdAt).toISOString() : undefined,
        changefreq: "weekly",
        priority: 0.7,
      })),
    ),
  );
}
