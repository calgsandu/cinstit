# Variant Image Manager — Design

Date: 2026-06-04

## Problem

Adding images to product variants in the admin is too tedious:

- To add one image the admin must click "Adauga imagine" (creates an empty row),
  then paste a URL + click "Importa URL", or pick a file via "Incarca fisier".
  Every image is a separate row with two text inputs and several buttons.
- No drag & drop, no clipboard paste.
- Variants of the same product (e.g. a phone in 128GB vs 256GB) frequently share
  identical images but differ only in specs. The admin re-enters/re-uploads the
  same images for each variant.

The upload UI is also duplicated in two places:
- `src/features/admin-products/components/add/StepVariants.tsx` (add wizard)
- `src/features/admin-products/components/VariantDetailsClient.tsx` (edit existing)

## Goals

1. One unified upload zone per variant supporting drag & drop, clipboard paste
   (Ctrl+V), file picker, and URL paste.
2. A thumbnail grid (not rows) with primary selection, inline alt edit, and
   delete.
3. One-click reuse: copy images from another variant of the same product.
4. Remove duplication: extract a single shared component used by both flows
   (add wizard and edit page).

## Non-Goals

- No backend / API / Cloudinary changes. Reuse existing
  `uploadImageFile` / `importImageFromUrl` from `src/lib/client/upload-image.ts`
  and the `/api/admin/upload-image` route.
- **No drag-to-reorder.** The DB table `imagini_produse` has no position column;
  the storefront orders images by `este_principala DESC, created_at DESC`.
  Arbitrary order has nowhere to persist and would not show on the storefront.
  Display order is therefore: primary first, then newest first. Out of scope to
  add a position column / migration / storefront change.
- No product-level shared image gallery, and no reuse across different products.
  Reuse is scoped to variants within the same product, as a one-time copy.

## Scope decisions (from brainstorming)

- Reuse scope: **variants within the same product** only.
- Reuse mode: **one-time copy from another variant** (not a shared source). After
  copying, the target variant's images are independent.
- Upload UX direction: **unified dropzone + thumbnail grid + copy button**
  (option A).
- Icons: **lucide-react in the existing project style** — no emoji.

## Architecture

### New shared component: `VariantImageManager`

Location: `src/features/admin-products/components/shared/VariantImageManager.tsx`

Owns all image-upload UI and logic that is today duplicated across `StepVariants`
and `VariantDetailsClient`. Both call sites render this component and pass their
state + callbacks; the component itself is presentational + upload orchestration
(it calls `uploadImageFile` / `importImageFromUrl` but does not own the image
list state — the parent does).

Props (shape, names may be refined in the plan):

```ts
type VariantImageManagerProps = {
  images: VariantImage[];          // { id, url, alt, isPrimary }
  variantName: string;             // for generateVariantImageAlt
  variantSlug: string;
  folder: string;                  // e.g. "e-cinstit/products/variants"
  // other variants of the same product that have images, for the copy menu
  copySources: { id: string; label: string; images: VariantImage[] }[];
  onAddMany: (images: VariantImage[]) => void; // append uploaded/copied images
  onUpdate: (imageId: string, updates: Partial<VariantImage>) => void;
  onRemove: (imageId: string) => void;
  onSetPrimary: (imageId: string) => void;
  onCopyFrom: (sourceVariantId: string) => void;
  busyImageIds?: Set<string>;     // images with an in-flight persist (edit flow)
};
```

### Flow asymmetry (important)

The two call sites persist differently, and the component must stay agnostic:

- **Add wizard** (`StepVariants` + `AddProductWizardContext`): images live in local
  React state and are saved only at final submit. Callbacks mutate that array.
- **Edit page** (`VariantDetailsClient`): each change is persisted immediately via
  existing server actions (`saveVariantImageAction`, `deleteVariantImageAction`)
  which return a fresh variant snapshot. Callbacks are async and call those
  actions, then update `detalii`.

The component never calls server actions or wizard state directly — it only
uploads to Cloudinary and invokes callbacks. The parent decides persistence.
Because the edit flow uploads inside the component but persists in the parent,
`onAddMany` receives already-uploaded `VariantImage` objects (url already on
Cloudinary); the edit parent then calls `saveVariantImageAction` per image.

- `VariantImage` reuses the existing type from `admin-products`.
- Upload errors surfaced inside the component (local error state), matching the
  current `uploadError` behavior.
- Per-image upload progress: track a set of in-flight upload keys so multiple
  parallel uploads each show a spinner/disabled state.

The two call sites keep owning the image array (wizard context actions
`addImage/updateImage/removeImage/setPrimaryImage` + a new `reorderImages` and
`copyImagesFromVariant`; the edit client gets equivalents). This keeps the
component free of where-the-data-lives concerns.

## Components / behavior

### 1. Unified dropzone (input)

A single bordered drop area at the top of the images section. All paths converge
on the same upload-to-Cloudinary flow and then `onAdd` a new `VariantImage`:

- **Drag & drop**: `onDragOver` / `onDrop` on the zone. Accept multiple files.
  Filter to image MIME types. Upload in parallel; each file becomes one image.
