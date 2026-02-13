export const uploadImageFile = async (
  file: File,
  options?: { folder?: string },
) => {
  const formData = new FormData();
  formData.append("file", file);

  if (options?.folder) {
    formData.append("folder", options.folder);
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
