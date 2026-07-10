const CLOUDFLARE_API_URL = "https://api.cloudflare.com/client/v4";

export const CLOUDFLARE_STOREFRONT_CACHE_PREFIXES = [
  "https://cinstit.md/",
  "https://www.cinstit.md/",
] as const;

type PurgeFetch = (
  input: string | URL | Request,
  init?: RequestInit,
) => Promise<Response>;

type PurgeCloudflareStorefrontCacheOptions = {
  zoneId?: string;
  token?: string;
  fetchImpl?: PurgeFetch;
  warn?: (message: string) => void;
};

/**
 * Invalidates only the public HTML cache after catalog or homepage data changes.
 *
 * Cloudflare credentials are optional so local development and a temporary
 * Cloudflare outage never make an admin or checkout mutation fail.
 */
export const purgeCloudflareStorefrontCache = async ({
  zoneId = process.env.CLOUDFLARE_ZONE_ID?.trim(),
  token = process.env.CLOUDFLARE_CACHE_PURGE_TOKEN?.trim(),
  fetchImpl = fetch,
  warn = (message: string) => console.warn(message),
}: PurgeCloudflareStorefrontCacheOptions = {}): Promise<boolean> => {
  if (!zoneId || !token) {
    return false;
  }

  try {
    const response = await fetchImpl(
      `${CLOUDFLARE_API_URL}/zones/${encodeURIComponent(zoneId)}/purge_cache`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ prefixes: CLOUDFLARE_STOREFRONT_CACHE_PREFIXES }),
      },
    );

    if (!response.ok) {
      warn(`Cloudflare storefront cache purge failed with HTTP ${response.status}.`);
      return false;
    }

    return true;
  } catch (error) {
    warn(
      `Cloudflare storefront cache purge failed: ${
        error instanceof Error ? error.message : "unknown error"
      }`,
    );
    return false;
  }
};
