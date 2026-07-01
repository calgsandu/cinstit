import {
  getCloudinaryPresetImageUrl,
  type CloudinaryImagePreset,
} from "@/lib/utils/cloudinary-image";

const SUPPLIER_WEBP_HOSTNAME = "cdn-ultra.esempla.com";
const SUPPLIER_WEBP_PATH_PREFIX = "/storage/webp/";

const isSupplierOptimizedWebpImage = (source: string) => {
  try {
    const url = new URL(source.trim());
    return (
      url.protocol === "https:" &&
      url.hostname === SUPPLIER_WEBP_HOSTNAME &&
      url.pathname.startsWith(SUPPLIER_WEBP_PATH_PREFIX) &&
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
