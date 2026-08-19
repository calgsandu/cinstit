const CLOUDINARY_HOSTNAME = "res.cloudinary.com";
const CLOUDINARY_IMAGE_UPLOAD_MARKER = "/image/upload/";

type CloudinaryImageTransformOptions = {
  width: number;
  height?: number;
  crop?: "c_limit" | "c_fit" | "c_fill";
  quality?: "q_auto" | `q_${number}`;
  format?: "f_auto" | `f_${string}`;
};

// Cards and the product gallery share one transform on purpose: the listing
// already warmed this exact URL, so opening a product paints the image from
// cache instead of waiting for a fresh Cloudinary derivation.
const productImage = { width: 800, height: 800, crop: "c_limit" } as const;

export const cloudinaryImagePresets = {
  categoryCard: { width: 640, height: 640, crop: "c_limit" },
  productCard: productImage,
  adminThumb: { width: 160, height: 160, crop: "c_fit" },
  adminPreview: { width: 960, height: 960, crop: "c_fit" },
  cartThumb: { width: 256, height: 256, crop: "c_fit" },
  searchThumb: { width: 160, height: 160, crop: "c_fit" },
  brandLogo: { width: 360, height: 180, crop: "c_fit" },
  heroDesktop: { width: 1920, height: 1080, crop: "c_fill" },
  heroMobile: { width: 1080, height: 1350, crop: "c_fill" },
  adminHeroDesktop: { width: 960, height: 540, crop: "c_fill" },
  adminHeroMobile: { width: 540, height: 675, crop: "c_fill" },
  productGallery: productImage,
  productGalleryThumb: { width: 192, height: 192, crop: "c_fit" },
  lightbox: { width: 2200, height: 2200, crop: "c_limit" },
  emailThumb: { width: 176, height: 176, crop: "c_fit" },
} satisfies Record<string, CloudinaryImageTransformOptions>;

export type CloudinaryImagePreset = keyof typeof cloudinaryImagePresets;

const toPositiveInteger = (value: number) => {
  const parsed = Math.trunc(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
};

const looksLikeCloudinaryTransformation = (pathSegment: string) => {
  if (pathSegment.startsWith("t_")) return true;
  return pathSegment
    .split(",")
    .every((part) => /^[a-z]_.+/.test(part));
};

export const getCloudinaryTransformedImageUrl = (
  source: string,
  {
    width,
    height,
    crop = "c_limit",
    quality = "q_auto",
    format = "f_auto",
  }: CloudinaryImageTransformOptions,
) => {
  const trimmedSource = source.trim();
  if (!trimmedSource) return source;

  let url: URL;
  try {
    url = new URL(trimmedSource);
  } catch {
    return source;
  }

  if (url.hostname !== CLOUDINARY_HOSTNAME) {
    return source;
  }

  const markerIndex = url.pathname.indexOf(CLOUDINARY_IMAGE_UPLOAD_MARKER);
  if (markerIndex === -1) {
    return source;
  }

  const normalizedWidth = toPositiveInteger(width);
  if (!normalizedWidth) {
    return source;
  }

  const normalizedHeight = height ? toPositiveInteger(height) : null;
  const transformParts = [
    format,
    quality,
    crop,
    `w_${normalizedWidth}`,
    normalizedHeight ? `h_${normalizedHeight}` : null,
  ].filter(Boolean);

  const uploadPathEnd = markerIndex + CLOUDINARY_IMAGE_UPLOAD_MARKER.length;
  let assetPath = url.pathname.slice(uploadPathEnd);
  const firstSegmentEnd = assetPath.indexOf("/");
  const firstSegment =
    firstSegmentEnd === -1 ? assetPath : assetPath.slice(0, firstSegmentEnd);

  if (
    firstSegment &&
    !/^v\d+$/.test(firstSegment) &&
    looksLikeCloudinaryTransformation(firstSegment)
  ) {
    assetPath = firstSegmentEnd === -1 ? "" : assetPath.slice(firstSegmentEnd + 1);
  }

  url.pathname = [
    url.pathname.slice(0, uploadPathEnd),
    `${transformParts.join(",")}/`,
    assetPath,
  ].join("");

  return url.toString();
};

export const getCloudinaryPresetImageUrl = (
  source: string,
  preset: CloudinaryImagePreset,
) => getCloudinaryTransformedImageUrl(source, cloudinaryImagePresets[preset]);

export const getCloudinaryImageProps = (
  source: string,
  preset: CloudinaryImagePreset,
) => {
  const src = getCloudinaryPresetImageUrl(source, preset);
  return {
    src,
    unoptimized: src !== source,
  };
};
