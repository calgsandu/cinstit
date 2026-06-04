# Variant Image Manager Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the clunky per-row variant image inputs with one shared `VariantImageManager` (unified drag-and-drop / paste / file / URL dropzone + thumbnail grid + "copy images from another variant"), used by both the add wizard and the variant edit page.

**Architecture:** A presentational + upload-orchestration component (`VariantImageManager`) that uploads to Cloudinary via existing client helpers and reports results through callbacks. The two call sites own persistence: the add wizard mutates local React state; the edit page calls existing server actions. Pure logic lives in a tested helper module; the component does DOM event extraction inline.

**Tech Stack:** Next.js (App Router), React, TypeScript, Tailwind, lucide-react icons, Drizzle (Postgres), `node:test` for unit tests.

**Spec:** `docs/superpowers/specs/2026-06-04-variant-image-manager-design.md`

---

## Notes for the implementer

- **No DOM test harness exists.** The repo runs `node:test` over `tsc`-compiled
  files (`pnpm test:payments`). Only pure helpers are unit-tested (Task 1). The
  React component and integrations are verified with `pnpm lint` + `pnpm build`
  and a manual smoke test (Task 7). Do not try to add jsdom/RTL.
- The edit flow uses **numeric** image ids and the Romanian field
  `estePrincipala`; the add flow + shared component use **string** ids and
  `isPrimary`. Mapping happens at the edit call site (Task 6).
- Reuse existing upload helpers from `src/lib/client/upload-image.ts`
  (`uploadImageFile`, `importImageFromUrl`). Do NOT touch the upload API route or
  Cloudinary config.
- Existing type: `VariantImage = { id: string; url: string; alt: string; isPrimary: boolean }`
  in `src/features/admin-products/types.ts`.
- Existing util: `generateVariantImageAlt(slugOrName, index)` in
  `src/features/admin-products/utils.ts`.

---

## Task 1: Pure helpers + unit tests (TDD)

**Files:**
- Create: `src/features/admin-products/image-manager-helpers.ts`
- Create: `tests/payments/variant-image-helpers.test.ts`
- Modify: `tsconfig.payments-tests.json` (add helper to `include`)

- [ ] **Step 1: Register the helper in the test tsconfig**

In `tsconfig.payments-tests.json`, add the helper path to the `include` array
(that tsconfig uses an explicit allowlist). Add this line inside `include`:

```json
    "src/features/admin-products/image-manager-helpers.ts",
```

Place it next to the other `src/...` entries (order does not matter).

- [ ] **Step 2: Write the failing test**

Create `tests/payments/variant-image-helpers.test.ts`:

```ts
import assert from "node:assert/strict";
import test from "node:test";
import {
  isImageFile,
  createVariantImage,
  copyImagesFrom,
} from "../../src/features/admin-products/image-manager-helpers";

test("isImageFile accepts image mime types", () => {
  assert.equal(isImageFile({ type: "image/png" }), true);
  assert.equal(isImageFile({ type: "image/jpeg" }), true);
  assert.equal(isImageFile({ type: "image/webp" }), true);
});

test("isImageFile rejects non-image types", () => {
  assert.equal(isImageFile({ type: "application/pdf" }), false);
  assert.equal(isImageFile({ type: "" }), false);
  assert.equal(isImageFile({ type: "text/plain" }), false);
});

test("createVariantImage builds an image with a fresh id", () => {
  let n = 0;
  const makeId = () => `id-${++n}`;
  const image = createVariantImage(
    { url: "https://x/a.png", alt: "a", isPrimary: true },
    makeId,
  );
  assert.equal(image.id, "id-1");
  assert.equal(image.url, "https://x/a.png");
  assert.equal(image.alt, "a");
  assert.equal(image.isPrimary, true);
});

test("copyImagesFrom copies urls/alts with new ids, primary only when empty", () => {
  let n = 0;
  const makeId = () => `new-${++n}`;
  const source = [
    { id: "1", url: "u1", alt: "a1", isPrimary: true },
    { id: "2", url: "u2", alt: "a2", isPrimary: false },
  ];

  const intoEmpty = copyImagesFrom(source, {
    existingCount: 0,
    makeId,
    makeAlt: (i) => `alt-${i}`,
  });
  assert.deepEqual(
    intoEmpty.map((i) => [i.id, i.url, i.isPrimary]),
    [
      ["new-1", "u1", true],
      ["new-2", "u2", false],
    ],
  );

  const intoNonEmpty = copyImagesFrom(source, {
    existingCount: 3,
    makeId,
    makeAlt: (i) => `alt-${i}`,
  });
  assert.equal(intoNonEmpty.every((i) => i.isPrimary === false), true);
});

test("copyImagesFrom falls back to generated alt when source alt is empty", () => {
  const out = copyImagesFrom(
    [{ id: "1", url: "u1", alt: "", isPrimary: true }],
    { existingCount: 0, makeId: () => "x", makeAlt: (i) => `gen-${i}` },
  );
  assert.equal(out[0].alt, "gen-1");
});
```

