import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  buildSignedUploadParams,
  buildUnsignedUploadParams,
  cloudinaryUploadUrl,
} from "@/lib/server/cloudinary";
import { parseOrThrow } from "@/lib/utils/normalizers";
import {
  assertAuthenticatedAdminUser,
  isAdminAuthorizationError,
} from "@/lib/server/admin-auth";
import { createAdminMutationGuard } from "@/lib/security/admin-mutation";
import { getTrustedClientIp } from "@/lib/security/client-request";
import { isApprovedImageUrl } from "@/lib/security/media-sources";

export const runtime = "nodejs";

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const MAX_FORM_REQUEST_SIZE = 12 * 1024 * 1024; // 12MB
const MAX_REMOTE_URL_LENGTH = 2048;
const MAX_REMOTE_REDIRECTS = 3;
const CLOUDINARY_TIMEOUT_MS = 15_000;
const FOLDER_PREFIX = "e-cinstit/";
const FOLDER_PATTERN = /^[a-z0-9/_-]+$/;
const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);
const ALLOWED_IMAGE_EXTENSIONS_BY_MIME: Record<string, string[]> = {
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
  "image/webp": [".webp"],
  "image/gif": [".gif"],
};
const uploadInputSchema = z.object({
  folder: z.string().trim().max(120).optional(),
});
const remoteImportInputSchema = z.object({
  sourceUrl: z.string().trim().url("URL-ul imaginii este invalid.").max(MAX_REMOTE_URL_LENGTH),
  folder: z.string().trim().max(120).optional(),
});
const uploadMutationGuard = createAdminMutationGuard({
  scope: "admin-upload-image",
  authorize: assertAuthenticatedAdminUser,
  maxPayloadBytes: 16 * 1024,
  perClientMax: 20,
  globalMax: 80,
});
const importMutationGuard = createAdminMutationGuard({
  scope: "admin-import-image-url",
  authorize: assertAuthenticatedAdminUser,
  maxPayloadBytes: 8 * 1024,
  perClientMax: 8,
  globalMax: 24,
});

const toErrorMessage = (status: number, fallback: string) => {
  if (status === 400) {
    return "Cerere invalida catre Cloudinary.";
  }
  if (status === 401 || status === 403) {
    return "Configurare Cloudinary invalida (chei/preset).";
  }
  if (status >= 500) {
    return "Cloudinary este indisponibil temporar.";
  }
  return fallback;
};

const sniffUploadedImageMimeType = (bytes: Uint8Array) => {
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }

  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }

  if (
    bytes.length >= 6 &&
    bytes[0] === 0x47 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x38 &&
    (bytes[4] === 0x37 || bytes[4] === 0x39) &&
    bytes[5] === 0x61
  ) {
    return "image/gif";
  }

  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }

  const textPrefix = new TextDecoder("utf8")
    .decode(bytes.slice(0, Math.min(bytes.length, 256)))
    .trim()
    .toLowerCase();
  if (textPrefix.startsWith("<svg") || textPrefix.startsWith("<?xml")) {
    return "image/svg+xml";
  }

  return null;
};

const hasAllowedImageExtension = (filename: string, mimeType: string) => {
  const normalizedName = filename.trim().toLowerCase();
  const allowedExtensions = ALLOWED_IMAGE_EXTENSIONS_BY_MIME[mimeType] ?? [];
  return allowedExtensions.some((extension) => normalizedName.endsWith(extension));
};

const extensionByMimeType: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

const sanitizeFilenameSegment = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

const getAllowedRemoteHostnames = () =>
  (process.env.ADMIN_REMOTE_IMAGE_HOST_ALLOWLIST?.split(",") ?? [])
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);

const hostnameMatchesAllowlist = (hostname: string, allowedHostnames: string[]) =>
  allowedHostnames.some(
    (allowedHost) =>
      hostname === allowedHost || hostname.endsWith(`.${allowedHost}`),
  );

const ipv4ToInt = (ip: string) =>
  ip.split(".").reduce((acc, part) => (acc << 8) + Number(part), 0) >>> 0;

