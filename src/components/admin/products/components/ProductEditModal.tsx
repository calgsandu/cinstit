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
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-cinstit-secondary rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-y-auto border-2 border-cinstit-brown shadow-xl">
        <div className="flex items-center justify-between px-6 py-4 border-b-2 border-cinstit-brown/20 sticky top-0 bg-cinstit-secondary rounded-t-3xl">
          <h2 className="text-2xl text-cinstit-brown font-anton">Editeaza produs</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full hover:bg-cinstit-brown/10 text-cinstit-brown transition-colors"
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
              className="mt-1 w-full rounded-xl border-2 border-cinstit-brown/30 bg-white px-4 py-3"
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
              className="mt-1 w-full rounded-xl border-2 border-cinstit-brown/30 bg-white px-4 py-3 font-mono"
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
              className="mt-1 w-full rounded-xl border-2 border-cinstit-brown/30 bg-white px-4 py-3 resize-none"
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
              className="mt-1 w-full rounded-xl border-2 border-cinstit-brown/30 bg-white px-4 py-3"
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
              className="mt-1 w-full rounded-xl border-2 border-cinstit-brown/30 bg-white px-4 py-3 resize-none"
              value={form.metaDescription}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, metaDescription: e.target.value }))
              }
              rows={3}
              maxLength={500}
            />
          </label>

          <div className="flex flex-col-reverse gap-3 pt-4 sm:flex-row sm:justify-end border-t-2 border-cinstit-brown/20 sticky bottom-0 bg-cinstit-secondary">
            <button
              type="button"
              className="px-6 py-2.5 rounded-full font-bold bg-cinstit-highlight text-cinstit-brown hover:bg-cinstit-main transition-colors"
              onClick={onClose}
              disabled={isSaving}
            >
              Anuleaza
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-full font-bold bg-cinstit-brown text-cinstit-secondary hover:bg-cinstit-browndeschis transition-colors disabled:opacity-60"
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
