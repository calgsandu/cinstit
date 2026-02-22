"use client";

import {
  createContext,
  useEffect,
  useContext,
  useMemo,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import type {
  AttributeAdminItem,
  AttributeAdminValue,
} from "@/components/admin/attributes/types";
import { generateSlug } from "@/components/admin/categories/utils";
import {
  hardDeleteAttributeAction,
  hardDeleteAttributeValueAction,
  removeAttributeAction,
  removeAttributeValueAction,
  restoreAttributeAction,
  restoreAttributeValueAction,
  saveAttributeAction,
  saveAttributeValueAction,
} from "@/app/(admin)/dashboard/atribute/actions";
import { toast } from "react-toastify";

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
  handleValueNameChange: (value: string) => void;
  handleValueLabelChange: (value: string) => void;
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
  const [expandedAttributeIds, setExpandedAttributeIds] = useState<string[]>([]);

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
  const [pendingActionKeys, setPendingActionKeys] = useState<string[]>([]);
  const pendingActionKeysRef = useRef<Set<string>>(new Set());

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

  const toastOptions = (
    pending: string,
    success: string,
    fallbackError: string,
  ) => ({
    pending,
    success,
    error: {
      render({ data }: { data: unknown }) {
        return data instanceof Error ? data.message : fallbackError;
      },
    },
  });

  const getPendingKey = (action: AttributesPendingAction, id?: string) =>
    id ? `${action}:${id}` : action;

  const isActionPending = (action: AttributesPendingAction, id?: string) =>
    pendingActionKeysRef.current.has(getPendingKey(action, id)) ||
    pendingActionKeys.includes(getPendingKey(action, id));

  const runWithPendingGuard = async <T,>(
    action: AttributesPendingAction,
    task: () => Promise<T>,
    id?: string,
  ): Promise<T | null> => {
    const key = getPendingKey(action, id);
    if (pendingActionKeysRef.current.has(key)) {
      return null;
    }
    pendingActionKeysRef.current.add(key);
    setPendingActionKeys((prev) => [...prev, key]);
    try {
      return await task();
    } finally {
      pendingActionKeysRef.current.delete(key);
      setPendingActionKeys((prev) => prev.filter((item) => item !== key));
    }
  };

  const toggleExpandedAttribute = (attributeId: string) => {
    setExpandedAttributeIds((prev) =>
      prev.includes(attributeId)
        ? prev.filter((id) => id !== attributeId)
        : [...prev, attributeId],
    );
  };

  const closeModal = () => {
    setModalType(null);
    setSelectedAttributeId(null);
    setEditingAttributeId(null);
    setEditingValueId(null);
    setAttributeForm(defaultAttributeForm);
    setValueForm(defaultValueForm);
  };

  const openAddAttributeModal = () => {
    setEditingAttributeId(null);
    setAttributeForm(defaultAttributeForm);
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
    setModalType("attribute");
  };

  const openAddValueModal = (attribute: AttributeAdminItem) => {
    setSelectedAttributeId(attribute.id);
    setEditingValueId(null);
    setValueForm(defaultValueForm);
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
    setModalType("value");
  };

  const handleAttributeNameChange = (value: string) => {
    setAttributeForm((prev) => ({
      ...prev,
      name: value,
      slug: editingAttributeId ? prev.slug : generateSlug(value),
    }));
  };

  const handleValueNameChange = (value: string) => {
    setValueForm((prev) => ({
      ...prev,
      value,
      slug: editingValueId ? prev.slug : generateSlug(value),
    }));
  };

  const handleValueLabelChange = (label: string) => {
    setValueForm((prev) => ({
      ...prev,
      label,
      slug: editingValueId ? prev.slug : generateSlug(label || prev.value),
    }));
  };

  const saveAttribute = () => {
    if (!attributeForm.name.trim()) return;

    void (async () => {
      const saved = await runWithPendingGuard(
        "saveAttribute",
        () =>
          toast
            .promise(
              saveAttributeAction({
                id: editingAttributeId ?? undefined,
                name: attributeForm.name,
                slug: attributeForm.slug,
                valueType: attributeForm.valueType,
                isFilterable: attributeForm.isFilterable,
                isVisible: attributeForm.isVisible,
              }),
              toastOptions(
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
  };

  const saveValue = () => {
    if (!valueForm.label.trim() || !valueForm.value.trim() || !selectedAttributeId)
      return;

    void (async () => {
      const saved = await runWithPendingGuard(
        "saveValue",
        () =>
          toast
            .promise(
              saveAttributeValueAction({
                id: editingValueId ?? undefined,
                attributeId: selectedAttributeId,
                label: valueForm.label,
                value: valueForm.value,
                unit: valueForm.unit,
                slug: valueForm.slug,
              }),
              toastOptions(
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
              toastOptions(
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
              toastOptions(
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
              toastOptions(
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
              toastOptions(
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
              toastOptions(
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
              toastOptions(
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
    selectedAttributeId,
    editingAttributeId,
    editingValueId,
    selectedAttribute,
    openAddAttributeModal,
    openEditAttributeModal,
    openAddValueModal,
    openEditValueModal,
    handleAttributeNameChange,
    handleValueNameChange,
    handleValueLabelChange,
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
