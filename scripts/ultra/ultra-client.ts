import type { UltraProduct } from "@/features/admin-products/import/ultra-mapping";

const PAGE_SIZE = 200; // limit=1000 is too slow on the Ultra API; 200 is reliable
const MAX_PAGES = 200; // safety cap; 200 * 200 = 40k products, still well under budget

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

  // Fetch products, optionally filtered by category UUID. maxProducts caps the
  // count (for a test batch). When category is omitted, fetches the whole
  // catalog (or the cap).
  async fetchAllProducts(
    opts: { maxProducts?: number; category?: string } = {},
  ): Promise<UltraProduct[]> {
    const { maxProducts, category } = opts;
    const all: UltraProduct[] = [];
    const categoryParam = category
      ? `&category=${encodeURIComponent(category)}`
      : "";
    for (let page = 0; page < MAX_PAGES; page += 1) {
      const offset = page * PAGE_SIZE;
      this.requestCount += 1;
      const res = await fetch(
        this.url(`/product?limit=${PAGE_SIZE}&offset=${offset}${categoryParam}`),
        { headers: this.authHeaders(), cache: "no-store" },
      );
      if (!res.ok) {
        throw new Error(
          `GET /product a esuat (HTTP ${res.status}) la offset ${offset}.`,
        );
      }
      const batch = (await res.json()) as UltraProduct[];
      if (!Array.isArray(batch)) {
        throw new Error("GET /product: raspuns neasteptat (nu e array).");
      }
      all.push(...batch);
      if (maxProducts && all.length >= maxProducts) {
        return all.slice(0, maxProducts);
      }
      if (batch.length < PAGE_SIZE) break;
    }
    return all;
  }

  // Best-effort: only attempts if a path is provided, to avoid wasting requests
  // guessing an undocumented endpoint. Returns null if unavailable.
  async fetchCurrencyRate(path: string | null): Promise<number | null> {
    if (!path) return null;
    try {
      this.requestCount += 1;
      const res = await fetch(this.url(path), {
        headers: this.authHeaders(),
        cache: "no-store",
      });
      if (!res.ok) return null;
      const data = (await res.json()) as Record<string, unknown>;
      for (const key of ["usd_mdl", "rate", "value", "USD", "amount"]) {
        const candidate = Number(data[key]);
        if (Number.isFinite(candidate) && candidate > 0) return candidate;
      }
      return null;
    } catch {
      return null;
    }
  }
}