- [ ] **Step 3: Run the test to verify it fails**

Run: `pnpm test:payments`
Expected: FAIL — `tsc` error or runtime "Cannot find module .../image-manager-helpers".

- [ ] **Step 4: Write the helper implementation**

Create `src/features/admin-products/image-manager-helpers.ts`:

```ts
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
```

- [ ] **Step 5: Run the test to verify it passes**

Run: `pnpm test:payments`
Expected: PASS (all variant-image-helpers tests plus the existing suite).

- [ ] **Step 6: Commit**

```bash
git add src/features/admin-products/image-manager-helpers.ts \
  tests/payments/variant-image-helpers.test.ts tsconfig.payments-tests.json
git commit -m "feat(admin-products): add pure helpers for variant image manager"
```

---

## Task 2: VariantImageManager shared component

**Files:**
- Create: `src/features/admin-products/components/shared/VariantImageManager.tsx`

This component is presentational + upload orchestration. It owns no image-list
state — the parent passes `images` and callbacks. It uploads to Cloudinary and
reports results via `onAddMany`. Verified by lint/build (no unit test).

- [ ] **Step 1: Write the component**

Create `src/features/admin-products/components/shared/VariantImageManager.tsx`:

```tsx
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
import { cn } from "@/lib/utils/cn";
import { getCloudinaryImageProps } from "@/lib/utils/cloudinary-image";
import { importImageFromUrl, uploadImageFile } from "@/lib/client/upload-image";
import {
  generateVariantImageAlt,
  IMAGE_ALT_MAX_LENGTH,
} from "@/features/admin-products/utils";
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

  const altFor = (oneBasedIndex: number) =>
    generateVariantImageAlt(variantSlug || variantName, oneBasedIndex);

  const uploadFiles = async (files: File[]) => {
    const images = files.filter((file) => isImageFile(file));
    if (images.length === 0) {
      setError("Doar fisiere imagine sunt acceptate.");
      return;
    }
    setError(null);
    setIsUploading(true);
    try {
      const results = await Promise.all(
        images.map(async (file) => {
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

  // keep current count available inside async closures without stale capture
  const imagesLengthRef = useRef(images.length);
  imagesLengthRef.current = images.length;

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
          sau lipeste (Ctrl+V) ·{" "}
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
          {images.map((image, index) => {
            const preview = getCloudinaryImageProps(image.url, "adminThumb");
            const busy = busyImageIds?.has(image.id) ?? false;
            return (
              <div
                key={image.id}
                className={cn(
                  "relative rounded-xl overflow-hidden border-2 aspect-square bg-gray-100 group",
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
                    sizes="160px"
                    className="object-cover"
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
```

- [ ] **Step 2: Verify it compiles and lints**

Run: `pnpm lint`
Expected: PASS (no errors in the new file).