const isPrivateOrReservedIpv4 = (ip: string) => {
  const value = ipv4ToInt(ip);
  const inRange = (start: string, end: string) => {
    const startValue = ipv4ToInt(start);
    const endValue = ipv4ToInt(end);
    return value >= startValue && value <= endValue;
  };

  return (
    inRange("0.0.0.0", "0.255.255.255") ||
    inRange("10.0.0.0", "10.255.255.255") ||
    inRange("127.0.0.0", "127.255.255.255") ||
    inRange("169.254.0.0", "169.254.255.255") ||
    inRange("172.16.0.0", "172.31.255.255") ||
    inRange("192.0.0.0", "192.0.0.255") ||
    inRange("192.168.0.0", "192.168.255.255") ||
    inRange("198.18.0.0", "198.19.255.255") ||
    inRange("224.0.0.0", "255.255.255.255")
  );
};

const normalizeIpv6 = (ip: string) => ip.toLowerCase();

const isPrivateOrReservedIpv6 = (ip: string) => {
  const normalized = normalizeIpv6(ip);
  return (
    normalized === "::1" ||
    normalized === "::" ||
    normalized.startsWith("fc") ||
    normalized.startsWith("fd") ||
    normalized.startsWith("fe8") ||
    normalized.startsWith("fe9") ||
    normalized.startsWith("fea") ||
    normalized.startsWith("feb") ||
    normalized.startsWith("::ffff:127.") ||
    normalized.startsWith("::ffff:10.") ||
    normalized.startsWith("::ffff:192.168.") ||
    /^::ffff:172\.(1[6-9]|2\d|3[0-1])\./.test(normalized) ||
    normalized === "::ffff:169.254.169.254"
  );
};

const isBlockedIpAddress = (ip: string) => {
  const version = isIP(ip);
  if (version === 4) {
    return isPrivateOrReservedIpv4(ip);
  }
  if (version === 6) {
    return isPrivateOrReservedIpv6(ip);
  }
  return true;
};

const validateRemoteHostname = async (hostname: string) => {
  if (!hostname || hostname === "localhost") {
    throw new Error("Hostul imaginii nu este permis.");
  }

  if (isIP(hostname)) {
    throw new Error("URL-urile catre IP-uri directe nu sunt permise.");
  }

  const allowedHostnames = getAllowedRemoteHostnames();
  if (
    allowedHostnames.length > 0 &&
    !hostnameMatchesAllowlist(hostname.toLowerCase(), allowedHostnames)
  ) {
    throw new Error("Domeniul imaginii nu este permis pentru import.");
  }

  const resolved = await lookup(hostname, { all: true, verbatim: true });
  if (resolved.length === 0) {
    throw new Error("Hostul imaginii nu a putut fi rezolvat.");
  }

  if (resolved.some((entry) => isBlockedIpAddress(entry.address))) {
    throw new Error("Hostul imaginii nu este permis.");
  }
};

const validateFolder = (folder: string | undefined) => {
  if (!folder) {
    return;
  }

  if (!FOLDER_PATTERN.test(folder) || !folder.startsWith(FOLDER_PREFIX)) {
    throw new Error("Folder invalid pentru upload.");
  }
};

const buildCloudinaryFormData = (
  file: Blob,
  filename: string,
  folder?: string,
) => {
  const cloudinaryForm = new FormData();
  cloudinaryForm.append("file", file, filename);

  const signed = buildSignedUploadParams(folder);

  if (signed) {
    cloudinaryForm.append("api_key", signed.apiKey);
    cloudinaryForm.append("timestamp", String(signed.timestamp));
    cloudinaryForm.append("signature", signed.signature);
    if (signed.folder) {
      cloudinaryForm.append("folder", signed.folder);
    }
    return cloudinaryForm;
  }

  const unsigned = buildUnsignedUploadParams(folder);
  if (!unsigned) {
    throw new Error(
      "Cloudinary nu este configurat. Seteaza CLOUDINARY_API_KEY + CLOUDINARY_API_SECRET sau CLOUDINARY_UPLOAD_PRESET.",
    );
  }

  cloudinaryForm.append("upload_preset", unsigned.uploadPreset);
  if (unsigned.folder) {
    cloudinaryForm.append("folder", unsigned.folder);
  }

  return cloudinaryForm;
};

