// Must be first: populates env before any module that reads it at import time.
import "./ultra/load-env";
import { UltraClient } from "./ultra/ultra-client";
import { upsertDraftProduct } from "./ultra/ultra-import";
import { mapUltraProduct } from "@/features/admin-products/import/ultra-mapping";

const cliArgs = process.argv.slice(2);
const DRY_RUN = cliArgs.includes("--dry-run");
const rateArg = cliArgs
  .find((a) => a.startsWith("--rate="))
  ?.split("=")[1];

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Lipseste ${name} din .env.local.`);
  return value;
}

async function main() {
  const baseUrl = requireEnv("ULTRA_API_BASE_URL");
  const username = requireEnv("ULTRA_API_USERNAME");
  const password = requireEnv("ULTRA_API_PASSWORD");
  const fallbackRate = Number(rateArg ?? process.env.ULTRA_USD_MDL_RATE);
  const currencyPath = process.env.ULTRA_CURRENCY_PATH?.trim() || null;

  if (!Number.isFinite(fallbackRate) || fallbackRate <= 0) {
    throw new Error(
      "Curs USD->MDL invalid. Seteaza ULTRA_USD_MDL_RATE in .env.local sau --rate=NN.",
    );
  }

  const client = new UltraClient({ baseUrl, username, password });
  console.log(`[ultra-import] ${DRY_RUN ? "DRY RUN" : "LIVE"} | base=${baseUrl}`);

  await client.authenticate();
  const apiRate = await client.fetchCurrencyRate(currencyPath);
  const rate = apiRate ?? fallbackRate;
  console.log(
    `[ultra-import] curs USD->MDL = ${rate} (${apiRate ? "din API" : "fallback env"})`,
  );

  const products = await client.fetchAllProducts();
  console.log(`[ultra-import] produse primite: ${products.length}`);

  let created = 0;
  let updated = 0;
  let skipped = 0;
  const errors: string[] = [];

  for (const product of products) {
    try {
      const mapped = mapUltraProduct(product, rate);
      if (DRY_RUN) {
        skipped += 1;
        continue;
      }
      const outcome = await upsertDraftProduct(mapped);
      if (outcome === "created") created += 1;
      else updated += 1;
    } catch (error) {
      errors.push(
        `${product?.ultra_code ?? "??"}: ${
          error instanceof Error ? error.message : "eroare necunoscuta"
        }`,
      );
    }
  }

  console.log("\n[ultra-import] ===== RAPORT =====");
  console.log(`  create:      ${created}`);
  console.log(`  actualizate: ${updated}`);
  if (DRY_RUN) console.log(`  (dry-run, nescrise): ${skipped}`);
  console.log(`  erori:       ${errors.length}`);
  console.log(`  requesturi API folosite: ${client.requestCount}`);
  if (errors.length > 0) {
    console.log("\n  Primele 20 erori:");
    for (const line of errors.slice(0, 20)) console.log(`   - ${line}`);
  }
  process.exit(errors.length > 0 && created === 0 && updated === 0 ? 1 : 0);
}

main().catch((error) => {
  console.error(
    "[ultra-import] FATAL:",
    error instanceof Error ? error.message : error,
  );
  process.exit(1);
});
