"use client";

import { useMemo, useState } from "react";
import type {
  Product,
  ProductCategoryOption,
  ProductSubcategoryMap,
} from "@/features/admin-products/types";
import { AccessibleDialog } from "@/components/admin/AccessibleDialog";
import {
  AdminFormField,
  adminInputClass,
  adminPrimaryButtonClass,
  adminSecondaryButtonClass,
} from "@/components/admin/admin-ui";
import { AdminDropdown } from "@/components/admin/AdminDropdown";
import { cn } from "@/lib/utils";
import { generateSlug, normalizeSlugInput } from "@/lib/utils/slug";
import {
  AdminValidationError,
  getAdminFieldError,
  validateAdminInput,
} from "@/lib/admin/validation";
import { showAdminErrorToast } from "@/lib/admin/toast";
import {
  PRODUCT_DESCRIPTION_MAX_LENGTH,
  PRODUCT_META_DESCRIPTION_MAX_LENGTH,
  PRODUCT_META_TITLE_MAX_LENGTH,
  PRODUCT_NAME_MAX_LENGTH,
  PRODUCT_SLUG_MAX_LENGTH,
  productFieldLabelMap,
  updateProductSchema,
} from "@/features/admin-products/validation";

type ProductEditModalProps = {
  product: Product;
  categories: ProductCategoryOption[];
  subcategories: ProductSubcategoryMap;
  onClose: () => void;
  onSubmit: (payload: {
    productId: number;
    categoryId: number;
    subcategoryId?: number;
    name: string;
    slug: string;
    description?: string;
    metaTitle?: string;
    metaDescription?: string;
  }) => Promise<void>;
};