const uploadToCloudinary = async (
  file: Blob,
  filename: string,
  folder?: string,
) => {
  const cloudinaryForm = buildCloudinaryFormData(file, filename, folder);
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), CLOUDINARY_TIMEOUT_MS);
  const response = await fetch(cloudinaryUploadUrl(), {
    method: "POST",
    body: cloudinaryForm,
    cache: "no-store",
    signal: controller.signal,
  }).finally(() => clearTimeout(timeoutId));

  const json = (await response.json()) as {
    secure_url?: string;
    error?: { message?: string };
  };

  if (!response.ok || !json.secure_url) {
    console.error({
      scope: "admin-upload-image",
      status: "cloudinary_error",
      at: new Date().toISOString(),
      httpStatus: response.status,
    });
    throw new Error(
      json.error?.message ?? toErrorMessage(response.status, "Upload-ul imaginii a esuat."),
    );
  }

  return json.secure_url;
};

const resolveRedirectUrl = (currentUrl: URL, locationHeader: string) => {
  try {
    return new URL(locationHeader, currentUrl);
  } catch {
    throw new Error("Redirect invalid catre sursa imaginii.");
  }
};

const fetchRemoteImage = async (
  sourceUrl: URL,
  redirectsLeft = MAX_REMOTE_REDIRECTS,
): Promise<{ bytes: Uint8Array; mimeType: string; filename: string }> => {
  await validateRemoteHostname(sourceUrl.hostname);

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), CLOUDINARY_TIMEOUT_MS);
  const response = await fetch(sourceUrl, {
    method: "GET",
    cache: "no-store",
    redirect: "manual",
    signal: controller.signal,
  }).finally(() => clearTimeout(timeoutId));

  if ([301, 302, 303, 307, 308].includes(response.status)) {
    if (redirectsLeft <= 0) {
      throw new Error("Prea multe redirect-uri pentru URL-ul imaginii.");
    }

    const location = response.headers.get("location");
    if (!location) {
      throw new Error("Redirect invalid pentru URL-ul imaginii.");
    }

    const redirectUrl = resolveRedirectUrl(sourceUrl, location);
    if (redirectUrl.protocol !== "https:") {
      throw new Error("Sunt permise doar URL-uri HTTPS.");
    }

    return fetchRemoteImage(redirectUrl, redirectsLeft - 1);
  }

  if (!response.ok) {
    throw new Error("Nu s-a putut descarca imaginea de la URL-ul sursa.");
  }

  const contentLengthHeader = Number(response.headers.get("content-length") ?? "0");
  if (Number.isFinite(contentLengthHeader) && contentLengthHeader > MAX_FILE_SIZE) {
    throw new Error("Imaginea depaseste limita de 10MB.");
  }

  if (!response.body) {
    throw new Error("Raspunsul sursei imaginii este invalid.");
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }

    if (!value) {
      continue;
    }

    total += value.length;
    if (total > MAX_FILE_SIZE) {
      throw new Error("Imaginea depaseste limita de 10MB.");
    }

    chunks.push(value);
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }

  const sniffedMimeType = sniffUploadedImageMimeType(bytes);
  if (!sniffedMimeType || !ALLOWED_IMAGE_MIME_TYPES.has(sniffedMimeType)) {
    throw new Error("Sunt acceptate doar imagini raster JPG, PNG, WebP sau GIF.");
  }

  const pathname = sourceUrl.pathname.split("/").pop() ?? "image";
  const baseName = sanitizeFilenameSegment(pathname.replace(/\.[a-z0-9]+$/i, "")) || "remote-image";
  const filename = `${baseName}${extensionByMimeType[sniffedMimeType] ?? ".img"}`;

  return {
    bytes,
    mimeType: sniffedMimeType,
    filename,
  };
};

const importRemoteImageFromUrl = async (
  sourceUrlRaw: string,
  folder?: string,
) => {
  if (isApprovedImageUrl(sourceUrlRaw)) {
    return sourceUrlRaw;
  }

  const sourceUrl = new URL(sourceUrlRaw);
  if (sourceUrl.protocol !== "https:") {
    throw new Error("Sunt permise doar URL-uri HTTPS.");
  }
  if (sourceUrl.username || sourceUrl.password) {
    throw new Error("URL-ul imaginii nu poate contine credentiale.");
  }

  const { bytes, mimeType, filename } = await fetchRemoteImage(sourceUrl);
  const file = new Blob([bytes.buffer as ArrayBuffer], { type: mimeType });
  return uploadToCloudinary(file, filename, folder);
};

