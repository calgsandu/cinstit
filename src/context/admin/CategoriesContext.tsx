"use client";

import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type {
  Attribute,
  Category,
  Subcategory,
} from "@/components/admin/categories/types";
import { generateSlug } from "@/components/admin/categories/utils";

type ModalType = "category" | "subcategory" | "attributes" | null;
type EditMode = { type: "category" | "subcategory"; id: string } | null;

type CategoryFormState = {
  name: string;
  slug: string;
  icon: string;
  image: string;
  metaTitle: string;
  metaDescription: string;
};

type SubcategoryFormState = {
  name: string;
  slug: string;
  metaTitle: string;
  metaDescription: string;
};

type NewAttributeFormState = {
  name: string;
  slug: string;
  isFilterable: boolean;
  isVisible: boolean;
  values: { id: string; value: string; slug: string }[];
  valueInput: string;
};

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
  toggleAttribute: (attributeId: string) => void;
  getSelectedSubcategory: () => Subcategory | null;
  getSelectedCategory: () => Category | null;
  filteredAttributesList: Attribute[];
  isNewAttributeReady: boolean;
};

const CategoriesContext = createContext<CategoriesContextValue | null>(null);

const defaultCategoryForm: CategoryFormState = {
  name: "",
  slug: "",
  icon: "",
  image: "",
  metaTitle: "",
  metaDescription: "",
};

const defaultSubcategoryForm: SubcategoryFormState = {
  name: "",
  slug: "",
  metaTitle: "",
  metaDescription: "",
};

