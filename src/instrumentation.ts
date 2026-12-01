// Cloudflare tine HTML-ul paginilor ore in sir. Dupa un deploy, paginile vechi
// cheama ID-uri de Server Action care nu mai exista (butonul „Adauga in cos"
// da 404). Golim cache-ul HTML la fiecare pornire a unui server nou.
// ponytail: intarziere fixa ca Coolify sa fi oprit containerul vechi; altfel
// Cloudflare poate re-cacha o pagina servita de el. Fara chei CF = no-op.
const PURGE_DELAY_MS = 90_000;

export function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NODE_ENV !== "production") {
    return;
  }

  setTimeout(async () => {
    const { purgeCloudflareStorefrontCache } = await import("@/lib/cloudflare/cache");
    const purged = await purgeCloudflareStorefrontCache();
    console.log(`[deploy] Cloudflare HTML cache purge: ${purged ? "ok" : "skipped"}`);
  }, PURGE_DELAY_MS).unref();
}
