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
  Attribute,
  Category,
  Subcategory,
} from "@/features/catalog";
import { generateSlug, normalizeSlugInput } from "@/lib/utils/slug";
import { useCategoryActions } from "@/features/admin-categories/hooks/useCategoryActions";
import type {
  CategoryFieldErrors,
  CategoriesPendingAction,
  CategoryFormState,
  EditMode,
  ModalType,
  NewAttributeFormState,
  SubcategoryFormState,
} from "@/features/admin-categories/context/categories-shared";
import {
  defaultCategoryForm,
  defaultNewAttributeForm,
  defaultSubcategoryForm,
} from "@/features/admin-categories/context/categories-shared";
import { usePendingActionGuard } from "@/lib/hooks/usePendingActionGuard";
import { useToggleList } from "@/lib/hooks/useToggleList";
import { normalizeCategoryIconKey } from "@/lib/icons/category-icons";
import type { PaginationView } from "@/lib/pagination";

const CATEGORY_SLUG_MAX_LENGTH = 255;
const SUBCATEGORY_SLUG_MAX_LENGTH = 255;
const ATTRIBUTE_SLUG_MAX_LENGTH = 100;

type CategoriesContextValue = {
  pagination: PaginationView;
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
  categoryFieldErrors: CategoryFieldErrors;
  subcategoryFieldErrors: CategoryFieldErrors;
  newAttributeFieldErrors: CategoryFieldErrors;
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
  handleCategorySlugChange: (value: string) => void;
  handleSubcategoryNameChange: (value: string) => void;
  handleSubcategorySlugChange: (value: string) => void;
  handleAttributeNameChange: (value: string) => void;
  handleNewAttributeSlugChange: (value: string) => void;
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
  moveCategory: (categoryId: string, direction: "up" | "down") => void;
  moveSubcategory: (
    categoryId: string,
    subcategoryId: string,
    direction: "up" | "down",
  ) => void;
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
  pagination: PaginationView;
  children: ReactNode;
};