- **Clipboard paste (Ctrl+V)**: an `onPaste` handler reads
  `event.clipboardData.files` / items; image items are uploaded like dropped
  files. Active while the manager (or its zone) is focused/hovered.
- **File picker**: hidden `<input type="file" accept="image/*" multiple>` behind
  a "alege fisier" control.
- **URL paste**: a text input; on Enter, run `importImageFromUrl` and `onAdd` the
  result. Clear the input on success.

Each newly added image gets an auto-generated alt via `generateVariantImageAlt`
(variantSlug/name + index), still editable later.

Validation/limits are unchanged — enforced server-side by the existing route
(10MB, allowed MIME types). The client filters obvious non-images before upload
for a better UX but does not duplicate server validation as the source of truth.

### 2. Thumbnail grid

- Images render as a responsive thumbnail grid (square thumbs), not rows.
  Primary first, then insertion order (matches storefront). No drag-to-reorder.
- Each thumbnail overlay (hover / always on touch) exposes:
  - **Edit alt** (`Pencil`): opens a small inline input / popover bound to that
    image's `alt`, calling `onUpdate(imageId, { alt })`.
  - **Set primary** (`Star`): calls `onSetPrimary`. The primary thumb shows a
    filled `Star` badge.
  - **Delete** (`Trash2`): calls `onRemove`.
- A trailing "+" tile is an alternate affordance to open the file picker.

### 3. Copy from another variant

- A "Copiaza pozele din..." button (`Copy` icon) opens a dropdown listing the
  other variants of the same product that have at least one image
  (`copySources`).
- Selecting a source calls `onCopyFrom(sourceVariantId)`. The parent copies the
  source images' `url` + `alt` into the current variant as new `VariantImage`
  entries (new ids, reusing the same Cloudinary URLs — no re-upload). If the
  target had no images, the first copied image becomes primary.
- After copying, images are independent — editing/removing/reordering the target
  does not affect the source.

## Icons

lucide-react, matching existing usage: `Upload`, `ImageIcon`, `Star`, `Pencil`,
`Trash2`, `Copy`, `Link`. No emoji.

## Data flow

1. Admin drops/pastes/picks a file or pastes a URL in the dropzone.
2. Component uploads to Cloudinary via existing client helpers.
3. On success, component calls `onAdd` with a new `VariantImage` (auto alt,
   `isPrimary` true if it's the first image).
4. Reorder/primary/alt/delete edits go through the corresponding callbacks,
   mutating the parent-owned array.
5. "Copy from" copies refs from another variant in one action.
6. On save, the existing variant-save path persists the images array as today
   (order preserved).

## Error handling

- Upload/import failures show a localized error message in the component
  (same copy as today), without losing already-added images.
- Non-image dropped/pasted files are ignored with a brief message.
- Each in-flight upload is tracked independently so one failure doesn't block the
  others.

## Testing

The repo's test runner is `node:test` compiled via `tsc` (see `test:payments` /
`test:auth` scripts) — there is **no React/jsdom component test harness**. So
tests cover **pure helper functions**, not DOM interactions. UI wiring is verified
manually (build + lint + visual check).

Extract pure, testable helpers into
`src/features/admin-products/image-manager-helpers.ts` and test them with
`node:test`:

- `isImageFile(file: { type: string })` — accepts image MIME types, rejects
  others. Uses a structural param (no DOM `File` type) because the test tsconfig
  has no `dom` lib.
- `createVariantImage(input: { url: string; alt: string; isPrimary: boolean },
  makeId: () => string)` — builds a `VariantImage` with a fresh id.
- `copyImagesFrom(sourceImages, opts: { existingCount, makeId, makeAlt })` —
  returns new `VariantImage[]` copied from a source variant (new ids, same urls;
  first copied image is primary only when `existingCount === 0`).

DOM extraction (pulling `File`s out of a drop/paste event) stays inline in the
component (compiled by Next with the `dom` lib) and is verified manually — it is
not a pure helper.

Add a test file `tests/payments/variant-image-helpers.test.ts` and register the
helper module in `tsconfig.payments-tests.json`'s `include` array (that tsconfig
uses an explicit allowlist; the helper must be added or `tsc` won't compile it).
Despite the folder name, `tests/payments` is the project's general logic-test
suite run by `pnpm test:payments`.

## Affected files

- New: `src/features/admin-products/image-manager-helpers.ts` (pure helpers)
- New: `tests/payments/variant-image-helpers.test.ts` (node:test)
- New: `src/features/admin-products/components/shared/VariantImageManager.tsx`
- Edit: `tsconfig.payments-tests.json` (add helper to `include`)
- Edit: `src/features/admin-products/components/add/StepVariants.tsx`
  (replace inline image block with the component)
- Edit: `src/features/admin-products/components/add/AddProductWizardContext.tsx`
  (add `addImagesMany` + `copyImagesFromVariant` actions; keep
  `updateImage`/`removeImage`/`setPrimaryImage`)
- Edit: `src/features/admin-products/components/VariantDetailsClient.tsx`
  (replace the images Section's grid + add-button with the component; map
  callbacks to existing `saveVariantImageAction` / `deleteVariantImageAction`)
- Unchanged: `src/lib/client/upload-image.ts`,
  `src/app/api/admin/upload-image/route.ts`, DB schema