Note: confirm `cn` lives at `@/lib/utils/cn` and `IMAGE_ALT_MAX_LENGTH` is
exported from `@/features/admin-products/utils`. If the import paths differ,
match the paths already used by `StepVariants.tsx` (it imports both `cn`,
`getCloudinaryImageProps`, `IMAGE_ALT_MAX_LENGTH`, `generateVariantImageAlt`).
Fix imports to match, then re-run lint.

- [ ] **Step 3: Commit**

```bash
git add src/features/admin-products/components/shared/VariantImageManager.tsx
git commit -m "feat(admin-products): add shared VariantImageManager component"
```

---

## Task 3: Wizard context — add many + copy-from actions

**Files:**
- Modify: `src/features/admin-products/components/add/AddProductWizardContext.tsx`

Add two actions: `addImagesMany` (append uploaded images) and
`copyImagesFromVariant` (copy from a sibling variant in local state). Keep the
existing `updateImage`, `removeImage`, `setPrimaryImage`. The old `addImage`
(empty-row) is no longer used by the UI; leave it or remove it in Task 4.

- [ ] **Step 1: Import the copy helper**

At the top of the file, add to the existing import from
`@/features/admin-products` utils/helpers area:

```ts
import { copyImagesFrom } from "@/features/admin-products/image-manager-helpers";
```

- [ ] **Step 2: Add `addImagesMany`**

Immediately after the existing `addImage` callback (around line 712), add:

```ts
  const addImagesMany = useCallback(
    (variantId: string, uploaded: { url: string; alt: string }[]) => {
      if (uploaded.length === 0) return;
      setVariants((prev) =>
        prev.map((v) => {
          if (v.id !== variantId) return v;
          const startEmpty = v.images.length === 0;
          const newImages: VariantImage[] = uploaded.map((item, index) => ({
            id: nextId(),
            url: item.url,
            alt: item.alt,
            isPrimary: startEmpty && index === 0,
          }));
          return { ...v, images: [...v.images, ...newImages] };
        }),
      );
    },
    [nextId],
  );
```

- [ ] **Step 3: Add `copyImagesFromVariant`**

After `addImagesMany`, add:

```ts
  const copyImagesFromVariant = useCallback(
    (targetVariantId: string, sourceVariantId: string) => {
      setVariants((prev) => {
        const source = prev.find((v) => v.id === sourceVariantId);
        if (!source || source.images.length === 0) return prev;
        return prev.map((v) => {
          if (v.id !== targetVariantId) return v;
          const copied = copyImagesFrom(source.images, {
            existingCount: v.images.length,
            makeId: nextId,
            makeAlt: (oneBased) =>
              generateVariantImageAlt(v.slug || v.name, v.images.length + oneBased),
          });
          return { ...v, images: [...v.images, ...copied] };
        });
      });
    },
    [nextId],
  );
```

(`generateVariantImageAlt` is already imported in this file.)

- [ ] **Step 4: Expose both on the context value**

Add `addImagesMany` and `copyImagesFromVariant` to the context type
(near `addImage`/`removeImage`/`updateImage` at lines 149-154) and to BOTH the
value object returned (around lines 1052 and 1103). Add the type entries:

```ts
  addImagesMany: (
    variantId: string,
    uploaded: { url: string; alt: string }[],
  ) => void;
  copyImagesFromVariant: (
    targetVariantId: string,
    sourceVariantId: string,
  ) => void;
```

And add `addImagesMany,` and `copyImagesFromVariant,` to each value object where
`addImage,` currently appears.

- [ ] **Step 5: Verify lint/compile**

