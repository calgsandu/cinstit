"use client";

import { useState } from "react";
import { X } from "lucide-react";
import type { Product } from "@/components/admin/products/types";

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
    slug: product.slug ??
      product.name
        .toLowerCase()
        .replace(/[^\w\s-]/g, "")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-")
        .trim(),
    description: product.description ?? "",
    metaTitle: product.metaTitle ?? "",
    metaDescription: product.metaDescription ?? "",
  }));
  const [isSaving, setSaving] = useState(false);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-4 overflow-y-auto">
      <div className="w-full max-w-2xl rounded-3xl border-2 border-cinstit-brown/20 bg-cinstit-secondary shadow-xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-cinstit-brown/15 bg-cinstit-secondary px-6 py-4 rounded-t-3xl">
          <h2 className="text-2xl text-cinstit-brown font-anton">Editeaza produs</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-cinstit-brown hover:bg-cinstit-highlight"
            disabled={isSaving}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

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
          <label className="block text-sm font-medium text-cinstit-brown">
            Nume produs *
            <input
              className="mt-1 w-full rounded-xl border border-cinstit-brown/30 px-3 py-2"
              value={form.name}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, name: e.target.value }))
              }
              required
              maxLength={255}
            />
          </label>

          <label className="block text-sm font-medium text-cinstit-brown">
            Slug *
            <input
              className="mt-1 w-full rounded-xl border border-cinstit-brown/30 px-3 py-2 font-mono"
              value={form.slug}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, slug: e.target.value }))
              }
              required
              maxLength={255}
            />
          </label>

          <label className="block text-sm font-medium text-cinstit-brown">
            Descriere
            <textarea
              className="mt-1 w-full rounded-xl border border-cinstit-brown/30 px-3 py-2 resize-none"
              value={form.description}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, description: e.target.value }))
              }
              rows={4}
              maxLength={5000}
            />
          </label>

          <label className="block text-sm font-medium text-cinstit-brown">
            Meta Title (SEO)
            <input
              className="mt-1 w-full rounded-xl border border-cinstit-brown/30 px-3 py-2"
              value={form.metaTitle}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, metaTitle: e.target.value }))
              }
              maxLength={255}
            />
          </label>

          <label className="block text-sm font-medium text-cinstit-brown">
            Meta Description (SEO)
            <textarea
              className="mt-1 w-full rounded-xl border border-cinstit-brown/30 px-3 py-2 resize-none"
              value={form.metaDescription}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, metaDescription: e.target.value }))
              }
              rows={3}
              maxLength={500}
            />
          </label>

          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              className="rounded-full border border-cinstit-brown/30 px-5 py-2.5 font-bold text-cinstit-brown hover:bg-cinstit-highlight"
              onClick={onClose}
              disabled={isSaving}
            >
              Anuleaza
            </button>
            <button
              type="submit"
              className="rounded-full bg-cinstit-brown px-5 py-2.5 font-bold text-cinstit-secondary hover:bg-cinstit-browndeschis disabled:opacity-60"
              disabled={isSaving || !form.name.trim() || !form.slug.trim()}
            >
              {isSaving ? "Se salveaza..." : "Salveaza modificarile"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
