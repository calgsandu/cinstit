"use client";

import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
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
  const [attributes, setAttributes] = useState<AttributeAdminItem[]>(
    initialAttributes,
  );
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

  const applySnapshot = (snapshot: { attributes: AttributeAdminItem[] }) => {
    setAttributes(snapshot.attributes);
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
      try {
        const snapshot = await saveAttributeAction({
          id: editingAttributeId ?? undefined,
          name: attributeForm.name,
          slug: attributeForm.slug,
          valueType: attributeForm.valueType,
          isFilterable: attributeForm.isFilterable,
          isVisible: attributeForm.isVisible,
        });
        applySnapshot(snapshot);
        closeModal();
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Nu s-a putut salva atributul.";
        alert(message);
      }
    })();
  };

  const saveValue = () => {
    if (!valueForm.label.trim() || !valueForm.value.trim() || !selectedAttributeId)
      return;

    void (async () => {
      try {
        const snapshot = await saveAttributeValueAction({
          id: editingValueId ?? undefined,
          attributeId: selectedAttributeId,
          label: valueForm.label,
          value: valueForm.value,
          unit: valueForm.unit,
          slug: valueForm.slug,
        });
        applySnapshot(snapshot);
        closeModal();
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Nu s-a putut salva valoarea.";
        alert(message);
      }
    })();
  };

  const deleteAttribute = (attribute: AttributeAdminItem) => {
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
      try {
        const snapshot = await removeAttributeAction(attribute.id);
        applySnapshot(snapshot);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Nu s-a putut sterge atributul.";
        alert(message);
      }
    })();
  };

  const deleteValue = (attribute: AttributeAdminItem, value: AttributeAdminValue) => {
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
      try {
        const snapshot = await removeAttributeValueAction(value.id);
        applySnapshot(snapshot);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Nu s-a putut sterge valoarea.";
        alert(message);
      }
    })();
  };

  const restoreAttribute = (attributeId: string) => {
    void (async () => {
      try {
        const snapshot = await restoreAttributeAction(attributeId);
        applySnapshot(snapshot);
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : "Nu s-a putut reactiva atributul.";
        alert(message);
      }
    })();
  };

  const restoreValue = (valueId: string) => {
    void (async () => {
      try {
        const snapshot = await restoreAttributeValueAction(valueId);
        applySnapshot(snapshot);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Nu s-a putut reactiva valoarea.";
        alert(message);
      }
    })();
  };

  const hardDeleteAttribute = (attributeId: string) => {
    if (
      !confirm(
        "Stergi definitiv atributul din baza de date? Actiunea nu poate fi anulata.",
      )
    ) {
      return;
    }

    void (async () => {
      try {
        const snapshot = await hardDeleteAttributeAction(attributeId);
        applySnapshot(snapshot);
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : "Nu s-a putut sterge definitiv atributul.";
        alert(message);
      }
    })();
  };

  const hardDeleteValue = (valueId: string) => {
    if (
      !confirm(
        "Stergi definitiv valoarea din baza de date? Actiunea nu poate fi anulata.",
      )
    ) {
      return;
    }

    void (async () => {
      try {
        const snapshot = await hardDeleteAttributeValueAction(valueId);
        applySnapshot(snapshot);
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : "Nu s-a putut sterge definitiv valoarea.";
        alert(message);
      }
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
