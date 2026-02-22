"use client";

import { useMemo, useState } from "react";
import {
  Tag,
  Trash2,
  ChevronDown,
  Plus,
  Sparkles,
  Star,
  Eye,
  DollarSign,
  Box,
  Image as ImageIcon,
  Upload,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAddProductWizard } from "@/components/admin/products/add/AddProductWizardContext";
import { uploadImageFile } from "@/lib/client/upload-image";
import { generateSlug } from "@/components/admin/products/utils";
import type { VariantAttribute } from "@/components/admin/products/types";

export function StepVariants() {
  const { state, actions } = useAddProductWizard();
  const attributeOptions = actions.getAllowedAttributes();
  const [uploadingImageKey, setUploadingImageKey] = useState<string | null>(
    null,
  );
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [attributeModalVariantId, setAttributeModalVariantId] = useState<
    string | null
  >(null);
  const [showValidationErrors, setShowValidationErrors] = useState(false);

  const variantValidations = useMemo(() => {
    const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

    return state.variants.map((variant, index) => {
      const duplicatePriceTypes = new Set<string>();
      const seenPriceTypes = new Set<string>();

      for (const price of variant.prices) {
        if (seenPriceTypes.has(price.type)) duplicatePriceTypes.add(price.type);
        seenPriceTypes.add(price.type);
      }

      const invalidPriceIds = new Set(
        variant.prices
          .filter((price) => !Number.isFinite(Number(price.value)) || Number(price.value) <= 0)
          .map((price) => price.id),
      );

      const errors: string[] = [];
      if (!variant.name.trim()) errors.push("Numele variantei este obligatoriu.");
      if (!slugPattern.test(variant.slug.trim())) {
        errors.push("Slug-ul variantei este invalid (litere mici, cifre, cratime).");
      }
      if (!variant.sku.trim()) errors.push("SKU este obligatoriu.");
      if (variant.prices.length === 0) errors.push("Adauga cel putin un pret.");
      if (duplicatePriceTypes.size > 0) errors.push("Tipurile de pret trebuie sa fie unice.");
      if (invalidPriceIds.size > 0) errors.push("Toate preturile trebuie sa fie mai mari ca 0.");

      return {
        variantId: variant.id,
        variantLabel: variant.name?.trim() ? variant.name : `Varianta ${index + 1}`,
        errors,
        invalidName: !variant.name.trim(),
        invalidSlug: !slugPattern.test(variant.slug.trim()),
        invalidSku: !variant.sku.trim(),
        invalidPriceIds,
        duplicatePriceTypes,
      };
    });
  }, [state.variants]);

  const validationByVariantId = useMemo(
    () =>
      Object.fromEntries(
        variantValidations.map((validation) => [validation.variantId, validation]),
      ),
    [variantValidations],
  );

  const hasStep3Errors = variantValidations.some(
    (validation) => validation.errors.length > 0,
  );

  return (
    <div className="space-y-6">
      {showValidationErrors && hasStep3Errors && (
        <div
          role="alert"
          className="rounded-xl border-2 border-red-300 bg-red-50 p-4 text-red-800"
        >
          <p className={cn("mb-2 text-sm", "font-anton")}>
            Nu poti continua pana nu corectezi erorile variantelor:
          </p>
          <ul className="list-disc pl-5 text-sm space-y-1">
            {variantValidations
              .filter((validation) => validation.errors.length > 0)
              .map((validation) => (
                <li key={validation.variantId}>
                  {validation.variantLabel}: {validation.errors.join(" ")}
                </li>
              ))}
          </ul>
        </div>
      )}

      {state.variants.map((variant, index) => {
        const variantValidation = validationByVariantId[variant.id];
        const showVariantErrors =
          showValidationErrors && !!variantValidation && variantValidation.errors.length > 0;

        return (
        <div
          key={variant.id}
          className={cn(
            "bg-white rounded-2xl border-2 overflow-hidden",
            showVariantErrors ? "border-red-300" : "border-cinstit-brown/20",
          )}
        >
          <div
            className={cn(
              "w-full flex items-center justify-between px-6 py-4 transition-colors",
              state.expandedVariant === variant.id
                ? "bg-cinstit-brown text-cinstit-secondary"
                : "bg-cinstit-highlight text-cinstit-brown hover:bg-cinstit-main",
            )}
          >
            <button
              type="button"
              onClick={() =>
                actions.setExpandedVariant(
                  state.expandedVariant === variant.id ? "" : variant.id,
                )
              }
              className="flex items-center justify-between gap-3 flex-1 text-left"
            >
              <div className="flex items-center gap-3">
                <Tag className="w-5 h-5" strokeWidth={2.5} />
                <span className={cn("text-lg", "font-anton")}>
                  {variant.name?.trim()
                    ? variant.name
                    : `Varianta ${index + 1}`}
                </span>
              </div>
              <ChevronDown
                className={cn(
                  "w-5 h-5 transition-transform",
                  state.expandedVariant === variant.id && "rotate-180",
                )}
              />
            </button>
            {state.variants.length > 1 && (
              <button
                type="button"
                onClick={() => actions.removeVariant(variant.id)}
                className="p-2 rounded-full hover:bg-red-500/20 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>

          {state.expandedVariant === variant.id && (
            <div className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label
                    className={cn(
                      "text-sm text-cinstit-brown mb-2 block",
                      "font-anton",
                    )}
                  >
                    Nume varianta *
                  </label>
                  <input
                    type="text"
                    value={variant.name}
                    onChange={(e) =>
                      actions.updateVariantName(variant.id, e.target.value)
                    }
                    placeholder={`ex: ${actions.getBaseVariantName()} 256GB Negru`}
                    aria-invalid={showVariantErrors && variantValidation.invalidName}
                    className={cn(
                      "w-full px-4 py-3 border-2 rounded-xl bg-cinstit-secondary text-cinstit-brown font-medium placeholder:text-cinstit-brown/40 focus:outline-none transition-colors",
                      showVariantErrors && variantValidation.invalidName
                        ? "border-red-400 focus:border-red-500"
                        : "border-cinstit-brown/30 focus:border-cinstit-brown",
                    )}
                  />
                  {showVariantErrors && variantValidation.invalidName && (
                    <p className="mt-2 text-sm text-red-600">
                      Numele variantei este obligatoriu.
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label
                    className={cn(
                      "text-sm text-cinstit-brown mb-2 block",
                      "font-anton",
                    )}
                  >
                    Slug Varianta *
                  </label>
                  <input
                    type="text"
                    value={variant.slug}
                    onChange={(e) =>
                      actions.updateVariantSlug(variant.id, e.target.value)
                    }
                    placeholder="generat automat din nume"
                    aria-invalid={showVariantErrors && variantValidation.invalidSlug}
                    className={cn(
                      "w-full px-4 py-3 border-2 rounded-xl bg-cinstit-secondary text-cinstit-brown font-medium placeholder:text-cinstit-brown/40 focus:outline-none transition-colors",
                      showVariantErrors && variantValidation.invalidSlug
                        ? "border-red-400 focus:border-red-500"
                        : "border-cinstit-brown/30 focus:border-cinstit-brown",
                    )}
                  />
                  <p className="mt-2 text-xs text-cinstit-brown/60">
                    {variant.slugEdited
                      ? "Slug editat manual (nu mai urmareste numele)."
                      : "Slug generat automat din nume."}
                  </p>
                  {showVariantErrors && variantValidation.invalidSlug && (
                    <p className="mt-2 text-sm text-red-600">
                      Slug invalid. Foloseste litere mici, cifre si cratime.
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
                    SKU
                  </label>
                  <input
                    type="text"
                    value={variant.sku}
                    onChange={(e) =>
                      actions.updateVariantSku(variant.id, e.target.value)
                    }
                    placeholder="ex: APPL-IP17PM-256-BLK"
                    aria-invalid={showVariantErrors && variantValidation.invalidSku}
                    className={cn(
                      "w-full px-4 py-3 border-2 rounded-xl bg-cinstit-secondary text-cinstit-brown font-medium placeholder:text-cinstit-brown/40 focus:outline-none transition-colors",
                      showVariantErrors && variantValidation.invalidSku
                        ? "border-red-400 focus:border-red-500"
                        : "border-cinstit-brown/30 focus:border-cinstit-brown",
                    )}
                  />
                  <p className="mt-2 text-xs text-cinstit-brown/60">
                    {variant.skuEdited
                      ? "SKU editat manual (nu mai urmareste numele)."
                      : "SKU generat automat din nume."}
                  </p>
                  {showVariantErrors && variantValidation.invalidSku && (
                    <p className="mt-2 text-sm text-red-600">
                      SKU este obligatoriu.
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label
                  className={cn(
                    "text-sm text-cinstit-brown mb-3 block",
                    "font-anton",
                  )}
                >
                  Optiuni
                </label>
                <div className="flex flex-wrap gap-3">
                  <button
                    onClick={() =>
                      actions.updateVariant(variant.id, {
                        isActive: !variant.isActive,
                      })
                    }
                    className={cn(
                      "flex items-center gap-2 px-4 py-2 rounded-full border-2 font-bold transition-all",
                      variant.isActive
                        ? "bg-green-500 border-green-500 text-white"
                        : "bg-white border-cinstit-brown/30 text-cinstit-brown",
                    )}
                  >
                    <Eye className="w-4 h-4" />
                    Activa
                  </button>
                  <button
                    onClick={() =>
                      actions.updateVariant(variant.id, {
                        isNew: !variant.isNew,
                      })
                    }
                    className={cn(
                      "flex items-center gap-2 px-4 py-2 rounded-full border-2 font-bold transition-all",
                      variant.isNew
                        ? "bg-cinstit-blue border-cinstit-blue text-white"
                        : "bg-white border-cinstit-brown/30 text-cinstit-brown",
                    )}
                  >
                    <Sparkles className="w-4 h-4" />
                    Nou
                  </button>
                  <button
                    onClick={() =>
                      actions.updateVariant(variant.id, {
                        isTop: !variant.isTop,
                      })
                    }
                    className={cn(
                      "flex items-center gap-2 px-4 py-2 rounded-full border-2 font-bold transition-all",
                      variant.isTop
                        ? "bg-cinstit-main border-cinstit-main text-cinstit-brown"
                        : "bg-white border-cinstit-brown/30 text-cinstit-brown",
                    )}
                  >
                    <Star className="w-4 h-4" />
                    Top
                  </button>
                </div>
              </div>

              <div>
                <label
                  className={cn(
                    "text-sm text-cinstit-brown mb-2 flex items-center gap-2",
                    "font-anton",
                  )}
                >
                  <Box className="w-4 h-4" />
                  Stoc Initial
                </label>
                <input
                  type="number"
                  value={variant.stock}
                  onChange={(e) =>
                    actions.updateVariant(variant.id, { stock: e.target.value })
                  }
                  placeholder="0"
                  min="0"
                  className="w-full md:w-48 px-4 py-3 border-2 border-cinstit-brown/30 rounded-xl bg-cinstit-secondary text-cinstit-brown font-medium placeholder:text-cinstit-brown/40 focus:outline-none focus:border-cinstit-brown transition-colors"
                />
              </div>

              <div>
                <label
                  className={cn(
                    "text-sm text-cinstit-brown mb-3 flex items-center gap-2",
                    "font-anton",
                  )}
                >
                  <DollarSign className="w-4 h-4" />
                  Preturi *
                </label>
                <div
                  className={cn(
                    "space-y-3",
                    showVariantErrors &&
                      (variantValidation.invalidPriceIds.size > 0 ||
                        variantValidation.duplicatePriceTypes.size > 0) &&
                      "rounded-xl border border-red-300 p-3",
                  )}
                >
                  {variant.prices.map((price) => (
                    <div
                      key={price.id}
                      className="flex flex-wrap items-center gap-3"
                    >
                      <input
                        type="number"
                        value={price.value}
                        onChange={(e) =>
                          actions.updatePrice(variant.id, price.id, {
                            value: e.target.value,
                          })
                        }
                        placeholder="0.00"
                        step="0.01"
                        aria-invalid={
                          showVariantErrors &&
                          variantValidation.invalidPriceIds.has(price.id)
                        }
                        className={cn(
                          "flex-1 min-w-[150px] px-4 py-3 border-2 rounded-xl bg-cinstit-secondary text-cinstit-brown font-medium placeholder:text-cinstit-brown/40 focus:outline-none transition-colors",
                          showVariantErrors &&
                            variantValidation.invalidPriceIds.has(price.id)
                            ? "border-red-400 focus:border-red-500"
                            : "border-cinstit-brown/30 focus:border-cinstit-brown",
                        )}
                      />
                      <select
                        value={price.type}
                        onChange={(e) =>
                          actions.updatePrice(variant.id, price.id, {
                            type: e.target.value as
                              | "standard"
                              | "reducere"
                              | "promo",
                          })
                        }
                        aria-invalid={
                          showVariantErrors &&
                          variantValidation.duplicatePriceTypes.has(price.type)
                        }
                        className={cn(
                          "px-4 py-3 border-2 rounded-xl bg-cinstit-secondary text-cinstit-brown font-medium focus:outline-none transition-colors",
                          showVariantErrors &&
                            variantValidation.duplicatePriceTypes.has(price.type)
                            ? "border-red-400 focus:border-red-500"
                            : "border-cinstit-brown/30 focus:border-cinstit-brown",
                        )}
                      >
                        <option value="standard">Standard</option>
                        <option value="reducere">Reducere</option>
                        <option value="promo">Promo</option>
                      </select>
                      <span className="text-cinstit-brown font-bold">MDL</span>
                      {variant.prices.length > 1 && (
                        <button
                          onClick={() =>
                            actions.removePrice(variant.id, price.id)
                          }
                          className="p-2 text-red-500 hover:bg-red-100 rounded-full transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                  <button
                    onClick={() => actions.addPrice(variant.id)}
                    className="flex items-center gap-2 text-cinstit-brown/70 hover:text-cinstit-brown font-medium transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    Adauga pret
                  </button>
                  {showVariantErrors &&
                    (variantValidation.invalidPriceIds.size > 0 ||
                      variantValidation.duplicatePriceTypes.size > 0) && (
                      <p className="text-sm text-red-600">
                        Verifica preturile: fiecare valoare trebuie sa fie {">"} 0, iar
                        tipurile nu trebuie duplicate.
                      </p>
                    )}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-3">
                  <label
                    className={cn("text-sm text-cinstit-brown block", "font-anton")}
                  >
                    Atribute
                  </label>
                  <button
                    type="button"
                    onClick={() => setAttributeModalVariantId(variant.id)}
                    className="flex items-center gap-2 px-4 py-2 border border-cinstit-brown/30 rounded-full text-cinstit-brown font-semibold hover:bg-cinstit-highlight transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    Asociaza
                  </button>
                </div>
                <div className="space-y-3">
                  {variant.attributes.length === 0 && (
                    <p className="text-sm text-cinstit-brown/60">
                      Nu ai adaugat inca atribute pentru aceasta varianta.
                    </p>
                  )}
                  {variant.attributes.map((attr) => (
                    <div
                      key={attr.attributeId}
                      className="flex items-center justify-between gap-3 p-3 border border-cinstit-brown/20 rounded-xl bg-cinstit-secondary"
                    >
                      <div>
                        <p className="text-xs uppercase tracking-[0.2em] text-cinstit-brown/60">
                          {attr.attributeName}
                        </p>
                        <p className="text-lg text-cinstit-brown font-bold">
                          {attr.value}
                        </p>
                      </div>
                      <button
                        onClick={() =>
                          actions.removeAttribute(variant.id, attr.attributeId)
                        }
                        className="p-2 text-red-500 hover:bg-red-100 rounded-full transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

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
                <div className="space-y-3">
                  {variant.images.map((image) => (
                    <div
                      key={image.id}
                      className="flex flex-wrap items-center gap-3 p-4 bg-cinstit-secondary rounded-xl"
                    >
                      <div className="relative w-20 h-20 bg-gray-200 rounded-lg flex items-center justify-center overflow-hidden border-2 border-cinstit-brown/20">
                        {image.url ? (
                          <img
                            src={image.url}
                            alt={image.alt}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <ImageIcon className="w-8 h-8 text-gray-400" />
                        )}
                      </div>
                      <div className="flex-1 min-w-[200px] space-y-2">
                        <input
                          type="text"
                          value={image.url}
                          onChange={(e) =>
                            actions.updateImage(variant.id, image.id, {
                              url: e.target.value,
                            })
                          }
                          placeholder="URL imagine"
                          className="w-full px-3 py-2 border-2 border-cinstit-brown/30 rounded-lg bg-white text-cinstit-brown text-sm placeholder:text-cinstit-brown/40 focus:outline-none focus:border-cinstit-brown transition-colors"
                        />
                        <input
                          type="text"
                          value={image.alt}
                          onChange={(e) =>
                            actions.updateImage(variant.id, image.id, {
                              alt: e.target.value,
                            })
                          }
                          placeholder="Text alternativ (alt)"
                          className="w-full px-3 py-2 border-2 border-cinstit-brown/30 rounded-lg bg-white text-cinstit-brown text-sm placeholder:text-cinstit-brown/40 focus:outline-none focus:border-cinstit-brown transition-colors"
                        />
                        <div className="flex flex-wrap items-center gap-2">
                          <label className="px-3 py-1.5 border border-cinstit-brown/30 rounded-lg text-xs font-semibold text-cinstit-brown cursor-pointer hover:bg-cinstit-highlight transition-colors">
                            Incarca fisier
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(event) => {
                                const file = event.target.files?.[0];
                                if (!file) return;
                                const input = event.currentTarget;

                                const uploadKey = `${variant.id}:${image.id}`;
                                setUploadError(null);
                                setUploadingImageKey(uploadKey);

                                void (async () => {
                                  try {
                                    const { url } = await uploadImageFile(file, {
                                      folder: "e-cinstit/products/variants",
                                    });
                                    actions.updateImage(variant.id, image.id, {
                                      url,
                                      alt: image.alt || file.name,
                                    });
                                  } catch (error) {
                                    setUploadError(
                                      error instanceof Error
                                        ? error.message
                                        : "Nu s-a putut incarca imaginea.",
                                    );
                                  } finally {
                                    setUploadingImageKey(null);
                                    input.value = "";
                                  }
                                })();
                              }}
                            />
                          </label>
                          {uploadingImageKey === `${variant.id}:${image.id}` && (
                            <span className="text-xs text-cinstit-brown/70">
                              Upload in Cloudinary...
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() =>
                            actions.setPrimaryImage(variant.id, image.id)
                          }
                          className={cn(
                            "px-3 py-1.5 rounded-full text-sm font-bold transition-all",
                            image.isPrimary
                              ? "bg-cinstit-main text-cinstit-brown"
                              : "bg-gray-200 text-gray-600 hover:bg-gray-300",
                          )}
                        >
                          {image.isPrimary
                            ? "Principala"
                            : "Seteaza principala"}
                        </button>
                        <button
                          onClick={() =>
                            actions.removeImage(variant.id, image.id)
                          }
                          className="p-2 text-red-500 hover:bg-red-100 rounded-full transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                  <button
                    onClick={() => actions.addImage(variant.id)}
                    className="flex items-center gap-2 px-4 py-3 border-2 border-dashed border-cinstit-brown/30 rounded-xl text-cinstit-brown/70 hover:border-cinstit-brown hover:text-cinstit-brown transition-colors w-full justify-center font-medium"
                  >
                    <Upload className="w-5 h-5" />
                    Adauga imagine
                  </button>
                  {uploadError && (
                    <p className="text-sm text-red-500">{uploadError}</p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      );
      })}

      <button
        onClick={actions.addVariant}
        className="flex items-center gap-2 px-6 py-4 border-2 border-dashed border-cinstit-brown/30 rounded-2xl text-cinstit-brown/70 hover:border-cinstit-brown hover:text-cinstit-brown transition-colors w-full justify-center font-bold"
      >
        <Plus className="w-5 h-5" strokeWidth={3} />
        <span className={"font-anton"}>Adauga alta varianta</span>
      </button>

      <div className="flex justify-between">
        <button
          onClick={() => actions.setCurrentStep(1)}
          className={cn(
            "flex items-center gap-2 px-8 py-3 rounded-full font-bold bg-cinstit-highlight text-cinstit-brown hover:bg-cinstit-main transition-all duration-200",
            "font-anton",
          )}
        >
          Inapoi
        </button>
        <button
          onClick={() => {
            if (hasStep3Errors) {
              setShowValidationErrors(true);
              const firstInvalid = variantValidations.find(
                (validation) => validation.errors.length > 0,
              );
              if (firstInvalid) actions.setExpandedVariant(firstInvalid.variantId);
              return;
            }

            actions.setCurrentStep(3);
          }}
          className={cn(
            "flex items-center gap-2 px-8 py-3 rounded-full font-bold transition-all duration-200",
            "font-anton",
            hasStep3Errors
              ? "bg-gray-300 text-gray-700 hover:bg-gray-400"
              : "bg-cinstit-brown text-cinstit-secondary hover:bg-cinstit-browndeschis",
          )}
        >
          Continua
        </button>
      </div>

      {showValidationErrors && hasStep3Errors && (
        <p className="text-sm text-red-600">
          Corecteaza campurile marcate cu rosu pentru a merge la pasul urmator.
        </p>
      )}

      {attributeModalVariantId && (
        <WizardAttributeModal
          existingAttributes={
            state.variants.find((item) => item.id === attributeModalVariantId)
              ?.attributes ?? []
          }
          attributeOptions={attributeOptions}
          onClose={() => setAttributeModalVariantId(null)}
          onSubmit={(attribute) => {
            actions.upsertAttribute(attributeModalVariantId, attribute);
            setAttributeModalVariantId(null);
          }}
        />
      )}
    </div>
  );
}

function WizardAttributeModal({
  attributeOptions,
  existingAttributes,
  onClose,
  onSubmit,
}: {
  attributeOptions: {
    id: string;
    name: string;
    slug: string;
    valueType: "text" | "color" | "number" | "boolean";
    isFilterable: boolean;
    isVisible: boolean;
    linkedToSubcategory: boolean;
    values: { id: string; label: string; value: string; slug: string }[];
  }[];
  existingAttributes: VariantAttribute[];
  onClose: () => void;
  onSubmit: (attribute: VariantAttribute) => void;
}) {
  const [attributeSource, setAttributeSource] = useState<"existing" | "new">(
    "existing",
  );
  const [valueSource, setValueSource] = useState<"existing" | "new">(
    "existing",
  );
  const [attributeDisplayMode, setAttributeDisplayMode] = useState<
    "all" | "linked" | "global"
  >("all");
  const [attributeId, setAttributeId] = useState<string>("");
  const [attributeName, setAttributeName] = useState("");
  const [attributeSlug, setAttributeSlug] = useState("");
  const [valueType, setValueType] = useState<
    "text" | "color" | "number" | "boolean"
  >("text");
  const [isFilterable, setIsFilterable] = useState(true);
  const [isVisible, setIsVisible] = useState(true);
  const [valueId, setValueId] = useState<string>("");
  const [valueLabel, setValueLabel] = useState("");
  const [value, setValue] = useState("");
  const [valueSlug, setValueSlug] = useState("");
  const [valueSlugEdited, setValueSlugEdited] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filteredAttributeOptions = useMemo(() => {
    return attributeOptions.filter((option) => {
      if (attributeDisplayMode === "linked") return option.linkedToSubcategory;
      if (attributeDisplayMode === "global") return !option.linkedToSubcategory;
      return true;
    });
  }, [attributeDisplayMode, attributeOptions]);

  const linkedAttributeOptions = filteredAttributeOptions.filter(
    (option) => option.linkedToSubcategory,
  );
  const globalAttributeOptions = filteredAttributeOptions.filter(
    (option) => !option.linkedToSubcategory,
  );

  const currentAttributeOption =
    attributeSource === "existing"
      ? attributeOptions.find((option) => option.id === attributeId)
      : undefined;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-cinstit-secondary rounded-3xl w-full max-w-xl max-h-[90vh] overflow-y-auto border-2 border-cinstit-brown shadow-xl">
        <div className="flex items-center justify-between px-6 py-4 border-b-2 border-cinstit-brown/20 sticky top-0 bg-cinstit-secondary rounded-t-3xl">
          <h3 className="text-xl md:text-2xl text-cinstit-brown font-anton">
            Adauga atribut
          </h3>
          <button
            type="button"
            className="p-2 rounded-full hover:bg-cinstit-brown/10 text-cinstit-brown transition-colors"
            onClick={onClose}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form
          className="p-6 space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            const normalizedAttributeSlug = attributeSlug.trim().toLowerCase();
            const normalizedValueSlug = valueSlug.trim().toLowerCase();
            const existingAttributeIds = new Set(
              existingAttributes
                .filter((attribute) => attribute.attributeSource !== "new")
                .map((attribute) => attribute.attributeId),
            );
            const existingNewSlugs = new Set(
              existingAttributes
                .filter((attribute) => attribute.attributeSource === "new")
                .map((attribute) => (attribute.attributeSlug || "").trim()),
            );

            if (attributeSource === "existing") {
              if (!attributeId) {
                setError("Selecteaza un atribut existent.");
                return;
              }
              if (existingAttributeIds.has(attributeId)) {
                setError("Atributul este deja adaugat la varianta.");
                return;
              }
            } else {
              if (!attributeName.trim() || !normalizedAttributeSlug) {
                setError("Completeaza numele si slug-ul atributului nou.");
                return;
              }
              if (existingNewSlugs.has(normalizedAttributeSlug)) {
                setError("Exista deja un atribut nou cu acelasi slug.");
                return;
              }
            }

            if (valueSource === "existing") {
              if (!valueId) {
                setError("Selecteaza o valoare existenta.");
                return;
              }
            } else {
              if (!valueLabel.trim() || !value.trim() || !normalizedValueSlug) {
                setError("Completeaza nume valoare, valoare concreta si slug.");
                return;
              }
            }

            const selectedAttribute = attributeOptions.find(
              (option) => option.id === attributeId,
            );

            const selectedValue = currentAttributeOption?.values.find(
              (option) => option.id === valueId,
            );

            setError(null);
            const isNewAttribute = attributeSource === "new";

            onSubmit({
              attributeId: isNewAttribute
                ? `new:${normalizedAttributeSlug}`
                : attributeId,
              attributeName: isNewAttribute
                ? attributeName.trim()
                : (selectedAttribute?.name ?? ""),
              attributeSlug: isNewAttribute
                ? normalizedAttributeSlug
                : (selectedAttribute?.slug ?? ""),
              attributeSource,
              valueId: valueSource === "existing" ? valueId : "",
              valueLabel:
                valueSource === "existing"
                  ? selectedValue?.label || ""
                  : valueLabel.trim(),
              value: valueSource === "existing" ? selectedValue?.value || "" : value,
              valueSlug:
                valueSource === "existing"
                  ? selectedValue?.slug || ""
                  : normalizedValueSlug,
              valueSource,
              valueType: isNewAttribute
                ? valueType
                : (selectedAttribute?.valueType ?? "text"),
              isFilterable: isNewAttribute
                ? isFilterable
                : (selectedAttribute?.isFilterable ?? true),
              isVisible: isNewAttribute
                ? isVisible
                : (selectedAttribute?.isVisible ?? true),
            });
          }}
        >
          <p className="text-xs text-cinstit-brown/60">
            Poti folosi atribute globale existente sau crea direct aici atribut si
            valoare. La salvare, atributul se leaga automat la subcategoria
            produsului.
          </p>

          <div className="border border-cinstit-brown/20 rounded-2xl p-4 space-y-3">
            <p className="text-xs uppercase tracking-[0.3em] text-cinstit-brown/60">
              Atribut
            </p>

            <div className="flex gap-4 text-sm flex-wrap">
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  className="accent-cinstit-brown"
                  checked={attributeSource === "existing"}
                  onChange={() => {
                    setAttributeSource("existing");
                    setValueSource("existing");
                  }}
                />
                Foloseste existent
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  className="accent-cinstit-brown"
                  checked={attributeSource === "new"}
                  onChange={() => {
                    setAttributeSource("new");
                    setValueSource("new");
                    setAttributeId("");
                    setValueId("");
                    setValueLabel("");
                    setValue("");
                    setValueSlug("");
                    setValueSlugEdited(false);
                  }}
                />
                Creeaza nou
              </label>
            </div>

            {attributeSource === "existing" ? (
              <div className="space-y-3">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-cinstit-brown/60 mb-2">
                    Afisare
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setAttributeDisplayMode("all")}
                      className={cn(
                        "px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors",
                        attributeDisplayMode === "all"
                          ? "border-cinstit-brown bg-cinstit-main text-cinstit-brown"
                          : "border-cinstit-brown/30 text-cinstit-brown",
                      )}
                    >
                      Toate
                    </button>
                    <button
                      type="button"
                      onClick={() => setAttributeDisplayMode("linked")}
                      className={cn(
                        "px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors",
                        attributeDisplayMode === "linked"
                          ? "border-cinstit-brown bg-cinstit-main text-cinstit-brown"
                          : "border-cinstit-brown/30 text-cinstit-brown",
                      )}
                    >
                      Din subcategorie
                    </button>
                    <button
                      type="button"
                      onClick={() => setAttributeDisplayMode("global")}
                      className={cn(
                        "px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors",
                        attributeDisplayMode === "global"
                          ? "border-cinstit-brown bg-cinstit-main text-cinstit-brown"
                          : "border-cinstit-brown/30 text-cinstit-brown",
                      )}
                    >
                      Globale
                    </button>
                  </div>
                </div>

                <label className="block text-sm font-medium text-cinstit-brown">
                  Selecteaza atribut
                  <select
                    className="mt-1 w-full rounded-xl border-2 border-cinstit-brown/30 bg-white px-4 py-3"
                    value={attributeId}
                    onChange={(e) => {
                      const nextAttributeId = e.target.value;
                      const selected = attributeOptions.find(
                        (item) => item.id === nextAttributeId,
                      );
                      setAttributeId(nextAttributeId);
                      setAttributeName(selected?.name ?? "");
                      setAttributeSlug(selected?.slug ?? "");
                      setValueType(selected?.valueType ?? "text");
                      setIsFilterable(selected?.isFilterable ?? true);
                      setIsVisible(selected?.isVisible ?? true);
                      setValueId("");
                      setValueLabel("");
                      setValue("");
                      setValueSlug("");
                      setValueSlugEdited(false);
                    }}
                  >
                    <option value="">Alege atribut</option>
                    {linkedAttributeOptions.length > 0 && (
                      <optgroup label="Atribute din subcategorie">
                        {linkedAttributeOptions.map((option) => (
                          <option key={option.id} value={option.id}>
                            {option.name}
                          </option>
                        ))}
                      </optgroup>
                    )}
                    {globalAttributeOptions.length > 0 && (
                      <optgroup label="Atribute globale">
                        {globalAttributeOptions.map((option) => (
                          <option key={option.id} value={option.id}>
                            {option.name}
                          </option>
                        ))}
                      </optgroup>
                    )}
                  </select>
                </label>

                {filteredAttributeOptions.length === 0 && (
                  <p className="text-xs text-cinstit-brown/60">
                    Nu exista atribute in acest mod de afisare.
                  </p>
                )}
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-sm font-medium text-cinstit-brown">
                  Nume atribut
                  <input
                    className="mt-1 w-full rounded-xl border-2 border-cinstit-brown/30 bg-white px-4 py-3"
                    value={attributeName}
                    onChange={(e) => setAttributeName(e.target.value)}
                  />
                </label>

                <label className="block text-sm font-medium text-cinstit-brown">
                  Slug atribut
                  <input
                    className="mt-1 w-full rounded-xl border-2 border-cinstit-brown/30 bg-white px-4 py-3"
                    value={attributeSlug}
                    onChange={(e) => setAttributeSlug(e.target.value)}
                    onBlur={() => {
                      if (!attributeSlug.trim() && attributeName.trim()) {
                        setAttributeSlug(generateSlug(attributeName.trim()));
                      }
                    }}
                  />
                </label>

                <label className="block text-sm font-medium text-cinstit-brown">
                  Tip valoare
                  <select
                    className="mt-1 w-full rounded-xl border-2 border-cinstit-brown/30 bg-white px-4 py-3"
                    value={valueType}
                    onChange={(e) =>
                      setValueType(
                        e.target.value as "text" | "color" | "number" | "boolean",
                      )
                    }
                  >
                    <option value="text">Text</option>
                    <option value="color">Color</option>
                    <option value="number">Number</option>
                    <option value="boolean">Boolean</option>
                  </select>
                </label>

                <div className="sm:col-span-2 flex gap-6 flex-wrap">
                  <label className="flex items-center gap-2 text-sm text-cinstit-brown">
                    <input
                      type="checkbox"
                      className="accent-cinstit-brown"
                      checked={isFilterable}
                      onChange={(e) => setIsFilterable(e.target.checked)}
                    />
                    Filtrabil
                  </label>
                  <label className="flex items-center gap-2 text-sm text-cinstit-brown">
                    <input
                      type="checkbox"
                      className="accent-cinstit-brown"
                      checked={isVisible}
                      onChange={(e) => setIsVisible(e.target.checked)}
                    />
                    Vizibil
                  </label>
                </div>
              </div>
            )}
          </div>

          <div className="border border-cinstit-brown/20 rounded-2xl p-4 space-y-3">
            <p className="text-xs uppercase tracking-[0.3em] text-cinstit-brown/60">
              Valoare
            </p>

            <div className="flex gap-4 text-sm flex-wrap">
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  className="accent-cinstit-brown"
                  checked={valueSource === "existing"}
                  onChange={() => setValueSource("existing")}
                  disabled={!currentAttributeOption}
                />
                Foloseste existenta
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  className="accent-cinstit-brown"
                  checked={valueSource === "new"}
                  onChange={() => {
                    setValueSource("new");
                    setValueId("");
                    setValueLabel("");
                    setValue("");
                    setValueSlug("");
                    setValueSlugEdited(false);
                  }}
                />
                Creeaza noua
              </label>
            </div>

            {valueSource === "existing" && currentAttributeOption ? (
              <label className="block text-sm font-medium text-cinstit-brown">
                Selecteaza valoare
                <select
                  className="mt-1 w-full rounded-xl border-2 border-cinstit-brown/30 bg-white px-4 py-3"
                  value={valueId}
                  onChange={(e) => {
                    const nextValueId = e.target.value;
                    const selected = currentAttributeOption.values.find(
                      (item) => item.id === nextValueId,
                    );
                    setValueId(nextValueId);
                    setValueLabel(selected?.label ?? "");
                    setValue(selected?.value ?? "");
                    setValueSlug(selected?.slug ?? "");
                    setValueSlugEdited(true);
                  }}
                >
                  <option value="">Alege valoare</option>
                  {currentAttributeOption.values.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.label === option.value
                        ? option.value
                        : `${option.label} (${option.value})`}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="block text-sm font-medium text-cinstit-brown">
                  Nume valoare
                  <input
                    className="mt-1 w-full rounded-xl border-2 border-cinstit-brown/30 bg-white px-4 py-3"
                    value={valueLabel}
                    onChange={(e) => {
                      const nextLabel = e.target.value;
                      setValueLabel(nextLabel);
                      if (!valueSlugEdited) {
                        setValueSlug(
                          generateSlug(`${nextLabel.trim()} ${value.trim()}`),
                        );
                      }
                    }}
                  />
                </label>
                <label className="block text-sm font-medium text-cinstit-brown">
                  Valoare concreta
                  <input
                    className="mt-1 w-full rounded-xl border-2 border-cinstit-brown/30 bg-white px-4 py-3"
                    value={value}
                    onChange={(e) => {
                      const nextValue = e.target.value;
                      setValue(nextValue);
                      if (!valueSlugEdited) {
                        setValueSlug(
                          generateSlug(`${valueLabel.trim()} ${nextValue.trim()}`),
                        );
                      }
                    }}
                  />
                </label>
                <label className="block text-sm font-medium text-cinstit-brown">
                  Slug valoare
                  <input
                    className="mt-1 w-full rounded-xl border-2 border-cinstit-brown/30 bg-white px-4 py-3"
                    value={valueSlug}
                    onChange={(e) => {
                      setValueSlug(e.target.value);
                      setValueSlugEdited(true);
                    }}
                    onBlur={() => {
                      if (!valueSlug.trim()) {
                        setValueSlug(
                          generateSlug(`${valueLabel.trim()} ${value.trim()}`),
                        );
                        setValueSlugEdited(false);
                      }
                    }}
                  />
                </label>
              </div>
            )}
          </div>

          {error && <p className="text-sm text-red-500">{error}</p>}

          <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 border-t-2 border-cinstit-brown/20 pt-4">
            <button
              type="button"
              className="px-6 py-2.5 rounded-full font-bold bg-cinstit-highlight text-cinstit-brown hover:bg-cinstit-main transition-colors"
              onClick={onClose}
            >
              Anuleaza
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-full font-bold bg-cinstit-brown text-cinstit-secondary hover:bg-cinstit-browndeschis transition-colors"
            >
              Salveaza
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
