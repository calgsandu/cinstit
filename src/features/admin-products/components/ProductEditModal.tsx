"use client";

import { useState } from "react";
import type { Product } from "@/features/admin-products/types";
import { AccessibleDialog } from "@/components/admin/AccessibleDialog";
import {
  AdminFormField,
  adminInputClass,
  adminPrimaryButtonClass,
  adminSecondaryButtonClass,
} from "@/components/admin/admin-ui";
import { cn } from "@/lib/utils";
import { generateSlug, normalizeSlugInput } from "@/lib/utils/slug";

type ProductEditModalProps = {
  product: Product;
  onClose: () => void;
  onSubmit: (payload: {
    productId: number;
    name: string;
    slug: string;
    description?: string;
    metaTitle?: string;
    metaDescription?: string;
  }) => Promise<void>;
};

export function ProductEditModal({
  product,
  onClose,
  onSubmit,
}: ProductEditModalProps) {
  const [form, setForm] = useState(() => ({
    name: product.name,
    slug: product.slug ?? generateSlug(product.name),
    description: product.description ?? "",
    metaTitle: product.metaTitle ?? "",
    metaDescription: product.metaDescription ?? "",
  }));
  const [isSaving, setSaving] = useState(false);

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
              setSaving(true);
              try {
                await onSubmit({
                  productId: product.dbId,
                  name: form.name.trim(),
                  slug: form.slug.trim(),
                  description: form.description.trim() || undefined,
                  metaTitle: form.metaTitle.trim() || undefined,
                  metaDescription: form.metaDescription.trim() || undefined,
                });
              } finally {
                setSaving(false);
              }
            })();
          }}
        >
          <AdminFormField label="Nume produs" htmlFor="product-edit-name" required>
            <input
              id="product-edit-name"
              className={adminInputClass}
              value={form.name}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, name: e.target.value }))
              }
              required
              maxLength={255}
            />
          </AdminFormField>

          <AdminFormField label="Slug" htmlFor="product-edit-slug" required>
            <input
              id="product-edit-slug"
              className={cn(adminInputClass, "font-mono")}
              value={form.slug}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  slug: normalizeSlugInput(e.target.value),
                }))
              }
              required
              maxLength={255}
            />
          </AdminFormField>

          <AdminFormField label="Descriere" htmlFor="product-edit-description">
            <textarea
              id="product-edit-description"
              className={cn(adminInputClass, "resize-none")}
              value={form.description}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, description: e.target.value }))
              }
              rows={4}
              maxLength={5000}
            />
          </AdminFormField>

          <AdminFormField label="Meta Title (SEO)" htmlFor="product-edit-meta-title">
            <input
              id="product-edit-meta-title"
              className={adminInputClass}
              value={form.metaTitle}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, metaTitle: e.target.value }))
              }
              maxLength={255}
            />
          </AdminFormField>

          <AdminFormField
            label="Meta Description (SEO)"
            htmlFor="product-edit-meta-description"
          >
            <textarea
              id="product-edit-meta-description"
              className={cn(adminInputClass, "resize-none")}
              value={form.metaDescription}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, metaDescription: e.target.value }))
              }
              rows={3}
              maxLength={500}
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
              disabled={isSaving || !form.name.trim() || !form.slug.trim()}
            >
              {isSaving ? "Se salveaza..." : "Salveaza modificarile"}
            </button>
          </div>
        </form>
    </AccessibleDialog>
  );
}