export function CategoriesProvider({
  initialCategories,
  initialAttributes,
  pagination,
  children,
}: CategoriesProviderProps) {
  const router = useRouter();
  const [, startTransition] = useTransition();

  const [searchTerm, setSearchTerm] = useState("");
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
  const [categorySlugEdited, setCategorySlugEdited] = useState(false);
  const [subcategorySlugEdited, setSubcategorySlugEdited] = useState(false);
  const [categoryFieldErrors, setCategoryFieldErrors] =
    useState<CategoryFieldErrors>({});
  const [subcategoryFieldErrors, setSubcategoryFieldErrors] =
    useState<CategoryFieldErrors>({});

  const [selectedAttributes, setSelectedAttributes] = useState<string[]>([]);
  const [attributeSearch, setAttributeSearch] = useState("");
  const [customAttributeIds, setCustomAttributeIds] = useState<string[]>([]);
  const [newAttributeForm, setNewAttributeForm] =
    useState<NewAttributeFormState>(defaultNewAttributeForm);
  const [newAttributeSlugEdited, setNewAttributeSlugEdited] = useState(false);
  const [newAttributeValueError, setNewAttributeValueError] = useState<
    string | null
  >(null);
  const [newAttributeFieldErrors, setNewAttributeFieldErrors] =
    useState<CategoryFieldErrors>({});
  const { isActionPending: isPending, runGuarded } = usePendingActionGuard();

  const refreshPage = () => {
    startTransition(() => {
      router.refresh();
    });
  };

  const getPendingKey = (action: CategoriesPendingAction, id?: string) =>
    id ? `${action}:${id}` : action;

  const isActionPending = (action: CategoriesPendingAction, id?: string) =>
    isPending(getPendingKey(action, id));

  const runWithPendingGuard = async <T,>(
    action: CategoriesPendingAction,
    task: () => Promise<T>,
    id?: string,
  ): Promise<T | null> => {
    const key = getPendingKey(action, id);
    return runGuarded(key, task);
  };

  const { items: expandedCategories, toggleItem: toggleCategory } =
    useToggleList<string>([]);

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
    setCategorySlugEdited(false);
    setCategoryFieldErrors({});
    setEditMode(null);
    setModalType("category");
  };

  const openEditCategoryModal = (category: Category) => {
    setCategoryForm({
      name: category.name,
      slug: category.slug,
      icon: normalizeCategoryIconKey(category.icon) ?? "",
      image: category.image || "",
      metaTitle: category.metaTitle || "",
      metaDescription: category.metaDescription || "",
      showOnHome: Boolean(category.showOnHome),
    });
    setCategorySlugEdited(true);
    setCategoryFieldErrors({});
    setEditMode({ type: "category", id: category.id });
    setModalType("category");
  };

  const openAddSubcategoryModal = (categoryId: string) => {
    setSubcategoryForm(defaultSubcategoryForm);
    setSubcategorySlugEdited(false);
    setSubcategoryFieldErrors({});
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
    setSubcategorySlugEdited(true);
    setSubcategoryFieldErrors({});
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
    setNewAttributeFieldErrors({});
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
    setCategorySlugEdited(false);
    setSubcategorySlugEdited(false);
    setCategoryFieldErrors({});
    setSubcategoryFieldErrors({});
    setNewAttributeFieldErrors({});
    resetNewAttributeForm();
  };

  const handleCategoryNameChange = (value: string) => {
    setCategoryFieldErrors((prev) => {
      if (!prev.name && !prev.slug) return prev;
      return { ...prev, name: [], slug: [] };
    });
    setCategoryForm((prev) => ({
      ...prev,
      name: value,
      slug:
        editMode?.type === "category" || categorySlugEdited
          ? prev.slug
          : generateSlug(value, CATEGORY_SLUG_MAX_LENGTH),
    }));
  };

  const handleCategorySlugChange = (value: string) => {
    setCategoryFieldErrors((prev) => {
      if (!prev.slug) return prev;
      return { ...prev, slug: [] };
    });
    const nextSlug = normalizeSlugInput(value, CATEGORY_SLUG_MAX_LENGTH);
    setCategoryForm((prev) => ({
      ...prev,
      slug: nextSlug,
    }));
    setCategorySlugEdited(nextSlug.trim() !== "");
  };

  const handleSubcategoryNameChange = (value: string) => {
    setSubcategoryFieldErrors((prev) => {
      if (!prev.name && !prev.slug) return prev;
      return { ...prev, name: [], slug: [] };
    });
    setSubcategoryForm((prev) => ({
      ...prev,
      name: value,
      slug:
        editMode?.type === "subcategory" || subcategorySlugEdited
          ? prev.slug
          : generateSlug(value, SUBCATEGORY_SLUG_MAX_LENGTH),
    }));
  };

  const handleSubcategorySlugChange = (value: string) => {
    setSubcategoryFieldErrors((prev) => {
      if (!prev.slug) return prev;
      return { ...prev, slug: [] };
    });
    const nextSlug = normalizeSlugInput(value, SUBCATEGORY_SLUG_MAX_LENGTH);
    setSubcategoryForm((prev) => ({
      ...prev,
      slug: nextSlug,
    }));
    setSubcategorySlugEdited(nextSlug.trim() !== "");
  };

  const handleAttributeNameChange = (value: string) => {
    setNewAttributeFieldErrors((prev) => {
      if (!prev.name && !prev.slug) return prev;
      return { ...prev, name: [], slug: [] };
    });
    setNewAttributeForm((prev) => ({
      ...prev,
      name: value,
      slug: newAttributeSlugEdited
        ? prev.slug
        : generateSlug(value, ATTRIBUTE_SLUG_MAX_LENGTH),
    }));
  };

  const handleNewAttributeSlugChange = (value: string) => {
    setNewAttributeFieldErrors((prev) => {
      if (!prev.slug) return prev;
      return { ...prev, slug: [] };
    });
    const nextSlug = normalizeSlugInput(value, ATTRIBUTE_SLUG_MAX_LENGTH);
    setNewAttributeForm((prev) => ({
      ...prev,
      slug: nextSlug,
    }));
    setNewAttributeSlugEdited(nextSlug.trim() !== "");
  };

  const handleNewAttributeValueLabelInput = (value: string) => {
    setNewAttributeValueError(null);
    setNewAttributeFieldErrors((prev) => {
      if (!prev["values.0.label"]) return prev;
      return { ...prev, "values.0.label": [] };
    });
    setNewAttributeForm((prev) => ({ ...prev, valueLabelInput: value }));
  };

  const handleNewAttributeValueInput = (value: string) => {
    setNewAttributeValueError(null);
    setNewAttributeFieldErrors((prev) => {
      if (!prev["values.0.value"]) return prev;
      return { ...prev, "values.0.value": [] };
    });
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

    const nextSlug =
      generateSlug(rawLabel, ATTRIBUTE_SLUG_MAX_LENGTH) ||
      generateSlug(rawValue, ATTRIBUTE_SLUG_MAX_LENGTH);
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
    setNewAttributeSlugEdited(false);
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
    handleMoveCategoryOrder,
    handleReorderSubcategories,
  } = useCategoryActions({
    categoryForm,
    subcategoryForm,
    newAttributeForm,
    setCategoryFieldErrors,
    setSubcategoryFieldErrors,
    setNewAttributeFieldErrors,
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

  const moveCategory = (categoryId: string, direction: "up" | "down") => {
    if (isActionPending("reorderCategories", categoryId)) return;
    handleMoveCategoryOrder(categoryId, direction);
  };

  const moveSubcategory = (
    categoryId: string,
    subcategoryId: string,
    direction: "up" | "down",
  ) => {
    if (isActionPending("reorderSubcategories", categoryId)) return;

    const categoryIndex = categories.findIndex((cat) => cat.id === categoryId);
    if (categoryIndex < 0) return;
    const category = categories[categoryIndex];
    const subIndex = category.subcategories.findIndex(
      (sub) => sub.id === subcategoryId,
    );
    if (subIndex < 0) return;
    const targetIndex = direction === "up" ? subIndex - 1 : subIndex + 1;
    if (targetIndex < 0 || targetIndex >= category.subcategories.length) return;

    const nextSubcategories = [...category.subcategories];
    [nextSubcategories[subIndex], nextSubcategories[targetIndex]] = [
      nextSubcategories[targetIndex],
      nextSubcategories[subIndex],
    ];
    const nextCategories = [...categories];
    nextCategories[categoryIndex] = {
      ...category,
      subcategories: nextSubcategories,
    };
    setCategories(nextCategories);

    handleReorderSubcategories(
      categoryId,
      nextSubcategories.map((sub) => sub.id),
    );
  };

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
    pagination,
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
    categoryFieldErrors,
    subcategoryFieldErrors,
    newAttributeFieldErrors,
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
    handleCategorySlugChange,
    handleSubcategoryNameChange,
    handleSubcategorySlugChange,
    handleAttributeNameChange,
    handleNewAttributeSlugChange,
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
    moveCategory,
    moveSubcategory,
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
