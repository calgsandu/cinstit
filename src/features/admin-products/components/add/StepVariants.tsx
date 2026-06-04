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
  Pencil,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { AdminDropdown } from "@/components/admin/AdminDropdown";
import { useAddProductWizard } from "@/features/admin-products/components/add/AddProductWizardContext";
import { VariantImageManager } from "@/features/admin-products/components/shared/VariantImageManager";
import { VariantAttributeDialog } from "@/features/admin-products/components/shared/VariantAttributeDialog";
import {
  formatVariantAttributeValueDisplay,
  isHexColorValue,
} from "@/features/admin-products/utils";
import type { VariantAttribute } from "@/features/admin-products/types";
import {
  VARIANT_NAME_MAX_LENGTH,
  VARIANT_SKU_MAX_LENGTH,
  VARIANT_SLUG_MAX_LENGTH,
} from "@/features/admin-products/validation";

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
      if (variant.name.trim().length > VARIANT_NAME_MAX_LENGTH) {
        errors.push(
          `Numele variantei depaseste limita de ${VARIANT_NAME_MAX_LENGTH} caractere.`,
        );
      }
      if (!slugPattern.test(variant.slug.trim())) {
        errors.push("Slug-ul variantei este invalid (litere mici, cifre, cratime).");
      }
      if (variant.slug.trim().length > VARIANT_SLUG_MAX_LENGTH) {
        errors.push(
          `Slug-ul variantei depaseste limita de ${VARIANT_SLUG_MAX_LENGTH} caractere.`,
        );
      }
      if (!variant.sku.trim()) errors.push("SKU este obligatoriu.");
      if (variant.sku.trim().length > VARIANT_SKU_MAX_LENGTH) {
        errors.push(`SKU depaseste limita de ${VARIANT_SKU_MAX_LENGTH} caractere.`);
      }
      if (variant.prices.length === 0) errors.push("Adauga cel putin un pret.");
      if (duplicatePriceTypes.size > 0) errors.push("Tipurile de pret trebuie sa fie unice.");
      if (invalidPriceIds.size > 0) errors.push("Toate preturile trebuie sa fie mai mari ca 0.");

      return {
        variantId: variant.id,
        variantLabel: variant.name?.trim() ? variant.name : `Varianta ${index + 1}`,
        errors,
        invalidName:
          !variant.name.trim() ||
          variant.name.trim().length > VARIANT_NAME_MAX_LENGTH,
        invalidSlug:
          !slugPattern.test(variant.slug.trim()) ||
          variant.slug.trim().length > VARIANT_SLUG_MAX_LENGTH,
        invalidSku:
          !variant.sku.trim() ||
          variant.sku.trim().length > VARIANT_SKU_MAX_LENGTH,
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
                  {formatVariantAttributeValueDisplay(
                    attribute.value,
                    attribute.valueLabel,
                  )}
                </p>
                {isHexColorValue(attribute.value) ? (
                  <span
                    className="mt-2 inline-flex h-5 w-5 rounded-full border border-cinstit-brown/20"
                    style={{ backgroundColor: attribute.value }}
                    aria-label={`Previzualizare culoare ${attribute.valueLabel || attribute.value}`}
                    title={attribute.valueLabel || attribute.value}
                  />
                ) : null}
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
                    maxLength={VARIANT_NAME_MAX_LENGTH}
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
                      {!variant.name.trim()
                        ? "Numele variantei este obligatoriu."
                        : `Numele variantei depaseste limita de ${VARIANT_NAME_MAX_LENGTH} caractere.`}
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
                    maxLength={VARIANT_SLUG_MAX_LENGTH}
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
                      {variant.slug.trim().length > VARIANT_SLUG_MAX_LENGTH
                        ? `Slug-ul depaseste limita de ${VARIANT_SLUG_MAX_LENGTH} caractere.`
                        : "Slug invalid. Foloseste litere mici, cifre si cratime."}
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
                    maxLength={VARIANT_SKU_MAX_LENGTH}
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
                      {!variant.sku.trim()
                        ? "SKU este obligatoriu."
                        : `SKU-ul depaseste limita de ${VARIANT_SKU_MAX_LENGTH} caractere.`}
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
                          {formatVariantAttributeValueDisplay(
                            attr.value,
                            attr.valueLabel,
                          )}
                        </p>
                        {isHexColorValue(attr.value) ? (
                          <span
                            className="mt-2 inline-flex h-5 w-5 rounded-full border border-cinstit-brown/20"
                            style={{ backgroundColor: attr.value }}
                            aria-label={`Previzualizare culoare ${attr.valueLabel || attr.value}`}
                            title={attr.valueLabel || attr.value}
                          />
                        ) : null}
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
                <VariantImageManager
                  images={variant.images}
                  variantName={variant.name}
                  variantSlug={variant.slug}
                  copySources={state.variants
                    .filter(
                      (other) =>
                        other.id !== variant.id && other.images.length > 0,
                    )
                    .map((other) => ({
                      id: other.id,
                      label: other.name || other.slug || "Varianta",
                      images: other.images,
                    }))}
                  onAddMany={(uploaded) =>
                    actions.addImagesMany(variant.id, uploaded)
                  }
                  onUpdate={(imageId, updates) =>
                    actions.updateImage(variant.id, imageId, updates)
                  }
                  onRemove={(imageId) =>
                    actions.removeImage(variant.id, imageId)
                  }
                  onSetPrimary={(imageId) =>
                    actions.setPrimaryImage(variant.id, imageId)
                  }
                  onCopyFrom={(sourceVariantId) =>
                    actions.copyImagesFromVariant(variant.id, sourceVariantId)
                  }
                />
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
          Înapoi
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
        <VariantAttributeDialog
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