export function ProductEditModal({
  product,
  categories,
  subcategories,
  onClose,
  onSubmit,
}: ProductEditModalProps) {
  const [form, setForm] = useState(() => ({
    categoryId: product.categoryId,
    subcategoryId: product.subcategoryId,
    name: product.name,
    slug: product.slug ?? generateSlug(product.name, PRODUCT_SLUG_MAX_LENGTH),
    description: product.description ?? "",
    metaTitle: product.metaTitle ?? "",
    metaDescription: product.metaDescription ?? "",
  }));
  const [isSaving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const categoryError = getAdminFieldError(fieldErrors, "categoryId");
  const subcategoryError = getAdminFieldError(fieldErrors, "subcategoryId");
  const nameError = getAdminFieldError(fieldErrors, "name");
  const slugError = getAdminFieldError(fieldErrors, "slug");
  const descriptionError = getAdminFieldError(fieldErrors, "description");
  const metaTitleError = getAdminFieldError(fieldErrors, "metaTitle");
  const metaDescriptionError = getAdminFieldError(fieldErrors, "metaDescription");
  const availableSubcategories = useMemo(
    () => (form.categoryId ? (subcategories[form.categoryId] ?? []) : []),
    [form.categoryId, subcategories],
  );

  return (
    <AccessibleDialog
      title="Editeaza produs"
      onClose={onClose}
      titleClassName={cn("text-2xl", "font-anton")}
      panelClassName="max-w-2xl"
    >
        <form
          className="space-y-4 p-6"
          onSubmit={(e) => {
            e.preventDefault();
            void (async () => {
              try {
                const validated = validateAdminInput(
                  updateProductSchema,
                  {
                    productId: product.dbId,
                    categoryId: Number(form.categoryId),
                    subcategoryId: form.subcategoryId
                      ? Number(form.subcategoryId)
                      : undefined,
                    name: form.name.trim(),
                    slug: form.slug.trim(),
                    description: form.description.trim() || undefined,
                    metaTitle: form.metaTitle.trim() || undefined,
                    metaDescription: form.metaDescription.trim() || undefined,
                  },
                  {
                    summary: "Verifica datele produsului:",
                    fieldMap: productFieldLabelMap,
                  },
                );
                setFieldErrors({});
                setSaving(true);
                await onSubmit(validated);
              } catch (error) {
                if (error instanceof AdminValidationError) {
                  setFieldErrors(error.result.fieldErrors);
                  showAdminErrorToast(error, "Nu s-a putut actualiza produsul.");
                }
              } finally {
                setSaving(false);
              }
            })().catch(() => null);
          }}
        >
          <div className="grid gap-4 md:grid-cols-2">
            <AdminFormField
              label="Categorie"
              htmlFor="product-edit-category"
              required
              error={categoryError}
            >
              <AdminDropdown
                value={form.categoryId}
                onChange={(value) => {
                  setFieldErrors((prev) => ({
                    ...prev,
                    categoryId: [],
                    subcategoryId: [],
                  }));
                  setForm((prev) => ({
                    ...prev,
                    categoryId: value,
                    subcategoryId: "",
                  }));
                }}
                options={categories.map((category) => ({
                  value: category.id,
                  label: category.name,
                }))}
                placeholder="Alege categoria"
                buttonClassName={cn(
                  categoryError &&
                    "border-red-400 focus:border-red-500 focus:ring-red-100",
                )}
              />
            </AdminFormField>

            <AdminFormField
              label="Subcategorie"
              htmlFor="product-edit-subcategory"
              error={subcategoryError}
            >
              <AdminDropdown
                value={form.subcategoryId}
                onChange={(value) => {
                  setFieldErrors((prev) => ({ ...prev, subcategoryId: [] }));
                  setForm((prev) => ({ ...prev, subcategoryId: value }));
                }}
                options={[
                  { value: "", label: "Fara subcategorie" },
                  ...availableSubcategories.map((subcategory) => ({
                    value: subcategory.id,
                    label: subcategory.name,
                  })),
                ]}
                placeholder="Alege subcategoria"
                disabled={!form.categoryId}
                buttonClassName={cn(
                  subcategoryError &&
                    "border-red-400 focus:border-red-500 focus:ring-red-100",
                )}
              />
            </AdminFormField>
          </div>

          <AdminFormField
            label="Nume produs"
            htmlFor="product-edit-name"
            required
            error={nameError}
            counter={`${form.name.length}/${PRODUCT_NAME_MAX_LENGTH}`}
          >
            <input
              id="product-edit-name"
              className={cn(
                adminInputClass,
                nameError && "border-red-400 focus:border-red-500 focus:ring-red-100",
              )}
              value={form.name}
              onChange={(e) => {
                setFieldErrors((prev) => ({ ...prev, name: [] }));
                setForm((prev) => ({ ...prev, name: e.target.value }));
              }}
              required
              maxLength={PRODUCT_NAME_MAX_LENGTH}
            />
          </AdminFormField>

          <AdminFormField
            label="Slug"
            htmlFor="product-edit-slug"
            required
            error={slugError}
            hint="Slug-ul este normalizat automat."
            counter={`${form.slug.length}/${PRODUCT_SLUG_MAX_LENGTH}`}
          >
            <input
              id="product-edit-slug"
              className={cn(
                adminInputClass,
                "font-mono",
                slugError && "border-red-400 focus:border-red-500 focus:ring-red-100",
              )}
              value={form.slug}
              onChange={(e) => {
                setFieldErrors((prev) => ({ ...prev, slug: [] }));
                setForm((prev) => ({
                  ...prev,
                  slug: normalizeSlugInput(
                    e.target.value,
                    PRODUCT_SLUG_MAX_LENGTH,
                  ),
                }));
              }}
              required
              maxLength={PRODUCT_SLUG_MAX_LENGTH}
            />
          </AdminFormField>

          <AdminFormField
            label="Descriere"
            htmlFor="product-edit-description"
            error={descriptionError}
            counter={`${form.description.length}/${PRODUCT_DESCRIPTION_MAX_LENGTH}`}
          >
            <textarea
              id="product-edit-description"
              className={cn(
                adminInputClass,
                "resize-none",
                descriptionError &&
                  "border-red-400 focus:border-red-500 focus:ring-red-100",
              )}
              value={form.description}
              onChange={(e) => {
                setFieldErrors((prev) => ({ ...prev, description: [] }));
                setForm((prev) => ({ ...prev, description: e.target.value }));
              }}
              rows={4}
              maxLength={PRODUCT_DESCRIPTION_MAX_LENGTH}
            />
          </AdminFormField>

          <AdminFormField
            label="Meta Title (SEO)"
            htmlFor="product-edit-meta-title"
            error={metaTitleError}
            counter={`${form.metaTitle.length}/${PRODUCT_META_TITLE_MAX_LENGTH}`}
          >
            <input
              id="product-edit-meta-title"
              className={cn(
                adminInputClass,
                metaTitleError &&
                  "border-red-400 focus:border-red-500 focus:ring-red-100",
              )}
              value={form.metaTitle}
              onChange={(e) => {
                setFieldErrors((prev) => ({ ...prev, metaTitle: [] }));
                setForm((prev) => ({ ...prev, metaTitle: e.target.value }));
              }}
              maxLength={PRODUCT_META_TITLE_MAX_LENGTH}
            />
          </AdminFormField>

          <AdminFormField
            label="Meta Description (SEO)"
            htmlFor="product-edit-meta-description"
            error={metaDescriptionError}
            counter={`${form.metaDescription.length}/${PRODUCT_META_DESCRIPTION_MAX_LENGTH}`}
          >
            <textarea
              id="product-edit-meta-description"
              className={cn(
                adminInputClass,
                "resize-none",
                metaDescriptionError &&
                  "border-red-400 focus:border-red-500 focus:ring-red-100",
              )}
              value={form.metaDescription}
              onChange={(e) => {
                setFieldErrors((prev) => ({ ...prev, metaDescription: [] }));
                setForm((prev) => ({ ...prev, metaDescription: e.target.value }));
              }}
              rows={3}
              maxLength={PRODUCT_META_DESCRIPTION_MAX_LENGTH}
            />
          </AdminFormField>

          <div className="sticky bottom-0 flex flex-col-reverse gap-3 border-t-2 border-cinstit-brown/20 bg-cinstit-secondary pt-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              className={adminSecondaryButtonClass}
              onClick={onClose}
              disabled={isSaving}
            >
              Anuleaza
            </button>
            <button
              type="submit"
              className={adminPrimaryButtonClass}
              disabled={
                isSaving ||
                !form.categoryId ||
                !form.name.trim() ||
                !form.slug.trim()
              }
            >
              {isSaving ? "Se salveaza..." : "Salveaza modificarile"}
            </button>
          </div>
        </form>
    </AccessibleDialog>
  );
}
