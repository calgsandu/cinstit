"use client";

import { useMemo, useState } from "react";
import {
  Tag,
  Trash2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Plus,
  Sparkles,
  Star,
  Eye,
  DollarSign,
  Box,
  Image as ImageIcon,
  Upload,
  Pencil,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { AccessibleDialog } from "@/components/admin/AccessibleDialog";
import { AdminDropdown } from "@/components/admin/AdminDropdown";
import {
  adminInputClass,
  adminPrimaryButtonClass,
  adminSecondaryButtonClass,
} from "@/components/admin/admin-ui";
import { useAddProductWizard } from "@/features/admin-products/components/add/AddProductWizardContext";
import { importImageFromUrl, uploadImageFile } from "@/lib/client/upload-image";
import { generateVariantImageAlt } from "@/features/admin-products/utils";
import { generateSlug } from "@/features/admin-products/utils";
import type { VariantAttribute } from "@/features/admin-products/types";
import { useAttributeOptionState } from "@/lib/hooks/useAttributeOptionState";

type AttributeModalTarget =
  | { scope: "common"; attribute?: VariantAttribute }
  | { scope: "variant"; variantId: string; attribute?: VariantAttribute };

export function StepVariants() {
  const { state, actions } = useAddProductWizard();
  const attributeOptions = actions.getAllowedAttributes();
  const priceTypeOptions: Array<{
    value: "standard" | "reducere" | "promo";
    label: string;
  }> = [
    { value: "standard", label: "Standard" },
    { value: "reducere", label: "Reducere" },
    { value: "promo", label: "Promo" },
  ];
  const [uploadingImageKey, setUploadingImageKey] = useState<string | null>(
    null,
  );
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [attributeModalTarget, setAttributeModalTarget] =
    useState<AttributeModalTarget | null>(null);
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
    <div className="space-y-4 md:space-y-6">
      <div className="rounded-2xl border-2 border-cinstit-brown/20 bg-white p-4 md:p-6">
        <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className={cn("text-sm text-cinstit-brown", "font-anton")}>
              Atribute comune
            </p>
            <p className="text-xs text-cinstit-brown/70">
              Se aplica automat pe toate variantele, apoi pot fi editate separat.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAttributeModalTarget({ scope: "common" })}
            className="w-fit flex items-center gap-2 px-4 py-2 border border-cinstit-brown/30 rounded-full text-cinstit-brown font-semibold hover:bg-cinstit-highlight transition-colors"
          >
            <Plus className="w-4 h-4" />
            Adauga atribut comun
          </button>
        </div>
        <div className="space-y-3">
          {state.commonAttributes.length === 0 && (
            <p className="text-sm text-cinstit-brown/60">
              Nu ai adaugat inca atribute comune.
            </p>
          )}
          {state.commonAttributes.map((attribute) => (
            <div
              key={attribute.attributeId}
              className="flex items-center justify-between gap-3 p-3 border border-cinstit-brown/20 rounded-xl bg-cinstit-secondary"
            >
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-cinstit-brown/60">
                  {attribute.attributeName}
                </p>
                <p className="text-lg text-cinstit-brown font-bold">
                  {attribute.value}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setAttributeModalTarget({
                      scope: "common",
                      attribute,
                    })
                  }
                  className="p-2 text-cinstit-brown hover:bg-cinstit-main rounded-full transition-colors"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => actions.removeCommonAttribute(attribute.attributeId)}
                  className="p-2 text-red-500 hover:bg-red-100 rounded-full transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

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
              "w-full flex items-center justify-between px-4 md:px-6 py-3 md:py-4 transition-colors",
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
              className="flex items-center justify-between gap-2 md:gap-3 flex-1 text-left"
            >
              <div className="flex items-center gap-2 md:gap-3 min-w-0">
                <Tag className="w-4 h-4 md:w-5 md:h-5 shrink-0" strokeWidth={2.5} />
                <span className={cn("text-base md:text-lg leading-tight break-words", "font-anton")}>
                  {variant.name?.trim()
                    ? variant.name
                    : `Varianta ${index + 1}`}
                </span>
              </div>
              <ChevronDown
                className={cn(
                  "w-4 h-4 md:w-5 md:h-5 transition-transform shrink-0",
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
            <div className="p-4 md:p-6 space-y-5 md:space-y-6">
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
                <div className="flex flex-wrap gap-2.5 md:gap-3 justify-center md:justify-start">
                  <button
                    onClick={() =>
                      actions.updateVariant(variant.id, {
                        isActive: !variant.isActive,
                      })
                    }
                    className={cn(
                      "w-full sm:w-auto min-w-[132px] md:min-w-0 justify-center flex items-center gap-1.5 md:gap-2 px-3 md:px-4 py-1.5 md:py-2 rounded-full border-2 font-bold transition-all text-base md:text-lg",
                      variant.isActive
                        ? "bg-green-500 border-green-500 text-white"
                        : "bg-white border-cinstit-brown/30 text-cinstit-brown",
                    )}
                  >
                    <Eye className="w-3.5 h-3.5 md:w-4 md:h-4" />
                    Activa
                  </button>
                  <button
                    onClick={() =>
                      actions.updateVariant(variant.id, {
                        isNew: !variant.isNew,
                      })
                    }
                    className={cn(
                      "w-full sm:w-auto min-w-[132px] md:min-w-0 justify-center flex items-center gap-1.5 md:gap-2 px-3 md:px-4 py-1.5 md:py-2 rounded-full border-2 font-bold transition-all text-base md:text-lg",
                      variant.isNew
                        ? "bg-cinstit-blue border-cinstit-blue text-white"
                        : "bg-white border-cinstit-brown/30 text-cinstit-brown",
                    )}
                  >
                    <Sparkles className="w-3.5 h-3.5 md:w-4 md:h-4" />
                    Nou
                  </button>
                  <button
                    onClick={() =>
                      actions.updateVariant(variant.id, {
                        isTop: !variant.isTop,
                      })
                    }
                    className={cn(
                      "w-full sm:w-auto min-w-[132px] md:min-w-0 justify-center flex items-center gap-1.5 md:gap-2 px-3 md:px-4 py-1.5 md:py-2 rounded-full border-2 font-bold transition-all text-base md:text-lg",
                      variant.isTop
                        ? "bg-cinstit-main border-cinstit-main text-cinstit-brown"
                        : "bg-white border-cinstit-brown/30 text-cinstit-brown",
                    )}
                  >
                    <Star className="w-3.5 h-3.5 md:w-4 md:h-4" />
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
                      className="flex flex-col md:flex-row md:items-center gap-2.5 md:gap-3"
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
                          "w-full md:flex-1 md:min-w-[150px] px-4 py-3 border-2 rounded-xl bg-cinstit-secondary text-cinstit-brown font-medium placeholder:text-cinstit-brown/40 focus:outline-none transition-colors",
                          showVariantErrors &&
                            variantValidation.invalidPriceIds.has(price.id)
                            ? "border-red-400 focus:border-red-500"
                            : "border-cinstit-brown/30 focus:border-cinstit-brown",
                        )}
                      />
                      <div className="w-full md:min-w-[190px] md:w-auto">
                        <AdminDropdown
                          value={price.type}
                          onChange={(value) =>
                            actions.updatePrice(variant.id, price.id, {
                              type: value as "standard" | "reducere" | "promo",
                            })
                          }
                          options={priceTypeOptions}
                          buttonClassName={cn(
                            showVariantErrors &&
                              variantValidation.duplicatePriceTypes.has(price.type) &&
                              "border-red-400 focus:border-red-500",
                          )}
                        />
                      </div>
                      <span className="text-cinstit-brown/90 font-bold text-sm md:text-base self-end md:self-auto">
                        MDL
                      </span>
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
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
                  <label
                    className={cn("text-sm text-cinstit-brown block", "font-anton")}
                  >
                    Atribute
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setAttributeModalTarget({
                        scope: "variant",
                        variantId: variant.id,
                      })
                    }
                    className="w-fit flex items-center gap-2 px-4 py-2 border border-cinstit-brown/30 rounded-full text-cinstit-brown font-semibold hover:bg-cinstit-highlight transition-colors"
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
                        {attr.isCommon && (
                          <p className="text-xs text-cinstit-brown/60">
                            Atribut comun
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setAttributeModalTarget({
                              scope: "variant",
                              variantId: variant.id,
                              attribute: attr,
                            })
                          }
                          className="p-2 text-cinstit-brown hover:bg-cinstit-main rounded-full transition-colors"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() =>
                            actions.removeAttribute(variant.id, attr.attributeId)
                          }
                          className="p-2 text-red-500 hover:bg-red-100 rounded-full transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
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
                      className="flex flex-col sm:flex-row sm:items-center gap-3 p-3 md:p-4 bg-cinstit-secondary rounded-xl"
                    >
                      <div className="relative w-20 h-20 self-center sm:self-auto bg-gray-200 rounded-lg flex items-center justify-center overflow-hidden border-2 border-cinstit-brown/20">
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
                      <div className="w-full sm:flex-1 sm:min-w-[200px] space-y-2">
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
                          <button
                            type="button"
                            disabled={
                              uploadingImageKey === `${variant.id}:${image.id}` ||
                              !image.url.trim()
                            }
                            className="px-3 py-1.5 border border-cinstit-brown/30 rounded-lg text-xs font-semibold text-cinstit-brown hover:bg-cinstit-highlight transition-colors disabled:opacity-60"
                            onClick={() => {
                              const uploadKey = `${variant.id}:${image.id}`;
                              setUploadError(null);
                              setUploadingImageKey(uploadKey);

                              void (async () => {
                                try {
                                  const { url } = await importImageFromUrl(image.url, {
                                    folder: "e-cinstit/products/variants",
                                  });
                                  const imageIndex =
                                    variant.images.findIndex(
                                      (variantImage) => variantImage.id === image.id,
                                    ) + 1;
                                  actions.updateImage(variant.id, image.id, {
                                    url,
                                    alt: image.alt.trim()
                                      ? image.alt
                                      : generateVariantImageAlt(
                                          variant.slug || variant.name,
                                          imageIndex > 0 ? imageIndex : 1,
                                        ),
                                  });
                                } catch (error) {
                                  setUploadError(
                                    error instanceof Error
                                      ? error.message
                                      : "Nu s-a putut importa imaginea din URL.",
                                  );
                                } finally {
                                  setUploadingImageKey(null);
                                }
                              })();
                            }}
                          >
                            Importa URL
                          </button>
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
                                    const imageIndex =
                                      variant.images.findIndex(
                                        (variantImage) => variantImage.id === image.id,
                                      ) + 1;
                                    actions.updateImage(variant.id, image.id, {
                                      url,
                                      alt: generateVariantImageAlt(
                                        variant.slug || variant.name,
                                        imageIndex > 0 ? imageIndex : 1,
                                      ),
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
                      <div className="w-full sm:w-auto flex items-center justify-between sm:justify-start gap-2">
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
        className="flex items-center gap-1.5 md:gap-2 px-4 md:px-6 py-3 md:py-4 border-2 border-dashed border-cinstit-brown/30 rounded-2xl text-cinstit-brown/70 hover:border-cinstit-brown hover:text-cinstit-brown transition-colors w-full justify-center font-bold text-base md:text-lg"
      >
        <Plus className="w-4 h-4 md:w-5 md:h-5" strokeWidth={3} />
        <span className={"font-anton"}>Adauga alta varianta</span>
      </button>

      <div className="flex justify-between">
        <button
          onClick={() => actions.setCurrentStep(1)}
          className={cn(
            "flex items-center gap-1.5 md:gap-2 px-5 md:px-8 py-2.5 md:py-3 rounded-full font-bold bg-cinstit-highlight text-cinstit-brown hover:bg-cinstit-main transition-all duration-200 text-base md:text-lg",
            "font-anton",
          )}
        >
          <ChevronLeft className="w-4 h-4 md:w-5 md:h-5" strokeWidth={3} />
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
            "flex items-center gap-1.5 md:gap-2 px-5 md:px-8 py-2.5 md:py-3 rounded-full font-bold transition-all duration-200 text-base md:text-lg",
            "font-anton",
            hasStep3Errors
              ? "bg-gray-300 text-gray-700 hover:bg-gray-400"
              : "bg-cinstit-brown text-cinstit-secondary hover:bg-cinstit-browndeschis",
          )}
        >
          Continua
          <ChevronRight className="w-4 h-4 md:w-5 md:h-5" strokeWidth={3} />
        </button>
      </div>

      {showValidationErrors && hasStep3Errors && (
        <p className="text-sm text-red-600">
          Corecteaza campurile marcate cu rosu pentru a merge la pasul urmator.
        </p>
      )}

      {attributeModalTarget && (
        <WizardAttributeModal
          existingAttributes={
            attributeModalTarget.scope === "common"
              ? state.commonAttributes
              : (state.variants.find(
                  (item) => item.id === attributeModalTarget.variantId,
                )?.attributes ?? [])
          }
          initialAttribute={attributeModalTarget.attribute}
          attributeOptions={attributeOptions}
          onClose={() => setAttributeModalTarget(null)}
          onSubmit={(attribute) => {
            if (attributeModalTarget.scope === "common") {
              actions.upsertCommonAttribute(attribute);
            } else {
              actions.upsertAttribute(attributeModalTarget.variantId, attribute);
            }
            setAttributeModalTarget(null);
          }}
        />
      )}
    </div>
  );
}

