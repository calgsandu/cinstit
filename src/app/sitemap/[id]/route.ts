import { and, asc, eq, isNull } from "drizzle-orm";
import { db, pool } from "@/lib/db";
import { varianteProduse, produse } from "@/lib/db/schema";
import { THIN_LISTING_MIN_PRODUCTS } from "@/features/catalog/category-query-state";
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
    // Categorii si subcategorii cu destule produse vii; cele subtiri sunt
    // noindex (vezi category-route) si nu au ce cauta aici. lastmod = cel mai
    // nou produs din listare, adica momentul in care pagina chiar s-a schimbat.
    const { rows: listings } = await pool.query<{
      path: string;
      lastmod: string | null;
    }>(
      `with live as (
         select c.slug as cat, s.slug as sub, v.created_at
         from variante_produse v
         join produse p on p.id = v.produs_id and p.deleted_at is null
         join categorii c on c.id = v.categorie_id and c.deleted_at is null
         left join subcategorii s on s.id = p.subcategorie_id and s.deleted_at is null
           and s.categorie_id = c.id
         where v.deleted_at is null and v.este_activa = true
       )
       select '/categorie/' || cat as path, max(created_at) as lastmod
       from live group by cat having count(*) >= $1
       union all
       select '/categorie/' || cat || '/' || sub, max(created_at)
       from live where sub is not null group by cat, sub having count(*) >= $1
       order by path`,
      [THIN_LISTING_MIN_PRODUCTS],
    );

    return xml(
      urlset([
        // No lastmod: these change on deploy, and stamping now() on every
        // fetch is what makes Google discard lastmod for the whole sitemap.
        ...STATIC_PATHS.map(([path, changefreq, priority]) => ({
          loc: `${base}${path}`,
          changefreq,
          priority,
        })),
        ...listings.map((listing) => ({
          loc: `${base}${listing.path}`,
          lastmod: listing.lastmod ? new Date(listing.lastmod).toISOString() : undefined,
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
