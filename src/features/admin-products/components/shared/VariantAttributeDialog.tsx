"use client";

import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { AccessibleDialog } from "@/components/admin/AccessibleDialog";
import { AdminDropdown } from "@/components/admin/AdminDropdown";
import {
  adminInputClass,
  adminPrimaryButtonClass,
  adminSecondaryButtonClass,
} from "@/components/admin/admin-ui";
import { useAttributeOptionState } from "@/lib/hooks/useAttributeOptionState";
import { normalizeSlugInput } from "@/lib/utils/slug";
import {
  generateAttributeSlug,
  generateAttributeValueSlug,
} from "@/features/admin-products/utils";
import type {
  VariantAttribute,
  VariantAttributeOption,
} from "@/features/admin-products/types";
import {
  ATTRIBUTE_NAME_MAX_LENGTH,
  ATTRIBUTE_SLUG_MAX_LENGTH,
  ATTRIBUTE_VALUE_LABEL_MAX_LENGTH,
  ATTRIBUTE_VALUE_MAX_LENGTH,
} from "@/features/admin-products/validation";

type VariantAttributeDialogProps = {
  attributeOptions: VariantAttributeOption[];
  existingAttributes: VariantAttribute[];
  initialAttribute?: VariantAttribute;
  isSubmitting?: boolean;
  onClose: () => void;
  onSubmit: (attribute: VariantAttribute) => void;
};

const valueTypeOptions = [
  { value: "text", label: "Text" },
  { value: "color", label: "Color" },
  { value: "number", label: "Number" },
  { value: "boolean", label: "Boolean" },
] as const;

const valueTypeMeta: Record<
  VariantAttributeOption["valueType"],
  {
    labelPlaceholder: string;
    valuePlaceholder: string;
    attributeSlugPlaceholder: string;
    valueSlugPlaceholder: string;
  }
> = {
  text: {
    labelPlaceholder: "ex: Negru mat",
    valuePlaceholder: "ex: negru-mat",
    attributeSlugPlaceholder: "ex: culoare-finisaj",
    valueSlugPlaceholder: "ex: negru-mat",
  },
  color: {
    labelPlaceholder: "ex: Rosu aprins",
    valuePlaceholder: "ex: #FF0000",
    attributeSlugPlaceholder: "ex: culoare",
    valueSlugPlaceholder: "ex: rosu-aprins-ff0000",
  },
  number: {
    labelPlaceholder: "ex: 256 GB",
    valuePlaceholder: "ex: 256",
    attributeSlugPlaceholder: "ex: memorie",
    valueSlugPlaceholder: "ex: 256-gb-256",
  },
  boolean: {
    labelPlaceholder: "ex: Da",
    valuePlaceholder: "ex: true",
    attributeSlugPlaceholder: "ex: compatibil-5g",
    valueSlugPlaceholder: "ex: da-true",
  },
};

const normalizeConcreteValue = (
  value: string,
  valueType: VariantAttributeOption["valueType"],
) => {
  const trimmed = value.trim();
  if (!trimmed) return "";

  if (valueType === "color") {
    const withHash = trimmed.startsWith("#") ? trimmed : `#${trimmed}`;
    return withHash.toUpperCase();
  }

  if (valueType === "boolean") {
    return trimmed.toLowerCase();
  }

  return trimmed;
};

const validateConcreteValue = (
  value: string,
  valueType: VariantAttributeOption["valueType"],
) => {
  if (valueType === "color") {
    return /^#(?:[0-9A-F]{3}|[0-9A-F]{6})$/.test(value)
      ? null
      : "Pentru tipul Color foloseste un cod HEX valid, de exemplu #FF6600.";
  }

  if (valueType === "number") {
    return /^-?\d+([.,]\d+)?$/.test(value)
      ? null
      : "Pentru tipul Number introdu o valoare numerica.";
  }

  if (valueType === "boolean") {
    return ["true", "false", "1", "0", "da", "nu", "yes", "no"].includes(
      value.toLowerCase(),
    )
      ? null
      : "Pentru tipul Boolean foloseste true/false (sau 1/0, da/nu).";
  }

  return null;
};

