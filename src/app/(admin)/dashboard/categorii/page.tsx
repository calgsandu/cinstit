"use client";

import { useState } from "react";
import { Anton } from "next/font/google";
import { cn } from "@/lib/utils";
import { useSidemenu } from "@/context/SidemenuContext";
import Sidemenu from "@/components/admin/sidemenu";
import {
  Search,
  ChevronDown,
  ChevronUp,
  Plus,
  Trash2,
  Edit3,
  X,
  FolderTree,
  Layers,
  Check,
  Filter,
  Eye,
  EyeOff,
  Settings2,
  ListPlus,
} from "lucide-react";

const anton = Anton({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-anton",
});

// Mock Data Types
type Attribute = {
  id: string;
  name: string;
  slug: string;
  isFilterable: boolean;
  isVisible: boolean;
  values: { id: string; value: string; slug: string }[];
};

type Subcategory = {
  id: string;
  name: string;
  slug: string;
  metaTitle?: string;
  metaDescription?: string;
  attributeIds: string[];
  productCount: number;
};

type Category = {
  id: string;
  name: string;
  slug: string;
  icon?: string;
  image?: string;
  metaTitle?: string;
  metaDescription?: string;
  subcategories: Subcategory[];
};

// Mock Data
const mockAttributes: Attribute[] = [
  {
    id: "1",
    name: "Culoare",
    slug: "culoare",
    isFilterable: true,
    isVisible: true,
    values: [
      { id: "v1", value: "Negru", slug: "negru" },
      { id: "v2", value: "Alb", slug: "alb" },
      { id: "v3", value: "Rosu", slug: "rosu" },
      { id: "v4", value: "Albastru", slug: "albastru" },
    ],
  },
  {
    id: "2",
    name: "Marime",
    slug: "marime",
    isFilterable: true,
    isVisible: true,
    values: [
      { id: "v5", value: "XS", slug: "xs" },
      { id: "v6", value: "S", slug: "s" },
      { id: "v7", value: "M", slug: "m" },
      { id: "v8", value: "L", slug: "l" },
      { id: "v9", value: "XL", slug: "xl" },
    ],
  },
  {
    id: "3",
    name: "Capacitate",
    slug: "capacitate",
    isFilterable: true,
    isVisible: true,
    values: [
      { id: "v10", value: "64GB", slug: "64gb" },
      { id: "v11", value: "128GB", slug: "128gb" },
      { id: "v12", value: "256GB", slug: "256gb" },
      { id: "v13", value: "512GB", slug: "512gb" },
      { id: "v14", value: "1TB", slug: "1tb" },
    ],
  },
  {
    id: "4",
    name: "Material",
    slug: "material",
    isFilterable: true,
    isVisible: true,
    values: [
      { id: "v15", value: "Piele", slug: "piele" },
      { id: "v16", value: "Plastic", slug: "plastic" },
      { id: "v17", value: "Metal", slug: "metal" },
      { id: "v18", value: "Textil", slug: "textil" },
    ],
  },
  {
    id: "5",
    name: "Rezolutie",
    slug: "rezolutie",
    isFilterable: true,
    isVisible: true,
    values: [
      { id: "v19", value: "HD", slug: "hd" },
      { id: "v20", value: "Full HD", slug: "full-hd" },
      { id: "v21", value: "4K", slug: "4k" },
      { id: "v22", value: "8K", slug: "8k" },
    ],
  },
];

const mockCategories: Category[] = [
  {
    id: "1",
    name: "Electronice",
    slug: "electronice",
    icon: "📱",
    metaTitle: "Electronice - E-Cinstit",
    metaDescription: "Cele mai bune produse electronice",
    subcategories: [
      {
        id: "s1",
        name: "Telefoane",
        slug: "telefoane",
        metaTitle: "Telefoane Mobile",
        attributeIds: ["1", "3"],
        productCount: 45,
      },
      {
        id: "s2",
        name: "Laptopuri",
        slug: "laptopuri",
        attributeIds: ["1", "3", "5"],
        productCount: 32,
      },
      {
        id: "s3",
        name: "Casti",
        slug: "casti",
        attributeIds: ["1", "4"],
        productCount: 28,
      },
      {
        id: "s4",
        name: "Tablete",
        slug: "tablete",
        attributeIds: ["1", "3"],
        productCount: 18,
      },
    ],
  },
  {
    id: "2",
    name: "Fashion",
    slug: "fashion",
    icon: "👕",
    metaTitle: "Fashion - E-Cinstit",
    subcategories: [
      {
        id: "s5",
        name: "Incaltaminte",
        slug: "incaltaminte",
        attributeIds: ["1", "2", "4"],
        productCount: 156,
      },
      {
        id: "s6",
        name: "Haine",
        slug: "haine",
        attributeIds: ["1", "2", "4"],
        productCount: 234,
      },
      {
        id: "s7",
        name: "Accesorii",
        slug: "accesorii",
        attributeIds: ["1", "4"],
        productCount: 89,
      },
    ],
  },
  {
    id: "3",
    name: "Casa & Gradina",
    slug: "casa-gradina",
    icon: "🏠",
    subcategories: [
      {
        id: "s8",
        name: "Mobila",
        slug: "mobila",
        attributeIds: ["1", "4"],
        productCount: 67,
      },
      {
        id: "s9",
        name: "Decoratiuni",
        slug: "decoratiuni",
        attributeIds: ["1"],
        productCount: 123,
      },
    ],
  },
];

