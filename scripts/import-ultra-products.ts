// Must be first: populates env before any module that reads it at import time.
import "./ultra/load-env";
import { readFileSync } from "node:fs";
import { UltraClient, ULTRA_PAGE_SIZE } from "./ultra/ultra-client";
import { upsertDraftProduct } from "./ultra/ultra-import";
import { upsertVariantAttributes } from "./ultra/ultra-attributes";
import {
  mapUltraProduct,
  extractAttributes,
  type UltraProduct,
} from "@/features/admin-products/import/ultra-mapping";

const cliArgs = process.argv.slice(2);
// Combined pass: also map specs (property_groups) right after upserting each
// product, so one catalog fetch does both. Disable with --no-specs.
const WITH_SPECS = !cliArgs.includes("--no-specs");
const DRY_RUN = cliArgs.includes("--dry-run");
const SKIP_EXISTING = cliArgs.includes("--skip-existing");
const rateArg = cliArgs.find((a) => a.startsWith("--rate="))?.split("=")[1];
const limitArg = cliArgs.find((a) => a.startsWith("--limit="))?.split("=")[1];
const startOffsetArg = cliArgs
  .find((a) => a.startsWith("--start-offset="))
  ?.split("=")[1];
// --from-file=<catalog.jsonl> (din scripts/ultra/dump-catalog.ts): importul nu
// mai citeste API-ul, deci nu mai consuma din limita de ~38k produse (429).
const fromFileArg = cliArgs
  .find((a) => a.startsWith("--from-file="))
  ?.split("=")[1];
const categoriesArg = cliArgs
  .find((a) => a.startsWith("--categories="))
  ?.split("=")[1];

