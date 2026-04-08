"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { ChevronDown, ChevronRight, Plus, Package } from "lucide-react";
import { cn } from "@/lib/utils";
import { getCloudinaryImageProps } from "@/lib/utils/cloudinary-image";
import { importImageFromUrl, uploadImageFile } from "@/lib/client/upload-image";
import { useAddProductWizard } from "@/features/admin-products/components/add/AddProductWizardContext";
import { generateSlug } from "@/features/admin-products/utils";
import { AdminDropdown } from "@/components/admin/AdminDropdown";
import { normalizeSlugInput } from "@/lib/utils/slug";
import {
  BRAND_NAME_MAX_LENGTH,
  PRODUCT_DESCRIPTION_MAX_LENGTH,
  PRODUCT_META_DESCRIPTION_MAX_LENGTH,
  PRODUCT_META_TITLE_MAX_LENGTH,
  PRODUCT_NAME_MAX_LENGTH,
  PRODUCT_SLUG_MAX_LENGTH,
} from "@/features/admin-products/validation";

type BrandSelectWithCreateProps = {
  value: string;
  options: { id: string; name: string; logoUrl?: string | null }[];
  newBrandName: string;
  newBrandLogoUrl: string;
  onNewBrandNameChange: (value: string) => void;
  onNewBrandLogoUrlChange: (value: string) => void;
  onSelect: (brandId: string) => void;
  onAdd: () => void;
};