Run: `pnpm lint`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/features/admin-products/components/add/AddProductWizardContext.tsx
git commit -m "feat(admin-products): add bulk + copy image actions to wizard context"
```

---

## Task 4: Integrate VariantImageManager into the add wizard

**Files:**
- Modify: `src/features/admin-products/components/add/StepVariants.tsx`

Replace the inline image block (the `<div>` rendering
`variant.images.map(...)`, the "Adauga imagine" button, and the trailing
`uploadError`, roughly lines 667-862) with the shared component. Remove the now
unused `uploadingImageKey` / `uploadError` state and the `importImageFromUrl` /
`uploadImageFile` imports if nothing else uses them.

- [ ] **Step 1: Add the import**

Near the existing imports add:

```ts
import { VariantImageManager } from "@/features/admin-products/components/shared/VariantImageManager";
```

- [ ] **Step 2: Replace the image block**

Replace the entire images `<div>` … (from the `<label>` with `ImageIcon` "Imagini"
through the closing of the block that contains `uploadError`) with:

```tsx
              <div>
                <label
                  className={cn(
                    "text-sm text-cinstit-brown mb-3 flex items-center gap-2",
                    "font-anton",
                  )}
                >
                  <ImageIcon className="w-4 h-4" />
                  Imagini
                </label>
                <VariantImageManager
                  images={variant.images}
                  variantName={variant.name}
                  variantSlug={variant.slug}
                  copySources={variants
                    .filter(
                      (other) =>
                        other.id !== variant.id && other.images.length > 0,
                    )
                    .map((other) => ({
                      id: other.id,
                      label: other.name || other.slug || "Varianta",
                      images: other.images,
                    }))}
                  onAddMany={(uploaded) =>
                    actions.addImagesMany(variant.id, uploaded)
                  }
                  onUpdate={(imageId, updates) =>
                    actions.updateImage(variant.id, imageId, updates)
                  }
                  onRemove={(imageId) =>
                    actions.removeImage(variant.id, imageId)
                  }
                  onSetPrimary={(imageId) =>
                    actions.setPrimaryImage(variant.id, imageId)
                  }
                  onCopyFrom={(sourceVariantId) =>
                    actions.copyImagesFromVariant(variant.id, sourceVariantId)
                  }
                />
              </div>
```

Ensure `variants` is available in this scope (it comes from the wizard context,
same source as `actions`). If only `actions` is destructured, also pull
`variants` from the context hook used at the top of the component.

- [ ] **Step 3: Remove dead state/imports**

Delete the `uploadingImageKey` and `uploadError` `useState` declarations
(lines ~55-58) and any now-unused imports (`importImageFromUrl`,
`uploadImageFile`, `Upload`, `Trash2` if no longer referenced). Let lint tell you
what is unused.

- [ ] **Step 4: Verify lint/compile**

Run: `pnpm lint`
Expected: PASS, no unused-variable errors.

- [ ] **Step 5: Commit**

```bash
git add src/features/admin-products/components/add/StepVariants.tsx
git commit -m "feat(admin-products): use VariantImageManager in add wizard"
```

---

## Task 5: Sibling-variant image query + action (for edit-page copy)

**Files:**
- Modify: `src/features/catalog/server/products.ts` (add query)
- Modify: `src/features/admin-products/actions.ts` (add action)
- Modify: `src/features/admin-products/index.ts` (export action if barrel re-exports actions)

The edit page loads a single variant. "Copy from another variant" needs the
sibling variants of the same product with their images. Add a query + a thin
admin action that loads them lazily.

- [ ] **Step 1: Add the query in `products.ts`**

Add (near the other variant queries; reuse the already-imported `db`,
`varianteProduse`, `imaginiProduse`, `eq`, `and`, `ne`, `desc`, `inArray`
— import any missing operator from `drizzle-orm`):

```ts
export type SiblingVariantImages = {
  variantId: number;
  name: string;
  slug: string;
  images: { url: string; alt: string }[];
};

