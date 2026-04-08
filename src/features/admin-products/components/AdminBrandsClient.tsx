"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Edit3, Plus, RotateCcw, Tag, Trash2 } from "lucide-react";
import { toast } from "react-toastify";
import { AccessibleDialog } from "@/components/admin/AccessibleDialog";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import {
  AdminPageHeader,
  adminGhostButtonClass,
  adminInputClass,
  adminPrimaryButtonClass,
} from "@/components/admin/admin-ui";
import { AdminGrid, AdminPanel } from "@/components/admin/AdminShell";
import { importImageFromUrl, uploadImageFile } from "@/lib/client/upload-image";
import { cn } from "@/lib/utils";
import { getCloudinaryImageProps } from "@/lib/utils/cloudinary-image";
import { generateSlug, normalizeSlugInput } from "@/lib/utils/slug";
import type { AdminBrand } from "@/features/admin-products/types";
import {
  createBrandAction,
  hardDeleteBrandAction,
  restoreBrandAction,
  softDeleteBrandAction,
  updateBrandAction,
} from "@/features/admin-products/actions";
import {
  AdminValidationError,
  getAdminFieldError,
  validateAdminInput,
} from "@/lib/admin/validation";
import {
  createAdminToastOptions,
  showAdminErrorToast,
} from "@/lib/admin/toast";
import {
  BRAND_LOGO_URL_MAX_LENGTH,
  BRAND_NAME_MAX_LENGTH,
  BRAND_SLUG_MAX_LENGTH,
  brandFieldLabelMap,
  brandSchema,
  updateBrandSchema,
} from "@/features/admin-products/validation";

type AdminBrandsClientProps = {
  brands: AdminBrand[];
};

type BrandFormState = {
  name: string;
  slug: string;
  logoUrl: string;
};

const emptyForm: BrandFormState = {
  name: "",
  slug: "",
  logoUrl: "",
};

const IMAGE_BLUR_PLACEHOLDER =
  "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==";

