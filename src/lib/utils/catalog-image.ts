import {
  getCloudinaryPresetImageUrl,
  type CloudinaryImagePreset,
} from "@/lib/utils/cloudinary-image";

// CDN-urile Ultra servesc deja webp: le incarcam direct, fara /_next/image.
const SUPPLIER_WEBP_PREFIXES: Record<string, string> = {
  "cdn-ultra.esempla.com": "/storage/webp/",
  "cdn.ultra.md": "/images/webp/",
};

const isSupplierOptimizedWebpImage = (source: string) => {
  try {
    const url = new URL(source.trim());
    return (
      url.protocol === "https:" &&
      url.pathname.startsWith(SUPPLIER_WEBP_PREFIXES[url.hostname] ?? "\0") &&
      url.pathname.endsWith(".webp")
    );
  } catch {
    return false;
  }
};

export const getCatalogImageProps = (
  source: string,
  preset: CloudinaryImagePreset,
) => {
  const src = getCloudinaryPresetImageUrl(source, preset);
  return {
    src,
    unoptimized: src !== source || isSupplierOptimizedWebpImage(source),
  };
};