export async function getSiblingVariantImages(
  variantId: number,
): Promise<SiblingVariantImages[]> {
  const [current] = await db
    .select({ produsId: varianteProduse.produsId })
    .from(varianteProduse)
    .where(eq(varianteProduse.id, variantId))
    .limit(1);

  if (!current) return [];

  const siblings = await db
    .select({
      id: varianteProduse.id,
      nume: varianteProduse.nume,
      slug: varianteProduse.slug,
    })
    .from(varianteProduse)
    .where(
      and(
        eq(varianteProduse.produsId, current.produsId),
        ne(varianteProduse.id, variantId),
      ),
    );

  if (siblings.length === 0) return [];

  const siblingIds = siblings.map((s) => s.id);
  const images = await db
    .select({
      variantaProdusId: imaginiProduse.variantaProdusId,
      url: imaginiProduse.url,
      alt: imaginiProduse.alt,
    })
    .from(imaginiProduse)
    .where(inArray(imaginiProduse.variantaProdusId, siblingIds))
    .orderBy(
      desc(imaginiProduse.estePrincipala),
      desc(imaginiProduse.createdAt),
    );

  return siblings
    .map((s) => ({
      variantId: s.id,
      name: s.nume,
      slug: s.slug,
      images: images
        .filter((img) => img.variantaProdusId === s.id)
        .map((img) => ({ url: img.url, alt: img.alt })),
    }))
    .filter((s) => s.images.length > 0);
}
```

Confirm `ne` and `inArray` are imported from `drizzle-orm` at the top of
`products.ts`; add them to the existing `drizzle-orm` import if missing.

- [ ] **Step 2: Add the admin action in `actions.ts`**

Import the query alongside the existing `@/features/catalog/server` imports
(add `getSiblingVariantImages` to that import list), then add:

```ts
export const getSiblingVariantImagesAction = async (payload: unknown) => {
  const variantId = parseOrThrow(
    z.object({ variantId: positiveNumber }),
    payload,
  ).variantId;
  await assertAuthenticatedAdminUser();
  return getSiblingVariantImages(variantId);
};
```

Reuse the `z`, `parseOrThrow`, `positiveNumber`, and
`assertAuthenticatedAdminUser` already imported in `actions.ts`. If
`positiveNumber` is not imported there, import it from
`@/features/admin-products/validation` (same module the schemas come from) or
inline `z.number().int().positive()`.

- [ ] **Step 3: Export the action from the barrel**

In `src/features/admin-products/index.ts`, add `getSiblingVariantImagesAction`
to the existing export list from `./actions` (match how
`saveVariantImageAction` is exported).

- [ ] **Step 4: Verify lint/compile**

Run: `pnpm lint`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/features/catalog/server/products.ts \
  src/features/admin-products/actions.ts src/features/admin-products/index.ts
git commit -m "feat(admin-products): add sibling-variant image query + action"
```

---

## Task 6: Integrate VariantImageManager into the edit page

**Files:**
- Modify: `src/features/admin-products/components/VariantDetailsClient.tsx`

Replace the images `Section`'s grid + "Adauga" button (lines ~767-846) with the
shared component. Each callback maps to the existing server actions
(`saveVariantImageAction`, `deleteVariantImageAction`) which return a fresh
`VariantaDetalii` snapshot. Map between the persisted shape
(`ImagineProdus` = numeric `id`, `estePrincipala`) and `VariantImage` (string
`id`, `isPrimary`). The per-image modal editor (`ImageEditorModal`) and
`imageModal` state can be removed since alt-edit and add now happen inline — but
to keep this task focused, leave the modal code in place and simply stop opening
it; remove it in a follow-up if desired.

- [ ] **Step 1: Add imports + state**

Add near the existing imports:

```ts
import { VariantImageManager } from "@/features/admin-products/components/shared/VariantImageManager";
import { copyImagesFrom } from "@/features/admin-products/image-manager-helpers";
import { getSiblingVariantImagesAction } from "@/features/admin-products";
import type { CopySource } from "@/features/admin-products/components/shared/VariantImageManager";
import type { VariantImage } from "@/features/admin-products/types";
```

Add component state (near the other `useState` calls, ~line 143):

```ts
  const [copySources, setCopySources] = useState<CopySource[]>([]);
  const [busyImageIds, setBusyImageIds] = useState<Set<string>>(new Set());
```

- [ ] **Step 2: Map persisted images to `VariantImage[]`**

