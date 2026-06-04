import type { VariantImage } from "@/features/admin-products/types";

const IMAGE_MIME_PREFIX = "image/";

export function isImageFile(file: { type: string }): boolean {
  return (
    typeof file.type === "string" && file.type.startsWith(IMAGE_MIME_PREFIX)
  );
}

export function createVariantImage(
  input: { url: string; alt: string; isPrimary: boolean },
  makeId: () => string,
): VariantImage {
  return {
    id: makeId(),
    url: input.url,
    alt: input.alt,
    isPrimary: input.isPrimary,
  };
}

export function copyImagesFrom(
  sourceImages: ReadonlyArray<Pick<VariantImage, "url" | "alt">>,
  opts: {
    existingCount: number;
    makeId: () => string;
    makeAlt: (oneBasedIndex: number) => string;
  },
): VariantImage[] {
  return sourceImages.map((source, index) =>
    createVariantImage(
      {
        url: source.url,
        alt: source.alt.trim() ? source.alt : opts.makeAlt(index + 1),
        isPrimary: opts.existingCount === 0 && index === 0,
      },
      opts.makeId,
    ),
  );
}
