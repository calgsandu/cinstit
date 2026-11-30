// Descarca catalogul Ultra intr-un JSONL (un produs pe linie). Importul il
// citeste apoi cu --from-file=<cale>, fara sa mai atinga API-ul.
//
// Ultra intoarce produsele ordonate dupa updated_at DESC (verificat 2026-11-30),
// deci produsele noi si cele cu pret/stoc schimbat vin primele. Cu
// --updated-since ne oprim la primul produs mai vechi decat data data: un import
// saptamanal citeste cateva sute de produse in loc de ~39k (si nu mai da de 429).
// Fara --updated-since se citeste tot (API-ul da 429 dupa ~20-38k produse;
// reluare cu --start-offset=<linii deja scrise>, dupa o pauza de 30 min).
//
//   npx tsx scripts/ultra/dump-catalog.ts <out.jsonl> [--updated-since=auto|YYYY-MM-DD] [--start-offset=N]
//
// La final scrie data inceputului rularii in .tmp-import/ultra-last-sync, pe care
// --updated-since=auto o foloseste data viitoare (minus o zi, ca marja).
import "./load-env";
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { UltraClient, ULTRA_PAGE_SIZE } from "./ultra-client";

const LAST_SYNC_FILE = ".tmp-import/ultra-last-sync";
const out = process.argv[2];
if (!out) throw new Error("Lipseste calea fisierului de iesire.");
const arg = (name: string) =>
  process.argv.find((a) => a.startsWith(`--${name}=`))?.split("=")[1];
let offset = Number(arg("start-offset") ?? 0);

let since = arg("updated-since");
if (since === "auto") {
  if (!existsSync(LAST_SYNC_FILE)) throw new Error(`Nu exista ${LAST_SYNC_FILE}; da o data explicita.`);
  const last = new Date(readFileSync(LAST_SYNC_FILE, "utf8").trim());
  since = new Date(last.getTime() - 24 * 3600 * 1000).toISOString().slice(0, 19);
}

type Row = { updated_at?: string };

const client = new UltraClient({
  baseUrl: process.env.ULTRA_API_BASE_URL!,
  username: process.env.ULTRA_API_USERNAME!,
  password: process.env.ULTRA_API_PASSWORD!,
});

async function main() {
  const startedAt = new Date().toISOString();
  if (offset === 0) writeFileSync(out, "");
  await client.authenticate();
  console.log(since ? `doar produse modificate dupa ${since}` : "tot catalogul");
  for (;;) {
    const batch = (await client.fetchProductPage(offset)) as Row[];
    // updated_at vine fara fus orar, comparat ca text ISO (acelasi format).
    const fresh = since ? batch.filter((p) => (p.updated_at ?? "") >= since!) : batch;
    appendFileSync(out, fresh.map((p) => JSON.stringify(p) + "\n").join(""));
    console.log(`offset ${offset}: +${fresh.length}`);
    if (batch.length < ULTRA_PAGE_SIZE || fresh.length < batch.length) break;
    offset += ULTRA_PAGE_SIZE;
    await new Promise((r) => setTimeout(r, 1500));
  }
  writeFileSync(LAST_SYNC_FILE, startedAt + "\n");
  console.log(`gata -> ${out}`);
}
main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