Replace the `imaginiSortate` derivation (lines 264-268) — keep it, and add a
mapped view right after it:

```ts
  const managerImages: VariantImage[] = imaginiSortate.map((img) => ({
    id: String(img.id),
    url: img.url,
    alt: img.alt,
    isPrimary: img.estePrincipala,
  }));
```

- [ ] **Step 3: Add callback handlers**

Add these handlers in the component body (after `handleDeleteImage`, ~line 257).
They persist via the existing actions and update `detalii` from the returned
snapshot. `withBusy` marks an id busy during its async op.

```ts
  const withBusy = async (id: string, fn: () => Promise<void>) => {
    setBusyImageIds((prev) => new Set(prev).add(id));
    try {
      await fn();
    } finally {
      setBusyImageIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  };

  const persistNewImage = async (url: string, alt: string) => {
    const snapshot = await saveVariantImageAction({
      variantId,
      url,
      alt,
      isPrimary: imaginiSortate.length === 0,
    });
    setDetalii(snapshot);
  };

  const handleAddMany = (uploaded: { url: string; alt: string }[]) => {
    void (async () => {
      for (const item of uploaded) {
        // sequential so server-side "first image becomes primary" stays correct
        await persistNewImage(item.url, item.alt);
      }
    })();
  };

  const handleUpdateImage = (
    imageId: string,
    updates: Partial<VariantImage>,
  ) => {
    const current = imaginiSortate.find((img) => String(img.id) === imageId);
    if (!current) return;
    void withBusy(imageId, async () => {
      const snapshot = await saveVariantImageAction({
        variantId,
        imageId: current.id,
        url: updates.url ?? current.url,
        alt: updates.alt ?? current.alt,
        isPrimary: updates.isPrimary ?? current.estePrincipala,
      });
      setDetalii(snapshot);
    });
  };

  const handleSetPrimary = (imageId: string) => {
    const current = imaginiSortate.find((img) => String(img.id) === imageId);
    if (!current) return;
    void withBusy(imageId, async () => {
      const snapshot = await saveVariantImageAction({
        variantId,
        imageId: current.id,
        url: current.url,
        alt: current.alt,
        isPrimary: true,
      });
      setDetalii(snapshot);
    });
  };

  const handleRemoveImage = (imageId: string) => {
    const current = imaginiSortate.find((img) => String(img.id) === imageId);
    if (!current) return;
    void withBusy(imageId, async () => {
      const snapshot = await deleteVariantImageAction({
        variantId,
        imageId: current.id,
      });
      setDetalii(snapshot);
    });
  };

  const handleRequestCopySources = () => {
    void (async () => {
      const siblings = await getSiblingVariantImagesAction({ variantId });
      setCopySources(
        siblings.map((s) => ({
          id: String(s.variantId),
          label: s.name || s.slug || "Varianta",
          images: s.images,
        })),
      );
    })();
  };

  const handleCopyFrom = (sourceVariantId: string) => {
    const source = copySources.find((s) => s.id === sourceVariantId);
    if (!source) return;
    void (async () => {
      const copied = copyImagesFrom(source.images, {
        existingCount: imaginiSortate.length,
        makeId: () => "tmp", // id unused; server assigns real ids
        makeAlt: (oneBased) =>
          generateVariantImageAlt(
            detalii?.varianta.slug || detalii?.varianta.nume || "imagine-varianta",
            imaginiSortate.length + oneBased,
          ),
      });
      for (const image of copied) {
        await persistNewImage(image.url, image.alt);
      }
    })();
  };
```

Note: `saveVariantImageAction`/`deleteVariantImageAction` may throw; the existing
code wraps them in `toast.promise`. To keep behavior consistent, wrap the
`await saveVariantImageAction(...)` calls in `toast.promise(..., createAdminToastOptions(...))`
mirroring the existing `onSetPrimary` handler at lines 802-824. Reuse the same
`createAdminToastOptions` messages already present in the file.

- [ ] **Step 4: Replace the images Section body**

