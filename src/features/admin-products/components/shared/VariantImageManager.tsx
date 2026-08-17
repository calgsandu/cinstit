"use client";

import Image from "next/image";
import { useId, useRef, useState } from "react";
import {
  Copy,
  ImageIcon,
  Link as LinkIcon,
  Pencil,
  Star,
  Trash2,
  Upload,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getCloudinaryImageProps } from "@/lib/utils/cloudinary-image";
import { importImageFromUrl, uploadImageFile } from "@/lib/client/upload-image";
import { generateVariantImageAlt } from "@/features/admin-products/utils";
import { IMAGE_ALT_MAX_LENGTH } from "@/features/admin-products/validation";
import { isImageFile } from "@/features/admin-products/image-manager-helpers";
import type { VariantImage } from "@/features/admin-products/types";

const UPLOAD_FOLDER = "e-cinstit/products/variants";

export type CopySource = {
  id: string;
  label: string;
  images: ReadonlyArray<Pick<VariantImage, "url" | "alt">>;
};

export type VariantImageManagerProps = {
  images: VariantImage[];
  variantName: string;
  variantSlug: string;
  copySources: CopySource[];
  onAddMany: (uploaded: { url: string; alt: string }[]) => void;
  onUpdate: (imageId: string, updates: Partial<VariantImage>) => void;
  onRemove: (imageId: string) => void;
  onSetPrimary: (imageId: string) => void;
  onCopyFrom: (sourceVariantId: string) => void;
  busyImageIds?: Set<string>;
  // Called when the copy menu opens, so the parent can lazily load sources.
  onRequestCopySources?: () => void;
};

