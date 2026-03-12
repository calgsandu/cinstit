"use client";

import { cn } from "@/lib/utils";
import { AdminDropdown } from "@/components/admin/AdminDropdown";
import { useAttributesAdmin } from "@/features/admin-attributes/context/AttributesAdminContext";
import { AccessibleDialog } from "@/components/admin/AccessibleDialog";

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
    handleAttributeNameChange,
    handleValueNameChange,
    handleValueLabelChange,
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
                  className="w-full px-4 py-3 border-2 border-cinstit-brown/30 rounded-xl bg-white text-cinstit-brown font-medium placeholder:text-cinstit-brown/40 focus:outline-none focus:border-cinstit-brown"
                />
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
                    setAttributeForm((prev) => ({
                      ...prev,
                      slug: event.target.value,
                    }))
                  }
                  placeholder="generat automat"
                  className="w-full px-4 py-3 border-2 border-cinstit-brown/30 rounded-xl bg-white text-cinstit-brown font-medium placeholder:text-cinstit-brown/40 focus:outline-none focus:border-cinstit-brown font-mono"
                />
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
                  className="w-full px-4 py-3 border-2 border-cinstit-brown/30 rounded-xl bg-white text-cinstit-brown font-medium placeholder:text-cinstit-brown/40 focus:outline-none focus:border-cinstit-brown"
                />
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
                  className="w-full px-4 py-3 border-2 border-cinstit-brown/30 rounded-xl bg-white text-cinstit-brown font-medium placeholder:text-cinstit-brown/40 focus:outline-none focus:border-cinstit-brown"
                />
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
                    className="w-full px-4 py-3 border-2 border-cinstit-brown/30 rounded-xl bg-white text-cinstit-brown font-medium placeholder:text-cinstit-brown/40 focus:outline-none focus:border-cinstit-brown"
                  />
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
                    setValueForm((prev) => ({
                      ...prev,
                      slug: event.target.value,
                    }))
                  }
                  placeholder="generat automat"
                  className="w-full px-4 py-3 border-2 border-cinstit-brown/30 rounded-xl bg-white text-cinstit-brown font-medium placeholder:text-cinstit-brown/40 focus:outline-none focus:border-cinstit-brown font-mono"
                />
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
