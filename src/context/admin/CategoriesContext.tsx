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
  Attribute,
  Category,
  Subcategory,
} from "@/components/admin/categories/types";
import { generateSlug } from "@/components/admin/categories/utils";
import { useCategoryActions } from "@/context/admin/hooks/useCategoryActions";
import type {
  CategoriesPendingAction,
  CategoryFormState,
  EditMode,
  ModalType,
  NewAttributeFormState,
  SubcategoryFormState,
} from "@/context/admin/categories-shared";
import {
  defaultCategoryForm,
  defaultNewAttributeForm,
  defaultSubcategoryForm,
} from "@/context/admin/categories-shared";

type CategoriesContextValue = {
  searchTerm: string;
  setSearchTerm: (value: string) => void;
  expandedCategories: string[];
  toggleCategory: (id: string) => void;
  categories: Category[];
  attributes: Attribute[];
  filteredCategories: Category[];
  modalType: ModalType;
  editMode: EditMode;
  selectedCategoryId: string | null;
  selectedSubcategoryId: string | null;
  categoryForm: CategoryFormState;
  setCategoryForm: React.Dispatch<React.SetStateAction<CategoryFormState>>;
  subcategoryForm: SubcategoryFormState;
  setSubcategoryForm: React.Dispatch<
    React.SetStateAction<SubcategoryFormState>
  >;
  selectedAttributes: string[];
  attributeSearch: string;
  setAttributeSearch: (value: string) => void;
  customAttributeIds: string[];
  newAttributeForm: NewAttributeFormState;
  setNewAttributeForm: React.Dispatch<
    React.SetStateAction<NewAttributeFormState>
  >;
  newAttributeValueError: string | null;
  openAddCategoryModal: () => void;
  openEditCategoryModal: (category: Category) => void;
  openAddSubcategoryModal: (categoryId: string) => void;
  openEditSubcategoryModal: (
    categoryId: string,
    subcategory: Subcategory,
  ) => void;
  openAttributesModal: (categoryId: string, subcategory: Subcategory) => void;
  closeModal: () => void;
  handleCategoryNameChange: (value: string) => void;
  handleSubcategoryNameChange: (value: string) => void;
  handleAttributeNameChange: (value: string) => void;
  handleNewAttributeValueLabelInput: (value: string) => void;
  handleNewAttributeValueInput: (value: string) => void;
  addNewAttributeValue: () => void;
  removeNewAttributeValue: (valueId: string) => void;
  resetNewAttributeForm: () => void;
  handleCreateAttribute: () => void;
  toggleNewAttributeFlag: (key: "isFilterable" | "isVisible") => void;
  handleRemoveCustomAttribute: (attributeId: string) => void;
  handleSaveCategory: () => void;
  handleSaveSubcategory: () => void;
  handleSaveAttributes: () => void;
  handleDeleteCategory: (categoryId: string) => void;
  handleDeleteSubcategory: (categoryId: string, subcategoryId: string) => void;
  handleRestoreCategory: (categoryId: string) => void;
  handleRestoreSubcategory: (subcategoryId: string) => void;
  handleHardDeleteCategory: (categoryId: string) => void;
  handleHardDeleteSubcategory: (subcategoryId: string) => void;
  toggleAttribute: (attributeId: string) => void;
  getSelectedSubcategory: () => Subcategory | null;
  getSelectedCategory: () => Category | null;
  filteredAttributesList: Attribute[];
  isNewAttributeReady: boolean;
  isActionPending: (action: CategoriesPendingAction, id?: string) => boolean;
};

const CategoriesContext = createContext<CategoriesContextValue | null>(null);

type CategoriesProviderProps = {
  initialCategories: Category[];
  initialAttributes: Attribute[];
  children: ReactNode;
};