export function VariantImageManager({
  images,
  variantName,
  variantSlug,
  copySources,
  onAddMany,
  onUpdate,
  onRemove,
  onSetPrimary,
  onCopyFrom,
  busyImageIds,
  onRequestCopySources,
}: VariantImageManagerProps) {
  const fileInputId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [urlValue, setUrlValue] = useState("");
  const [copyOpen, setCopyOpen] = useState(false);
  const [editingAltId, setEditingAltId] = useState<string | null>(null);

  // keep current count available inside async closures without stale capture
  const imagesLengthRef = useRef(images.length);
  imagesLengthRef.current = images.length;

  const altFor = (oneBasedIndex: number) =>
    generateVariantImageAlt(variantSlug || variantName, oneBasedIndex);

  const uploadFiles = async (files: File[]) => {
    const imageFiles = files.filter((file) => isImageFile(file));
    if (imageFiles.length === 0) {
      setError("Doar fisiere imagine sunt acceptate.");
      return;
    }
    setError(null);
    setIsUploading(true);
    try {
      const results = await Promise.all(
        imageFiles.map(async (file) => {
          const { url } = await uploadImageFile(file, { folder: UPLOAD_FOLDER });
          return url;
        }),
      );
      const baseIndex = imagesLengthRef.current;
      onAddMany(
        results.map((url, i) => ({ url, alt: altFor(baseIndex + i + 1) })),
      );
    } catch (uploadError) {
      setError(
        uploadError instanceof Error
          ? uploadError.message
          : "Nu s-a putut incarca imaginea.",
      );
    } finally {
      setIsUploading(false);
    }
  };

  const handleImportUrl = async () => {
    const value = urlValue.trim();
    if (!value) return;
    setError(null);
    setIsUploading(true);
    try {
      const { url } = await importImageFromUrl(value, { folder: UPLOAD_FOLDER });
      onAddMany([{ url, alt: altFor(imagesLengthRef.current + 1) }]);
      setUrlValue("");
    } catch (importError) {
      setError(
        importError instanceof Error
          ? importError.message
          : "Importul imaginii din URL a esuat.",
      );
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div
      className="space-y-4"
      onPaste={(event) => {
        const files = Array.from(event.clipboardData.files);
        if (files.length > 0) {
          event.preventDefault();
          void uploadFiles(files);
        }
      }}
    >
      {/* Copy-from bar */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              if (!copyOpen) onRequestCopySources?.();
              setCopyOpen((open) => !open);
            }}
            className="flex items-center gap-2 px-3 py-1.5 border border-cinstit-brown/30 rounded-full text-xs font-semibold text-cinstit-brown hover:border-cinstit-brown transition-colors"
          >
            <Copy className="w-4 h-4" /> Copiaza pozele din...
          </button>
          {copyOpen && (
            <div className="absolute z-10 mt-1 w-56 max-h-60 overflow-auto rounded-xl border border-cinstit-brown/20 bg-white shadow-lg p-1">
              {copySources.length === 0 ? (
                <p className="px-3 py-2 text-xs text-cinstit-brown/60">
                  Nicio alta varianta cu imagini.
                </p>
              ) : (
                copySources.map((source) => (
                  <button
                    key={source.id}
                    type="button"
                    onClick={() => {
                      onCopyFrom(source.id);
                      setCopyOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg text-sm text-cinstit-brown hover:bg-cinstit-highlight transition-colors"
                  >
                    {source.label}{" "}
                    <span className="text-cinstit-brown/50">
                      ({source.images.length})
                    </span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {/* Dropzone */}
      <div
        onDragOver={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setIsDragging(false);
          const files = Array.from(event.dataTransfer.files);
          if (files.length > 0) void uploadFiles(files);
        }}
        className={cn(
          "rounded-2xl border-2 border-dashed p-6 text-center transition-colors",
          isDragging
            ? "border-cinstit-brown bg-cinstit-highlight"
            : "border-cinstit-brown/30 bg-cinstit-secondary",
        )}
      >
        <div className="flex justify-center gap-3 text-cinstit-brown/70">
          <Upload className="w-6 h-6" />
          <ImageIcon className="w-6 h-6" />
          <LinkIcon className="w-6 h-6" />
        </div>
        <p className="mt-2 font-semibold text-cinstit-brown">
          Trage imaginile aici
        </p>
        <p className="text-sm text-cinstit-brown/60">
          sau lipeste (Ctrl+V), sau{" "}
          <label
            htmlFor={fileInputId}
            className="underline cursor-pointer hover:text-cinstit-brown"
          >
            alege fisier
          </label>
        </p>
        <input
          id={fileInputId}
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(event) => {
            const files = Array.from(event.target.files ?? []);
            if (files.length > 0) void uploadFiles(files);
            event.currentTarget.value = "";
          }}
        />
        <div className="mt-3 flex justify-center gap-2">
          <input
            type="text"
            value={urlValue}
            onChange={(event) => setUrlValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                void handleImportUrl();
              }
            }}
            placeholder="https://... (lipeste un URL si Enter)"
            className="w-full max-w-sm px-3 py-2 border-2 border-cinstit-brown/30 rounded-lg bg-white text-cinstit-brown text-sm placeholder:text-cinstit-brown/40 focus:outline-none focus:border-cinstit-brown transition-colors"
          />
        </div>
        {isUploading && (
          <p className="mt-2 text-xs text-cinstit-brown/70">
            Upload in Cloudinary...
          </p>
        )}
      </div>

      {error && <p className="text-sm text-red-500">{error}</p>}

      {/* Thumbnail grid */}
      {images.length > 0 && (
        <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 md:grid-cols-4">
          {images.map((image) => {
            const preview = getCloudinaryImageProps(image.url, "adminPreview");
            const busy = busyImageIds?.has(image.id) ?? false;
            return (
              <div
                key={image.id}
                className={cn(
                  "relative rounded-xl overflow-hidden border-2 aspect-square bg-white group",
                  image.isPrimary
                    ? "border-cinstit-main"
                    : "border-cinstit-brown/15",
                  busy && "opacity-60 pointer-events-none",
                )}
              >
                {image.url ? (
                  <Image
                    src={preview.src}
                    alt={image.alt}
                    fill
                    sizes="(max-width: 768px) 50vw, 25vw"
                    className="object-contain"
                    unoptimized={preview.unoptimized}
                  />
                ) : (
                  <div className="flex h-full items-center justify-center">
                    <ImageIcon className="w-8 h-8 text-gray-400" />
                  </div>
                )}

                {image.isPrimary && (
                  <span className="absolute top-2 left-2 flex items-center gap-1 rounded-full bg-cinstit-main px-2 py-0.5 text-[11px] font-bold text-cinstit-brown">
                    <Star className="w-3 h-3 fill-current" /> Principala
                  </span>
                )}

                {editingAltId === image.id ? (
                  <div className="absolute inset-x-0 bottom-0 bg-white/95 p-2">
                    <input
                      autoFocus
                      type="text"
                      defaultValue={image.alt}
                      maxLength={IMAGE_ALT_MAX_LENGTH}
                      onBlur={(event) => {
                        onUpdate(image.id, { alt: event.target.value });
                        setEditingAltId(null);
                      }}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") {
                          onUpdate(image.id, {
                            alt: (event.target as HTMLInputElement).value,
                          });
                          setEditingAltId(null);
                        }
                      }}
                      className="w-full px-2 py-1 border border-cinstit-brown/30 rounded text-xs text-cinstit-brown focus:outline-none"
                    />
                  </div>
                ) : (
                  <div className="absolute inset-x-0 bottom-0 flex justify-center gap-3 bg-black/55 py-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      type="button"
                      title="Editeaza textul alternativ"
                      onClick={() => setEditingAltId(image.id)}
                      className="text-white hover:text-cinstit-main"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      title="Seteaza principala"
                      onClick={() => onSetPrimary(image.id)}
                      className="text-white hover:text-cinstit-main"
                    >
                      <Star
                        className={cn(
                          "w-4 h-4",
                          image.isPrimary && "fill-current",
                        )}
                      />
                    </button>
                    <button
                      type="button"
                      title="Sterge"
                      onClick={() => onRemove(image.id)}
                      className="text-red-300 hover:text-red-400"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
