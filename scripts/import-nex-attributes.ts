// Link NexDistribution product attributes to the imported variants as real
// specification rows (atribute / valori_atribute / variante_produse_atribute),
// mirroring the Ultra attribute import. Also strips the temporary
// "Specificații:" text block previously appended to produse.descriere.
//
// Usage: NEX_API_TOKEN=... pnpm exec tsx scripts/import-nex-attributes.ts [--dry-run]
//   (NEX_DATABASE_URL=... to target a specific branch, e.g. production)
import "./nex-load-env";
import { readFileSync } from "node:fs";
import { and, eq, like } from "drizzle-orm";
import { db } from "@/lib/db";
import { produse, varianteProduse, administrareStock } from "@/lib/db/schema";
import { upsertVariantAttributes } from "./ultra/ultra-attributes";
import { generateSlug } from "@/lib/utils/slug";
import type { MappedAttribute } from "@/features/admin-products/import/ultra-mapping";

const DRY_RUN = process.argv.includes("--dry-run");
// --codes=<fisier cu un cod Nex pe linie>: doar produsele abia importate, ca
// specificatiile corectate manual pe produsele vechi sa ramana neatinse.
const codesArg = process.argv.find((a) => a.startsWith("--codes="))?.split("=")[1];
const ONLY_CODES = codesArg
  ? new Set(readFileSync(codesArg, "utf8").split("\n").map((l) => l.trim()).filter(Boolean))
  : null;

type NexProduct = {
  code: string;
  attributes?: Array<{
    title?: { ro?: string };
    value?: string | { ro?: string };
  }> | null;
};

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Lipseste ${name} din env.`);
  return value;
}

async function fetchAllNexProducts(token: string): Promise<NexProduct[]> {
  const byCode = new Map<string, NexProduct>();
  for (let page = 1; ; page++) {
    const res = await fetch(
      `https://api.nexdistribution.md/api/products?limit=60&page=${page}`,
      // fara User-Agent de curl Nex raspunde 403
      { headers: { "api-token": token, "user-agent": "curl/8.7.1" } },
    );
    if (!res.ok) throw new Error(`Nex API ${res.status} la pagina ${page}`);
    const data = (await res.json()) as {
      data: NexProduct[];
      pagination: { last_page: number };
    };
    for (const p of data.data) byCode.set(p.code, p);
    if (page >= data.pagination.last_page) break;
  }
  return [...byCode.values()];
}

// Same conventions as Ultra's extractAttributes: first occurrence of an
// attribute name wins (schema = one value per attribute per variant), color
// detected by name. Nex suffixes titles with the category, e.g.
// "Lungime (Bicicletă fitnes)" — stripped so attributes merge across categories.
function extractNexAttributes(p: NexProduct): MappedAttribute[] {
  const result: MappedAttribute[] = [];
  const seen = new Set<string>();
  for (const a of p.attributes ?? []) {
    const rawName = a.title?.ro?.replace(/\s*\([^)]*\)\s*$/, "").trim();
    if (!rawName) continue;
    const rawValue = a.value;
    const valueLabel = (
      typeof rawValue === "string" ? rawValue : (rawValue?.ro ?? "")
    ).trim();
    if (!valueLabel) continue;
    const key = rawName.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push({
      attrName: rawName,
      attrSlug: generateSlug(rawName) || key,
      tipValoare: /culoare|color/i.test(rawName) ? "color" : "text",
      valueLabel,
      valueSlug: generateSlug(valueLabel) || valueLabel.toLowerCase(),
    });
  }
  return result;
}

// Remove the plain-text "Specificații:" block appended by the product import,
// now redundant because the same data lives in the attribute tables.
async function stripSpecsFromDescriptions(): Promise<number> {
  const rows = await db
    .selectDistinct({ id: produse.id, descriere: produse.descriere })
    .from(produse)
    .innerJoin(varianteProduse, eq(varianteProduse.produsId, produse.id))
    .innerJoin(
      administrareStock,
      eq(administrareStock.variantaProdusId, varianteProduse.id),
    )
    .where(
      and(
        eq(administrareStock.nota, "Import NexDistribution"),
        like(produse.descriere, "%Specificații%"),
      ),
    );
  let updated = 0;
  for (const row of rows) {
    const descriere = row.descriere ?? "";
    const idx = descriere.indexOf("\n\nSpecificații");
    const cutAt = idx >= 0 ? idx : descriere.startsWith("Specificații") ? 0 : -1;
    if (cutAt < 0) continue;
    const trimmed = descriere.slice(0, cutAt).trim();
    if (!DRY_RUN) {
      await db
        .update(produse)
        .set({ descriere: trimmed || null })
        .where(eq(produse.id, row.id));
    }
    updated += 1;
  }
  return updated;
}

async function main() {
  const token = requireEnv("NEX_API_TOKEN");
  console.log(`[nex-attr] ${DRY_RUN ? "DRY RUN" : "LIVE"}`);

  const products = (await fetchAllNexProducts(token)).filter(
    (p) => !ONLY_CODES || ONLY_CODES.has(p.code),
  );
  console.log(`[nex-attr] produse in feed: ${products.length}`);

  let linked = 0;
  let skipped = 0;
  let missing = 0;
  const errors: string[] = [];
  for (const p of products) {
    try {
      const attrs = extractNexAttributes(p);
      if (attrs.length === 0 || DRY_RUN) {
        skipped += 1;
        continue;
      }
      const outcome = await upsertVariantAttributes(p.code, attrs);
      if (outcome === "linked") linked += 1;
      else if (outcome === "missing") missing += 1;
      else skipped += 1;
    } catch (error) {
      errors.push(
        `${p.code}: ${error instanceof Error ? error.message : "eroare"}`,
      );
    }
  }

  const stripped = await stripSpecsFromDescriptions();

  console.log("\n[nex-attr] ===== RAPORT =====");
  console.log(`  legate:   ${linked}`);
  console.log(`  sarite:   ${skipped}${DRY_RUN ? " (dry-run)" : ""}`);
  console.log(`  lipsa:    ${missing}`);
  console.log(`  descrieri curatate de blocul Specificații: ${stripped}`);
  console.log(`  erori:    ${errors.length}`);
  for (const line of errors.slice(0, 20)) console.log(`   - ${line}`);
  process.exit(0);
}

main().catch((error) => {
  console.error("[nex-attr] FATAL:", error instanceof Error ? error.message : error);
  process.exit(1);
});
