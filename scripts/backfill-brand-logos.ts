// Backfill brand logos for brands that have none.
// Strategy: logo.dev brand search (secret key) finds the real domain; if the
// match is high-confidence we use the real logo.dev logo, otherwise we fall back
// to a Google favicon of the guessed domain. The publishable token (safe in
// client URLs) is stored in the logo URLs; the secret key is runtime-only.
//
// Run: LOGODEV_PK=pk_xxx LOGODEV_SK=sk_xxx tsx scripts/backfill-brand-logos.ts [--dry-run] [--limit=N]
import "./ultra/load-env";
import { and, eq, isNull, or } from "drizzle-orm";
import { db } from "@/lib/db";
import { branduri } from "@/lib/db/schema";

const PK = process.env.LOGODEV_PK?.trim();
const SK = process.env.LOGODEV_SK?.trim();
const DRY_RUN = process.argv.includes("--dry-run");
const limitArg = process.argv.find((a) => a.startsWith("--limit="))?.split("=")[1];
const LIMIT = limitArg ? Number(limitArg) : undefined;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const normSlug = (slug: string) => slug.replace(/[^a-z0-9]/gi, "").toLowerCase();
const registrable = (domain: string) =>
  domain.split(".")[0]?.toLowerCase() ?? "";

const logoDevImage = (domain: string) =>
  `https://img.logo.dev/${domain}?token=${PK}&size=200&retina=true`;
const googleFavicon = (domain: string) =>
  `https://www.google.com/s2/favicons?domain=${domain}&sz=128`;

type SearchHit = { name?: string; domain?: string };

async function searchBrand(name: string): Promise<SearchHit | null> {
  try {
    const res = await fetch(
      `https://api.logo.dev/search?q=${encodeURIComponent(name)}`,
      { headers: { authorization: `Bearer ${SK}` } },
    );
    if (!res.ok) return null;
    const data = (await res.json()) as SearchHit[];
    return Array.isArray(data) && data.length > 0 ? data[0] : null;
  } catch {
    return null;
  }
}

// High-confidence when the result domain's registrable part equals the brand
// slug, or the result name equals / starts with the brand name.
function isConfident(brandName: string, slug: string, hit: SearchHit): boolean {
  const ns = normSlug(slug);
  const name = brandName.trim().toLowerCase();
  const hitName = (hit.name ?? "").trim().toLowerCase();
  const hitReg = registrable(hit.domain ?? "");
  if (!hit.domain || ns.length < 3) return false;
  if (hitReg === ns) return true; // exact domain (samsung.com)
  if (hitName === name) return true; // exact name
  // Descriptive suffix on the same brand domain (makitatools, hankooktire) — but
  // reject hyphenated multi-word domains (kormoran-kanutouring) and bare plurals
  // (defenders) which are usually a different entity.
  if (
    hitReg.startsWith(ns) &&
    !hitReg.includes("-") &&
    hitReg !== `${ns}s`
  ) {
    return true;
  }
  return false;
}

async function main() {
  if (!PK || !SK) throw new Error("Lipseste LOGODEV_PK / LOGODEV_SK in env.");

  const rows = await db
    .select({ id: branduri.id, nume: branduri.nume, slug: branduri.slug })
    .from(branduri)
    .where(
      and(
        isNull(branduri.deletedAt),
        or(isNull(branduri.logoUrl), eq(branduri.logoUrl, "")),
      ),
    );

  const targets = LIMIT ? rows.slice(0, LIMIT) : rows;
  console.log(
    `[brand-logos] ${DRY_RUN ? "DRY RUN" : "LIVE"} | ${targets.length} branduri fara logo`,
  );

  let real = 0;
  let favicon = 0;
  let errors = 0;

  for (const brand of targets) {
    try {
      const hit = await searchBrand(brand.nume);
      let url: string;
      if (hit && isConfident(brand.nume, brand.slug, hit) && hit.domain) {
        url = logoDevImage(hit.domain);
        real += 1;
      } else {
        url = googleFavicon(`${normSlug(brand.slug)}.com`);
        favicon += 1;
      }
      if (!DRY_RUN) {
        await db
          .update(branduri)
          .set({ logoUrl: url })
          .where(eq(branduri.id, brand.id));
      }
    } catch (err) {
      errors += 1;
      console.warn(
        `  ! ${brand.nume}: ${err instanceof Error ? err.message : "eroare"}`,
      );
    }
    await sleep(120); // be gentle with the search API
  }

  console.log("\n[brand-logos] ===== RAPORT =====");
  console.log(`  logo real (logo.dev): ${real}`);
  console.log(`  favicon:              ${favicon}`);
  console.log(`  erori:                ${errors}`);
  process.exit(0);
}

main().catch((e) => {
  console.error("[brand-logos] FATAL:", e instanceof Error ? e.message : e);
  process.exit(1);
});
