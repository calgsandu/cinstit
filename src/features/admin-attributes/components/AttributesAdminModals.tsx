"use client";

import { cn } from "@/lib/utils";
import { AdminDropdown } from "@/components/admin/AdminDropdown";
import { useAttributesAdmin } from "@/features/admin-attributes/context/AttributesAdminContext";
import { AccessibleDialog } from "@/components/admin/AccessibleDialog";
import { getAdminFieldError } from "@/lib/admin/validation";

const ATTRIBUTE_NAME_MAX_LENGTH = 100;
const ATTRIBUTE_SLUG_MAX_LENGTH = 100;
const ATTRIBUTE_VALUE_LABEL_MAX_LENGTH = 120;
const ATTRIBUTE_VALUE_MAX_LENGTH = 100;
const ATTRIBUTE_UNIT_MAX_LENGTH = 20;

type AttributesAdminModalsProps = {
  titleClassName: string;
};

export function AttributesAdminModals({ titleClassName }: AttributesAdminModalsProps) {
  const {
    modalType,
    closeModal,
    editingAttributeId,
    editingValueId,
    selectedAttribute,
    attributeForm,
    setAttributeForm,
    valueForm,
    setValueForm,
    attributeFieldErrors,
    valueFieldErrors,
    handleAttributeNameChange,
    handleAttributeSlugChange,
    handleValueNameChange,
    handleValueLabelChange,
    handleValueSlugChange,
    saveAttribute,
    saveValue,
    isActionPending,
  } = useAttributesAdmin();

  if (!modalType) return null;

  const isSavingAttribute = isActionPending(
    "saveAttribute",
    editingAttributeId ?? "new",
  );
  const isSavingValue = isActionPending(
    "saveValue",
    editingValueId ?? `${selectedAttribute?.id ?? "unknown"}:new`,
  );

  const title =
    modalType === "attribute"
      ? editingAttributeId
        ? "Editeaza Atribut"
        : "Adauga Atribut"
      : editingValueId
        ? "Editeaza Valoare"
        : "Adauga Valoare";

  const attributeNameError = getAdminFieldError(attributeFieldErrors, "name");
  const attributeSlugError = getAdminFieldError(attributeFieldErrors, "slug");
  const valueLabelError = getAdminFieldError(valueFieldErrors, "label");
  const valueConcreteError = getAdminFieldError(valueFieldErrors, "value");
  const valueUnitError = getAdminFieldError(valueFieldErrors, "unit");
  const valueSlugError = getAdminFieldError(valueFieldErrors, "slug");

  return (
    <AccessibleDialog
      title={title}
      onClose={closeModal}
      closeLabel="Inchide dialog atribut"
      titleClassName={cn("text-xl text-cinstit-brown", titleClassName)}
    >
      <div className="flex max-h-[90vh] flex-col">
        <div className="p-6 space-y-4 overflow-y-auto">
          {modalType === "attribute" && (
            <>
              <div>
                <label
                  className={cn(
                    "text-sm text-cinstit-brown mb-2 block",
                    titleClassName,
                  )}
                >
                  Nume Atribut *
                </label>
                <input
                  type="text"
                  value={attributeForm.name}
                  onChange={(event) => handleAttributeNameChange(event.target.value)}
                  placeholder="ex: Culoare"
                  className={cn(
                    "w-full px-4 py-3 border-2 rounded-xl bg-white text-cinstit-brown font-medium placeholder:text-cinstit-brown/40 focus:outline-none",
                    attributeNameError
                      ? "border-red-400 focus:border-red-500"
                      : "border-cinstit-brown/30 focus:border-cinstit-brown",
                  )}
                />
                <div className="mt-2 flex items-center justify-between gap-3 text-xs text-cinstit-browndeschis/68">
                  <span>Numele atributului este obligatoriu.</span>
                  <span>{attributeForm.name.length}/{ATTRIBUTE_NAME_MAX_LENGTH}</span>
                </div>
                {attributeNameError ? (
                  <p className="mt-2 text-sm text-red-600">{attributeNameError}</p>
                ) : null}
              </div>

              <div>
                <label
                  className={cn(
                    "text-sm text-cinstit-brown mb-2 block",
                    titleClassName,
                  )}
                >
                  Slug *
                </label>
                <input
                  type="text"
                  value={attributeForm.slug}
                  onChange={(event) =>
                    handleAttributeSlugChange(event.target.value)
                  }
                  placeholder="generat automat"
                  className={cn(
                    "w-full px-4 py-3 border-2 rounded-xl bg-white text-cinstit-brown font-medium placeholder:text-cinstit-brown/40 focus:outline-none font-mono",
                    attributeSlugError
                      ? "border-red-400 focus:border-red-500"
                      : "border-cinstit-brown/30 focus:border-cinstit-brown",
                  )}
                />
                <div className="mt-2 flex items-center justify-between gap-3 text-xs text-cinstit-browndeschis/68">
                  <span>Slug-ul este normalizat automat.</span>
                  <span>{attributeForm.slug.length}/{ATTRIBUTE_SLUG_MAX_LENGTH}</span>
                </div>
                {attributeSlugError ? (
                  <p className="mt-2 text-sm text-red-600">{attributeSlugError}</p>
                ) : null}
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="col-span-2">
                  <label
                    className={cn(
                      "text-sm text-cinstit-brown mb-2 block",
                      titleClassName,
                    )}
                  >
                    Tip Valoare
                  </label>
                  <AdminDropdown
                    value={attributeForm.valueType}
                    onChange={(value) =>
                      setAttributeForm((prev) => ({
                        ...prev,
                        valueType: value as
                          | "text"
                          | "color"
                          | "number"
                          | "boolean",
                      }))
                    }
                    options={[
                      { value: "text", label: "Text" },
                      { value: "color", label: "Culoare (HEX)" },
                      { value: "number", label: "Numeric" },
                      { value: "boolean", label: "Boolean (true/false)" },
                    ]}
                    buttonClassName="w-full px-4 py-3 bg-white font-medium"
                  />
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setAttributeForm((prev) => ({
                      ...prev,
                      isFilterable: !prev.isFilterable,
                    }))
                  }
                  className={cn(
                    "px-3 py-2 rounded-xl border text-sm font-semibold transition-colors",
                    attributeForm.isFilterable
                      ? "border-cinstit-brown bg-cinstit-main text-cinstit-brown"
                      : "border-cinstit-brown/30 text-cinstit-brown",
                  )}
                >
                  Filtrabil
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setAttributeForm((prev) => ({
                      ...prev,
                      isVisible: !prev.isVisible,
                    }))
                  }
                  className={cn(
                    "px-3 py-2 rounded-xl border text-sm font-semibold transition-colors",
                    attributeForm.isVisible
                      ? "border-cinstit-brown bg-cinstit-main text-cinstit-brown"
                      : "border-cinstit-brown/30 text-cinstit-brown",
                  )}
                >
                  Vizibil
                </button>
              </div>
            </>
          )}

          {modalType === "value" && (
            <>
              <div className="bg-cinstit-highlight/50 rounded-xl p-3 mb-2">
                <p className="text-sm text-cinstit-brown">
                  <span className="font-bold">Atribut:</span>{" "}
                  {selectedAttribute?.name ?? "-"}
                </p>
              </div>

              <div>
                <label
                  className={cn(
                    "text-sm text-cinstit-brown mb-2 block",
                    titleClassName,
                  )}
                >
                  Nume (Label) *
                </label>
                <input
                  type="text"
                  value={valueForm.label}
                  onChange={(event) => handleValueLabelChange(event.target.value)}
                  placeholder="ex: Rosu"
                  className={cn(
                    "w-full px-4 py-3 border-2 rounded-xl bg-white text-cinstit-brown font-medium placeholder:text-cinstit-brown/40 focus:outline-none",
                    valueLabelError
                      ? "border-red-400 focus:border-red-500"
                      : "border-cinstit-brown/30 focus:border-cinstit-brown",
                  )}
                />
                <div className="mt-2 flex items-center justify-between gap-3 text-xs text-cinstit-browndeschis/68">
                  <span>Eticheta afișată în admin și storefront.</span>
                  <span>{valueForm.label.length}/{ATTRIBUTE_VALUE_LABEL_MAX_LENGTH}</span>
                </div>
                {valueLabelError ? (
                  <p className="mt-2 text-sm text-red-600">{valueLabelError}</p>
                ) : null}
              </div>

              <div>
                <label
                  className={cn(
                    "text-sm text-cinstit-brown mb-2 block",
                    titleClassName,
                  )}
                >
                  Valoare *
                </label>
                <input
                  type="text"
                  value={valueForm.value}
                  onChange={(event) => handleValueNameChange(event.target.value)}
                  placeholder={
                    selectedAttribute?.valueType === "color"
                      ? "ex: #123FA4"
                      : selectedAttribute?.valueType === "number"
                        ? "ex: 120"
                        : selectedAttribute?.valueType === "boolean"
                          ? "ex: true"
                          : "ex: Rosu"
                  }
                  className={cn(
                    "w-full px-4 py-3 border-2 rounded-xl bg-white text-cinstit-brown font-medium placeholder:text-cinstit-brown/40 focus:outline-none",
                    valueConcreteError
                      ? "border-red-400 focus:border-red-500"
                      : "border-cinstit-brown/30 focus:border-cinstit-brown",
                  )}
                />
                <div className="mt-2 flex items-center justify-between gap-3 text-xs text-cinstit-browndeschis/68">
                  <span>Valoarea concretă folosită în filtre și asocieri.</span>
                  <span>{valueForm.value.length}/{ATTRIBUTE_VALUE_MAX_LENGTH}</span>
                </div>
                {valueConcreteError ? (
                  <p className="mt-2 text-sm text-red-600">{valueConcreteError}</p>
                ) : null}
              </div>

              {selectedAttribute?.valueType === "number" && (
                <div>
                  <label
                    className={cn(
                      "text-sm text-cinstit-brown mb-2 block",
                      titleClassName,
                    )}
                  >
                    Unitate (optional)
                  </label>
                  <input
                    type="text"
                    value={valueForm.unit}
                    onChange={(event) =>
                      setValueForm((prev) => ({
                        ...prev,
                        unit: event.target.value,
                      }))
                    }
                    placeholder="ex: cm"
                    className={cn(
                      "w-full px-4 py-3 border-2 rounded-xl bg-white text-cinstit-brown font-medium placeholder:text-cinstit-brown/40 focus:outline-none",
                      valueUnitError
                        ? "border-red-400 focus:border-red-500"
                        : "border-cinstit-brown/30 focus:border-cinstit-brown",
                    )}
                  />
                  <div className="mt-2 flex items-center justify-between gap-3 text-xs text-cinstit-browndeschis/68">
                    <span>Optional.</span>
                    <span>{valueForm.unit.length}/{ATTRIBUTE_UNIT_MAX_LENGTH}</span>
                  </div>
                  {valueUnitError ? (
                    <p className="mt-2 text-sm text-red-600">{valueUnitError}</p>
                  ) : null}
                </div>
              )}

              <div>
                <label
                  className={cn(
                    "text-sm text-cinstit-brown mb-2 block",
                    titleClassName,
                  )}
                >
                  Slug *
                </label>
                <input
                  type="text"
                  value={valueForm.slug}
                  onChange={(event) =>
                    handleValueSlugChange(event.target.value)
                  }
                  placeholder="generat automat"
                  className={cn(
                    "w-full px-4 py-3 border-2 rounded-xl bg-white text-cinstit-brown font-medium placeholder:text-cinstit-brown/40 focus:outline-none font-mono",
                    valueSlugError
                      ? "border-red-400 focus:border-red-500"
                      : "border-cinstit-brown/30 focus:border-cinstit-brown",
                  )}
                />
                <div className="mt-2 flex items-center justify-between gap-3 text-xs text-cinstit-browndeschis/68">
                  <span>Slug-ul este normalizat automat.</span>
                  <span>{valueForm.slug.length}/{ATTRIBUTE_SLUG_MAX_LENGTH}</span>
                </div>
                {valueSlugError ? (
                  <p className="mt-2 text-sm text-red-600">{valueSlugError}</p>
                ) : null}
              </div>
            </>
          )}
        </div>

        <div className="flex justify-end gap-3 px-6 py-4 border-t-2 border-cinstit-brown/20 sticky bottom-0 bg-cinstit-secondary rounded-b-3xl">
          <button
            onClick={closeModal}
            className={cn(
              "px-6 py-2.5 rounded-full font-bold bg-cinstit-highlight text-cinstit-brown hover:bg-cinstit-main transition-colors",
              titleClassName,
            )}
          >
            Anuleaza
          </button>
          <button
            onClick={() => {
              if (modalType === "attribute") saveAttribute();
              if (modalType === "value") saveValue();
            }}
            disabled={
              (modalType === "attribute" && isSavingAttribute) ||
              (modalType === "value" && isSavingValue) ||
              (modalType === "attribute" && !attributeForm.name.trim()) ||
              (modalType === "value" &&
                (!valueForm.label.trim() || !valueForm.value.trim()))
            }
            className={cn(
              "px-6 py-2.5 rounded-full font-bold transition-colors",
              titleClassName,
              (modalType === "attribute" &&
                (isSavingAttribute || !attributeForm.name.trim())) ||
                (modalType === "value" &&
                  (isSavingValue ||
                    !valueForm.label.trim() ||
                    !valueForm.value.trim()))
                ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                : "bg-cinstit-brown text-cinstit-secondary hover:bg-cinstit-browndeschis",
            )}
          >
            {editingAttributeId || editingValueId
              ? "Salveaza Modificarile"
              : "Adauga"}
          </button>
        </div>
      </div>
    </AccessibleDialog>
  );
}