export function CategoriesProvider({
  initialCategories,
  initialAttributes,
  children,
}: CategoriesProviderProps) {
  const router = useRouter();
  const [, startTransition] = useTransition();

  const [searchTerm, setSearchTerm] = useState("");
  const [expandedCategories, setExpandedCategories] = useState<string[]>([]);
  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [attributes, setAttributes] = useState<Attribute[]>(initialAttributes);

  useEffect(() => {
    setCategories(initialCategories);
  }, [initialCategories]);

  useEffect(() => {
    setAttributes(initialAttributes);
  }, [initialAttributes]);

  const [modalType, setModalType] = useState<ModalType>(null);
  const [editMode, setEditMode] = useState<EditMode>(null);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(
    null,
  );
  const [selectedSubcategoryId, setSelectedSubcategoryId] = useState<
    string | null
  >(null);

  const [categoryForm, setCategoryForm] =
    useState<CategoryFormState>(defaultCategoryForm);
  const [subcategoryForm, setSubcategoryForm] = useState<SubcategoryFormState>(
    defaultSubcategoryForm,
  );

  const [selectedAttributes, setSelectedAttributes] = useState<string[]>([]);
  const [attributeSearch, setAttributeSearch] = useState("");
  const [customAttributeIds, setCustomAttributeIds] = useState<string[]>([]);
  const [newAttributeForm, setNewAttributeForm] =
    useState<NewAttributeFormState>(defaultNewAttributeForm);
  const [newAttributeValueError, setNewAttributeValueError] = useState<
    string | null
  >(null);
  const [pendingActionKeys, setPendingActionKeys] = useState<string[]>([]);
  const pendingActionKeysRef = useRef<Set<string>>(new Set());

  const refreshPage = () => {
    startTransition(() => {
      router.refresh();
    });
  };

  const getPendingKey = (action: CategoriesPendingAction, id?: string) =>
    id ? `${action}:${id}` : action;

  const isActionPending = (action: CategoriesPendingAction, id?: string) =>
    pendingActionKeysRef.current.has(getPendingKey(action, id)) ||
    pendingActionKeys.includes(getPendingKey(action, id));

  const runWithPendingGuard = async <T,>(
    action: CategoriesPendingAction,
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

  const toggleCategory = (id: string) => {
    setExpandedCategories((prev) =>
      prev.includes(id) ? prev.filter((catId) => catId !== id) : [...prev, id],
    );
  };

  const filteredCategories = useMemo(
    () =>
      categories.filter(
        (cat) =>
          cat.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          cat.subcategories.some((sub) =>
            sub.name.toLowerCase().includes(searchTerm.toLowerCase()),
          ),
      ),
    [categories, searchTerm],
  );

  const openAddCategoryModal = () => {
    setCategoryForm(defaultCategoryForm);
    setEditMode(null);
    setModalType("category");
  };

  const openEditCategoryModal = (category: Category) => {
    setCategoryForm({
      name: category.name,
      slug: category.slug,
      icon: category.icon || "",
      image: category.image || "",
      metaTitle: category.metaTitle || "",
      metaDescription: category.metaDescription || "",
    });
    setEditMode({ type: "category", id: category.id });
    setModalType("category");
  };

  const openAddSubcategoryModal = (categoryId: string) => {
    setSubcategoryForm(defaultSubcategoryForm);
    setSelectedCategoryId(categoryId);
    setEditMode(null);
    setModalType("subcategory");
  };

  const openEditSubcategoryModal = (
    categoryId: string,
    subcategory: Subcategory,
  ) => {
    setSubcategoryForm({
      name: subcategory.name,
      slug: subcategory.slug,
      metaTitle: subcategory.metaTitle || "",
      metaDescription: subcategory.metaDescription || "",
    });
    setSelectedCategoryId(categoryId);
    setEditMode({ type: "subcategory", id: subcategory.id });
    setModalType("subcategory");
  };

  const openAttributesModal = (
    categoryId: string,
    subcategory: Subcategory,
  ) => {
    setSelectedCategoryId(categoryId);
    setSelectedSubcategoryId(subcategory.id);
    setSelectedAttributes([...subcategory.attributeIds]);
    setAttributeSearch("");
    setCustomAttributeIds([]);
    resetNewAttributeForm();
    setModalType("attributes");
  };

  const closeModal = () => {
    setModalType(null);
    setEditMode(null);
    setSelectedCategoryId(null);
    setSelectedSubcategoryId(null);
    setSelectedAttributes([]);
    setAttributeSearch("");
    setCustomAttributeIds([]);
    resetNewAttributeForm();
  };

  const handleCategoryNameChange = (value: string) => {
    setCategoryForm((prev) => ({
      ...prev,
      name: value,
      slug: editMode ? prev.slug : generateSlug(value),
    }));
  };

  const handleSubcategoryNameChange = (value: string) => {
    setSubcategoryForm((prev) => ({
      ...prev,
      name: value,
      slug: editMode ? prev.slug : generateSlug(value),
    }));
  };

  const handleAttributeNameChange = (value: string) => {
    setNewAttributeForm((prev) => ({
      ...prev,
      name: value,
      slug: generateSlug(value),
    }));
  };

  const handleNewAttributeValueLabelInput = (value: string) => {
    setNewAttributeValueError(null);
    setNewAttributeForm((prev) => ({ ...prev, valueLabelInput: value }));
  };

  const handleNewAttributeValueInput = (value: string) => {
    setNewAttributeValueError(null);
    setNewAttributeForm((prev) => ({ ...prev, valueInput: value }));
  };

  const validateNewValueByType = (
    value: string,
    type: NewAttributeFormState["valueType"],
  ) => {
    if (type === "color") {
      if (!/^#(?:[0-9a-fA-F]{3}){1,2}$/.test(value)) {
        return "Tip Color: foloseste HEX (ex: #FF6600).";
      }
      return null;
    }
    if (type === "number") {
      if (!/^-?\d+([.,]\d+)?$/.test(value)) {
        return "Tip Number: introdu o valoare numerica.";
      }
      return null;
    }
    if (type === "boolean") {
      const allowed = ["true", "false", "1", "0", "da", "nu", "yes", "no"];
      if (!allowed.includes(value.toLowerCase())) {
        return "Tip Boolean: foloseste true/false (sau 1/0, da/nu).";
      }
      return null;
    }
    return null;
  };

  const addNewAttributeValue = () => {
    const rawLabel = newAttributeForm.valueLabelInput.trim();
    const rawValue = newAttributeForm.valueInput.trim();
    if (!rawLabel || !rawValue) return;

    const validationError = validateNewValueByType(
      rawValue,
      newAttributeForm.valueType,
    );
    if (validationError) {
      setNewAttributeValueError(validationError);
      return;
    }

    const nextSlug = generateSlug(rawLabel) || generateSlug(rawValue);
    const duplicate = newAttributeForm.values.some(
      (item) => item.slug === nextSlug,
    );
    if (duplicate) {
      setNewAttributeValueError("Valoarea exista deja in lista.");
      return;
    }

    const newValue = {
      id: `val-${Date.now()}`,
      label: rawLabel,
      value: rawValue,
      slug: nextSlug,
    };

    setNewAttributeValueError(null);
    setNewAttributeForm((prev) => ({
      ...prev,
      values: [...prev.values, newValue],
      valueLabelInput: "",
      valueInput: "",
    }));
  };

  const removeNewAttributeValue = (valueId: string) => {
    setNewAttributeForm((prev) => ({
      ...prev,
      values: prev.values.filter((val) => val.id !== valueId),
    }));
  };

  const resetNewAttributeForm = () => {
    setNewAttributeValueError(null);
    setNewAttributeForm(defaultNewAttributeForm);
  };

  const {
    handleCreateAttribute,
    toggleNewAttributeFlag,
    handleRemoveCustomAttribute,
    handleSaveCategory,
    handleSaveSubcategory,
    handleSaveAttributes,
    handleDeleteCategory,
    handleDeleteSubcategory,
    handleRestoreCategory,
    handleRestoreSubcategory,
    handleHardDeleteCategory,
    handleHardDeleteSubcategory,
  } = useCategoryActions({
    categoryForm,
    subcategoryForm,
    newAttributeForm,
    editMode,
    selectedCategoryId,
    selectedSubcategoryId,
    selectedAttributes,
    setSelectedAttributes,
    setCustomAttributeIds,
    setNewAttributeForm,
    refreshPage,
    closeModal,
    resetNewAttributeForm,
    runWithPendingGuard,
    isActionPending,
  });

  const toggleAttribute = (attributeId: string) => {
    setSelectedAttributes((prev) =>
      prev.includes(attributeId)
        ? prev.filter((id) => id !== attributeId)
        : [...prev, attributeId],
    );
  };

  const getSelectedSubcategory = () => {
    if (!selectedCategoryId || !selectedSubcategoryId) return null;
    const category = categories.find((c) => c.id === selectedCategoryId);
    return (
      category?.subcategories.find((s) => s.id === selectedSubcategoryId) ??
      null
    );
  };

  const getSelectedCategory = () => {
    if (!selectedCategoryId) return null;
    return categories.find((c) => c.id === selectedCategoryId) || null;
  };

  const filteredAttributesList = useMemo(
    () =>
      attributes.filter((attr) =>
        attr.name.toLowerCase().includes(attributeSearch.toLowerCase()),
      ),
    [attributes, attributeSearch],
  );

  const isNewAttributeReady =
    newAttributeForm.name.trim().length > 2 &&
    newAttributeForm.slug.trim().length > 0 &&
    newAttributeForm.values.length > 0;

  const value: CategoriesContextValue = {
    searchTerm,
    setSearchTerm,
    expandedCategories,
    toggleCategory,
    categories,
    attributes,
    filteredCategories,
    modalType,
    editMode,
    selectedCategoryId,
    selectedSubcategoryId,
    categoryForm,
    setCategoryForm,
    subcategoryForm,
    setSubcategoryForm,
    selectedAttributes,
    attributeSearch,
    setAttributeSearch,
    customAttributeIds,
    newAttributeForm,
    setNewAttributeForm,
    newAttributeValueError,
    openAddCategoryModal,
    openEditCategoryModal,
    openAddSubcategoryModal,
    openEditSubcategoryModal,
    openAttributesModal,
    closeModal,
    handleCategoryNameChange,
    handleSubcategoryNameChange,
    handleAttributeNameChange,
    handleNewAttributeValueLabelInput,
    handleNewAttributeValueInput,
    addNewAttributeValue,
    removeNewAttributeValue,
    resetNewAttributeForm,
    handleCreateAttribute,
    toggleNewAttributeFlag,
    handleRemoveCustomAttribute,
    handleSaveCategory,
    handleSaveSubcategory,
    handleSaveAttributes,
    handleDeleteCategory,
    handleDeleteSubcategory,
    handleRestoreCategory,
    handleRestoreSubcategory,
    handleHardDeleteCategory,
    handleHardDeleteSubcategory,
    toggleAttribute,
    getSelectedSubcategory,
    getSelectedCategory,
    filteredAttributesList,
    isNewAttributeReady,
    isActionPending,
  };

  return (
    <CategoriesContext.Provider value={value}>
      {children}
    </CategoriesContext.Provider>
  );
}

export function useCategories() {
  const context = useContext(CategoriesContext);
  if (!context) {
    throw new Error("useCategories must be used within CategoriesProvider");
  }
  return context;
}