// Small pause between pages: spaces out requests to avoid the burst 429 limit.
const PAGE_DELAY_MS = 1500;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Lipseste ${name} din .env.local.`);
  return value;
}

type Stats = {
  created: number;
  attached: number;
  duplicate: number;
  updated: number;
  skipped: number;
  processed: number;
  specsLinked: number;
};

async function main() {
  const baseUrl = requireEnv("ULTRA_API_BASE_URL");
  const username = requireEnv("ULTRA_API_USERNAME");
  const password = requireEnv("ULTRA_API_PASSWORD");
  // Per-product rate (user_price.currency.rate) is preferred; this is only the
  // fallback for products that lack it.
  const fallbackRate = Number(rateArg ?? process.env.ULTRA_USD_MDL_RATE);
  if (!Number.isFinite(fallbackRate) || fallbackRate <= 0) {
    throw new Error(
      "Curs USD->MDL fallback invalid. Seteaza ULTRA_USD_MDL_RATE in .env.local sau --rate=NN.",
    );
  }

  const maxProducts = limitArg ? Number(limitArg) : undefined;
  if (limitArg && (!Number.isFinite(maxProducts) || (maxProducts ?? 0) <= 0)) {
    throw new Error("--limit trebuie sa fie un numar pozitiv.");
  }

  const startOffset = startOffsetArg ? Number(startOffsetArg) : 0;
  if (startOffsetArg && (!Number.isInteger(startOffset) || startOffset < 0)) {
    throw new Error("--start-offset trebuie sa fie un numar >= 0.");
  }

  const categories = categoriesArg
    ? categoriesArg.split(",").map((c) => c.trim()).filter(Boolean)
    : [];

  const client = new UltraClient({ baseUrl, username, password });
  console.log(
    `[ultra-import] ${DRY_RUN ? "DRY RUN" : "LIVE"} | base=${baseUrl}` +
      (maxProducts ? ` | limit=${maxProducts}` : "") +
      (startOffset ? ` | start-offset=${startOffset}` : "") +
      (categories.length ? ` | categorii=${categories.length}` : "") +
      (SKIP_EXISTING ? " | skip-existing" : ""),
  );

  if (!fromFileArg) await client.authenticate();
  console.log(`[ultra-import] curs fallback USD->MDL = ${fallbackRate}`);

  const stats: Stats = {
    created: 0,
    attached: 0,
    duplicate: 0,
    updated: 0,
    skipped: 0,
    processed: 0,
    specsLinked: 0,
  };
  const errors: string[] = [];

  const handleProduct = async (product: UltraProduct) => {
    stats.processed += 1;
    try {
      const mapped = mapUltraProduct(product, fallbackRate);
      if (DRY_RUN) {
        stats.skipped += 1;
        return;
      }
      const outcome = await upsertDraftProduct(mapped, {
        skipExisting: SKIP_EXISTING,
      });
      if (outcome === "created") stats.created += 1;
      else if (outcome === "attached") stats.attached += 1;
      else if (outcome === "duplicate") stats.duplicate += 1;
      else if (outcome === "skipped") stats.skipped += 1;
      else stats.updated += 1;
      if (outcome === "duplicate" || outcome === "skipped") return;

      // Same pass: map specs onto the (now-existing) variant.
      if (WITH_SPECS) {
        const attrOutcome = await upsertVariantAttributes(
          mapped.ultraCode,
          extractAttributes(product),
          { skipExisting: SKIP_EXISTING },
        );
        if (attrOutcome === "linked") stats.specsLinked += 1;
      }
    } catch (error) {
      errors.push(
        `${product?.ultra_code ?? "??"}: ${
          error instanceof Error ? error.message : "eroare necunoscuta"
        }`,
      );
    }
  };

  // Stream one category (or the whole catalog when category is undefined):
  // fetch a page, write it, then fetch the next. This persists progress and
  // spaces out requests so the burst 429 limit is not tripped.
  const streamCategory = async (category?: string) => {
    let offset = category ? 0 : startOffset;
    for (;;) {
      const batch = await client.fetchProductPage(offset, category);
      for (const product of batch) {
        await handleProduct(product);
        if (maxProducts && stats.processed >= maxProducts) return;
      }
      console.log(
        `[ultra-import] offset ${offset}${category ? ` (cat ${category})` : ""}: ` +
          `+${batch.length} | total create=${stats.created} atasate=${stats.attached} dubluri=${stats.duplicate} actualizate=${stats.updated} sarite=${stats.skipped} erori=${errors.length}`,
      );
      if (batch.length < ULTRA_PAGE_SIZE) break;
      offset += ULTRA_PAGE_SIZE;
      await sleep(PAGE_DELAY_MS);
    }
  };

  if (fromFileArg) {
    const lines = readFileSync(fromFileArg, "utf8").split("\n").filter(Boolean);
    for (const [index, line] of lines.entries()) {
      await handleProduct(JSON.parse(line) as UltraProduct);
      if (maxProducts && stats.processed >= maxProducts) break;
      if ((index + 1) % 200 === 0) {
        console.log(
          `[ultra-import] fisier ${index + 1}/${lines.length}: create=${stats.created} atasate=${stats.attached} dubluri=${stats.duplicate} actualizate=${stats.updated} sarite=${stats.skipped} erori=${errors.length}`,
        );
      }
    }
  } else if (categories.length > 0) {
    for (const category of categories) {
      await streamCategory(category);
      if (maxProducts && stats.processed >= maxProducts) break;
    }
  } else {
    await streamCategory(undefined);
  }

  console.log("\n[ultra-import] ===== RAPORT =====");
  console.log(`  procesate:   ${stats.processed}`);
  console.log(`  create:      ${stats.created}`);
  console.log(`  variante noi pe produse existente: ${stats.attached}`);
  console.log(`  dubluri sarite: ${stats.duplicate}`);
  console.log(`  actualizate: ${stats.updated}`);
  console.log(`  sarite:      ${stats.skipped}${DRY_RUN ? " (dry-run)" : ""}`);
  if (WITH_SPECS) console.log(`  specs legate: ${stats.specsLinked}`);
  console.log(`  erori:       ${errors.length}`);
  console.log(`  requesturi API folosite: ${client.requestCount}`);
  if (errors.length > 0) {
    console.log("\n  Primele 20 erori:");
    for (const line of errors.slice(0, 20)) console.log(`   - ${line}`);
  }
  process.exit(0);
}

main().catch((error) => {
  console.error(
    "[ultra-import] FATAL:",
    error instanceof Error ? error.message : error,
  );
  process.exit(1);
});
