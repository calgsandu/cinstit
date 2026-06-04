import type { UltraProduct } from "@/features/admin-products/import/ultra-mapping";

export const ULTRA_PAGE_SIZE = 200; // limit=1000 is too slow on the Ultra API
const MAX_429_RETRIES = 6;
const MAX_AUTH_RETRIES = 5; // re-auth on 401 (token expiry mid-run)
const MAX_NETWORK_RETRIES = 4; // timeout / network blips
const FETCH_TIMEOUT_MS = 25_000; // Ultra sometimes hangs a request; abort + retry
const RETRY_DELAY_MS = 60_000; // Ultra burst-limits; back off a minute on 429

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export type UltraClientConfig = {
  baseUrl: string;
  username: string;
  password: string;
};

export class UltraClient {
  private token: string | null = null;
  public requestCount = 0;

  constructor(private readonly config: UltraClientConfig) {}

  private url(path: string): string {
    const base = this.config.baseUrl.replace(/\/+$/, "");
    const suffix = path.startsWith("/") ? path : `/${path}`;
    return `${base}${suffix}`;
  }

  async authenticate(): Promise<void> {
    this.requestCount += 1;
    const res = await fetch(this.url("/auth/token"), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        username: this.config.username,
        password: this.config.password,
      }),
    });
    if (!res.ok) {
      throw new Error(
        `Auth Ultra a esuat (HTTP ${res.status}). Verifica ULTRA_API_* in .env.local.`,
      );
    }
    const data = (await res.json()) as { access_token?: string };
    if (!data.access_token) {
      throw new Error("Auth Ultra: lipseste access_token din raspuns.");
    }
    this.token = data.access_token;
  }

  private authHeaders(): Record<string, string> {
    if (!this.token) {
      throw new Error("UltraClient: apeleaza authenticate() intai.");
    }
    return { authorization: `Bearer ${this.token}` };
  }

  // Fetch a single page. Retries with backoff on HTTP 429 (burst limit).
  async fetchProductPage(
    offset: number,
    category?: string,
  ): Promise<UltraProduct[]> {
    const categoryParam = category
      ? `&category=${encodeURIComponent(category)}`
      : "";
    for (let attempt = 0; ; attempt += 1) {
      this.requestCount += 1;
      let res: Response;
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
        res = await fetch(
          this.url(
            `/product?limit=${ULTRA_PAGE_SIZE}&offset=${offset}${categoryParam}`,
          ),
          {
            headers: this.authHeaders(),
            cache: "no-store",
            signal: controller.signal,
          },
        ).finally(() => clearTimeout(timer));
      } catch (err) {
        if (attempt >= MAX_NETWORK_RETRIES) {
          throw new Error(
            `GET /product: timeout/retea persistent la offset ${offset} (${err instanceof Error ? err.message : "eroare"}).`,
          );
        }
        console.warn(
          `[ultra-client] timeout/retea la offset ${offset}, reincerc (${attempt + 1}/${MAX_NETWORK_RETRIES})...`,
        );
        await sleep(3_000);
        continue;
      }

      if (res.status === 429) {
        if (attempt >= MAX_429_RETRIES) {
          throw new Error(
            `GET /product: 429 persistent la offset ${offset} dupa ${attempt} reincercari.`,
          );
        }
        console.warn(
          `[ultra-client] 429 la offset ${offset}, astept ${RETRY_DELAY_MS / 1000}s (reincercare ${attempt + 1}/${MAX_429_RETRIES})...`,
        );
        await sleep(RETRY_DELAY_MS);
        continue;
      }

      // Token expired/invalidated mid-run: re-authenticate and retry.
      if (res.status === 401) {
        if (attempt >= MAX_AUTH_RETRIES) {
          throw new Error(
            `GET /product: 401 persistent la offset ${offset} dupa ${attempt} re-autentificari.`,
          );
        }
        console.warn(
          `[ultra-client] 401 la offset ${offset}, re-autentificare (${attempt + 1}/${MAX_AUTH_RETRIES})...`,
        );
        await this.authenticate();
        continue;
      }

      if (!res.ok) {
        throw new Error(
          `GET /product a esuat (HTTP ${res.status}) la offset ${offset}.`,
        );
      }

      const batch = (await res.json()) as UltraProduct[];
      if (!Array.isArray(batch)) {
        throw new Error("GET /product: raspuns neasteptat (nu e array).");
      }
      return batch;
    }
  }
}
