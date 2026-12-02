// Reconciliere zilnica cu catalogul COMPLET Ultra (plasa de siguranta peste
// sync-ul incremental din 3 in 3 ore, care vede doar produsele cu updated_at nou):
//  1. variantele importate din Ultra care nu mai exista deloc in catalogul Ultra
//     primesc stoc 0 (incrementalul nu le vede niciodata -> raman "in stoc" pe site);
//  2. produsele al caror pret standard / stoc difera de Ultra se scriu intr-un
//     JSONL, pe care run-nightly.sh il trece prin import-ultra-products --from-file.
//
//   npx tsx scripts/ultra/reconcile.ts <full.jsonl> <fix-out.jsonl> [--also=<delta.jsonl>] [--dry-run]
//
// --also: produse vazute de incremental; un dump complet reluat dupa 429 poate
// sari produse care si-au schimbat locul in lista (updated_at nou) intre timp.
import "./load-env";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { setImportStock } from "./ultra-import";
import { mapUltraProduct, type UltraProduct } from "@/features/admin-products/import/ultra-mapping";

const MIN_CATALOG = 30_000; // catalogul are ~39,8k; sub asta dump-ul e trunchiat
const MAX_GONE = 1_500; // mai multe disparute deodata = suspect, nu atingem nimic
const NOTA_GONE = "Sync Ultra: scos din catalogul Ultra";

const [fullPath, fixPath] = process.argv.slice(2);
const DRY_RUN = process.argv.includes("--dry-run");
const also = process.argv.find((a) => a.startsWith("--also="))?.split("=")[1];
if (!fullPath || !fixPath) throw new Error("Usage: reconcile.ts <full.jsonl> <fix-out.jsonl>");

const readJsonl = (path: string) =>
  readFileSync(path, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as UltraProduct);

async function main() {
  const full = readJsonl(fullPath);
  if (full.length < MIN_CATALOG) throw new Error(`Catalog Ultra trunchiat: ${full.length} produse`);
  const catalog = new Map<string, UltraProduct>();
  for (const p of full) catalog.set(String(p.ultra_code), p);
  // incrementalul e mai proaspat decat dump-ul complet: castiga el
  if (also && existsSync(also)) for (const p of readJsonl(also)) catalog.set(String(p.ultra_code), p);

  const rate = Number(process.env.ULTRA_USD_MDL_RATE);
  if (!(rate > 0)) throw new Error("Lipseste ULTRA_USD_MDL_RATE");

  // SKU numeric = cod Ultra (Nex are prefix НФ-/NX-/CT-, cele manuale nu-s numerice).
  const rows = (
    await db.execute<{ id: number; sku: string; pret: string | null; stoc: number }>(sql`
      select v.id, v.sku, v.stoc_curent as stoc,
        (select p.valoare from preturi p where p.varianta_produs_id = v.id
           and p.tip = 'standard' and p.valid_pana is null limit 1) as pret
      from variante_produse v
      where v.deleted_at is null and v.sku ~ '^[0-9]+$'`)
  ).rows;

  const gone = rows.filter((r) => !catalog.has(r.sku) && Number(r.stoc) > 0);
  const fix: UltraProduct[] = [];
  for (const r of rows) {
    const p = catalog.get(r.sku);
    if (!p) continue;
    let m;
    try {
      m = mapUltraProduct(p, rate);
    } catch {
      continue; // fara nume/cod: importul l-ar sari oricum
    }
    const priceDiff = Math.round(m.priceMdl * 100) !== Math.round(Number(r.pret ?? 0) * 100);
    if (priceDiff || m.quantity !== Number(r.stoc)) fix.push(p);
  }

  console.log(
    `[reconcile]${DRY_RUN ? " DRY" : ""} catalog=${catalog.size} variante_ultra=${rows.length} ` +
      `disparute_cu_stoc=${gone.length} diferente_pret_stoc=${fix.length}`,
  );
  for (const r of gone.slice(0, 10)) console.log(`  disparut: ${r.sku} (stoc ${r.stoc})`);

  writeFileSync(fixPath, fix.map((p) => JSON.stringify(p) + "\n").join(""));
  if (gone.length > MAX_GONE) throw new Error(`${gone.length} disparute > ${MAX_GONE}, nu ating stocul`);
  if (!DRY_RUN) for (const r of gone) await setImportStock(r.id, 0, NOTA_GONE);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("[reconcile] eroare:", err instanceof Error ? err.message : err);
    process.exit(1);
  });