type ModalType = "category" | "subcategory" | "attributes" | null;
type EditMode = { type: "category" | "subcategory"; id: string } | null;

export default function CategoriesPage() {
  const { isCollapsed } = useSidemenu();
  const [searchTerm, setSearchTerm] = useState("");
  const [expandedCategories, setExpandedCategories] = useState<string[]>([]);
  const [categories, setCategories] = useState<Category[]>(mockCategories);
  const [attributes, setAttributes] = useState<Attribute[]>(mockAttributes);

  // Modal states
  const [modalType, setModalType] = useState<ModalType>(null);
  const [editMode, setEditMode] = useState<EditMode>(null);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(
    null,
  );
  const [selectedSubcategoryId, setSelectedSubcategoryId] = useState<
    string | null
  >(null);

  // Form states for Category
  const [categoryForm, setCategoryForm] = useState({
    name: "",
    slug: "",
    icon: "",
    image: "",
    metaTitle: "",
    metaDescription: "",
  });

  // Form states for Subcategory
  const [subcategoryForm, setSubcategoryForm] = useState({
    name: "",
    slug: "",
    metaTitle: "",
    metaDescription: "",
  });

  // Attributes management state
  const [selectedAttributes, setSelectedAttributes] = useState<string[]>([]);
  const [attributeSearch, setAttributeSearch] = useState("");
  const [customAttributeIds, setCustomAttributeIds] = useState<string[]>([]);
  const [newAttributeForm, setNewAttributeForm] = useState({
    name: "",
    slug: "",
    isFilterable: true,
    isVisible: true,
    values: [] as { id: string; value: string; slug: string }[],
    valueInput: "",
  });

  // Utility functions
  const generateSlug = (text: string) => {
    return text
      .toLowerCase()
      .replace(/[^\w\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .trim();
  };

  const toggleCategory = (id: string) => {
    setExpandedCategories((prev) =>
      prev.includes(id) ? prev.filter((catId) => catId !== id) : [...prev, id],
    );
  };

  const filteredCategories = categories.filter(
    (cat) =>
      cat.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      cat.subcategories.some((sub) =>
        sub.name.toLowerCase().includes(searchTerm.toLowerCase()),
      ),
  );

  // Modal handlers
  const openAddCategoryModal = () => {
    setCategoryForm({
      name: "",
      slug: "",
      icon: "",
      image: "",
      metaTitle: "",
      metaDescription: "",
    });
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
    setSubcategoryForm({
      name: "",
      slug: "",
      metaTitle: "",
      metaDescription: "",
    });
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

  // Form handlers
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
    setNewAttributeForm({
      name: "",
      slug: "",
      isFilterable: true,
      isVisible: true,
      values: [],
      valueInput: "",
    });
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

  // const getAttributeNames = (attributeIds: string[]) => {
  //   return attributeIds
  //     .map((id) => attributes.find((attr) => attr.id === id)?.name)
  //     .filter(Boolean)
  //     .join(", ");
  // };

  const getSelectedSubcategory = () => {
    if (!selectedCategoryId || !selectedSubcategoryId) return null;
    const category = categories.find((c) => c.id === selectedCategoryId);
    return category?.subcategories.find((s) => s.id === selectedSubcategoryId);
  };

  const filteredAttributesList = attributes.filter((attr) =>
    attr.name.toLowerCase().includes(attributeSearch.toLowerCase()),
  );

  const isNewAttributeReady =
    newAttributeForm.name.trim().length > 2 &&
    newAttributeForm.values.length > 0;

  return (
    <div
      className={cn(
        "min-h-screen grid gap-4 transition-all duration-300",
        "grid-cols-12 auto-rows-auto",
        "md:grid-rows-11",
      )}
    >
      {/* SIDEMENU */}
      <div
        className={cn(
          "transition-all duration-300 row-span-2",
          isCollapsed ? "col-span-2" : "col-span-12",
          "md:row-start-1 md:row-end-6 md:col-start-1",
          isCollapsed ? "md:col-end-2" : "md:col-end-4",
        )}
      >
        <Sidemenu />
      </div>

      {/* CONTENT */}
      <div
        className={cn(
          "bg-cinstit-secondary border-2 border-cinstit-brown rounded-3xl p-4 md:p-8 flex flex-col shadow-sm relative overflow-hidden",
          isCollapsed ? "col-span-10" : "col-span-12",
          "md:row-start-1 md:row-end-6",
          isCollapsed
            ? "md:col-start-2 md:col-end-13"
            : "md:col-start-4 md:col-end-13",
        )}
      >
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
          <div>
            <h1
              className={cn(
                "text-3xl text-cinstit-brown mb-1",
                anton.className,
              )}
            >
              Categorii & Subcategorii
            </h1>
            <p className="text-cinstit-brown/70 font-medium">
              Gestioneaza categoriile, subcategoriile si atributele
            </p>
          </div>
          <button
            onClick={openAddCategoryModal}
            className={cn(
              "w-full md:w-auto justify-center flex items-center gap-2 bg-cinstit-brown text-cinstit-secondary px-6 py-3 rounded-full font-bold hover:bg-cinstit-browndeschis transition-colors",
              anton.className,
            )}
          >
            <Plus className="w-5 h-5" strokeWidth={3} />
            Adauga Categorie
          </button>
        </div>

        {/* Search */}
        <div className="relative mb-6">
          <div className="absolute left-4 top-1/2 -translate-y-1/2 text-cinstit-brown">
            <Search className="w-6 h-6 stroke-[2.5px]" />
          </div>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Cauta categorii sau subcategorii..."
            className="w-full bg-white border-2 border-cinstit-brown/30 rounded-full py-3 pl-12 pr-4 text-cinstit-brown placeholder:text-cinstit-brown/50 focus:outline-none focus:border-cinstit-brown transition-colors font-medium"
          />
        </div>

        {/* Categories List */}
        <div className="flex-1 overflow-y-auto space-y-4">
          {filteredCategories.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-cinstit-brown/50">
              <FolderTree className="w-16 h-16 mb-4" />
              <p className="text-lg font-medium">Nu exista categorii</p>
              <p className="text-sm">Adauga prima categorie pentru a incepe</p>
            </div>
          ) : (
            filteredCategories.map((category) => {
              const isExpanded = expandedCategories.includes(category.id);
              const totalProducts = category.subcategories.reduce(
                (acc, sub) => acc + sub.productCount,
                0,
              );

              return (
                <div
                  key={category.id}
                  className="bg-white rounded-2xl border-2 border-cinstit-brown/20 overflow-hidden"
                >
                  {/* Category Header */}
                  <div
                    className={cn(
                      "flex flex-col md:flex-row md:items-center md:justify-between gap-4 px-4 md:px-6 py-4 transition-colors",
                      isExpanded
                        ? "bg-cinstit-brown text-cinstit-secondary"
                        : "bg-white hover:bg-cinstit-highlight",
                    )}
                  >
                    <button
                      onClick={() => toggleCategory(category.id)}
                      className="flex items-start md:items-center gap-4 flex-1 min-w-0 text-left"
                    >
                      {/* Icon */}
                      <div
                        className={cn(
                          "w-12 h-12 rounded-xl flex items-center justify-center text-2xl",
                          isExpanded
                            ? "bg-cinstit-secondary/20"
                            : "bg-cinstit-highlight",
                        )}
                      >
                        {category.icon || "📁"}
                      </div>

                      {/* Info */}
                      <div className="text-left min-w-0">
                        <h2
                          className={cn(
                            "text-xl wrap-break-word",
                            anton.className,
                          )}
                        >
                          {category.name}
                        </h2>
                        <p
                          className={cn(
                            "text-sm font-medium",
                            isExpanded
                              ? "text-cinstit-secondary/70"
                              : "text-cinstit-brown/60",
                          )}
                        >
                          {category.subcategories.length} subcategorii •{" "}
                          {totalProducts} produse
                        </p>
                      </div>
                    </button>

                    {/* Actions */}
                    <div className="flex items-center gap-2 flex-wrap justify-end md:justify-normal">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          openAddSubcategoryModal(category.id);
                        }}
                        className={cn(
                          "p-2 rounded-full transition-colors",
                          isExpanded
                            ? "hover:bg-cinstit-secondary/20 text-cinstit-secondary"
                            : "hover:bg-cinstit-main text-cinstit-brown",
                        )}
                        title="Adauga subcategorie"
                      >
                        <Plus className="w-5 h-5" strokeWidth={2.5} />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          openEditCategoryModal(category);
                        }}
                        className={cn(
                          "p-2 rounded-full transition-colors",
                          isExpanded
                            ? "hover:bg-cinstit-secondary/20 text-cinstit-secondary"
                            : "hover:bg-cinstit-highlight text-cinstit-brown",
                        )}
                        title="Editeaza categoria"
                      >
                        <Edit3 className="w-5 h-5" strokeWidth={2.5} />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteCategory(category.id);
                        }}
                        className={cn(
                          "p-2 rounded-full transition-colors",
                          isExpanded
                            ? "hover:bg-red-500/20 text-red-300"
                            : "hover:bg-red-100 text-red-500",
                        )}
                        title="Sterge categoria"
                      >
                        <Trash2 className="w-5 h-5" strokeWidth={2.5} />
                      </button>
                      <button
                        onClick={() => toggleCategory(category.id)}
                        className={cn(
                          "p-2 rounded-full transition-colors ml-2",
                          isExpanded
                            ? "hover:bg-cinstit-secondary/20"
                            : "hover:bg-cinstit-highlight",
                        )}
                      >
                        {isExpanded ? (
                          <ChevronUp className="w-6 h-6" strokeWidth={2.5} />
                        ) : (
                          <ChevronDown className="w-6 h-6" strokeWidth={2.5} />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Subcategories */}
                  {isExpanded && (
                    <div className="p-4 bg-cinstit-secondary/50 space-y-3">
                      {category.subcategories.length === 0 ? (
                        <div className="text-center py-8 text-cinstit-brown/50">
                          <Layers className="w-10 h-10 mx-auto mb-2 opacity-50" />
                          <p className="font-medium">Nu exista subcategorii</p>
                          <button
                            onClick={() => openAddSubcategoryModal(category.id)}
                            className="text-cinstit-brown underline text-sm mt-1"
                          >
                            Adauga prima subcategorie
                          </button>
                        </div>
                      ) : (
                        <>
                          {/* Subcategories Header */}
                          <div className="-mx-4 px-4 overflow-x-auto">
                            <div className="min-w-[820px]">
                              <div className="grid grid-cols-12 gap-4 px-4 py-2 text-sm font-bold text-cinstit-brown/60 whitespace-nowrap">
                                <div className="col-span-3">Nume</div>
                                <div className="col-span-2">Slug</div>
                                <div className="col-span-4">Atribute</div>
                                <div className="col-span-1 text-center">
                                  Produse
                                </div>
                                <div className="col-span-2 text-center">
                                  Actiuni
                                </div>
                              </div>

                              {/* Subcategories List */}
                              <div className="space-y-2">
                                {category.subcategories.map((subcategory) => (
                                  <div
                                    key={subcategory.id}
                                    className="grid grid-cols-12 gap-4 px-4 py-4 bg-white rounded-xl border border-cinstit-brown/10 items-center hover:border-cinstit-brown/30 transition-colors whitespace-nowrap"
                                  >
                                    <div className="col-span-3">
                                      <div className="flex items-center gap-2">
                                        <Layers className="w-4 h-4 text-cinstit-brown/50" />
                                        <span className="font-bold text-cinstit-brown">
                                          {subcategory.name}
                                        </span>
                                      </div>
                                    </div>
                                    <div className="col-span-2">
                                      <span className="text-sm text-cinstit-brown/60 font-mono bg-cinstit-secondary px-2 py-1 rounded">
                                        /{subcategory.slug}
                                      </span>
                                    </div>
                                    <div className="col-span-4">
                                      {subcategory.attributeIds.length > 0 ? (
                                        <div className="flex flex-wrap gap-1">
                                          {subcategory.attributeIds
                                            .slice(0, 3)
                                            .map((attrId) => {
                                              const attr = attributes.find(
                                                (a) => a.id === attrId,
                                              );
                                              return attr ? (
                                                <span
                                                  key={attrId}
                                                  className="px-2 py-0.5 bg-cinstit-highlight text-cinstit-brown text-xs font-medium rounded-full"
                                                >
                                                  {attr.name}
                                                </span>
                                              ) : null;
                                            })}
                                          {subcategory.attributeIds.length >
                                            3 && (
                                            <span className="px-2 py-0.5 bg-cinstit-brown/10 text-cinstit-brown text-xs font-medium rounded-full">
                                              +
                                              {subcategory.attributeIds.length -
                                                3}
                                            </span>
                                          )}
                                        </div>
                                      ) : (
                                        <span className="text-sm text-cinstit-brown/40 italic">
                                          Niciun atribut
                                        </span>
                                      )}
                                    </div>
                                    <div className="col-span-1 text-center">
                                      <span className="font-bold text-cinstit-brown">
                                        {subcategory.productCount}
                                      </span>
                                    </div>
                                    <div className="col-span-2 flex justify-center gap-1">
                                      <button
                                        onClick={() =>
                                          openAttributesModal(
                                            category.id,
                                            subcategory,
                                          )
                                        }
                                        className="p-2 rounded-lg hover:bg-cinstit-main text-cinstit-brown transition-colors"
                                        title="Gestioneaza atribute"
                                      >
                                        <Settings2
                                          className="w-4 h-4"
                                          strokeWidth={2.5}
                                        />
                                      </button>
                                      <button
                                        onClick={() =>
                                          openEditSubcategoryModal(
                                            category.id,
                                            subcategory,
                                          )
                                        }
                                        className="p-2 rounded-lg hover:bg-cinstit-highlight text-cinstit-brown transition-colors"
                                        title="Editeaza"
                                      >
                                        <Edit3
                                          className="w-4 h-4"
                                          strokeWidth={2.5}
                                        />
                                      </button>
                                      <button
                                        onClick={() =>
                                          handleDeleteSubcategory(
                                            category.id,
                                            subcategory.id,
                                          )
                                        }
                                        className="p-2 rounded-lg hover:bg-red-100 text-red-500 transition-colors"
                                        title="Sterge"
                                      >
                                        <Trash2
                                          className="w-4 h-4"
                                          strokeWidth={2.5}
                                        />
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        </>
                      )}

                      {/* Add Subcategory Button */}
                      {category.subcategories.length > 0 && (
                        <button
                          onClick={() => openAddSubcategoryModal(category.id)}
                          className="mt-3 w-full py-3 border-2 border-dashed border-cinstit-brown/30 rounded-xl text-cinstit-brown/60 hover:border-cinstit-brown hover:text-cinstit-brown transition-colors flex items-center justify-center gap-2 font-medium"
                        >
                          <Plus className="w-4 h-4" />
                          Adauga subcategorie
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* MODALS */}
      {modalType && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-cinstit-secondary rounded-3xl w-full max-w-lg max-h-[90vh] overflow-y-auto border-2 border-cinstit-brown shadow-xl">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b-2 border-cinstit-brown/20 sticky top-0 bg-cinstit-secondary rounded-t-3xl">
              <h2 className={cn("text-xl text-cinstit-brown", anton.className)}>
                {modalType === "category" &&
                  (editMode ? "Editeaza Categoria" : "Adauga Categorie")}
                {modalType === "subcategory" &&
                  (editMode ? "Editeaza Subcategoria" : "Adauga Subcategorie")}
                {modalType === "attributes" && "Gestioneaza Atribute"}
              </h2>
              <button
                onClick={closeModal}
                className="p-2 rounded-full hover:bg-cinstit-brown/10 text-cinstit-brown transition-colors"
              >
                <X className="w-5 h-5" strokeWidth={2.5} />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 space-y-4">
              {/* Category Form */}
              {modalType === "category" && (
                <>
                  <div>
                    <label
                      className={cn(
                        "text-sm text-cinstit-brown mb-2 block",
                        anton.className,
                      )}
                    >
                      Nume Categorie *
                    </label>
                    <input
                      type="text"
                      value={categoryForm.name}
                      onChange={(e) => handleCategoryNameChange(e.target.value)}
                      placeholder="ex: Electronice"
                      className="w-full px-4 py-3 border-2 border-cinstit-brown/30 rounded-xl bg-white text-cinstit-brown font-medium placeholder:text-cinstit-brown/40 focus:outline-none focus:border-cinstit-brown transition-colors"
                    />
                  </div>

                  <div>
                    <label
                      className={cn(
                        "text-sm text-cinstit-brown mb-2 block",
                        anton.className,
                      )}
                    >
                      Slug (URL)
                    </label>
                    <input
                      type="text"
                      value={categoryForm.slug}
                      onChange={(e) =>
                        setCategoryForm((prev) => ({
                          ...prev,
                          slug: e.target.value,
                        }))
                      }
                      placeholder="generat automat din nume"
                      className="w-full px-4 py-3 border-2 border-cinstit-brown/30 rounded-xl bg-white text-cinstit-brown font-medium placeholder:text-cinstit-brown/40 focus:outline-none focus:border-cinstit-brown transition-colors font-mono"
                    />
                  </div>

                  <div>
                    <label
                      className={cn(
                        "text-sm text-cinstit-brown mb-2 block",
                        anton.className,
                      )}
                    >
                      Icon (Emoji)
                    </label>
                    <input
                      type="text"
                      value={categoryForm.icon}
                      onChange={(e) =>
                        setCategoryForm((prev) => ({
                          ...prev,
                          icon: e.target.value,
                        }))
                      }
                      placeholder="ex: 📱"
                      className="w-full px-4 py-3 border-2 border-cinstit-brown/30 rounded-xl bg-white text-cinstit-brown font-medium placeholder:text-cinstit-brown/40 focus:outline-none focus:border-cinstit-brown transition-colors"
                    />
                  </div>

                  <div>
                    <label
                      className={cn(
                        "text-sm text-cinstit-brown mb-2 block",
                        anton.className,
                      )}
                    >
                      URL Imagine
                    </label>
                    <input
                      type="text"
                      value={categoryForm.image}
                      onChange={(e) =>
                        setCategoryForm((prev) => ({
                          ...prev,
                          image: e.target.value,
                        }))
                      }
                      placeholder="https://..."
                      className="w-full px-4 py-3 border-2 border-cinstit-brown/30 rounded-xl bg-white text-cinstit-brown font-medium placeholder:text-cinstit-brown/40 focus:outline-none focus:border-cinstit-brown transition-colors"
                    />
                  </div>

                  <div>
                    <label
                      className={cn(
                        "text-sm text-cinstit-brown mb-2 block",
                        anton.className,
                      )}
                    >
                      Meta Title (SEO)
                    </label>
                    <input
                      type="text"
                      value={categoryForm.metaTitle}
                      onChange={(e) =>
                        setCategoryForm((prev) => ({
                          ...prev,
                          metaTitle: e.target.value,
                        }))
                      }
                      placeholder="Titlu pentru motoare de cautare"
                      className="w-full px-4 py-3 border-2 border-cinstit-brown/30 rounded-xl bg-white text-cinstit-brown font-medium placeholder:text-cinstit-brown/40 focus:outline-none focus:border-cinstit-brown transition-colors"
                    />
                  </div>

                  <div>
                    <label
                      className={cn(
                        "text-sm text-cinstit-brown mb-2 block",
                        anton.className,
                      )}
                    >
                      Meta Description (SEO)
                    </label>
                    <textarea
                      value={categoryForm.metaDescription}
                      onChange={(e) =>
                        setCategoryForm((prev) => ({
                          ...prev,
                          metaDescription: e.target.value,
                        }))
                      }
                      placeholder="Descriere pentru motoare de cautare"
                      rows={3}
                      className="w-full px-4 py-3 border-2 border-cinstit-brown/30 rounded-xl bg-white text-cinstit-brown font-medium placeholder:text-cinstit-brown/40 focus:outline-none focus:border-cinstit-brown transition-colors resize-none"
                    />
                  </div>
                </>
              )}

              {/* Subcategory Form */}
              {modalType === "subcategory" && (
                <>
                  <div className="bg-cinstit-highlight/50 rounded-xl p-3 mb-2">
                    <p className="text-sm text-cinstit-brown">
                      <span className="font-bold">Categorie parinte:</span>{" "}
                      {
                        categories.find((c) => c.id === selectedCategoryId)
                          ?.name
                      }
                    </p>
                  </div>

                  <div>
                    <label
                      className={cn(
                        "text-sm text-cinstit-brown mb-2 block",
                        anton.className,
                      )}
                    >
                      Nume Subcategorie *
                    </label>
                    <input
                      type="text"
                      value={subcategoryForm.name}
                      onChange={(e) =>
                        handleSubcategoryNameChange(e.target.value)
                      }
                      placeholder="ex: Telefoane"
                      className="w-full px-4 py-3 border-2 border-cinstit-brown/30 rounded-xl bg-white text-cinstit-brown font-medium placeholder:text-cinstit-brown/40 focus:outline-none focus:border-cinstit-brown transition-colors"
                    />
                  </div>

                  <div>
                    <label
                      className={cn(
                        "text-sm text-cinstit-brown mb-2 block",
                        anton.className,
                      )}
                    >
                      Slug (URL)
                    </label>
                    <input
                      type="text"
                      value={subcategoryForm.slug}
                      onChange={(e) =>
                        setSubcategoryForm((prev) => ({
                          ...prev,
                          slug: e.target.value,
                        }))
                      }
                      placeholder="generat automat din nume"
                      className="w-full px-4 py-3 border-2 border-cinstit-brown/30 rounded-xl bg-white text-cinstit-brown font-medium placeholder:text-cinstit-brown/40 focus:outline-none focus:border-cinstit-brown transition-colors font-mono"
                    />
                  </div>

                  <div>
                    <label
                      className={cn(
                        "text-sm text-cinstit-brown mb-2 block",
                        anton.className,
                      )}
                    >
                      Meta Title (SEO)
                    </label>
                    <input
                      type="text"
                      value={subcategoryForm.metaTitle}
                      onChange={(e) =>
                        setSubcategoryForm((prev) => ({
                          ...prev,
                          metaTitle: e.target.value,
                        }))
                      }
                      placeholder="Titlu pentru motoare de cautare"
                      className="w-full px-4 py-3 border-2 border-cinstit-brown/30 rounded-xl bg-white text-cinstit-brown font-medium placeholder:text-cinstit-brown/40 focus:outline-none focus:border-cinstit-brown transition-colors"
                    />
                  </div>

                  <div>
                    <label
                      className={cn(
                        "text-sm text-cinstit-brown mb-2 block",
                        anton.className,
                      )}
                    >
                      Meta Description (SEO)
                    </label>
                    <textarea
                      value={subcategoryForm.metaDescription}
                      onChange={(e) =>
                        setSubcategoryForm((prev) => ({
                          ...prev,
                          metaDescription: e.target.value,
                        }))
                      }
                      placeholder="Descriere pentru motoare de cautare"
                      rows={3}
                      className="w-full px-4 py-3 border-2 border-cinstit-brown/30 rounded-xl bg-white text-cinstit-brown font-medium placeholder:text-cinstit-brown/40 focus:outline-none focus:border-cinstit-brown transition-colors resize-none"
                    />
                  </div>
                </>
              )}

              {/* Attributes Form */}
              {modalType === "attributes" && (
                <>
                  <div className="bg-cinstit-highlight/50 rounded-xl p-3 mb-2">
                    <p className="text-sm text-cinstit-brown">
                      <span className="font-bold">Subcategorie:</span>{" "}
                      {getSelectedSubcategory()?.name}
                    </p>
                    <p className="text-xs text-cinstit-brown/60 mt-1">
                      Selecteaza atributele disponibile pentru produsele din
                      aceasta subcategorie
                    </p>
                  </div>

                  <div className="space-y-2">
                    <div className="relative">
                      <Search className="w-4 h-4 text-cinstit-brown/40 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={attributeSearch}
                        onChange={(e) => setAttributeSearch(e.target.value)}
                        placeholder="Cauta atribut"
                        className="w-full pl-9 pr-3 py-2 rounded-lg border border-cinstit-brown/20 text-sm text-cinstit-brown bg-white focus:outline-none focus:border-cinstit-brown/60"
                      />
                    </div>

                    <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
                      {filteredAttributesList.length === 0 && (
                        <div className="text-center text-sm text-cinstit-brown/50 py-8 bg-white rounded-xl border border-dashed border-cinstit-brown/20">
                          Nu exista atribute care sa corespunda cautarii
                        </div>
                      )}

                      {filteredAttributesList.map((attr) => {
                        const isSelected = selectedAttributes.includes(attr.id);
                        return (
                          <button
                            key={attr.id}
                            onClick={() => toggleAttribute(attr.id)}
                            className={cn(
                              "w-full flex items-center justify-between px-4 py-3 rounded-xl border-2 transition-all",
                              isSelected
                                ? "border-cinstit-brown bg-cinstit-main"
                                : "border-cinstit-brown/20 bg-white hover:border-cinstit-brown/40",
                            )}
                          >
                            <div className="flex items-center gap-3">
                              <div
                                className={cn(
                                  "w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all",
                                  isSelected
                                    ? "border-cinstit-brown bg-cinstit-brown"
                                    : "border-cinstit-brown/30",
                                )}
                              >
                                {isSelected && (
                                  <Check
                                    className="w-4 h-4 text-cinstit-secondary"
                                    strokeWidth={3}
                                  />
                                )}
                              </div>
                              <div className="text-left">
                                <p className="font-bold text-cinstit-brown">
                                  {attr.name}
                                </p>
                                <p className="text-xs text-cinstit-brown/60">
                                  {attr.values.length} valori •{" "}
                                  {attr.isFilterable && "Filtrabil"}{" "}
                                  {attr.isVisible && "• Vizibil"}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              {attr.isFilterable && (
                                <Filter className="w-4 h-4 text-cinstit-brown/50" />
                              )}
                              {attr.isVisible ? (
                                <Eye className="w-4 h-4 text-cinstit-brown/50" />
                              ) : (
                                <EyeOff className="w-4 h-4 text-cinstit-brown/30" />
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {selectedAttributes.length > 0 && (
                    <div className="mt-4 p-3 bg-white rounded-xl border border-cinstit-brown/20">
                      <p className="text-sm font-bold text-cinstit-brown mb-2">
                        Atribute selectate ({selectedAttributes.length}):
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {selectedAttributes.map((attrId) => {
                          const attr = attributes.find((a) => a.id === attrId);
                          return attr ? (
                            <span
                              key={attrId}
                              className="px-3 py-1 bg-cinstit-main text-cinstit-brown text-sm font-medium rounded-full"
                            >
                              {attr.name}
                            </span>
                          ) : null;
                        })}
                      </div>
                    </div>
                  )}

                  <div className="pt-4 border-t border-cinstit-brown/20 space-y-4">
                    <div className="flex items-center gap-2">
                      <ListPlus className="w-4 h-4 text-cinstit-brown" />
                      <p className="font-bold text-cinstit-brown text-sm">
                        Adauga un atribut nou pentru aceasta subcategorie
                      </p>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <label
                          className={cn(
                            "text-xs text-cinstit-brown/70 mb-1 block",
                            anton.className,
                          )}
                        >
                          Nume atribut
                        </label>
                        <input
                          type="text"
                          value={newAttributeForm.name}
                          onChange={(e) =>
                            handleAttributeNameChange(e.target.value)
                          }
                          placeholder="ex: Lungime"
                          className="w-full px-3 py-2 rounded-lg border border-cinstit-brown/30 bg-white text-sm text-cinstit-brown focus:outline-none focus:border-cinstit-brown"
                        />
                      </div>

                      <div>
                        <label
                          className={cn(
                            "text-xs text-cinstit-brown/70 mb-1 block",
                            anton.className,
                          )}
                        >
                          Slug (generat automat)
                        </label>
                        <input
                          type="text"
                          value={newAttributeForm.slug}
                          onChange={(e) =>
                            setNewAttributeForm((prev) => ({
                              ...prev,
                              slug: e.target.value,
                            }))
                          }
                          className="w-full px-3 py-2 rounded-lg border border-cinstit-brown/30 bg-white text-sm text-cinstit-brown focus:outline-none focus:border-cinstit-brown font-mono"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => toggleNewAttributeFlag("isFilterable")}
                          className={cn(
                            "px-3 py-2 rounded-xl border text-sm font-semibold transition-colors",
                            newAttributeForm.isFilterable
                              ? "border-cinstit-brown bg-cinstit-main text-cinstit-brown"
                              : "border-cinstit-brown/30 text-cinstit-brown",
                          )}
                        >
                          Filtrabil
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleNewAttributeFlag("isVisible")}
                          className={cn(
                            "px-3 py-2 rounded-xl border text-sm font-semibold transition-colors",
                            newAttributeForm.isVisible
                              ? "border-cinstit-brown bg-cinstit-main text-cinstit-brown"
                              : "border-cinstit-brown/30 text-cinstit-brown",
                          )}
                        >
                          Vizibil pe pagina
                        </button>
                      </div>

                      <div>
                        <label
                          className={cn(
                            "text-xs text-cinstit-brown/70 mb-1 block",
                            anton.className,
                          )}
                        >
                          Valori atribut
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={newAttributeForm.valueInput}
                            onChange={(e) =>
                              handleNewAttributeValueInput(e.target.value)
                            }
                            placeholder="ex: 50 cm"
                            className="flex-1 px-3 py-2 rounded-lg border border-cinstit-brown/30 bg-white text-sm text-cinstit-brown focus:outline-none focus:border-cinstit-brown"
                          />
                          <button
                            type="button"
                            onClick={addNewAttributeValue}
                            className="px-3 py-2 rounded-lg bg-cinstit-brown text-cinstit-secondary text-sm font-bold disabled:opacity-50"
                            disabled={!newAttributeForm.valueInput.trim()}
                          >
                            Adauga
                          </button>
                        </div>
                        {newAttributeForm.values.length > 0 && (
                          <div className="flex flex-wrap gap-2 mt-2">
                            {newAttributeForm.values.map((val) => (
                              <span
                                key={val.id}
                                className="flex items-center gap-1 px-3 py-1 bg-cinstit-highlight rounded-full text-xs text-cinstit-brown"
                              >
                                {val.value}
                                <button
                                  type="button"
                                  onClick={() =>
                                    removeNewAttributeValue(val.id)
                                  }
                                  className="text-cinstit-brown/70 hover:text-cinstit-brown"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={handleCreateAttribute}
                        disabled={!isNewAttributeReady}
                        className={cn(
                          "w-full py-2 rounded-xl font-bold text-sm transition-colors",
                          isNewAttributeReady
                            ? "bg-cinstit-brown text-cinstit-secondary hover:bg-cinstit-browndeschis"
                            : "bg-gray-200 text-gray-500 cursor-not-allowed",
                        )}
                      >
                        Salveaza atributul si asociaza-l
                      </button>
                    </div>

                    {customAttributeIds.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-xs uppercase tracking-wide text-cinstit-brown/60 font-semibold">
                          Atribute create in aceasta sesiune
                        </p>
                        {customAttributeIds.map((attrId) => {
                          const attr = attributes.find(
                            (item) => item.id === attrId,
                          );
                          if (!attr) return null;

                          return (
                            <div
                              key={attrId}
                              className="flex items-center justify-between px-3 py-2 rounded-lg border border-cinstit-brown/20 bg-white text-sm"
                            >
                              <div>
                                <p className="font-semibold text-cinstit-brown">
                                  {attr.name}
                                </p>
                                <p className="text-xs text-cinstit-brown/60">
                                  {attr.values.length} valori •{" "}
                                  {attr.isFilterable ? "Filtrabil" : "Static"}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  handleRemoveCustomAttribute(attrId)
                                }
                                className="p-2 rounded-full text-red-500 hover:bg-red-50"
                                title="Sterge atributul personalizat"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* Modal Footer */}
            <div className="flex justify-end gap-3 px-6 py-4 border-t-2 border-cinstit-brown/20 sticky bottom-0 bg-cinstit-secondary rounded-b-3xl">
              <button
                onClick={closeModal}
                className={cn(
                  "px-6 py-2.5 rounded-full font-bold bg-cinstit-highlight text-cinstit-brown hover:bg-cinstit-main transition-colors",
                  anton.className,
                )}
              >
                Anuleaza
              </button>
              <button
                onClick={() => {
                  if (modalType === "category") handleSaveCategory();
                  else if (modalType === "subcategory") handleSaveSubcategory();
                  else if (modalType === "attributes") handleSaveAttributes();
                }}
                disabled={
                  (modalType === "category" && !categoryForm.name.trim()) ||
                  (modalType === "subcategory" && !subcategoryForm.name.trim())
                }
                className={cn(
                  "px-6 py-2.5 rounded-full font-bold transition-colors",
                  anton.className,
                  (modalType === "category" && !categoryForm.name.trim()) ||
                    (modalType === "subcategory" &&
                      !subcategoryForm.name.trim())
                    ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                    : "bg-cinstit-brown text-cinstit-secondary hover:bg-cinstit-browndeschis",
                )}
              >
                {editMode ? "Salveaza Modificarile" : "Adauga"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
