import { NextResponse } from "next/server";
import { z } from "zod";
import {
  buildSignedUploadParams,
  buildUnsignedUploadParams,
  cloudinaryUploadUrl,
} from "@/lib/server/cloudinary";
import { parseOrThrow } from "@/lib/utils/normalizers";

export const runtime = "nodejs";

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const MAX_FORM_REQUEST_SIZE = 12 * 1024 * 1024; // 12MB
const MAX_UPLOAD_REQUESTS_PER_WINDOW = 20;
const UPLOAD_WINDOW_MS = 5 * 60 * 1000;
const CLOUDINARY_TIMEOUT_MS = 15_000;
const FOLDER_PREFIX = "e-cinstit/";
const FOLDER_PATTERN = /^[a-z0-9/_-]+$/;
const uploadRequestsByIp = new Map<string, number[]>();
const uploadInputSchema = z.object({
  folder: z.string().trim().max(120).optional(),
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

const getClientIp = (request: Request) => {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
};

const normalizeHost = (value: string | null) =>
  value?.split(",")[0]?.trim().toLowerCase() ?? "";

const isTrustedOrigin = (request: Request) => {
  const origin = request.headers.get("origin");
  const host = normalizeHost(
    request.headers.get("x-forwarded-host") ?? request.headers.get("host"),
  );

  if (!origin) {
    return process.env.NODE_ENV !== "production";
  }

  try {
    const originHost = normalizeHost(new URL(origin).host);
    return !!originHost && !!host && originHost === host;
  } catch {
    return false;
  }
};

const isRateLimited = (ip: string, now: number) => {
  const windowStart = now - UPLOAD_WINDOW_MS;
  const history = uploadRequestsByIp.get(ip) ?? [];
  const recent = history.filter((timestamp) => timestamp > windowStart);

  if (recent.length >= MAX_UPLOAD_REQUESTS_PER_WINDOW) {
    uploadRequestsByIp.set(ip, recent);
    return true;
  }

  recent.push(now);
  uploadRequestsByIp.set(ip, recent);
  return false;
};

export async function POST(request: Request) {
  try {
    if (!isTrustedOrigin(request)) {
      return NextResponse.json(
        { error: "Originea cererii nu este permisa." },
        { status: 403 },
      );
    }

    const contentLength = Number(request.headers.get("content-length") ?? "0");
    if (Number.isFinite(contentLength) && contentLength > MAX_FORM_REQUEST_SIZE) {
      return NextResponse.json(
        { error: "Cererea de upload este prea mare." },
        { status: 413 },
      );
    }

    const ip = getClientIp(request);
    const now = Date.now();
    if (isRateLimited(ip, now)) {
      console.warn({
        scope: "admin-upload-image",
        status: "rate_limited",
        at: new Date(now).toISOString(),
        ip,
      });
      return NextResponse.json(
        { error: "Prea multe upload-uri. Incearca din nou in cateva minute." },
        { status: 429 },
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");
    const folderRaw = formData.get("folder");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Fisierul este obligatoriu." }, { status: 400 });
    }

    if (!file.type.startsWith("image/")) {
      return NextResponse.json({ error: "Sunt acceptate doar imagini." }, { status: 400 });
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ error: "Imaginea depaseste limita de 10MB." }, { status: 400 });
    }

    const { folder } = parseOrThrow(uploadInputSchema, {
      folder: typeof folderRaw === "string" ? folderRaw : undefined,
    });
    if (folder) {
      if (!FOLDER_PATTERN.test(folder) || !folder.startsWith(FOLDER_PREFIX)) {
        return NextResponse.json(
          { error: "Folder invalid pentru upload." },
          { status: 400 },
        );
      }
    }

    const cloudinaryForm = new FormData();
    cloudinaryForm.append("file", file);

    const signed = buildSignedUploadParams(folder);

    if (signed) {
      cloudinaryForm.append("api_key", signed.apiKey);
      cloudinaryForm.append("timestamp", String(signed.timestamp));
      cloudinaryForm.append("signature", signed.signature);
      if (signed.folder) {
        cloudinaryForm.append("folder", signed.folder);
      }
    } else {
      const unsigned = buildUnsignedUploadParams(folder);
      if (!unsigned) {
        return NextResponse.json(
          {
            error:
              "Cloudinary nu este configurat. Seteaza CLOUDINARY_API_KEY + CLOUDINARY_API_SECRET sau CLOUDINARY_UPLOAD_PRESET.",
          },
          { status: 500 },
        );
      }

      cloudinaryForm.append("upload_preset", unsigned.uploadPreset);
      if (unsigned.folder) {
        cloudinaryForm.append("folder", unsigned.folder);
      }
    }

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
      return NextResponse.json(
        {
          error: json.error?.message ?? toErrorMessage(response.status, "Upload-ul imaginii a esuat."),
        },
        { status: response.status || 500 },
      );
    }

    return NextResponse.json({
      url: json.secure_url,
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
