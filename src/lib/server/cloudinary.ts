import { createHash } from "crypto";

const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
const apiKey = process.env.CLOUDINARY_API_KEY;
const apiSecret = process.env.CLOUDINARY_API_SECRET;
const uploadPreset = process.env.CLOUDINARY_UPLOAD_PRESET;

const ensureCloudName = () => {
  if (!cloudName) {
    throw new Error("Lipseste CLOUDINARY_CLOUD_NAME din variabilele de mediu.");
  }
};

const sha1 = (value: string) => createHash("sha1").update(value).digest("hex");

export const cloudinaryUploadUrl = () => {
  ensureCloudName();
  return `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`;
};

export const buildSignedUploadParams = (folder?: string) => {
  if (!apiKey || !apiSecret) {
    return null;
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const entries: [string, string][] = [["timestamp", String(timestamp)]];

  if (folder) {
    entries.push(["folder", folder]);
  }

  const toSign = entries
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, value]) => `${key}=${value}`)
    .join("&");

  const signature = sha1(`${toSign}${apiSecret}`);

  return {
    apiKey,
    timestamp,
    signature,
    folder,
  };
};

export const buildUnsignedUploadParams = (folder?: string) => {
  if (!uploadPreset) {
    return null;
  }

  return {
    uploadPreset,
    folder,
  };
};
