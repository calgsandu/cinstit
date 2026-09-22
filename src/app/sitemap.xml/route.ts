import { and, count, eq, isNull, max } from "drizzle-orm";
import { db } from "@/lib/db";
import { varianteProduse, produse } from "@/lib/db/schema";
import { companyProfile } from "@/lib/site/compliance";
import { SITEMAP_CHUNK_SIZE, siteBase } from "@/lib/site/sitemap";

// One sitemap with every product URL took >5s to build and timed out at the
// proxy, so Google never read it. Serve a sitemap index over paged chunks
// instead; each chunk is a single small query.
// Generated on-demand rather than prerendered: the Docker build runs with a
// stub DATABASE_URL, so prerendering this route made an unreachable DB fail the
// whole deploy. The chunk routes are already dynamic (dynamic segment).
export const dynamic = "force-dynamic";
export const revalidate = 3600;

export async function GET() {
  const base = siteBase(companyProfile.websiteUrl);

  const [{ value: products, newest }] = await db
    .select({ value: count(), newest: max(varianteProduse.createdAt) })
    .from(varianteProduse)
    .innerJoin(produse, eq(produse.id, varianteProduse.produsId))
    .where(
      and(
        isNull(varianteProduse.deletedAt),
        isNull(produse.deletedAt),
        eq(varianteProduse.esteActiva, true),
      ),
    );

  // Chunk 0 holds the static pages and the categories; products start at 1.
  const chunks = 1 + Math.ceil(products / SITEMAP_CHUNK_SIZE);
  // Must be the newest catalogue row, not now(): a lastmod that changes on
  // every fetch is treated as untrustworthy and Google drops it entirely.
  const lastModified = newest ? `<lastmod>${new Date(newest).toISOString()}</lastmod>` : "";

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${Array.from(
  { length: chunks },
  (_, i) => `<sitemap><loc>${base}/sitemap/${i}.xml</loc>${lastModified}</sitemap>`,
).join("\n")}
</sitemapindex>`;

  return new Response(body, {
    headers: {
      "Content-Type": "application/xml",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
