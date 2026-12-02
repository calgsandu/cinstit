// Sincronizeaza pretul (rrp) si stocul produselor NexDistribution deja importate.
// Produse noi tot cu import-nex-products.py (categorii prin CATMAP).
// Usage: NEX_API_TOKEN=... npx tsx scripts/nex-sync.ts [--dry-run]
import "./nex-load-env";
import { sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { setImportStock, setOpenPrice } from "./ultra/ultra-import";

const DRY_RUN = process.argv.includes("--dry-run");
// Coduri Nex: НФ-/NX-/CT- si din 2026-11 CD-/CM-/SD-/OM- (doua litere + cifre).
const NEX_SKU = /^(НФ|[A-Z]{2})-[0-9]+$/;

type NexProduct = { code: string; quantity: number | string | null; prices?: { rrp?: number | null } };

async function fetchAllNex(token: string) {
  const products = new Map<string, NexProduct>();
  for (let page = 1; ; page++) {
    const res = await fetch(`https://api.nexdistribution.md/api/products?limit=60&page=${page}`, {
      // fara User-Agent de curl Nex raspunde 403
      headers: { "api-token": token, "user-agent": "curl/8.7.1" },
      signal: AbortSignal.timeout(60_000),
    });
    if (!res.ok) throw new Error(`Nex pagina ${page}: HTTP ${res.status}`);
    const body = (await res.json()) as { data: NexProduct[]; pagination: { last_page: number } };
    for (const p of body.data) products.set(p.code, p);
    if (page >= body.pagination.last_page) return products;
  }
}

async function main() {
  const token = process.env.NEX_API_TOKEN;
  if (!token) throw new Error("Lipseste NEX_API_TOKEN");
  const nex = await fetchAllNex(token);
  // Feed gol/trunchiat = nu atingem nimic (altfel totul ar iesi din stoc).
  if (nex.size < 100) throw new Error(`Feed Nex suspect de mic: ${nex.size} produse`);

  const rows = (
    await db.execute<{ id: number; sku: string; pret: string | null; stoc: number }>(sql`
      select v.id, v.sku,
        (select p.valoare from preturi p where p.varianta_produs_id = v.id
           and p.tip = 'standard' and p.valid_pana is null limit 1) as pret,
        coalesce((select s.stoc_actual from administrare_stock s where s.varianta_produs_id = v.id
           order by s.created_at desc limit 1), 0) as stoc
      from variante_produse v
      where v.deleted_at is null and v.sku is not null`)
  ).rows.filter((r) => NEX_SKU.test(r.sku));

  let prices = 0, stocks = 0, gone = 0;
  for (const row of rows) {
    const p = nex.get(row.sku);
    const qty = p ? Math.max(0, Number(p.quantity) || 0) : 0; // disparut din feed = stoc 0
    const rrp = Number(p?.prices?.rrp) || 0;
    if (!p) gone++;
    // rrp 0 = Nex n-are pret acum; pastram ultimul pret, stocul spune adevarul.
    if (rrp > 0 && Number(row.pret) !== rrp) {
      prices++;
      if (DRY_RUN && prices <= 15) console.log(`  ${row.sku}: ${row.pret} -> ${rrp}`);
      if (!DRY_RUN) await setOpenPrice(row.id, "standard", rrp);
    }
    if (qty !== Number(row.stoc)) {
      stocks++;
      if (!DRY_RUN) await setImportStock(row.id, qty, "Sync NexDistribution");
    }
  }
  console.log(
    `[nex-sync]${DRY_RUN ? " DRY" : ""} feed=${nex.size} variante=${rows.length} preturi=${prices} stocuri=${stocks} disparute=${gone}`,
  );
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("[nex-sync] eroare:", err);
    process.exit(1);
  });