Replace the `Section` "Imagini" `action` button + the inner grid `<div>`
(lines ~772-845) so the Section uses the manager instead. Keep the `Section`
wrapper; set its body to:

```tsx
          <Section
            title="Imagini"
            subtitle="Galerie varianta"
            icon={<ImageIcon className="w-5 h-5" />}
          >
            <VariantImageManager
              images={managerImages}
              variantName={detalii.varianta.nume}
              variantSlug={detalii.varianta.slug}
              copySources={copySources}
              busyImageIds={busyImageIds}
              onRequestCopySources={handleRequestCopySources}
              onAddMany={handleAddMany}
              onUpdate={handleUpdateImage}
              onRemove={handleRemoveImage}
              onSetPrimary={handleSetPrimary}
              onCopyFrom={handleCopyFrom}
            />
          </Section>
```

(Removing the Section `action` prop drops the old "Adauga" button — adding is now
done in the dropzone.)

- [ ] **Step 5: Remove now-dead code**

Lint will flag unused: the old `ImageCard` usages are gone but `ImageCard` may
still be defined (leave the definition or delete if unused). Remove
`imageModal`/`setImageModal` usage only if you also remove the modal render;
otherwise leave them. Resolve every unused-variable lint error by removing the
dead symbol. Keep `imaginiSortate` (still used by `managerImages` and alt
indexes).

- [ ] **Step 6: Verify lint + build**

Run: `pnpm lint && pnpm build`
Expected: PASS (build compiles the client component with the `dom` lib).

- [ ] **Step 7: Commit**

```bash
git add src/features/admin-products/components/VariantDetailsClient.tsx
git commit -m "feat(admin-products): use VariantImageManager on variant edit page"
```

---

## Task 7: Full verification + manual smoke test

**Files:** none (verification only)

- [ ] **Step 1: Run the unit tests**

Run: `pnpm test:payments`
Expected: PASS, including the variant-image-helpers tests.

- [ ] **Step 2: Lint + typecheck + build**

Run: `pnpm lint && pnpm build`
Expected: PASS with no errors.

- [ ] **Step 3: Manual smoke test (dev server)**

Run: `pnpm dev`, sign in as admin, then verify:

Add wizard (`/dashboard/produse/adauga`, Variante step):
- Drag-drop multiple images onto the dropzone → all upload, thumbnails appear.
- Paste an image (Ctrl+V) → uploads.
- "alege fisier" → uploads.
- Paste a URL + Enter → imports.
- First image shows "Principala"; clicking the star on another switches primary.
- Pencil edits alt inline; trash removes.
- Add a second variant with images, go to the first variant, "Copiaza pozele
  din..." → pick the second → its images copy in.
- Finish the wizard → product saves with the images.

Edit page (`/dashboard/produse/variante/[id]`):
- Same dropzone behaviors persist immediately (reload shows them).
- Set-primary / alt-edit / delete persist (reload confirms).
- "Copiaza pozele din..." lists sibling variants of the same product that have
  images; picking one copies them (reload confirms).

- [ ] **Step 4: Final commit (if any fixes were needed)**

```bash
git add -A
git commit -m "fix(admin-products): smoke-test fixes for variant image manager"
```

---

## Self-review notes (addressed)

- **Spec coverage:** dropzone (Task 2/4/6), paste (Task 2), file/URL (Task 2),
  thumbnail grid + primary/alt/delete (Task 2), copy-from in wizard (Task 3/4)
  and edit (Task 5/6), shared component reused in both (Task 4/6), helpers tested
  (Task 1). No-reorder decision reflected (no reorder code anywhere).
- **Type consistency:** `VariantImage` (string id / `isPrimary`) used in the
  component and wizard; `ImagineProdus` (numeric id / `estePrincipala`) mapped at
  the edit call site; `onAddMany` receives `{ url, alt }[]` everywhere it's
  called and defined.
- **Asymmetry:** wizard mutates local state; edit persists via server actions —
  both satisfied through the same callback surface.
