"use client";

import { useState } from "react";
import { Package, Layers, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAddProductWizard } from "@/features/admin-products/components/add/AddProductWizardContext";
import { saveWizardProductAction } from "@/features/admin-products/actions";
import { useRouter } from "next/navigation";
import {
  formatVariantAttributeValueDisplay,
  generateAttributeValueSlug,
  isHexColorValue,
} from "@/features/admin-products/utils";
import { toast } from "react-toastify";
import { renderAdminToastError } from "@/lib/admin/toast";

export function StepReview() {
  const { state, actions } = useAddProductWizard();
  const { data } = state;
  const selectedProduct = actions.getSelectedProduct();
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border-2 border-cinstit-brown/20 p-6">
        <h2
          className={cn(
            "text-xl text-cinstit-brown mb-4 flex items-center gap-2",
            "font-anton",
          )}
        >
          <Package className="w-6 h-6" />
          Rezumat Produs
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {state.productMode === "existing" ? (
            <>
              <div>
                <span className="text-cinstit-brown/60 text-sm">
                  Produs Existent
                </span>
                <p className="text-cinstit-brown font-bold">
                  {selectedProduct?.name}
                </p>
              </div>
              <div>
                <span className="text-cinstit-brown/60 text-sm">Brand</span>
                <p className="text-cinstit-brown font-bold">
                  {selectedProduct?.brand}
                </p>
              </div>
            </>
          ) : (
            <>
              <div>
                <span className="text-cinstit-brown/60 text-sm">
                  Nume Produs
                </span>
                <p className="text-cinstit-brown font-bold">
                  {state.productName}
                </p>
              </div>
              <div>
                <span className="text-cinstit-brown/60 text-sm">Slug</span>
                <p className="text-cinstit-brown font-bold">
                  {state.productSlug}
                </p>
              </div>
              <div>
                <span className="text-cinstit-brown/60 text-sm">Categorie</span>
                <p className="text-cinstit-brown font-bold">
                  {data.categories.find((c) => c.id === state.selectedCategory)?.name}
                  {state.selectedSubcategory
                    ? ` / ${
                        data.subcategories[state.selectedCategory]?.find(
                          (s) => s.id === state.selectedSubcategory,
                        )?.name ?? "Subcategorie necunoscuta"
                      }`
                    : " / Fara subcategorie"}
                </p>
              </div>
              <div>
                <span className="text-cinstit-brown/60 text-sm">Brand</span>
                <p className="text-cinstit-brown font-bold">
                  {state.brandOptions.find((b) => b.id === state.selectedBrand)
                    ?.name || "Fara brand"}
                </p>
              </div>
              {state.productDescription && (
                <div className="md:col-span-2">
                  <span className="text-cinstit-brown/60 text-sm">
                    Descriere
                  </span>
                  <p className="text-cinstit-brown font-medium">
                    {state.productDescription}
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <div className="bg-white rounded-2xl border-2 border-cinstit-brown/20 p-6">
        <h2
          className={cn(
            "text-xl text-cinstit-brown mb-4 flex items-center gap-2",
            "font-anton",
          )}
        >
          <Layers className="w-6 h-6" />
          Variante ({state.variants.length})
        </h2>
        <div className="space-y-4">
          {state.variants.map((variant, index) => (
            <div
              key={variant.id}
              className="p-4 bg-cinstit-secondary rounded-xl"
            >
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3
                    className={cn("text-lg text-cinstit-brown", "font-anton")}
                  >
                    {variant.name?.trim()
                      ? variant.name
                      : `Varianta ${index + 1}`}
                  </h3>
                  <p className="text-cinstit-brown/60 text-sm">
                    {variant.slug || "-"}
                  </p>
                </div>
                <div className="flex gap-2">
                  {variant.isActive && (
                    <span className="px-2 py-1 bg-green-500 text-white text-xs font-bold rounded-full">
                      Activa
                    </span>
                  )}
                  {variant.isNew && (
                    <span className="px-2 py-1 bg-cinstit-blue text-white text-xs font-bold rounded-full">
                      Nou
                    </span>
                  )}
                  {variant.isTop && (
                    <span className="px-2 py-1 bg-cinstit-main text-cinstit-brown text-xs font-bold rounded-full">
                      Top
                    </span>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div>
                  <span className="text-cinstit-brown/60">SKU</span>
                  <p className="text-cinstit-brown font-bold">
                    {variant.sku || "-"}
                  </p>
                </div>
                <div>
                  <span className="text-cinstit-brown/60">Stoc</span>
                  <p className="text-cinstit-brown font-bold">
                    {variant.stock || "0"}
                  </p>
                </div>
                <div>
                  <span className="text-cinstit-brown/60">Pret Principal</span>
                  <p className="text-cinstit-brown font-bold">
                    {variant.prices[0]?.value || "0"} MDL
                  </p>
                </div>
                <div>
                  <span className="text-cinstit-brown/60">Imagini</span>
                  <p className="text-cinstit-brown font-bold">
                    {variant.images.length}
                  </p>
                </div>
              </div>
              {variant.attributes.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {variant.attributes.map((attr) => (
                    <span
                      key={`${attr.attributeId}-${attr.value}`}
                      className="px-3 py-1 bg-cinstit-highlight text-cinstit-brown text-xs font-bold rounded-full"
                    >
                      <span className="inline-flex items-center gap-2">
                        {isHexColorValue(attr.value) ? (
                          <span
                            className="h-3 w-3 rounded-full border border-cinstit-brown/20"
                            style={{ backgroundColor: attr.value }}
                            aria-hidden="true"
                          />
                        ) : null}
                        <span>
                          {attr.attributeName}:{" "}
                          {formatVariantAttributeValueDisplay(
                            attr.value,
                            attr.valueLabel,
                          )}
                        </span>
                      </span>
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-between">
        <button
          onClick={() => actions.setCurrentStep(2)}
          className={cn(
            "flex items-center gap-2 px-8 py-3 rounded-full font-bold bg-cinstit-highlight text-cinstit-brown hover:bg-cinstit-main transition-all duration-200",
            "font-anton",
          )}
        >
          Înapoi
        </button>
        <button
          onClick={() => {
            if (isSubmitting) return;
            void (async () => {
              setIsSubmitting(true);
              try {
                const payload =
                  state.productMode === "existing"
                    ? {
                        mode: "existing" as const,
                        productId: Number(state.selectedProductId),
                        variants: state.variants.map((variant) => ({
                          ...(variant.existingVariantId
                            ? { variantId: variant.existingVariantId }
                            : {}),
                          name: variant.name.trim(),
                          slug: variant.slug.trim(),
                          sku: variant.sku.trim(),
                          isActive: variant.isActive,
                          isNew: variant.isNew,
                          isTop: variant.isTop,
                          stock: Number(variant.stock || "0"),
                          prices: variant.prices.map((price) => ({
                            value: Number(price.value),
                            type: price.type,
                          })),
                          images: variant.images.map((image) => ({
                            url: image.url.trim(),
                            alt: image.alt.trim(),
                            isPrimary: image.isPrimary,
                          })),
                          attributes: variant.attributes.map((attribute) => ({
                            ...(attribute.attributeSource === "new"
                              ? {
                                  newAttribute: {
                                    name: attribute.attributeName.trim(),
                                    slug: (attribute.attributeSlug || "")
                                      .trim()
                                      .toLowerCase(),
                                    valueType: attribute.valueType ?? "text",
                                    isFilterable: attribute.isFilterable ?? true,
                                    isVisible: attribute.isVisible ?? true,
                                  },
                                }
                              : {
                                  attributeId: Number(attribute.attributeId),
                                }),
                            ...(attribute.valueSource === "new"
                              ? {
                                  newValue: {
                                    label: (
                                      attribute.valueLabel || attribute.value
                                    )
                                      .trim(),
                                    value: attribute.value.trim(),
                                    slug: (
                                      attribute.valueSlug ||
                                      generateAttributeValueSlug(
                                        (attribute.valueLabel || "").trim(),
                                        attribute.value.trim(),
                                      )
                                    )
                                      .trim()
                                      .toLowerCase(),
                                  },
                                }
                              : {
                                  ...(attribute.valueId
                                    ? { valueId: Number(attribute.valueId) }
                                    : {}),
                                  value: attribute.value.trim(),
                                }),
                          })),
                        })),
                      }
                    : {
                        mode: "new" as const,
                        product: {
                          categoryId: Number(state.selectedCategory),
                          name: state.productName.trim(),
                          description: state.productDescription.trim() || undefined,
                          metaTitle: state.productMetaTitle.trim() || undefined,
                          metaDescription:
                            state.productMetaDescription.trim() || undefined,
                          slug: state.productSlug.trim(),
                          subcategoryId: state.selectedSubcategory ? Number(state.selectedSubcategory) : undefined,
                          brandName: state.brandOptions.find(
                            (brand) => brand.id === state.selectedBrand,
                          )?.name,
                          brandLogoUrl: state.brandOptions.find(
                            (brand) => brand.id === state.selectedBrand,
                          )?.logoUrl || undefined,
                        },
                        variants: state.variants.map((variant) => ({
                          name: variant.name.trim(),
                          slug: variant.slug.trim(),
                          sku: variant.sku.trim(),
                          isActive: variant.isActive,
                          isNew: variant.isNew,
                          isTop: variant.isTop,
                          stock: Number(variant.stock || "0"),
                          prices: variant.prices.map((price) => ({
                            value: Number(price.value),
                            type: price.type,
                          })),
                          images: variant.images.map((image) => ({
                            url: image.url.trim(),
                            alt: image.alt.trim(),
                            isPrimary: image.isPrimary,
                          })),
                          attributes: variant.attributes.map((attribute) => ({
                            ...(attribute.attributeSource === "new"
                              ? {
                                  newAttribute: {
                                    name: attribute.attributeName.trim(),
                                    slug: (attribute.attributeSlug || "")
                                      .trim()
                                      .toLowerCase(),
                                    valueType: attribute.valueType ?? "text",
                                    isFilterable: attribute.isFilterable ?? true,
                                    isVisible: attribute.isVisible ?? true,
                                  },
                                }
                              : {
                                  attributeId: Number(attribute.attributeId),
                                }),
                            ...(attribute.valueSource === "new"
                              ? {
                                  newValue: {
                                    label: (
                                      attribute.valueLabel || attribute.value
                                    )
                                      .trim(),
                                    value: attribute.value.trim(),
                                    slug: (
                                      attribute.valueSlug ||
                                      generateAttributeValueSlug(
                                        (attribute.valueLabel || "").trim(),
                                        attribute.value.trim(),
                                      )
                                    )
                                      .trim()
                                      .toLowerCase(),
                                  },
                                }
                              : {
                                  ...(attribute.valueId
                                    ? { valueId: Number(attribute.valueId) }
                                    : {}),
                                  value: attribute.value.trim(),
                                }),
                          })),
                        })),
                      };
                await toast.promise(
                  (async () => {
                    const response = await saveWizardProductAction(payload);
                    if (!response.ok) {
                      throw new Error(response.message);
                    }
                    return response;
                  })(),
                  {
                  pending: "Se salveaza produsul...",
                  success: "Produsul a fost salvat cu succes.",
                  error: {
                    render({ data }) {
                      return renderAdminToastError(
                        data,
                        "Nu s-a putut salva produsul.",
                      );
                    },
                    autoClose: 12000,
                    closeOnClick: false,
                  },
                  },
                );
                router.push("/dashboard/produse/vizualizare");
              } catch {
                // Error feedback is already handled by toast.promise.
              } finally {
                setIsSubmitting(false);
              }
            })();
          }}
          disabled={isSubmitting}
          className={cn(
            "flex items-center gap-2 px-8 py-3 rounded-full font-bold bg-green-600 text-white hover:bg-green-700 transition-all duration-200 disabled:opacity-70 disabled:cursor-not-allowed",
            "font-anton",
          )}
        >
          <Check className="w-5 h-5" strokeWidth={3} />
          {isSubmitting ? "Se salveaza..." : "Salveaza Produsul"}
        </button>
      </div>
    </div>
  );
}