export async function POST(request: Request) {
  try {
    const contentLength = Number(request.headers.get("content-length") ?? "0");
    if (Number.isFinite(contentLength) && contentLength > MAX_FORM_REQUEST_SIZE) {
      return NextResponse.json(
        { error: "Cererea de upload este prea mare." },
        { status: 413 },
      );
    }

    const requestContentType = request.headers.get("content-type") ?? "";

    if (requestContentType.includes("application/json")) {
      const rawBody = await request.json();
      const { sourceUrl, folder } = parseOrThrow(remoteImportInputSchema, rawBody);
      validateFolder(folder);

      await importMutationGuard.enforceWithHeaders(
        {
          action: "importImageFromUrl",
          payload: {
            sourceUrl,
            folder: folder ?? null,
            contentType: requestContentType,
          },
          rateLimitKey: new URL(sourceUrl).hostname.toLowerCase(),
        },
        request.headers,
      );

      const url = await importRemoteImageFromUrl(sourceUrl, folder);
      return NextResponse.json({ url });
    }

    await uploadMutationGuard.enforceWithHeaders(
      {
        action: "uploadImage",
        payload: {
          contentLength,
          contentType: requestContentType,
        },
        rateLimitKey: "cloudinary-upload",
      },
      request.headers,
    );

    const formData = await request.formData();
    const file = formData.get("file");
    const folderRaw = formData.get("folder");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Fisierul este obligatoriu." }, { status: 400 });
    }

    if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: "Sunt acceptate doar imagini raster JPG, PNG, WebP sau GIF." },
        { status: 400 },
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ error: "Imaginea depaseste limita de 10MB." }, { status: 400 });
    }

    const fileBytes = new Uint8Array(await file.arrayBuffer());
    const sniffedMimeType = sniffUploadedImageMimeType(fileBytes);
    if (!sniffedMimeType || sniffedMimeType !== file.type) {
      return NextResponse.json(
        { error: "Fisierul incarcat nu corespunde unui format imagine permis." },
        { status: 400 },
      );
    }

    if (!hasAllowedImageExtension(file.name, sniffedMimeType)) {
      return NextResponse.json(
        { error: "Extensia fisierului nu corespunde tipului detectat al imaginii." },
        { status: 400 },
      );
    }

    const { folder } = parseOrThrow(uploadInputSchema, {
      folder: typeof folderRaw === "string" ? folderRaw : undefined,
    });
    validateFolder(folder);
    const url = await uploadToCloudinary(file, file.name, folder);

    return NextResponse.json({
      url,
    });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      console.error({
        scope: "admin-upload-image",
        status: "timeout",
        at: new Date().toISOString(),
      });
      return NextResponse.json(
        { error: "Upload-ul a expirat. Incearca din nou." },
        { status: 504 },
      );
    }
    if (isAdminAuthorizationError(error)) {
      console.warn({
        scope: "admin-upload-image",
        status: "unauthorized",
        at: new Date().toISOString(),
      });
      return NextResponse.json(
        { error: error.message },
        { status: 403 },
      );
    }
    if (
      error instanceof Error &&
      (error.message.includes("Originea") || error.message.includes("origine"))
    ) {
      return NextResponse.json(
        { error: error.message },
        { status: 403 },
      );
    }
    if (
      error instanceof Error &&
      (error.message.includes("Prea multe operatiuni") ||
        error.message.includes("limitata temporar"))
    ) {
      console.warn({
        scope: "admin-upload-image",
        status: "rate_limited",
        at: new Date().toISOString(),
        ip: getTrustedClientIp(request.headers),
      });
      return NextResponse.json(
        { error: error.message },
        { status: 429 },
      );
    }
    if (
      error instanceof Error &&
      (error.message.includes("URL-ul imaginii") ||
        error.message.includes("Hostul imaginii") ||
        error.message.includes("redirect") ||
        error.message.includes("HTTPS") ||
        error.message.includes("Folder invalid") ||
        error.message.includes("credentiale") ||
        error.message.includes("10MB") ||
        error.message.includes("raster"))
    ) {
      return NextResponse.json(
        { error: error.message },
        { status: 400 },
      );
    }
    console.error({
      scope: "admin-upload-image",
      status: "error",
      at: new Date().toISOString(),
      message: error instanceof Error ? error.message : "unknown_error",
    });
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Nu s-a putut procesa upload-ul imaginii.",
      },
      { status: 500 },
    );
  }
}
