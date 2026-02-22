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
const FOLDER_PREFIX = "e-cinstit/";
const FOLDER_PATTERN = /^[a-z0-9/_-]+$/;
const uploadInputSchema = z.object({
  folder: z.string().trim().optional(),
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

export async function POST(request: Request) {
  try {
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

    const response = await fetch(cloudinaryUploadUrl(), {
      method: "POST",
      body: cloudinaryForm,
      cache: "no-store",
    });

    const json = (await response.json()) as {
      secure_url?: string;
      error?: { message?: string };
    };

    if (!response.ok || !json.secure_url) {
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
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Nu s-a putut procesa upload-ul imaginii.",
      },
      { status: 500 },
    );
  }
}