export function AdminBrandsClient({ brands }: AdminBrandsClientProps) {
  const [search, setSearch] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [editingBrand, setEditingBrand] = useState<AdminBrand | null>(null);
  const [form, setForm] = useState<BrandFormState>(emptyForm);
  const [slugEdited, setSlugEdited] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [confirmState, setConfirmState] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    tone?: "default" | "danger";
    onConfirm: () => Promise<void>;
  } | null>(null);
  const [confirmPending, setConfirmPending] = useState(false);

  const filteredBrands = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return brands;
    return brands.filter((brand) =>
      [brand.name, brand.slug].some((value) =>
        value.toLowerCase().includes(q),
      ),
    );
  }, [brands, search]);

  const nameError = getAdminFieldError(fieldErrors, "name");
  const slugError = getAdminFieldError(fieldErrors, "slug");
  const logoError = getAdminFieldError(fieldErrors, "logoUrl");
  const formLogoImage = form.logoUrl
    ? getCloudinaryImageProps(form.logoUrl, "brandLogo")
    : null;

  const openCreate = () => {
    setEditingBrand(null);
    setForm(emptyForm);
    setSlugEdited(false);
    setUploadError(null);
    setFieldErrors({});
    setIsOpen(true);
  };

  const openEdit = (brand: AdminBrand) => {
    setEditingBrand(brand);
    setForm({
      name: brand.name,
      slug: brand.slug,
      logoUrl: brand.logoUrl ?? "",
    });
    setSlugEdited(true);
    setUploadError(null);
    setFieldErrors({});
    setIsOpen(true);
  };

  const closeModal = () => {
    if (isSubmitting || isUploading) return;
    setIsOpen(false);
    setEditingBrand(null);
    setForm(emptyForm);
    setSlugEdited(false);
    setUploadError(null);
    setFieldErrors({});
  };

  const handleSubmit = async () => {
    try {
      const validated = validateAdminInput(
        editingBrand
          ? updateBrandSchema
          : brandSchema,
        editingBrand
          ? {
              brandId: Number(editingBrand.id),
              name: form.name.trim(),
              slug: form.slug.trim(),
              logoUrl: form.logoUrl.trim() || undefined,
            }
          : {
              name: form.name.trim(),
              slug: form.slug.trim(),
              logoUrl: form.logoUrl.trim() || undefined,
            },
        {
          summary: "Verifica datele brandului:",
          fieldMap: brandFieldLabelMap,
        },
      );
      setFieldErrors({});
      setIsSubmitting(true);
      if (editingBrand) {
        await toast.promise(
          updateBrandAction(validated),
          createAdminToastOptions(
            "Se actualizeaza brandul...",
            "Brand actualizat.",
            "Brandul nu a putut fi actualizat.",
          ),
        );
      } else {
        await toast.promise(
          createBrandAction(validated),
          createAdminToastOptions(
            "Se creeaza brandul...",
            "Brand creat.",
            "Brandul nu a putut fi creat.",
          ),
        );
      }

      closeModal();
    } catch (error) {
      if (error instanceof AdminValidationError) {
        setFieldErrors(error.result.fieldErrors);
        showAdminErrorToast(error, "Brandul nu a putut fi salvat.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirm = async () => {
    if (!confirmState) return;
    setConfirmPending(true);
    try {
      await confirmState.onConfirm();
      setConfirmState(null);
    } finally {
      setConfirmPending(false);
    }
  };

  return (
    <AdminGrid>
      <AdminPanel className="p-4 md:p-8 overflow-hidden">
        <AdminPageHeader
          title="Branduri"
          description="Adauga, editeaza sau dezactiveaza brandurile folosite in catalog."
          titleClassName="font-anton"
          actions={
            <div className="flex w-full flex-col gap-2 md:w-auto md:flex-row">
              <Link
                href="/dashboard/produse/vizualizare"
                className={cn(adminGhostButtonClass, "w-full md:w-auto", "font-anton")}
              >
                Înapoi la produse
              </Link>
              <button
                type="button"
                onClick={openCreate}
                className={cn(adminPrimaryButtonClass, "w-full md:w-auto", "font-anton")}
              >
                <Plus className="h-5 w-5" strokeWidth={3} />
                Adauga Brand
              </button>
            </div>
          }
        />

        <div className="mb-5">
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cauta dupa nume sau slug..."
            className={cn(adminInputClass, "rounded-full")}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredBrands.map((brand) => {
            const logoImage = brand.logoUrl
              ? getCloudinaryImageProps(brand.logoUrl, "brandLogo")
              : null;

            return (
              <article
                key={brand.id}
                className={cn(
                  "rounded-2xl border-2 border-cinstit-brown/15 bg-white p-5",
                  !brand.isActive && "opacity-75",
                )}
              >
              <div className="mb-4 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-2xl text-cinstit-brown font-anton">
                    {brand.name}
                  </p>
                  <p className="mt-1 text-sm font-medium text-cinstit-brown/60">
                    /{brand.slug}
                  </p>
                </div>
                <span
                  className={cn(
                    "rounded-full px-3 py-1 text-xs font-bold",
                    brand.isActive
                      ? "bg-cinstit-main text-cinstit-brown"
                      : "bg-gray-200 text-gray-700",
                  )}
                >
                  {brand.isActive ? "Activ" : "Inactiv"}
                </span>
              </div>

              <div className="mb-4 rounded-2xl border border-cinstit-brown/10 bg-cinstit-highlight/30 p-4">
                {brand.logoUrl ? (
                  <div className="relative h-16 w-full">
                    <Image
                      src={logoImage?.src ?? brand.logoUrl}
                      alt={brand.name}
                      fill
                      sizes="320px"
                      placeholder="blur"
                      blurDataURL={IMAGE_BLUR_PLACEHOLDER}
                      className="object-contain object-left"
                      unoptimized={logoImage?.unoptimized ?? false}
                    />
                  </div>
                ) : (
                  <div className="flex h-16 items-center justify-center rounded-xl bg-white text-cinstit-brown/50">
                    <Tag className="h-8 w-8" />
                  </div>
                )}
              </div>

              <div className="mb-4 flex items-center justify-between text-sm font-medium text-cinstit-brown/70">
                <span>Produse asociate</span>
                <span>{brand.productCount}</span>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => openEdit(brand)}
                  className="inline-flex items-center gap-2 rounded-full bg-cinstit-secondary px-4 py-2 text-sm font-bold text-cinstit-brown"
                >
                  <Edit3 className="h-4 w-4" />
                  Editeaza
                </button>

                {brand.isActive ? (
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmState({
                        title: "Dezactiveaza brandul",
                        description: `Brandul ${brand.name} va fi scos din selectiile active, dar ramane in sistem.`,
                        confirmLabel: "Dezactiveaza",
                        tone: "danger",
                        onConfirm: async () => {
                          await toast.promise(
                            softDeleteBrandAction({ brandId: Number(brand.id) }),
                            createAdminToastOptions(
                              "Se dezactiveaza brandul...",
                              "Brand dezactivat.",
                              "Brandul nu a putut fi dezactivat.",
                            ),
                          );
                        },
                      })
                    }
                    className="inline-flex items-center gap-2 rounded-full bg-red-50 px-4 py-2 text-sm font-bold text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                    Sterge
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmState({
                          title: "Restaureaza brandul",
                          description: `Brandul ${brand.name} va redeveni activ in admin si storefront.`,
                          confirmLabel: "Restaureaza",
                          onConfirm: async () => {
                            await toast.promise(
                              restoreBrandAction({ brandId: Number(brand.id) }),
                              createAdminToastOptions(
                                "Se restaureaza brandul...",
                                "Brand restaurat.",
                                "Brandul nu a putut fi restaurat.",
                              ),
                            );
                          },
                        })
                      }
                      className="inline-flex items-center gap-2 rounded-full bg-cinstit-main px-4 py-2 text-sm font-bold text-cinstit-brown"
                    >
                      <RotateCcw className="h-4 w-4" />
                      Restaureaza
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setConfirmState({
                          title: "Sterge definitiv brandul",
                          description: `Brandul ${brand.name} va fi sters complet din sistem si nu va mai putea fi restaurat.`,
                          confirmLabel: "Sterge definitiv",
                          tone: "danger",
                          onConfirm: async () => {
                            await toast.promise(
                              hardDeleteBrandAction({ brandId: Number(brand.id) }),
                              createAdminToastOptions(
                                "Se sterge definitiv brandul...",
                                "Brand sters definitiv.",
                                "Brandul nu a putut fi sters definitiv.",
                              ),
                            );
                          },
                        })
                      }
                      className="inline-flex items-center gap-2 rounded-full bg-red-50 px-4 py-2 text-sm font-bold text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                      Sterge definitiv
                    </button>
                  </>
                )}
              </div>
              </article>
            );
          })}
        </div>

        {isOpen ? (
          <AccessibleDialog
            title={editingBrand ? "Editeaza Brandul" : "Adauga Brand"}
            onClose={closeModal}
            titleClassName="text-xl text-cinstit-brown font-anton"
          >
            <div className="space-y-4 p-6">
              <div>
                <label className="mb-2 block text-sm text-cinstit-brown font-anton">
                  Nume brand
                </label>
                <input
                  value={form.name}
                  onChange={(event) => {
                    setFieldErrors((prev) => ({ ...prev, name: [] }));
                    setForm((prev) => ({
                      ...prev,
                      name: event.target.value,
                      slug:
                        editingBrand || slugEdited
                          ? prev.slug
                          : generateSlug(
                              event.target.value,
                              BRAND_SLUG_MAX_LENGTH,
                            ),
                    }));
                  }}
                  className={cn(
                    adminInputClass,
                    nameError && "border-red-400 focus:border-red-500 focus:ring-red-100",
                  )}
                  placeholder="ex: Samsung"
                />
                <div className="mt-2 flex items-center justify-between gap-3 text-xs text-cinstit-browndeschis/68">
                  <span>Numele brandului este obligatoriu.</span>
                  <span>{form.name.length}/{BRAND_NAME_MAX_LENGTH}</span>
                </div>
                {nameError ? (
                  <p className="mt-2 text-sm text-red-600">{nameError}</p>
                ) : null}
              </div>

              <div>
                <label className="mb-2 block text-sm text-cinstit-brown font-anton">
                  Slug
                </label>
                <input
                  value={form.slug}
                  onChange={(event) => {
                    const nextSlug = normalizeSlugInput(
                      event.target.value,
                      BRAND_SLUG_MAX_LENGTH,
                    );
                    setFieldErrors((prev) => ({ ...prev, slug: [] }));
                    setForm((prev) => ({ ...prev, slug: nextSlug }));
                    setSlugEdited(nextSlug.trim() !== "");
                  }}
                  className={cn(
                    adminInputClass,
                    "font-mono",
                    slugError && "border-red-400 focus:border-red-500 focus:ring-red-100",
                  )}
                  placeholder="samsung"
                />
                <div className="mt-2 flex items-center justify-between gap-3 text-xs text-cinstit-browndeschis/68">
                  <span>Slug-ul este normalizat automat.</span>
                  <span>{form.slug.length}/{BRAND_SLUG_MAX_LENGTH}</span>
                </div>
                {slugError ? (
                  <p className="mt-2 text-sm text-red-600">{slugError}</p>
                ) : null}
              </div>

              <div className="space-y-3 rounded-xl border border-cinstit-brown/20 p-3 bg-cinstit-highlight/30">
                <label className="text-xs text-cinstit-brown/70 block font-anton">
                  Incarca logo din calculator
                </label>
                <input
                  type="file"
                  accept="image/*"
                  className="w-full px-3 py-2 border-2 border-dashed border-cinstit-brown/30 rounded-xl bg-white text-cinstit-brown text-sm"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (!file) return;

                    setUploadError(null);
                    setIsUploading(true);

                    void (async () => {
                      try {
                        const { url } = await uploadImageFile(file, {
                          folder: "e-cinstit/brands",
                        });
                        setFieldErrors((prev) => ({ ...prev, logoUrl: [] }));
                        setForm((prev) => ({ ...prev, logoUrl: url }));
                      } catch (error) {
                        setUploadError(
                          error instanceof Error
                            ? error.message
                            : "Nu s-a putut incarca logo-ul.",
                        );
                      } finally {
                        setIsUploading(false);
                      }
                    })();
                  }}
                />
                {isUploading ? (
                  <p className="text-xs text-cinstit-brown/70">
                    Upload in Cloudinary...
                  </p>
                ) : null}
                {uploadError ? (
                  <p className="text-xs text-red-500">{uploadError}</p>
                ) : null}
              </div>

              <div>
                <label className="mb-2 block text-sm text-cinstit-brown font-anton">
                  URL logo
                </label>
                <div className="flex gap-2">
                  <input
                    value={form.logoUrl}
                    onChange={(event) => {
                      setFieldErrors((prev) => ({ ...prev, logoUrl: [] }));
                      setForm((prev) => ({ ...prev, logoUrl: event.target.value }));
                    }}
                    className={cn(
                      adminInputClass,
                      "flex-1",
                      logoError && "border-red-400 focus:border-red-500 focus:ring-red-100",
                    )}
                    placeholder="Lipeste URL-ul si importa-l in Cloudinary"
                  />
                  <button
                    type="button"
                    disabled={isUploading || !form.logoUrl.trim()}
                    className={cn(adminGhostButtonClass, "shrink-0 font-anton")}
                    onClick={() => {
                      setUploadError(null);
                      setIsUploading(true);

                      void (async () => {
                        try {
                          const { url } = await importImageFromUrl(form.logoUrl, {
                            folder: "e-cinstit/brands",
                          });
                          setForm((prev) => ({ ...prev, logoUrl: url }));
                        } catch (error) {
                          setUploadError(
                            error instanceof Error
                              ? error.message
                              : "Nu s-a putut importa logo-ul din URL.",
                          );
                        } finally {
                          setIsUploading(false);
                        }
                      })();
                    }}
                  >
                    Importa URL
                  </button>
                </div>
              </div>
              <div className="mt-2 flex items-center justify-between gap-3 text-xs text-cinstit-browndeschis/68">
                <span>Optional. URL-ul trebuie importat in Cloudinary.</span>
                <span>{form.logoUrl.length}/{BRAND_LOGO_URL_MAX_LENGTH}</span>
              </div>
              {logoError ? (
                <p className="mt-2 text-sm text-red-600">{logoError}</p>
              ) : null}

              {form.logoUrl ? (
                <div className="rounded-xl border border-cinstit-brown/15 bg-white p-4">
                  <div className="relative h-16 w-full">
                  <Image
                    src={formLogoImage?.src ?? form.logoUrl}
                    alt="Preview logo"
                    fill
                    sizes="320px"
                    className="object-contain object-left"
                    unoptimized={formLogoImage?.unoptimized ?? false}
                  />
                  </div>
                </div>
              ) : null}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeModal}
                  className={cn(adminGhostButtonClass, "font-anton")}
                  disabled={isSubmitting || isUploading}
                >
                  Anuleaza
                </button>
                <button
                  type="button"
                  onClick={() => void handleSubmit()}
                  className={cn(adminPrimaryButtonClass, "font-anton")}
                  disabled={
                    isSubmitting ||
                    isUploading ||
                    !form.name.trim() ||
                    !form.slug.trim()
                  }
                >
                  {editingBrand ? "Salveaza" : "Creeaza"}
                </button>
              </div>
            </div>
          </AccessibleDialog>
        ) : null}

        <ConfirmDialog
          open={Boolean(confirmState)}
          title={confirmState?.title ?? ""}
          description={confirmState?.description ?? ""}
          confirmLabel={confirmState?.confirmLabel ?? "Confirma"}
          tone={confirmState?.tone ?? "default"}
          pending={confirmPending}
          onClose={() => setConfirmState(null)}
          onConfirm={() => void handleConfirm()}
        />
      </AdminPanel>
    </AdminGrid>
  );
}
