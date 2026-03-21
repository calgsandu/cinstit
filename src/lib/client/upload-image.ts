import { z } from "zod";
import { isApprovedImageUrl } from "@/lib/security/media-sources";

const uploadClientInputSchema = z.object({
  file: z.instanceof(File),
  options: z
    .object({
      folder: z.string().trim().optional(),
    })
    .optional(),
});

const importUrlInputSchema = z.object({
  sourceUrl: z.string().trim().url("URL-ul imaginii este invalid."),
  options: z
    .object({
      folder: z.string().trim().optional(),
    })
    .optional(),
});

export const uploadImageFile = async (
  file: File,
  options?: { folder?: string },
) => {
  const input = uploadClientInputSchema.parse({ file, options });
  const formData = new FormData();
  formData.append("file", input.file);

  if (input.options?.folder) {
    formData.append("folder", input.options.folder);
  }

  const response = await fetch("/api/admin/upload-image", {
    method: "POST",
    body: formData,
  });

  const json = (await response.json()) as { error?: string; url?: string };

  if (!response.ok || !json.url) {
    throw new Error(json.error ?? "Upload-ul imaginii a esuat.");
  }

  return { url: json.url };
};

export const importImageFromUrl = async (
  sourceUrl: string,
  options?: { folder?: string },
) => {
  const input = importUrlInputSchema.parse({ sourceUrl, options });

  if (isApprovedImageUrl(input.sourceUrl)) {
    return { url: input.sourceUrl };
  }

  const response = await fetch("/api/admin/upload-image", {
    method: "POST",
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify({
      sourceUrl: input.sourceUrl,
      folder: input.options?.folder,
    }),
  });

  const json = (await response.json()) as { error?: string; url?: string };

  if (!response.ok || !json.url) {
    throw new Error(json.error ?? "Importul imaginii din URL a esuat.");
  }

  return { url: json.url };
};