const defaultNewAttributeForm: NewAttributeFormState = {
  name: "",
  slug: "",
  isFilterable: true,
  isVisible: true,
  values: [],
  valueInput: "",
};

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
  const [searchTerm, setSearchTerm] = useState("");
  const [expandedCategories, setExpandedCategories] = useState<string[]>([]);
  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [attributes, setAttributes] = useState<Attribute[]>(initialAttributes);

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
    setModalType("attributes");
  };

  const closeModal = () => {
    setModalType(null);
    setEditMode(null);
    setSelectedCategoryId(null);
    setSelectedSubcategoryId(null);
    setSelectedAttributes([]);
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

  const handleNewAttributeValueInput = (value: string) => {
    setNewAttributeForm((prev) => ({ ...prev, valueInput: value }));
  };

  const addNewAttributeValue = () => {
    if (!newAttributeForm.valueInput.trim()) return;

    const newValue = {
      id: `val-${Date.now()}`,
      value: newAttributeForm.valueInput.trim(),
      slug: generateSlug(newAttributeForm.valueInput.trim()),
    };

    setNewAttributeForm((prev) => ({
      ...prev,
      values: [...prev.values, newValue],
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
    setNewAttributeForm(defaultNewAttributeForm);
  };

  const handleCreateAttribute = () => {
    if (!newAttributeForm.name.trim() || newAttributeForm.values.length === 0)
      return;

    const newAttr: Attribute = {
      id: `attr-${Date.now()}`,
      name: newAttributeForm.name.trim(),
      slug: newAttributeForm.slug,
      isFilterable: newAttributeForm.isFilterable,
      isVisible: newAttributeForm.isVisible,
      values: newAttributeForm.values,
    };

    setAttributes((prev) => [...prev, newAttr]);
    setSelectedAttributes((prev) => [...prev, newAttr.id]);
    setCustomAttributeIds((prev) => [...prev, newAttr.id]);
    resetNewAttributeForm();
  };

  const toggleNewAttributeFlag = (key: "isFilterable" | "isVisible") => {
    setNewAttributeForm((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleRemoveCustomAttribute = (attributeId: string) => {
    setAttributes((prev) => prev.filter((attr) => attr.id !== attributeId));
    setSelectedAttributes((prev) => prev.filter((id) => id !== attributeId));
    setCustomAttributeIds((prev) => prev.filter((id) => id !== attributeId));
  };

  const handleSaveCategory = () => {
    if (!categoryForm.name.trim()) return;

    if (editMode?.type === "category") {
      setCategories((prev) =>
        prev.map((cat) =>
          cat.id === editMode.id
            ? {
                ...cat,
                name: categoryForm.name,
                slug: categoryForm.slug,
                icon: categoryForm.icon || undefined,
                image: categoryForm.image || undefined,
                metaTitle: categoryForm.metaTitle || undefined,
                metaDescription: categoryForm.metaDescription || undefined,
              }
            : cat,
        ),
      );
    } else {
      const newCategory: Category = {
        id: Date.now().toString(),
        name: categoryForm.name,
        slug: categoryForm.slug,
        icon: categoryForm.icon || undefined,
        image: categoryForm.image || undefined,
        metaTitle: categoryForm.metaTitle || undefined,
        metaDescription: categoryForm.metaDescription || undefined,
        subcategories: [],
      };
      setCategories((prev) => [...prev, newCategory]);
    }
    closeModal();
  };

  const handleSaveSubcategory = () => {
    if (!subcategoryForm.name.trim() || !selectedCategoryId) return;

    if (editMode?.type === "subcategory") {
      setCategories((prev) =>
        prev.map((cat) =>
          cat.id === selectedCategoryId
            ? {
                ...cat,
                subcategories: cat.subcategories.map((sub) =>
                  sub.id === editMode.id
                    ? {
                        ...sub,
                        name: subcategoryForm.name,
                        slug: subcategoryForm.slug,
                        metaTitle: subcategoryForm.metaTitle || undefined,
                        metaDescription:
                          subcategoryForm.metaDescription || undefined,
                      }
                    : sub,
                ),
              }
            : cat,
        ),
      );
    } else {
      const newSubcategory: Subcategory = {
        id: Date.now().toString(),
        name: subcategoryForm.name,
        slug: subcategoryForm.slug,
        metaTitle: subcategoryForm.metaTitle || undefined,
        metaDescription: subcategoryForm.metaDescription || undefined,
        attributeIds: [],
        productCount: 0,
      };
      setCategories((prev) =>
        prev.map((cat) =>
          cat.id === selectedCategoryId
            ? { ...cat, subcategories: [...cat.subcategories, newSubcategory] }
            : cat,
        ),
      );
    }
    closeModal();
  };

  const handleSaveAttributes = () => {
    if (!selectedCategoryId || !selectedSubcategoryId) return;

    setCategories((prev) =>
      prev.map((cat) =>
        cat.id === selectedCategoryId
          ? {
              ...cat,
              subcategories: cat.subcategories.map((sub) =>
                sub.id === selectedSubcategoryId
                  ? { ...sub, attributeIds: [...selectedAttributes] }
                  : sub,
              ),
            }
          : cat,
      ),
    );
    closeModal();
  };

  const handleDeleteCategory = (categoryId: string) => {
    if (
      confirm(
        "Esti sigur ca vrei sa stergi aceasta categorie si toate subcategoriile?",
      )
    ) {
      setCategories((prev) => prev.filter((cat) => cat.id !== categoryId));
    }
  };

  const handleDeleteSubcategory = (
    categoryId: string,
    subcategoryId: string,
  ) => {
    if (confirm("Esti sigur ca vrei sa stergi aceasta subcategorie?")) {
      setCategories((prev) =>
        prev.map((cat) =>
          cat.id === categoryId
            ? {
                ...cat,
                subcategories: cat.subcategories.filter(
                  (sub) => sub.id !== subcategoryId,
                ),
              }
            : cat,
        ),
      );
    }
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
    openAddCategoryModal,
    openEditCategoryModal,
    openAddSubcategoryModal,
    openEditSubcategoryModal,
    openAttributesModal,
    closeModal,
    handleCategoryNameChange,
    handleSubcategoryNameChange,
    handleAttributeNameChange,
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
    toggleAttribute,
    getSelectedSubcategory,
    getSelectedCategory,
    filteredAttributesList,
    isNewAttributeReady,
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
