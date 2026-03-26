"use client";

import {
  createContext,
  useEffect,
  useContext,
  useMemo,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import type {
  AttributeAdminItem,
  AttributeAdminValue,
} from "@/features/admin-attributes/types";
import { generateSlug, normalizeSlugInput } from "@/lib/utils/slug";
import {
  AdminValidationError,
  validateAdminInput,
} from "@/lib/admin/validation";
import {
  createAdminToastOptions,
  showAdminErrorToast,
} from "@/lib/admin/toast";
import {
  hardDeleteAttributeAction,
  hardDeleteAttributeValueAction,
  removeAttributeAction,
  removeAttributeValueAction,
  restoreAttributeAction,
  restoreAttributeValueAction,
  saveAttributeAction,
  saveAttributeValueAction,
} from "@/features/admin-attributes/actions";
import { toast } from "react-toastify";
import { usePendingActionGuard } from "@/lib/hooks/usePendingActionGuard";
import { useToggleList } from "@/lib/hooks/useToggleList";
import {
  attributeSaveSchema,
  attributeValueSaveSchema,
} from "@/lib/validations/admin-actions";
import {
  ATTRIBUTE_SLUG_MAX_LENGTH,
} from "@/features/admin-products/validation";

type ModalType = "attribute" | "value" | null;

type AttributeFormState = {
  name: string;
  slug: string;
  valueType: "text" | "color" | "number" | "boolean";
  isFilterable: boolean;
  isVisible: boolean;
};

type ValueFormState = {
  label: string;
  value: string;
  unit: string;
  slug: string;
};

type AttributesPendingAction =
  | "saveAttribute"
  | "saveValue"
  | "deleteAttribute"
  | "deleteValue"
  | "restoreAttribute"
  | "restoreValue"
  | "hardDeleteAttribute"
  | "hardDeleteValue";

type FieldErrors = Record<string, string[]>;

type AttributesAdminContextValue = {
  attributes: AttributeAdminItem[];
  filteredAttributes: AttributeAdminItem[];
  searchTerm: string;
  setSearchTerm: (value: string) => void;
  onlyInUse: boolean;
  setOnlyInUse: (value: boolean) => void;
  expandedAttributeIds: string[];
  toggleExpandedAttribute: (attributeId: string) => void;
  modalType: ModalType;
  closeModal: () => void;
  attributeForm: AttributeFormState;
  setAttributeForm: React.Dispatch<React.SetStateAction<AttributeFormState>>;
  valueForm: ValueFormState;
  setValueForm: React.Dispatch<React.SetStateAction<ValueFormState>>;
  attributeFieldErrors: FieldErrors;
  valueFieldErrors: FieldErrors;
  selectedAttributeId: string | null;
  editingAttributeId: string | null;
  editingValueId: string | null;
  selectedAttribute: AttributeAdminItem | null;
  openAddAttributeModal: () => void;
  openEditAttributeModal: (attribute: AttributeAdminItem) => void;
  openAddValueModal: (attribute: AttributeAdminItem) => void;
  openEditValueModal: (
    attribute: AttributeAdminItem,
    value: AttributeAdminValue,
  ) => void;
  handleAttributeNameChange: (value: string) => void;
  handleAttributeSlugChange: (value: string) => void;
  handleValueNameChange: (value: string) => void;
  handleValueLabelChange: (value: string) => void;
  handleValueSlugChange: (value: string) => void;
  saveAttribute: () => void;
  saveValue: () => void;
  deleteAttribute: (attribute: AttributeAdminItem) => void;
  deleteValue: (attribute: AttributeAdminItem, value: AttributeAdminValue) => void;
  restoreAttribute: (attributeId: string) => void;
  restoreValue: (valueId: string) => void;
  hardDeleteAttribute: (attributeId: string) => void;
  hardDeleteValue: (valueId: string) => void;
  isActionPending: (action: AttributesPendingAction, id?: string) => boolean;
};

const AttributesAdminContext = createContext<AttributesAdminContextValue | null>(
  null,
);

const defaultAttributeForm: AttributeFormState = {
  name: "",
  slug: "",
  valueType: "text",
  isFilterable: true,
  isVisible: true,
};

const defaultValueForm: ValueFormState = {
  label: "",
  value: "",
  unit: "",
  slug: "",
};

type AttributesAdminProviderProps = {
  initialAttributes: AttributeAdminItem[];
  children: ReactNode;
};

export function AttributesAdminProvider({
  initialAttributes,
  children,
}: AttributesAdminProviderProps) {
  const router = useRouter();
  const [, startTransition] = useTransition();

  const [attributes, setAttributes] = useState<AttributeAdminItem[]>(
    initialAttributes,
  );
  useEffect(() => {
    setAttributes(initialAttributes);
  }, [initialAttributes]);
  const [searchTerm, setSearchTerm] = useState("");
  const [onlyInUse, setOnlyInUse] = useState(false);
  const {
    items: expandedAttributeIds,
    toggleItem: toggleExpandedAttribute,
  } = useToggleList<string>([]);

  const [modalType, setModalType] = useState<ModalType>(null);
  const [selectedAttributeId, setSelectedAttributeId] = useState<string | null>(
    null,
  );
  const [editingAttributeId, setEditingAttributeId] = useState<string | null>(
    null,
  );
  const [editingValueId, setEditingValueId] = useState<string | null>(null);

  const [attributeForm, setAttributeForm] = useState<AttributeFormState>(
    defaultAttributeForm,
  );
  const [valueForm, setValueForm] = useState<ValueFormState>(defaultValueForm);
  const [attributeSlugEdited, setAttributeSlugEdited] = useState(false);
  const [valueSlugEdited, setValueSlugEdited] = useState(false);
  const [attributeFieldErrors, setAttributeFieldErrors] = useState<FieldErrors>(
    {},
  );
  const [valueFieldErrors, setValueFieldErrors] = useState<FieldErrors>({});
  const { isActionPending: isPending, runGuarded } = usePendingActionGuard();

  const selectedAttribute = useMemo(
    () => attributes.find((item) => item.id === selectedAttributeId) ?? null,
    [attributes, selectedAttributeId],
  );

  const filteredAttributes = useMemo(() => {
    return attributes.filter((item) => {
      const query = searchTerm.trim().toLowerCase();
      const matchesQuery =
        query.length === 0 ||
        item.name.toLowerCase().includes(query) ||
        item.slug.toLowerCase().includes(query) ||
        item.values.some(
          (value) =>
            value.label.toLowerCase().includes(query) ||
            value.value.toLowerCase().includes(query) ||
            value.slug.toLowerCase().includes(query),
        );
      const isInUse =
        item.linkedSubcategoriesCount > 0 || item.linkedVariantsCount > 0;

      return matchesQuery && (!onlyInUse || isInUse);
    });
  }, [attributes, searchTerm, onlyInUse]);

  const refreshPage = () => {
    startTransition(() => {
      router.refresh();
    });
  };

  const getPendingKey = (action: AttributesPendingAction, id?: string) =>
    id ? `${action}:${id}` : action;

  const isActionPending = (action: AttributesPendingAction, id?: string) =>
    isPending(getPendingKey(action, id));

  const runWithPendingGuard = async <T,>(
    action: AttributesPendingAction,
    task: () => Promise<T>,
    id?: string,
  ): Promise<T | null> => {
    const key = getPendingKey(action, id);
    return runGuarded(key, task);
  };

  const closeModal = () => {
    setModalType(null);
    setSelectedAttributeId(null);
    setEditingAttributeId(null);
    setEditingValueId(null);
    setAttributeForm(defaultAttributeForm);
    setValueForm(defaultValueForm);
    setAttributeSlugEdited(false);
    setValueSlugEdited(false);
    setAttributeFieldErrors({});
    setValueFieldErrors({});
  };

  const openAddAttributeModal = () => {
    setEditingAttributeId(null);
    setAttributeForm(defaultAttributeForm);
    setAttributeSlugEdited(false);
    setAttributeFieldErrors({});
    setModalType("attribute");
  };

  const openEditAttributeModal = (attribute: AttributeAdminItem) => {
    setEditingAttributeId(attribute.id);
    setAttributeForm({
      name: attribute.name,
      slug: attribute.slug,
      valueType: attribute.valueType,
      isFilterable: attribute.isFilterable,
      isVisible: attribute.isVisible,
    });
    setAttributeSlugEdited(true);
    setAttributeFieldErrors({});
    setModalType("attribute");
  };

  const openAddValueModal = (attribute: AttributeAdminItem) => {
    setSelectedAttributeId(attribute.id);
    setEditingValueId(null);
    setValueForm(defaultValueForm);
    setValueSlugEdited(false);
    setValueFieldErrors({});
    setModalType("value");
  };

  const openEditValueModal = (
    attribute: AttributeAdminItem,
    value: AttributeAdminValue,
  ) => {
    setSelectedAttributeId(attribute.id);
    setEditingValueId(value.id);
    setValueForm({
      label: value.label,
      value: value.value,
      unit: value.unit ?? "",
      slug: value.slug,
    });
    setValueSlugEdited(true);
    setValueFieldErrors({});
    setModalType("value");
  };

  const handleAttributeNameChange = (value: string) => {
    setAttributeFieldErrors((prev) => ({ ...prev, name: [] }));
    setAttributeForm((prev) => ({
      ...prev,
      name: value,
      slug:
        editingAttributeId || attributeSlugEdited
          ? prev.slug
          : generateSlug(value, ATTRIBUTE_SLUG_MAX_LENGTH),
    }));
  };

  const handleAttributeSlugChange = (value: string) => {
    const nextSlug = normalizeSlugInput(value, ATTRIBUTE_SLUG_MAX_LENGTH);
    setAttributeFieldErrors((prev) => ({ ...prev, slug: [] }));
    setAttributeForm((prev) => ({
      ...prev,
      slug: nextSlug,
    }));
    setAttributeSlugEdited(nextSlug.trim() !== "");
  };

  const handleValueNameChange = (value: string) => {
    setValueFieldErrors((prev) => ({ ...prev, value: [] }));
    setValueForm((prev) => ({
      ...prev,
      value,
      slug:
        editingValueId || valueSlugEdited
          ? prev.slug
          : generateSlug(value, ATTRIBUTE_SLUG_MAX_LENGTH),
    }));
  };

  const handleValueLabelChange = (label: string) => {
    setValueFieldErrors((prev) => ({ ...prev, label: [] }));
    setValueForm((prev) => ({
      ...prev,
      label,
      slug:
        editingValueId || valueSlugEdited
          ? prev.slug
          : generateSlug(label || prev.value, ATTRIBUTE_SLUG_MAX_LENGTH),
    }));
  };

  const handleValueSlugChange = (value: string) => {
    const nextSlug = normalizeSlugInput(value, ATTRIBUTE_SLUG_MAX_LENGTH);
    setValueFieldErrors((prev) => ({ ...prev, slug: [] }));
    setValueForm((prev) => ({
      ...prev,
      slug: nextSlug,
    }));
    setValueSlugEdited(nextSlug.trim() !== "");
  };

  const saveAttribute = () => {
    try {
      const payload = {
        id: editingAttributeId ?? undefined,
        name: attributeForm.name,
        slug: attributeForm.slug,
        valueType: attributeForm.valueType,
        isFilterable: attributeForm.isFilterable,
        isVisible: attributeForm.isVisible,
      };

      validateAdminInput(
        attributeSaveSchema,
        payload,
        {
          summary: "Verifica datele atributului:",
          fieldMap: {
            id: "Atribut",
            name: "Atribut > Nume",
            slug: "Atribut > Slug",
            valueType: "Atribut > Tip valoare",
            isFilterable: "Atribut > Filtrabil",
            isVisible: "Atribut > Vizibil",
          },
        },
      );
      setAttributeFieldErrors({});

      void (async () => {
        const saved = await runWithPendingGuard(
          "saveAttribute",
          () =>
            toast
              .promise(
                saveAttributeAction(payload),
                createAdminToastOptions(
                  editingAttributeId
                    ? "Se actualizeaza atributul..."
                    : "Se creeaza atributul...",
                  editingAttributeId
                    ? "Atributul a fost actualizat."
                    : "Atributul a fost creat.",
                  "Nu s-a putut salva atributul.",
                ),
              )
              .then(() => true)
              .catch(() => false),
          editingAttributeId ?? "new",
        );

        if (!saved) return;

        refreshPage();
        closeModal();
      })();
    } catch (error) {
      if (error instanceof AdminValidationError) {
        setAttributeFieldErrors(error.result.fieldErrors);
        showAdminErrorToast(error, "Nu s-a putut salva atributul.");
      }
      return;
    }
  };

  const saveValue = () => {
    if (!selectedAttributeId) return;

    try {
      const payload = {
        id: editingValueId ?? undefined,
        attributeId: selectedAttributeId,
        label: valueForm.label,
        value: valueForm.value,
        unit: valueForm.unit,
        slug: valueForm.slug,
      };

      validateAdminInput(
        attributeValueSaveSchema,
        payload,
        {
          summary: "Verifica datele valorii:",
          fieldMap: {
            id: "Valoare",
            attributeId: "Valoare > Atribut",
            label: "Valoare > Eticheta",
            value: "Valoare > Valoare concreta",
            unit: "Valoare > Unitate",
            slug: "Valoare > Slug",
          },
        },
      );
      setValueFieldErrors({});

      void (async () => {
        const saved = await runWithPendingGuard(
          "saveValue",
          () =>
            toast
              .promise(
                saveAttributeValueAction(payload),
                createAdminToastOptions(
                  editingValueId
                    ? "Se actualizeaza valoarea..."
                    : "Se creeaza valoarea...",
                  editingValueId
                    ? "Valoarea a fost actualizata."
                    : "Valoarea a fost creata.",
                  "Nu s-a putut salva valoarea.",
                ),
              )
              .then(() => true)
              .catch(() => false),
          editingValueId ?? `${selectedAttributeId ?? "unknown"}:new`,
        );

        if (!saved) return;

        refreshPage();
        closeModal();
      })();
    } catch (error) {
      if (error instanceof AdminValidationError) {
        setValueFieldErrors(error.result.fieldErrors);
        showAdminErrorToast(error, "Nu s-a putut salva valoarea.");
      }
      return;
    }
  };

  const deleteAttribute = (attribute: AttributeAdminItem) => {
    if (isActionPending("deleteAttribute", attribute.id)) return;
    const inUse =
      attribute.linkedSubcategoriesCount > 0 || attribute.linkedVariantsCount > 0;

    if (
      !confirm(
        inUse
          ? "Atributul este in uz. Stergerea va esua pana elimini asocierile. Continui?"
          : "Esti sigur ca vrei sa dezactivezi acest atribut?",
      )
    ) {
      return;
    }

    void (async () => {
      const deleted = await runWithPendingGuard(
        "deleteAttribute",
        () =>
          toast
            .promise(
              removeAttributeAction(attribute.id),
              createAdminToastOptions(
                "Se dezactiveaza atributul...",
                "Atributul a fost dezactivat.",
                "Nu s-a putut sterge atributul.",
              ),
            )
            .then(() => true)
            .catch(() => false),
        attribute.id,
      );

      if (!deleted) return;

      refreshPage();
    })();
  };

  const deleteValue = (attribute: AttributeAdminItem, value: AttributeAdminValue) => {
    if (isActionPending("deleteValue", value.id)) return;
    if (
      !confirm(
        value.usageCount > 0
          ? "Valoarea este in uz. Stergerea va esua pana elimini asocierile. Continui?"
          : `Esti sigur ca vrei sa dezactivezi valoarea \"${value.value}\" din ${attribute.name}?`,
      )
    ) {
      return;
    }

    void (async () => {
      const deleted = await runWithPendingGuard(
        "deleteValue",
        () =>
          toast
            .promise(
              removeAttributeValueAction(value.id),
              createAdminToastOptions(
                "Se dezactiveaza valoarea...",
                "Valoarea a fost dezactivata.",
                "Nu s-a putut sterge valoarea.",
              ),
            )
            .then(() => true)
            .catch(() => false),
        value.id,
      );

      if (!deleted) return;

      refreshPage();
    })();
  };

  const restoreAttribute = (attributeId: string) => {
    if (isActionPending("restoreAttribute", attributeId)) return;
    void (async () => {
      const restored = await runWithPendingGuard(
        "restoreAttribute",
        () =>
          toast
            .promise(
              restoreAttributeAction(attributeId),
              createAdminToastOptions(
                "Se reactiveaza atributul...",
                "Atributul a fost reactivat.",
                "Nu s-a putut reactiva atributul.",
              ),
            )
            .then(() => true)
            .catch(() => false),
        attributeId,
      );

      if (!restored) return;

      refreshPage();
    })();
  };

  const restoreValue = (valueId: string) => {
    if (isActionPending("restoreValue", valueId)) return;
    void (async () => {
      const restored = await runWithPendingGuard(
        "restoreValue",
        () =>
          toast
            .promise(
              restoreAttributeValueAction(valueId),
              createAdminToastOptions(
                "Se reactiveaza valoarea...",
                "Valoarea a fost reactivata.",
                "Nu s-a putut reactiva valoarea.",
              ),
            )
            .then(() => true)
            .catch(() => false),
        valueId,
      );

      if (!restored) return;

      refreshPage();
    })();
  };

  const hardDeleteAttribute = (attributeId: string) => {
    if (isActionPending("hardDeleteAttribute", attributeId)) return;
    if (
      !confirm(
        "Stergi definitiv atributul din baza de date? Actiunea nu poate fi anulata.",
      )
    ) {
      return;
    }

    void (async () => {
      const deleted = await runWithPendingGuard(
        "hardDeleteAttribute",
        () =>
          toast
            .promise(
              hardDeleteAttributeAction(attributeId),
              createAdminToastOptions(
                "Se sterge definitiv atributul...",
                "Atributul a fost sters definitiv.",
                "Nu s-a putut sterge definitiv atributul.",
              ),
            )
            .then(() => true)
            .catch(() => false),
        attributeId,
      );

      if (!deleted) return;

      refreshPage();
    })();
  };

  const hardDeleteValue = (valueId: string) => {
    if (isActionPending("hardDeleteValue", valueId)) return;
    if (
      !confirm(
        "Stergi definitiv valoarea din baza de date? Actiunea nu poate fi anulata.",
      )
    ) {
      return;
    }

    void (async () => {
      const deleted = await runWithPendingGuard(
        "hardDeleteValue",
        () =>
          toast
            .promise(
              hardDeleteAttributeValueAction(valueId),
              createAdminToastOptions(
                "Se sterge definitiv valoarea...",
                "Valoarea a fost stearsa definitiv.",
                "Nu s-a putut sterge definitiv valoarea.",
              ),
            )
            .then(() => true)
            .catch(() => false),
        valueId,
      );

      if (!deleted) return;

      refreshPage();
    })();
  };

  const value: AttributesAdminContextValue = {
    attributes,
    filteredAttributes,
    searchTerm,
    setSearchTerm,
    onlyInUse,
    setOnlyInUse,
    expandedAttributeIds,
    toggleExpandedAttribute,
    modalType,
    closeModal,
    attributeForm,
    setAttributeForm,
    valueForm,
    setValueForm,
    attributeFieldErrors,
    valueFieldErrors,
    selectedAttributeId,
    editingAttributeId,
    editingValueId,
    selectedAttribute,
    openAddAttributeModal,
    openEditAttributeModal,
    openAddValueModal,
    openEditValueModal,
    handleAttributeNameChange,
    handleAttributeSlugChange,
    handleValueNameChange,
    handleValueLabelChange,
    handleValueSlugChange,
    saveAttribute,
    saveValue,
    deleteAttribute,
    deleteValue,
    restoreAttribute,
    restoreValue,
    hardDeleteAttribute,
    hardDeleteValue,
    isActionPending,
  };

  return (
    <AttributesAdminContext.Provider value={value}>
      {children}
    </AttributesAdminContext.Provider>
  );
}

export function useAttributesAdmin() {
  const context = useContext(AttributesAdminContext);
  if (!context) {
    throw new Error(
      "useAttributesAdmin must be used within AttributesAdminProvider",
    );
  }
  return context;
}
