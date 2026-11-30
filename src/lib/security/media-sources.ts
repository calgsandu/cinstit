const APP_ORIGIN_ENV_KEYS = [
  "APP_URL",
  "NEXT_PUBLIC_APP_URL",
  "NEXT_PUBLIC_SITE_URL",
] as const;

const CLOUDINARY_HOSTNAME = "res.cloudinary.com";

// External supplier CDNs whose images we display via next/image (e.g. products
// imported from the Ultra B2B catalog, which hotlinks its own CDN).
const EXTERNAL_IMAGE_HOSTNAMES = [
  "cdn-ultra.esempla.com",
  "cdn.ultra.md", // pozele ultra.md recuperate cand API-ul B2B nu le trimite
  "api.nexdistribution.md", // NexDistribution B2B product images
  "img.logo.dev", // brand logos
  "www.google.com", // brand favicons (s2/favicons)
] as const;

type RemoteImagePattern = {
  protocol: "https" | "http";
  hostname: string;
  pathname: string;
};

const normalizeUrl = (value: string | undefined | null) => {
  const trimmed = value?.trim();
  if (!trimmed) {
    return null;
  }

  try {
    return new URL(trimmed);
  } catch {
    return null;
  }
};

const normalizeCloudinaryCloudName = () => {
  const cloudName =
    process.env.CLOUDINARY_CLOUD_NAME?.trim() ||
    process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME?.trim() ||
    "";

  return cloudName || null;
};

const isExactOriginMatch = (candidate: URL, expectedOrigin: URL) =>
  candidate.protocol === expectedOrigin.protocol &&
  candidate.hostname === expectedOrigin.hostname &&
  candidate.port === expectedOrigin.port;

export const getApprovedImageOrigins = () => {
  const origins = new Map<string, URL>();

  for (const key of APP_ORIGIN_ENV_KEYS) {
    const origin = normalizeUrl(process.env[key]);
    if (!origin || origin.protocol !== "https:") {
      continue;
    }

    origins.set(origin.origin, origin);
  }

  if (process.env.NODE_ENV !== "production") {
    const localOrigins = [
      "http://localhost:3000",
      "http://127.0.0.1:3000",
      "http://localhost:3001",
      "http://127.0.0.1:3001",
    ];

    for (const originValue of localOrigins) {
      const origin = new URL(originValue);
      origins.set(origin.origin, origin);
    }
  }

  return [...origins.values()];
};

export const getApprovedImageRemotePatterns = (): RemoteImagePattern[] => {
  const patterns = new Map<string, RemoteImagePattern>();

  for (const origin of getApprovedImageOrigins()) {
    if (
      origin.protocol !== "https:" &&
      !(process.env.NODE_ENV !== "production" && origin.protocol === "http:")
    ) {
      continue;
    }

    const key = `${origin.protocol}//${origin.hostname}:${origin.port}`;
    patterns.set(key, {
      protocol: origin.protocol === "http:" ? "http" : "https",
      hostname: origin.hostname,
      pathname: "/**",
    });
  }

  const cloudName = normalizeCloudinaryCloudName();
  if (cloudName) {
    patterns.set(`https://${CLOUDINARY_HOSTNAME}/${cloudName}`, {
      protocol: "https",
      hostname: CLOUDINARY_HOSTNAME,
      pathname: `/${cloudName}/**`,
    });
  }

  for (const hostname of EXTERNAL_IMAGE_HOSTNAMES) {
    patterns.set(`https://${hostname}`, {
      protocol: "https",
      hostname,
      pathname: "/**",
    });
  }

  return [...patterns.values()];
};

export const getApprovedImageCspSources = () =>
  EXTERNAL_IMAGE_HOSTNAMES.map((hostname) => `https://${hostname}`);

export const isApprovedImageUrl = (value: string) => {
  const candidate = normalizeUrl(value);
  if (!candidate) {
    return false;
  }

  for (const origin of getApprovedImageOrigins()) {
    if (isExactOriginMatch(candidate, origin)) {
      return true;
    }
  }

  const cloudName = normalizeCloudinaryCloudName();
  if (!cloudName) {
    return false;
  }

  return (
    candidate.protocol === "https:" &&
    candidate.hostname === CLOUDINARY_HOSTNAME &&
    candidate.pathname.startsWith(`/${cloudName}/`)
  );
};

export const getApprovedImageUrlValidationMessage = () => {
  // Numim ce e configurat: fara asta, un cloud name gresit in env arata
  // identic cu un URL gresit si se depaneaza foarte greu din admin.
  const cloudName = normalizeCloudinaryCloudName();
  const origins = getApprovedImageOrigins()
    .map((origin) => origin.origin)
    .join(", ");
  const accepted = [
    origins || null,
    cloudName ? `https://${CLOUDINARY_HOSTNAME}/${cloudName}/` : null,
  ]
    .filter(Boolean)
    .join(" sau ");

  if (!accepted) {
    return "URL-ul imaginii nu poate fi validat: nu e configurat niciun origin de aplicatie si niciun cloud Cloudinary.";
  }

  return `URL-ul imaginii trebuie sa inceapa cu ${accepted}.`;
};