function BrandSelectWithCreate({
  value,
  options,
  newBrandName,
  newBrandLogoUrl,
  onNewBrandNameChange,
  onNewBrandLogoUrlChange,
  onSelect,
  onAdd,
}: BrandSelectWithCreateProps) {
  const [open, setOpen] = useState(false);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const newBrandLogoImage = newBrandLogoUrl
    ? getCloudinaryImageProps(newBrandLogoUrl, "brandLogo")
    : null;

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (rootRef.current && target && !rootRef.current.contains(target)) {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  const selectedLabel = value
    ? options.find((brand) => brand.id === value)?.name ?? "Alege brandul"
    : "Fara brand";

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="w-full flex items-center justify-between px-4 py-3 border-2 rounded-xl bg-cinstit-secondary text-cinstit-brown font-medium transition-colors border-cinstit-brown/30 hover:border-cinstit-brown/50"
      >
        <span className="truncate text-left">{selectedLabel}</span>
        <ChevronDown
          className={cn(
            "w-5 h-5 stroke-[3px] shrink-0 transition-transform",
            open && "rotate-180",
          )}
        />
      </button>

      {open ? (
        <div className="absolute z-30 mt-2 w-full rounded-xl border-2 border-cinstit-brown/20 bg-white p-3 space-y-3">
          <div className="rounded-xl border border-cinstit-brown/20 p-3">
            <p
              className={cn(
                "text-xs uppercase tracking-wide font-bold text-cinstit-brown/60 mb-2",
                "font-anton",
              )}
            >
              Brand nou
            </p>
            <div className="flex flex-col gap-2">
              <input
                value={newBrandName}
                onChange={(e) => onNewBrandNameChange(e.target.value)}
                placeholder="ex: JBL"
                maxLength={BRAND_NAME_MAX_LENGTH}
                className="w-full px-3 py-2 rounded-xl border-2 border-cinstit-brown/20 focus:outline-none focus:border-cinstit-brown text-cinstit-brown"
              />
              <input
                value={newBrandLogoUrl}
                onChange={(e) => onNewBrandLogoUrlChange(e.target.value)}
                placeholder="Lipeste URL-ul logo-ului si importa-l"
                className="w-full px-3 py-2 rounded-xl border-2 border-cinstit-brown/20 focus:outline-none focus:border-cinstit-brown text-cinstit-brown"
              />
              <button
                type="button"
                className="w-full px-4 py-2 rounded-xl border border-cinstit-brown/30 text-cinstit-brown font-semibold text-sm hover:bg-cinstit-highlight transition-colors disabled:opacity-60"
                disabled={isUploadingLogo || !newBrandLogoUrl.trim()}
                onClick={() => {
                  setUploadError(null);
                  setIsUploadingLogo(true);

                  void (async () => {
                    try {
                      const { url } = await importImageFromUrl(newBrandLogoUrl, {
                        folder: "e-cinstit/brands",
                      });
                      onNewBrandLogoUrlChange(url);
                    } catch (error) {
                      setUploadError(
                        error instanceof Error
                          ? error.message
                          : "Nu s-a putut importa logo-ul din URL.",
                      );
                    } finally {
                      setIsUploadingLogo(false);
                    }
                  })();
                }}
              >
                Importa logo din URL
              </button>
              <input
                type="file"
                accept="image/*"
                className="w-full px-3 py-2 border-2 border-dashed border-cinstit-brown/30 rounded-xl bg-white text-cinstit-brown text-sm"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (!file) return;

                  setUploadError(null);
                  setIsUploadingLogo(true);

                  void (async () => {
                    try {
                      const { url } = await uploadImageFile(file, {
                        folder: "e-cinstit/brands",
                      });
                      onNewBrandLogoUrlChange(url);
                    } catch (error) {
                      setUploadError(
                        error instanceof Error
                          ? error.message
                          : "Nu s-a putut incarca logo-ul.",
                      );
                    } finally {
                      setIsUploadingLogo(false);
                    }
                  })();
                }}
              />
              {isUploadingLogo ? (
                <p className="text-xs text-cinstit-brown/70">
                  Upload in Cloudinary...
                </p>
              ) : null}
              {uploadError ? (
                <p className="text-xs text-red-500">{uploadError}</p>
              ) : null}
              {newBrandLogoUrl ? (
                <div className="rounded-xl border border-cinstit-brown/15 bg-white p-3">
                  <div className="relative h-12 w-full">
                  <Image
                    src={newBrandLogoImage?.src ?? newBrandLogoUrl}
                    alt="Preview logo brand"
                    fill
                    sizes="320px"
                    className="object-contain object-left"
                    unoptimized={newBrandLogoImage?.unoptimized ?? false}
                  />
                  </div>
                </div>
              ) : null}
              <button
                type="button"
                className={cn(
                  "w-full px-4 py-2 rounded-xl bg-cinstit-brown text-white font-bold whitespace-nowrap",
                  "font-anton",
                )}
                onClick={() => {
                  onAdd();
                  setOpen(false);
                }}
              >
                Adauga
              </button>
            </div>
            <p className="text-xs text-cinstit-brown/60 mt-2">
              Daca exista deja, va fi selectat automat. URL-urile externe trebuie importate mai intai in Cloudinary.
            </p>
          </div>

          <div className="border-t border-cinstit-brown/10 pt-2 max-h-56 overflow-y-auto">
            <button
              type="button"
              onClick={() => {
                onSelect("");
                setOpen(false);
              }}
              className={cn(
                "w-full px-4 py-3 text-left hover:bg-cinstit-highlight transition-colors font-medium first:rounded-t-xl",
                value === "" ? "bg-cinstit-main text-cinstit-brown" : "text-cinstit-brown/70",
              )}
            >
              Fara brand
            </button>
            {options.map((brand) => (
              <button
                key={brand.id}
                type="button"
                onClick={() => {
                  onSelect(brand.id);
                  setOpen(false);
                }}
                className={cn(
                  "w-full px-4 py-3 text-left hover:bg-cinstit-highlight transition-colors font-medium text-cinstit-brown last:rounded-b-xl",
                  value === brand.id && "bg-cinstit-main",
                )}
              >
                {brand.name}
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function StepProduct() {
  const { state, actions } = useAddProductWizard();
  const { data } = state;
  const [showValidationErrors, setShowValidationErrors] = useState(false);
  const [metaTitleEdited, setMetaTitleEdited] = useState(
    state.productMetaTitle.trim() !== "",
  );
  const [metaDescriptionEdited, setMetaDescriptionEdited] = useState(
    state.productMetaDescription.trim() !== "",
  );
  const productDescriptionTooLong =
    state.productDescription.length > PRODUCT_DESCRIPTION_MAX_LENGTH;
  const productMetaTitleTooLong =
    state.productMetaTitle.length > PRODUCT_META_TITLE_MAX_LENGTH;
  const productMetaDescriptionTooLong =
    state.productMetaDescription.length > PRODUCT_META_DESCRIPTION_MAX_LENGTH;

  const step2Errors = useMemo(() => {
    if (state.productMode === "existing") {
      return state.selectedProductId
        ? []
        : ["Selecteaza un produs existent pentru a continua."];
    }

    const errors: string[] = [];
    if (!state.selectedCategory) errors.push("Categoria este obligatorie.");
    if (!state.productName.trim()) errors.push("Numele produsului este obligatoriu.");
    if (productDescriptionTooLong) {
      errors.push(
        `Descrierea produsului depaseste limita de ${PRODUCT_DESCRIPTION_MAX_LENGTH} caractere.`,
      );
    }
    if (productMetaTitleTooLong) {
      errors.push(
        `Meta title depaseste limita de ${PRODUCT_META_TITLE_MAX_LENGTH} caractere.`,
      );
    }
    if (productMetaDescriptionTooLong) {
      errors.push(
        `Meta description depaseste limita de ${PRODUCT_META_DESCRIPTION_MAX_LENGTH} caractere.`,
      );
    }
    return errors;
  }, [
    productDescriptionTooLong,
    productMetaDescriptionTooLong,
    productMetaTitleTooLong,
    state.productMode,
    state.productName,
    state.selectedCategory,
    state.selectedProductId,
  ]);

  const handleProductNameChange = (value: string) => {
    actions.setProductName(value);
    if (!state.productSlugEdited) {
      actions.setProductSlug(generateSlug(value, PRODUCT_SLUG_MAX_LENGTH));
    }
    if (!metaTitleEdited) actions.setProductMetaTitle(value);
  };

  const handleProductSlugChange = (value: string) => {
    const nextSlug = normalizeSlugInput(value, PRODUCT_SLUG_MAX_LENGTH);
    actions.setProductSlug(nextSlug);
    actions.setProductSlugEdited(nextSlug.trim() !== "");
  };
  const handleProductDescriptionChange = (value: string) => {
    actions.setProductDescription(value);
    if (!metaDescriptionEdited) actions.setProductMetaDescription(value);
  };

  const handleMetaTitleChange = (value: string) => {
    actions.setProductMetaTitle(value);
    setMetaTitleEdited(value.trim() !== "");
  };

  const handleMetaDescriptionChange = (value: string) => {
    actions.setProductMetaDescription(value);
    setMetaDescriptionEdited(value.trim() !== "");
  };

  const showProductErrors = showValidationErrors && step2Errors.length > 0;
  const selectedProductInvalid =
    state.productMode === "existing" && showProductErrors && !state.selectedProductId;
  const categoryInvalid =
    state.productMode === "new" && showProductErrors && !state.selectedCategory;
  const nameInvalid =
    state.productMode === "new" && showProductErrors && !state.productName.trim();
  const availableSubcategories = state.selectedCategory
    ? (data.subcategories[state.selectedCategory] ?? [])
    : [];
  const existingProductOptions = data.existingProducts.map((product) => ({
    value: product.id,
    label: product.name,
    description: `${product.brand} • ${product.subcategory}`,
  }));
  const categoryOptions = data.categories.map((category) => ({
    value: category.id,
    label: category.name,
  }));
  const subcategoryOptions =
    availableSubcategories.length > 0
      ? [
          {
            value: "",
            label: "Fara subcategorie",
          },
          ...availableSubcategories.map((subcategory) => ({
            value: subcategory.id,
            label: subcategory.name,
          })),
        ]
      : [
          {
            value: "",
            label: "Fara subcategorie",
          },
        ];
  const handleAddBrand = () => {
    const trimmed = state.newBrandName.trim();
    if (!trimmed) return;

    const existing = state.brandOptions.find(
      (brand) => brand.name.toLowerCase() === trimmed.toLowerCase(),
    );
    if (existing) {
      actions.setSelectedBrand(existing.id);
      actions.setNewBrandName("");
      actions.setNewBrandLogoUrl("");
      return;
    }

    const created = {
      id: actions.nextId(),
      name: trimmed,
      logoUrl: state.newBrandLogoUrl.trim() || null,
    };
    actions.setBrandOptions((prev) => [...prev, created]);
    actions.setSelectedBrand(created.id);
    actions.setNewBrandName("");
    actions.setNewBrandLogoUrl("");
  };

  return (
    <div className="space-y-6">
      {showProductErrors && (
        <div
          role="alert"
          className="rounded-xl border-2 border-red-300 bg-red-50 p-4 text-red-800"
        >
          <p className={cn("mb-2 text-sm", "font-anton")}>
            Nu poti continua pana nu corectezi urmatoarele:
          </p>
          <ul className="list-disc pl-5 text-sm space-y-1">
            {step2Errors.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <button
          onClick={() => actions.setProductMode("new")}
          className={cn(
            "p-6 rounded-2xl border-2 transition-all duration-200 text-left",
            state.productMode === "new"
              ? "border-cinstit-brown bg-cinstit-main"
              : "border-cinstit-brown/30 bg-white hover:border-cinstit-brown/50",
          )}
        >
          <div className="flex items-center gap-3 mb-2">
            <Plus className="w-6 h-6 text-cinstit-brown" strokeWidth={2.5} />
            <span className={cn("text-lg text-cinstit-brown", "font-anton")}>
              Produs Nou
            </span>
          </div>
          <p className="text-cinstit-brown/70 text-sm font-medium">
            Creeaza un produs nou si adauga variante
          </p>
        </button>

        <button
          onClick={() => actions.setProductMode("existing")}
          className={cn(
            "p-6 rounded-2xl border-2 transition-all duration-200 text-left",
            state.productMode === "existing"
              ? "border-cinstit-brown bg-cinstit-main"
              : "border-cinstit-brown/30 bg-white hover:border-cinstit-brown/50",
          )}
        >
          <div className="flex items-center gap-3 mb-2">
            <Package className="w-6 h-6 text-cinstit-brown" strokeWidth={2.5} />
            <span className={cn("text-lg text-cinstit-brown", "font-anton")}>
              Produs Existent
            </span>
          </div>
          <p className="text-cinstit-brown/70 text-sm font-medium">
            Adauga variante la un produs existent
          </p>
        </button>
      </div>

      {state.productMode === "existing" && (
        <div className="bg-white rounded-2xl border-2 border-cinstit-brown/20 p-6">
          <label
            className={cn(
              "text-sm text-cinstit-brown mb-2 block",
              "font-anton",
            )}
          >
            Selecteaza Produsul
          </label>
          <div className="relative">
            <AdminDropdown
              value={state.selectedProductId}
              onChange={(value) => {
                actions.setSelectedProductId(value);
              }}
              options={existingProductOptions}
              placeholder="Alege un produs"
              buttonClassName={cn(
                selectedProductInvalid && "border-red-400 focus:border-red-500",
              )}
            />
            {selectedProductInvalid && (
              <p className="mt-2 text-sm text-red-600">
                Selectia produsului este obligatorie.
              </p>
            )}
          </div>
        </div>
      )}

      {state.productMode === "new" && (
        <div className="bg-white rounded-2xl border-2 border-cinstit-brown/20 p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label
                className={cn(
                  "text-sm text-cinstit-brown mb-2 block",
                  "font-anton",
                )}
              >
                Categorie *
              </label>
              <AdminDropdown
                value={state.selectedCategory}
                onChange={(value) => {
                  actions.setSelectedCategory(value);
                  actions.setSelectedSubcategory("");
                }}
                options={categoryOptions}
                placeholder="Alege categoria"
                buttonClassName={cn(
                  categoryInvalid && "border-red-400 focus:border-red-500",
                )}
              />
              {categoryInvalid && (
                <p className="mt-2 text-sm text-red-600">
                  Categoria este obligatorie.
                </p>
              )}
            </div>

            <div>
              <label
                className={cn(
                  "text-sm text-cinstit-brown mb-2 block",
                  "font-anton",
                )}
              >
                Subcategorie
              </label>
              <AdminDropdown
                value={state.selectedSubcategory}
                onChange={actions.setSelectedSubcategory}
                options={subcategoryOptions}
                placeholder="Alege subcategoria"
                disabled={!state.selectedCategory}
              />
            </div>
          </div>

          <div>
            <label
              className={cn(
                "text-sm text-cinstit-brown mb-2 block",
                "font-anton",
              )}
            >
              Brand
            </label>
            <BrandSelectWithCreate
              value={state.selectedBrand}
              options={state.brandOptions}
              newBrandName={state.newBrandName}
              newBrandLogoUrl={state.newBrandLogoUrl}
              onNewBrandNameChange={actions.setNewBrandName}
              onNewBrandLogoUrlChange={actions.setNewBrandLogoUrl}
              onSelect={actions.setSelectedBrand}
              onAdd={handleAddBrand}
            />
          </div>

          <div>
            <label
              className={cn(
                "text-sm text-cinstit-brown mb-2 block",
                "font-anton",
              )}
            >
              Nume Produs *
            </label>
            <input
              type="text"
              value={state.productName}
              maxLength={PRODUCT_NAME_MAX_LENGTH}
              onChange={(e) => handleProductNameChange(e.target.value)}
              placeholder="ex: iPhone 17 Pro Max"
              aria-invalid={nameInvalid}
              className={cn(
                "w-full px-4 py-3 border-2 rounded-xl bg-cinstit-secondary text-cinstit-brown font-medium placeholder:text-cinstit-brown/40 focus:outline-none transition-colors",
                nameInvalid
                  ? "border-red-400 focus:border-red-500"
                  : "border-cinstit-brown/30 focus:border-cinstit-brown",
              )}
            />
            {nameInvalid && (
              <p className="mt-2 text-sm text-red-600">
                Numele produsului este obligatoriu.
              </p>
            )}
          </div>

          <div>
            <label
              className={cn(
                "text-sm text-cinstit-brown mb-2 block",
                "font-anton",
              )}
            >
              Slug (URL)
            </label>
            <input
              type="text"
              value={state.productSlug}
              maxLength={PRODUCT_SLUG_MAX_LENGTH}
              onChange={(e) => handleProductSlugChange(e.target.value)}
              placeholder="generat automat din nume"
              className="w-full px-4 py-3 border-2 border-cinstit-brown/30 rounded-xl bg-cinstit-secondary text-cinstit-brown font-medium placeholder:text-cinstit-brown/40 focus:outline-none focus:border-cinstit-brown transition-colors"
            />
            <p className="mt-2 text-xs text-cinstit-brown/60">
              {state.productSlugEdited
                ? "Slug editat manual (nu mai urmareste numele)."
                : "Slug generat automat din nume."}
            </p>
          </div>

          <div>
            <label
              className={cn(
                "text-sm text-cinstit-brown mb-2 block",
                "font-anton",
              )}
            >
              Descriere
            </label>
            <textarea
              value={state.productDescription}
              maxLength={PRODUCT_DESCRIPTION_MAX_LENGTH}
              onChange={(e) => handleProductDescriptionChange(e.target.value)}
              placeholder="Descrierea produsului"
              rows={4}
              aria-invalid={productDescriptionTooLong}
              className={cn(
                "w-full px-4 py-3 border-2 rounded-xl bg-cinstit-secondary text-cinstit-brown font-medium placeholder:text-cinstit-brown/40 focus:outline-none transition-colors resize-none",
                productDescriptionTooLong
                  ? "border-red-400 focus:border-red-500"
                  : "border-cinstit-brown/30 focus:border-cinstit-brown",
              )}
            />
            <div className="mt-2 flex items-center justify-between gap-3 text-xs">
              <p
                className={cn(
                  productDescriptionTooLong
                    ? "text-red-600"
                    : "text-cinstit-brown/60",
                )}
              >
                Maxim {PRODUCT_DESCRIPTION_MAX_LENGTH} caractere.
              </p>
              <span
                className={cn(
                  "font-medium",
                  productDescriptionTooLong
                    ? "text-red-600"
                    : "text-cinstit-brown/60",
                )}
              >
                {state.productDescription.length}/{PRODUCT_DESCRIPTION_MAX_LENGTH}
              </span>
            </div>
            {productDescriptionTooLong && (
              <p className="mt-2 text-sm text-red-600">
                Descrierea este prea lungă. Scurteaz-o înainte de a continua.
              </p>
            )}
          </div>

          <div>
            <label
              className={cn(
                "text-sm text-cinstit-brown mb-2 block",
                "font-anton",
              )}
            >
              Meta Title (SEO)
            </label>
            <input
              type="text"
              value={state.productMetaTitle}
              maxLength={PRODUCT_META_TITLE_MAX_LENGTH}
              onChange={(e) => handleMetaTitleChange(e.target.value)}
              placeholder="Titlu SEO pentru pagina produsului"
              aria-invalid={productMetaTitleTooLong}
              className={cn(
                "w-full px-4 py-3 border-2 rounded-xl bg-cinstit-secondary text-cinstit-brown font-medium placeholder:text-cinstit-brown/40 focus:outline-none transition-colors",
                productMetaTitleTooLong
                  ? "border-red-400 focus:border-red-500"
                  : "border-cinstit-brown/30 focus:border-cinstit-brown",
              )}
            />
            <div className="mt-2 flex items-center justify-between gap-3 text-xs">
              <p
                className={cn(
                  productMetaTitleTooLong
                    ? "text-red-600"
                    : "text-cinstit-brown/60",
                )}
              >
                {metaTitleEdited
                  ? "Meta title editat manual."
                  : "Meta title urmareste automat numele produsului."}
              </p>
              <span
                className={cn(
                  "font-medium",
                  productMetaTitleTooLong
                    ? "text-red-600"
                    : "text-cinstit-brown/60",
                )}
              >
                {state.productMetaTitle.length}/{PRODUCT_META_TITLE_MAX_LENGTH}
              </span>
            </div>
            {productMetaTitleTooLong && (
              <p className="mt-2 text-sm text-red-600">
                Meta title este prea lung. Limita este de {PRODUCT_META_TITLE_MAX_LENGTH} caractere.
              </p>
            )}
          </div>

          <div>
            <label
              className={cn(
                "text-sm text-cinstit-brown mb-2 block",
                "font-anton",
              )}
            >
              Meta Description (SEO)
            </label>
            <textarea
              value={state.productMetaDescription}
              maxLength={PRODUCT_META_DESCRIPTION_MAX_LENGTH}
              onChange={(e) => handleMetaDescriptionChange(e.target.value)}
              placeholder="Descriere SEO pentru pagina produsului"
              rows={3}
              aria-invalid={productMetaDescriptionTooLong}
              className={cn(
                "w-full px-4 py-3 border-2 rounded-xl bg-cinstit-secondary text-cinstit-brown font-medium placeholder:text-cinstit-brown/40 focus:outline-none transition-colors resize-none",
                productMetaDescriptionTooLong
                  ? "border-red-400 focus:border-red-500"
                  : "border-cinstit-brown/30 focus:border-cinstit-brown",
              )}
            />
            <div className="mt-2 flex items-center justify-between gap-3 text-xs">
              <p
                className={cn(
                  productMetaDescriptionTooLong
                    ? "text-red-600"
                    : "text-cinstit-brown/60",
                )}
              >
                {metaDescriptionEdited
                  ? "Meta description editata manual."
                  : "Meta description urmareste automat descrierea produsului."}
              </p>
              <span
                className={cn(
                  "font-medium",
                  productMetaDescriptionTooLong
                    ? "text-red-600"
                    : "text-cinstit-brown/60",
                )}
              >
                {state.productMetaDescription.length}/{PRODUCT_META_DESCRIPTION_MAX_LENGTH}
              </span>
            </div>
            {productMetaDescriptionTooLong && (
              <p className="mt-2 text-sm text-red-600">
                Meta description este prea lungă. Limita este de {PRODUCT_META_DESCRIPTION_MAX_LENGTH} caractere.
              </p>
            )}
          </div>
        </div>
      )}

      <div className="flex justify-end">
        <button
          onClick={() => {
            if (step2Errors.length > 0) {
              setShowValidationErrors(true);
              return;
            }

            actions.ensureVariantDefaults();
            actions.setCurrentStep(2);
          }}
          className={cn(
            "flex items-center gap-2 px-8 py-3 rounded-full font-bold transition-all duration-200",
            "font-anton",
            step2Errors.length === 0
              ? "bg-cinstit-brown text-cinstit-secondary hover:bg-cinstit-browndeschis"
              : "bg-gray-300 text-gray-700 hover:bg-gray-400",
          )}
        >
          Continua
          <ChevronRight className="w-5 h-5" strokeWidth={3} />
        </button>
      </div>
    </div>
  );
}
