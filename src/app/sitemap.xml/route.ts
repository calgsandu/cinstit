import { pool } from "@/lib/db";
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

  // lastmod per fisier: cel mai nou rand din fereastra lui (aceeasi ordonare
  // pe id ca in /sitemap/[id]). Chunk 0 = pagini statice + listari, deci ia
  // cel mai nou produs din tot catalogul.
  const { rows } = await pool.query<{ chunk: string | null; newest: Date | null }>(
    `select chunk, max(created_at) as newest
     from (
       select (row_number() over (order by v.id) - 1) / $1 + 1 as chunk, v.created_at
       from variante_produse v
       join produse p on p.id = v.produs_id
       where v.deleted_at is null and p.deleted_at is null and v.este_activa = true
     ) t
     group by rollup (chunk)
     order by chunk nulls first`,
    [SITEMAP_CHUNK_SIZE],
  );
  // Randul rollup (chunk null) e maximul global si devine chunk 0.
  const chunks = rows.map((row) => ({ index: Number(row.chunk ?? 0), newest: row.newest }));
  const lastmod = (value: Date | null) =>
    value ? `<lastmod>${new Date(value).toISOString()}</lastmod>` : "";

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${chunks
  .map((chunk) => `<sitemap><loc>${base}/sitemap/${chunk.index}.xml</loc>${lastmod(chunk.newest)}</sitemap>`)
  .join("\n")}
</sitemapindex>`;

  return new Response(body, {
    headers: {
      "Content-Type": "application/xml",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