export function VariantAttributeDialog({
  attributeOptions,
  existingAttributes,
  initialAttribute,
  isSubmitting = false,
  onClose,
  onSubmit,
}: VariantAttributeDialogProps) {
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
    initialAttribute?.attributeName ?? "",
  );
  const [attributeSlug, setAttributeSlug] = useState(
    initialAttribute?.attributeSlug ?? "",
  );
  const [attributeSlugEdited, setAttributeSlugEdited] = useState(
    Boolean(initialAttribute?.attributeSlug),
  );
  const [valueType, setValueType] = useState<VariantAttributeOption["valueType"]>(
    initialAttribute?.valueType ?? "text",
  );
  const [isFilterable, setIsFilterable] = useState(
    initialAttribute?.isFilterable ?? true,
  );
  const [isVisible, setIsVisible] = useState(initialAttribute?.isVisible ?? true);
  const [valueId, setValueId] = useState(initialAttribute?.valueId ?? "");
  const [valueLabel, setValueLabel] = useState(initialAttribute?.valueLabel ?? "");
  const [value, setValue] = useState(initialAttribute?.value ?? "");
  const [valueSlug, setValueSlug] = useState(initialAttribute?.valueSlug ?? "");
  const [valueSlugEdited, setValueSlugEdited] = useState(
    Boolean(initialAttribute?.valueSlug),
  );
  const [error, setError] = useState<string | null>(null);
  const isEditing = Boolean(initialAttribute);

  const currentAttributeOption =
    attributeSource === "existing"
      ? attributeOptions.find((option) => option.id === attributeId)
      : undefined;
  const effectiveValueType =
    attributeSource === "new"
      ? valueType
      : (currentAttributeOption?.valueType ?? "text");
  const placeholderMeta = valueTypeMeta[effectiveValueType];
  const attributeSlugPlaceholder =
    generateAttributeSlug(attributeName.trim()) ||
    placeholderMeta.attributeSlugPlaceholder;
  const valueSlugPlaceholder =
    generateAttributeValueSlug(
      valueLabel.trim(),
      normalizeConcreteValue(value, effectiveValueType),
    ) || placeholderMeta.valueSlugPlaceholder;

  const dialogTitle = isEditing ? "Editeaza atribut" : "Adauga atribut";

  const existingAttributeIds = useMemo(
    () =>
      new Set(
        existingAttributes
          .filter((attribute) => attribute.attributeSource !== "new")
          .filter(
            (attribute) =>
              !isEditing ||
              attribute.attributeId !== initialAttribute?.attributeId,
          )
          .map((attribute) => attribute.attributeId),
      ),
    [existingAttributes, initialAttribute?.attributeId, isEditing],
  );
  const existingNewAttributeSlugs = useMemo(
    () =>
      new Set(
        existingAttributes
          .filter((attribute) => attribute.attributeSource === "new")
          .filter(
            (attribute) =>
              !isEditing ||
              (attribute.attributeSlug ?? "").trim() !==
                (initialAttribute?.attributeSlug ?? "").trim(),
          )
          .map((attribute) => (attribute.attributeSlug ?? "").trim()),
      ),
    [existingAttributes, initialAttribute?.attributeSlug, isEditing],
  );

  return (
    <AccessibleDialog
      title={dialogTitle}
      onClose={onClose}
      titleClassName={cn("text-2xl", "font-anton")}
      panelClassName="max-w-2xl overflow-hidden"
    >
      <form
        className="flex max-h-[min(88vh,48rem)] flex-col"
        onSubmit={(event) => {
          event.preventDefault();
          if (isSubmitting) return;

          const normalizedAttributeSlug = normalizeSlugInput(
            attributeSlug,
            ATTRIBUTE_SLUG_MAX_LENGTH,
          );
          const normalizedConcreteValue = normalizeConcreteValue(
            value,
            effectiveValueType,
          );
          const normalizedValueSlug = normalizeSlugInput(
            valueSlug,
            ATTRIBUTE_SLUG_MAX_LENGTH,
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
            if (existingNewAttributeSlugs.has(normalizedAttributeSlug)) {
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
            if (!valueLabel.trim() || !normalizedConcreteValue || !normalizedValueSlug) {
              setError(
                "Completeaza eticheta valorii, valoarea concreta si slug-ul.",
              );
              return;
            }

            const typeValidationMessage = validateConcreteValue(
              normalizedConcreteValue,
              effectiveValueType,
            );
            if (typeValidationMessage) {
              setError(typeValidationMessage);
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
                ? selectedValue?.label ?? ""
                : valueLabel.trim(),
            value:
              valueSource === "existing"
                ? selectedValue?.value ?? ""
                : normalizedConcreteValue,
            valueSlug:
              valueSource === "existing"
                ? selectedValue?.slug ?? ""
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
                    setError(null);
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
                    setAttributeSlugEdited(false);
                    setValueId("");
                    setValueLabel("");
                    setValue("");
                    setValueSlug("");
                    setValueSlugEdited(false);
                    setError(null);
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
                        setAttributeSlugEdited(Boolean(selected?.slug));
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
                    maxLength={ATTRIBUTE_NAME_MAX_LENGTH}
                    onChange={(event) => {
                      const nextName = event.target.value;
                      setAttributeName(nextName);
                      if (!attributeSlugEdited) {
                        setAttributeSlug(generateAttributeSlug(nextName));
                      }
                    }}
                    placeholder="ex: Culoare"
                  />
                </label>

                <label className="block text-sm font-semibold text-cinstit-brown/88">
                  Slug atribut
                  <input
                    className={cn(adminInputClass, "font-mono")}
                    value={attributeSlug}
                    maxLength={ATTRIBUTE_SLUG_MAX_LENGTH}
                    onChange={(event) => {
                      const nextSlug = generateAttributeSlug(
                        normalizeSlugInput(
                          event.target.value,
                          ATTRIBUTE_SLUG_MAX_LENGTH,
                        ),
                      );
                      setAttributeSlug(nextSlug);
                      setAttributeSlugEdited(nextSlug.trim() !== "");
                    }}
                    placeholder={attributeSlugPlaceholder}
                  />
                </label>

                <label className="block text-sm font-semibold text-cinstit-brown/88">
                  Tip valoare
                  <div className="mt-1">
                    <AdminDropdown
                      value={valueType}
                      onChange={(nextValueType) => setValueType(nextValueType as VariantAttributeOption["valueType"])}
                      options={valueTypeOptions.map((option) => ({
                        value: option.value,
                        label: option.label,
                      }))}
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
                      onChange={(event) => setIsFilterable(event.target.checked)}
                    />
                    Filtrabil
                  </label>
                  <label className="flex items-center gap-2 text-sm text-cinstit-brown">
                    <input
                      type="checkbox"
                      className="accent-cinstit-brown"
                      checked={isVisible}
                      onChange={(event) => setIsVisible(event.target.checked)}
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
                      setValueSlugEdited(Boolean(selected?.slug));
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
                    maxLength={ATTRIBUTE_VALUE_LABEL_MAX_LENGTH}
                    onChange={(event) => {
                      const nextLabel = event.target.value;
                      setValueLabel(nextLabel);
                      if (!valueSlugEdited) {
                        setValueSlug(
                          generateAttributeValueSlug(
                            nextLabel.trim(),
                            "",
                          ),
                        );
                      }
                    }}
                    placeholder={placeholderMeta.labelPlaceholder}
                  />
                </label>

                <label className="block text-sm font-semibold text-cinstit-brown/88">
                  Valoare concreta *
                  <input
                    className={adminInputClass}
                    value={value}
                    maxLength={ATTRIBUTE_VALUE_MAX_LENGTH}
                    onChange={(event) => {
                      const nextValue = event.target.value;
                      setValue(nextValue);
                      if (!valueSlugEdited) {
                        const nextAutoSlug = valueLabel.trim()
                          ? generateAttributeValueSlug(valueLabel.trim(), "")
                          : generateAttributeValueSlug(
                              "",
                              normalizeConcreteValue(
                                nextValue,
                                effectiveValueType,
                              ),
                            );
                        setValueSlug(
                          nextAutoSlug,
                        );
                      }
                    }}
                    placeholder={placeholderMeta.valuePlaceholder}
                  />
                </label>

                <label className="block text-sm font-semibold text-cinstit-brown/88">
                  Slug valoare *
                  <input
                    className={cn(adminInputClass, "font-mono")}
                    value={valueSlug}
                    maxLength={ATTRIBUTE_SLUG_MAX_LENGTH}
                    onChange={(event) => {
                      const nextSlug = generateAttributeSlug(
                        normalizeSlugInput(
                          event.target.value,
                          ATTRIBUTE_SLUG_MAX_LENGTH,
                        ),
                      );
                      setValueSlug(nextSlug);
                      setValueSlugEdited(nextSlug.trim() !== "");
                    }}
                    placeholder={valueSlugPlaceholder}
                  />
                </label>
              </div>
            )}
          </div>

          {error ? <p className="text-sm text-red-600">{error}</p> : null}
        </div>

        <div className="flex flex-col-reverse gap-3 border-t-2 border-cinstit-brown/20 bg-cinstit-secondary px-6 py-4 sm:flex-row sm:justify-end">
          <button
            type="button"
            className={adminSecondaryButtonClass}
            onClick={onClose}
            disabled={isSubmitting}
          >
            Anuleaza
          </button>
          <button
            type="submit"
            className={adminPrimaryButtonClass}
            disabled={isSubmitting}
          >
            {isSubmitting
              ? "Se salveaza..."
              : isEditing
                ? "Actualizeaza"
                : "Salveaza"}
          </button>
        </div>
      </form>
    </AccessibleDialog>
  );
}
