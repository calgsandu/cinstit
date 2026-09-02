// Sitemaps cap at 50k URLs, but the real ceiling here is the ~5s proxy timeout:
// 5k rows renders comfortably inside it.
export const SITEMAP_CHUNK_SIZE = 5000;

// APP_URL is env-supplied and sometimes carries a trailing slash, which would
// emit //sitemap/0.xml and //contact.
export function siteBase(url: string): string {
  return url.replace(/\/+$/, "");
}

export function xmlEscape(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function urlset(entries: { loc: string; lastmod?: string; changefreq?: string; priority?: number }[]): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries
  .map(
    (e) =>
      `<url><loc>${xmlEscape(e.loc)}</loc>` +
      (e.lastmod ? `<lastmod>${e.lastmod}</lastmod>` : "") +
      (e.changefreq ? `<changefreq>${e.changefreq}</changefreq>` : "") +
      (e.priority !== undefined ? `<priority>${e.priority}</priority>` : "") +
      `</url>`,
  )
  .join("\n")}
</urlset>`;
}
