// Must be first: populates env before any module that reads it at import time.
import "./ultra/load-env";
import { UltraClient, ULTRA_PAGE_SIZE } from "./ultra/ultra-client";
import { upsertVariantAttributes } from "./ultra/ultra-attributes";
import {
  extractAttributes,
  type UltraProduct,
} from "@/features/admin-products/import/ultra-mapping";

const cliArgs = process.argv.slice(2);
const DRY_RUN = cliArgs.includes("--dry-run");
const SKIP_EXISTING = cliArgs.includes("--skip-existing");
const limitArg = cliArgs.find((a) => a.startsWith("--limit="))?.split("=")[1];
const startOffsetArg = cliArgs
  .find((a) => a.startsWith("--start-offset="))
  ?.split("=")[1];

const PAGE_DELAY_MS = 1500;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Lipseste ${name} din .env.local.`);
  return value;
}

type Stats = {
  processed: number;
  linked: number;
  skipped: number;
  missing: number;
};

async function main() {
  const baseUrl = requireEnv("ULTRA_API_BASE_URL");
  const username = requireEnv("ULTRA_API_USERNAME");
  const password = requireEnv("ULTRA_API_PASSWORD");

  const maxProducts = limitArg ? Number(limitArg) : undefined;
  if (limitArg && (!Number.isFinite(maxProducts) || (maxProducts ?? 0) <= 0)) {
    throw new Error("--limit trebuie sa fie un numar pozitiv.");
  }
  const startOffset = startOffsetArg ? Number(startOffsetArg) : 0;
  if (startOffsetArg && (!Number.isInteger(startOffset) || startOffset < 0)) {
    throw new Error("--start-offset trebuie sa fie un numar >= 0.");
  }

  const client = new UltraClient({ baseUrl, username, password });
  console.log(
    `[ultra-attr] ${DRY_RUN ? "DRY RUN" : "LIVE"} | base=${baseUrl}` +
      (maxProducts ? ` | limit=${maxProducts}` : "") +
      (startOffset ? ` | start-offset=${startOffset}` : "") +
      (SKIP_EXISTING ? " | skip-existing" : ""),
  );
  await client.authenticate();

  const stats: Stats = { processed: 0, linked: 0, skipped: 0, missing: 0 };
  const errors: string[] = [];

  const handleProduct = async (product: UltraProduct) => {
    stats.processed += 1;
    try {
      const ultraCode = (product.ultra_code ?? "").trim();
      if (!ultraCode) return;
      const attributes = extractAttributes(product);
      if (DRY_RUN) {
        stats.skipped += 1;
        return;
      }
      const outcome = await upsertVariantAttributes(ultraCode, attributes, {
        skipExisting: SKIP_EXISTING,
      });
      if (outcome === "linked") stats.linked += 1;
      else if (outcome === "missing") stats.missing += 1;
      else stats.skipped += 1;
    } catch (error) {
      errors.push(
        `${product?.ultra_code ?? "??"}: ${
          error instanceof Error ? error.message : "eroare necunoscuta"
        }`,
      );
    }
  };

  let offset = startOffset;
  for (;;) {
    const batch = await client.fetchProductPage(offset);
    for (const product of batch) {
      await handleProduct(product);
      if (maxProducts && stats.processed >= maxProducts) break;
    }
    console.log(
      `[ultra-attr] offset ${offset}: +${batch.length} | total legate=${stats.linked} sarite=${stats.skipped} lipsa=${stats.missing} erori=${errors.length}`,
    );
    if (maxProducts && stats.processed >= maxProducts) break;
    if (batch.length < ULTRA_PAGE_SIZE) break;
    offset += ULTRA_PAGE_SIZE;
    await sleep(PAGE_DELAY_MS);
  }

  console.log("\n[ultra-attr] ===== RAPORT =====");
  console.log(`  procesate:   ${stats.processed}`);
  console.log(`  legate:      ${stats.linked}`);
  console.log(`  sarite:      ${stats.skipped}${DRY_RUN ? " (dry-run)" : ""}`);
  console.log(`  lipsa(produs neimportat): ${stats.missing}`);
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
    "[ultra-attr] FATAL:",
    error instanceof Error ? error.message : error,
  );
  process.exit(1);
});