function WizardAttributeModal({
  attributeOptions,
  existingAttributes,
  initialAttribute,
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
  initialAttribute?: VariantAttribute;
  onClose: () => void;
  onSubmit: (attribute: VariantAttribute) => void;
}) {
  const {
    attributeSource,
    setAttributeSource,
    valueSource,
    setValueSource,
    attributeDisplayMode,
    setAttributeDisplayMode,
    filteredAttributeOptions,
    linkedAttributeOptions,
    globalAttributeOptions,
  } = useAttributeOptionState(attributeOptions, {
    initialAttributeSource: initialAttribute?.attributeSource ?? "existing",
    initialValueSource: initialAttribute?.valueSource ?? "existing",
  });
  const [attributeId, setAttributeId] = useState<string>(
    initialAttribute?.attributeSource === "existing"
      ? initialAttribute.attributeId
      : "",
  );
  const [attributeName, setAttributeName] = useState(
    initialAttribute?.attributeName || "",
  );
  const [attributeSlug, setAttributeSlug] = useState(
    initialAttribute?.attributeSlug || "",
  );
  const [valueType, setValueType] = useState<
    "text" | "color" | "number" | "boolean"
  >(initialAttribute?.valueType ?? "text");
  const [isFilterable, setIsFilterable] = useState(
    initialAttribute?.isFilterable ?? true,
  );
  const [isVisible, setIsVisible] = useState(initialAttribute?.isVisible ?? true);
  const [valueId, setValueId] = useState<string>(initialAttribute?.valueId || "");
  const [valueLabel, setValueLabel] = useState(initialAttribute?.valueLabel || "");
  const [value, setValue] = useState(initialAttribute?.value || "");
  const [valueSlug, setValueSlug] = useState(initialAttribute?.valueSlug || "");
  const [valueSlugEdited, setValueSlugEdited] = useState(
    Boolean(initialAttribute?.valueSlug),
  );
  const [error, setError] = useState<string | null>(null);
  const isEditing = !!initialAttribute;

  const currentAttributeOption =
    attributeSource === "existing"
      ? attributeOptions.find((option) => option.id === attributeId)
      : undefined;
  const dialogTitle = isEditing ? "Editeaza atribut" : "Adauga atribut";

  return (
    <AccessibleDialog
      title={dialogTitle}
      onClose={onClose}
      titleClassName={cn("text-2xl", "font-anton")}
      panelClassName="max-w-2xl overflow-hidden"
    >
        <form
          className="flex max-h-[min(88vh,48rem)] flex-col"
          onSubmit={(e) => {
            e.preventDefault();
            const normalizedAttributeSlug = attributeSlug.trim().toLowerCase();
            const normalizedValueSlug = valueSlug.trim().toLowerCase();
            const existingAttributeIds = new Set(
              existingAttributes
                .filter((attribute) => attribute.attributeSource !== "new")
                .filter(
                  (attribute) =>
                    !isEditing ||
                    attribute.attributeId !== initialAttribute?.attributeId,
                )
                .map((attribute) => attribute.attributeId),
            );
            const existingNewSlugs = new Set(
              existingAttributes
                .filter((attribute) => attribute.attributeSource === "new")
                .filter(
                  (attribute) =>
                    !isEditing ||
                    (attribute.attributeSlug || "").trim() !==
                      (initialAttribute?.attributeSlug || "").trim(),
                )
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
          <div className="space-y-4 overflow-y-auto p-6">
            <p className="text-sm leading-6 text-cinstit-browndeschis/82">
              Poti folosi atribute globale existente sau crea direct aici atribut si
              valoare. La salvare, atributul se leaga automat la subcategoria
              produsului.
            </p>

            <div className="space-y-3 rounded-[1.6rem] border border-cinstit-brown/14 bg-cinstit-highlight/32 p-4">
              <p className="text-xs uppercase tracking-[0.3em] text-cinstit-brown/60">
                Atribut
              </p>

              <div className="flex flex-wrap gap-4 text-sm text-cinstit-brown">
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
                    <p className="mb-2 text-xs uppercase tracking-[0.2em] text-cinstit-brown/60">
                      Afisare
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setAttributeDisplayMode("all")}
                        className={cn(
                          "rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
                          attributeDisplayMode === "all"
                            ? "border-cinstit-brown bg-cinstit-main text-cinstit-brown"
                            : "border-cinstit-brown/20 bg-white text-cinstit-brown hover:bg-cinstit-highlight/40",
                        )}
                      >
                        Toate
                      </button>
                      <button
                        type="button"
                        onClick={() => setAttributeDisplayMode("linked")}
                        className={cn(
                          "rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
                          attributeDisplayMode === "linked"
                            ? "border-cinstit-brown bg-cinstit-main text-cinstit-brown"
                            : "border-cinstit-brown/20 bg-white text-cinstit-brown hover:bg-cinstit-highlight/40",
                        )}
                      >
                        Din subcategorie
                      </button>
                      <button
                        type="button"
                        onClick={() => setAttributeDisplayMode("global")}
                        className={cn(
                          "rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
                          attributeDisplayMode === "global"
                            ? "border-cinstit-brown bg-cinstit-main text-cinstit-brown"
                            : "border-cinstit-brown/20 bg-white text-cinstit-brown hover:bg-cinstit-highlight/40",
                        )}
                      >
                        Globale
                      </button>
                    </div>
                  </div>

                  <label className="block text-sm font-semibold text-cinstit-brown/88">
                    Selecteaza atribut
                    <div className="mt-1">
                      <AdminDropdown
                        value={attributeId}
                        onChange={(nextAttributeId) => {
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
                        options={[
                          { value: "", label: "Alege atribut" },
                          ...linkedAttributeOptions.map((option) => ({
                            value: option.id,
                            label: option.name,
                            group: "Atribute din subcategorie",
                          })),
                          ...globalAttributeOptions.map((option) => ({
                            value: option.id,
                            label: option.name,
                            group: "Atribute globale",
                          })),
                        ]}
                        placeholder="Alege atribut"
                        buttonClassName="bg-white"
                      />
                    </div>
                  </label>

                  {filteredAttributeOptions.length === 0 && (
                    <p className="text-xs text-cinstit-brown/60">
                      Nu exista atribute in acest mod de afisare.
                    </p>
                  )}
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-sm font-semibold text-cinstit-brown/88">
                    Nume atribut
                    <input
                      className={adminInputClass}
                      value={attributeName}
                      onChange={(e) => setAttributeName(e.target.value)}
                    />
                  </label>

                  <label className="block text-sm font-semibold text-cinstit-brown/88">
                    Slug atribut
                    <input
                      className={cn(adminInputClass, "font-mono")}
                      value={attributeSlug}
                      onChange={(e) => setAttributeSlug(e.target.value)}
                      onBlur={() => {
                        if (!attributeSlug.trim() && attributeName.trim()) {
                          setAttributeSlug(generateSlug(attributeName.trim()));
                        }
                      }}
                    />
                  </label>

                  <label className="block text-sm font-semibold text-cinstit-brown/88">
                    Tip valoare
                    <div className="mt-1">
                      <AdminDropdown
                        value={valueType}
                        onChange={(value) =>
                          setValueType(
                            value as "text" | "color" | "number" | "boolean",
                          )
                        }
                        options={[
                          { value: "text", label: "Text" },
                          { value: "color", label: "Color" },
                          { value: "number", label: "Number" },
                          { value: "boolean", label: "Boolean" },
                        ]}
                        buttonClassName="bg-white"
                      />
                    </div>
                  </label>

                  <div className="flex flex-wrap gap-6 sm:col-span-2">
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

            <div className="space-y-3 rounded-[1.6rem] border border-cinstit-brown/14 bg-cinstit-highlight/32 p-4">
              <p className="text-xs uppercase tracking-[0.3em] text-cinstit-brown/60">
                Valoare
              </p>

              <div className="flex flex-wrap gap-4 text-sm text-cinstit-brown">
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
                <label className="block text-sm font-semibold text-cinstit-brown/88">
                  Selecteaza valoare
                  <div className="mt-1">
                    <AdminDropdown
                      value={valueId}
                      onChange={(nextValueId) => {
                        const selected = currentAttributeOption.values.find(
                          (item) => item.id === nextValueId,
                        );
                        setValueId(nextValueId);
                        setValueLabel(selected?.label ?? "");
                        setValue(selected?.value ?? "");
                        setValueSlug(selected?.slug ?? "");
                        setValueSlugEdited(true);
                      }}
                      options={[
                        { value: "", label: "Alege valoare" },
                        ...currentAttributeOption.values.map((option) => ({
                          value: option.id,
                          label:
                            option.label === option.value
                              ? option.value
                              : `${option.label} (${option.value})`,
                        })),
                      ]}
                      placeholder="Alege valoare"
                      buttonClassName="bg-white"
                    />
                  </div>
                </label>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-sm font-semibold text-cinstit-brown/88 sm:col-span-2">
                    Eticheta valoare *
                    <input
                      className={adminInputClass}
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
                  <label className="block text-sm font-semibold text-cinstit-brown/88">
                    Valoare concreta *
                    <input
                      className={adminInputClass}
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
                  <label className="block text-sm font-semibold text-cinstit-brown/88">
                    Slug valoare *
                    <input
                      className={cn(adminInputClass, "font-mono")}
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

            {error && <p className="text-sm text-red-600">{error}</p>}
          </div>

          <div className="flex flex-col-reverse gap-3 border-t-2 border-cinstit-brown/20 bg-cinstit-secondary px-6 py-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              className={adminSecondaryButtonClass}
              onClick={onClose}
            >
              Anuleaza
            </button>
            <button type="submit" className={adminPrimaryButtonClass}>
              {isEditing ? "Actualizeaza" : "Salveaza"}
            </button>
          </div>
        </form>
    </AccessibleDialog>
  );
}
