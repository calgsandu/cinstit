"use client";

import type { Dispatch, SetStateAction } from "react";
import { toast } from "react-toastify";
import {
  createAttributeAction,
  deleteAttributeAction,
  deleteCategoryAction,
  deleteSubcategoryAction,
  hardDeleteCategoryAction,
  hardDeleteSubcategoryAction,
  restoreCategoryAction,
  restoreSubcategoryAction,
  saveCategoryAction,
  saveSubcategoryAction,
  saveSubcategoryAttributesAction,
} from "@/features/admin-categories/actions";
import { normalizeCategoryIconKey } from "@/lib/icons/category-icons";
import type {
  CategoriesPendingAction,
  CategoryFormState,
  EditMode,
  NewAttributeFormState,
  SubcategoryFormState,
} from "@/features/admin-categories/context/categories-shared";

type UseCategoryActionsParams = {
  categoryForm: CategoryFormState;
  subcategoryForm: SubcategoryFormState;
  newAttributeForm: NewAttributeFormState;
  editMode: EditMode;
  selectedCategoryId: string | null;
  selectedSubcategoryId: string | null;
  selectedAttributes: string[];
  setSelectedAttributes: Dispatch<SetStateAction<string[]>>;
  setCustomAttributeIds: Dispatch<SetStateAction<string[]>>;
  setNewAttributeForm: Dispatch<SetStateAction<NewAttributeFormState>>;
  refreshPage: () => void;
  closeModal: () => void;
  resetNewAttributeForm: () => void;
  runWithPendingGuard: <T>(
    action: CategoriesPendingAction,
    task: () => Promise<T>,
    id?: string,
  ) => Promise<T | null>;
  isActionPending: (action: CategoriesPendingAction, id?: string) => boolean;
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

export function useCategoryActions({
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
}: UseCategoryActionsParams) {
  const handleCreateAttribute = () => {
    if (!newAttributeForm.name.trim() || newAttributeForm.values.length === 0) {
      return;
    }

    void (async () => {
      const result = await runWithPendingGuard("createAttribute", () =>
        toast
          .promise(
            createAttributeAction({
              name: newAttributeForm.name,
              slug: newAttributeForm.slug,
              valueType: newAttributeForm.valueType,
              isFilterable: newAttributeForm.isFilterable,
              isVisible: newAttributeForm.isVisible,
              values: newAttributeForm.values.map((item) => ({
                label: item.label,
                value: item.value,
                unit: undefined,
                slug: item.slug,
              })),
            }),
            toastOptions(
              "Se creeaza atributul...",
              "Atributul a fost creat.",
              "Nu s-a putut crea atributul.",
            ),
          )
          .catch(() => null),
      );

      if (!result) return;

      refreshPage();
      setSelectedAttributes((prev) =>
        prev.includes(result.createdAttributeId)
          ? prev
          : [...prev, result.createdAttributeId],
      );
      setCustomAttributeIds((prev) =>
        prev.includes(result.createdAttributeId)
          ? prev
          : [...prev, result.createdAttributeId],
      );
      resetNewAttributeForm();
    })();
  };

  const toggleNewAttributeFlag = (key: "isFilterable" | "isVisible") => {
    setNewAttributeForm((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleRemoveCustomAttribute = (attributeId: string) => {
    void (async () => {
      const deleted = await runWithPendingGuard(
        "removeCustomAttribute",
        () =>
          toast
            .promise(
              deleteAttributeAction(attributeId),
              toastOptions(
                "Se sterge atributul...",
                "Atributul a fost sters.",
                "Nu s-a putut sterge atributul.",
              ),
            )
            .then(() => true)
            .catch(() => false),
        attributeId,
      );

      if (!deleted) return;

      refreshPage();
      setSelectedAttributes((prev) => prev.filter((id) => id !== attributeId));
      setCustomAttributeIds((prev) => prev.filter((id) => id !== attributeId));
    })();
  };

  const handleSaveCategory = () => {
    if (!categoryForm.name.trim()) return;

    void (async () => {
      const normalizedIcon = normalizeCategoryIconKey(categoryForm.icon);

      if (categoryForm.icon.trim() && !normalizedIcon) {
        toast.error(
          "Iconita trebuie sa fie un data URL SVG Lucide valid sau o cheie Lucide valida.",
        );
        return;
      }

      const saved = await runWithPendingGuard("saveCategory", () =>
        toast
          .promise(
            saveCategoryAction({
              id: editMode?.type === "category" ? editMode.id : undefined,
              name: categoryForm.name,
              slug: categoryForm.slug,
              icon: normalizedIcon,
              image: categoryForm.image,
              metaTitle: categoryForm.metaTitle,
              metaDescription: categoryForm.metaDescription,
            }),
            toastOptions(
              editMode?.type === "category"
                ? "Se actualizeaza categoria..."
                : "Se creeaza categoria...",
              editMode?.type === "category"
                ? "Categoria a fost actualizata."
                : "Categoria a fost creata.",
              "Nu s-a putut salva categoria.",
            ),
          )
          .then(() => true)
          .catch(() => false),
      );

      if (!saved) return;

      refreshPage();
      closeModal();
    })();
  };

  const handleSaveSubcategory = () => {
    if (!subcategoryForm.name.trim() || !selectedCategoryId) return;

    void (async () => {
      const saved = await runWithPendingGuard("saveSubcategory", () =>
        toast
          .promise(
            saveSubcategoryAction({
              id: editMode?.type === "subcategory" ? editMode.id : undefined,
              categoryId: selectedCategoryId,
              name: subcategoryForm.name,
              slug: subcategoryForm.slug,
              metaTitle: subcategoryForm.metaTitle,
              metaDescription: subcategoryForm.metaDescription,
            }),
            toastOptions(
              editMode?.type === "subcategory"
                ? "Se actualizeaza subcategoria..."
                : "Se creeaza subcategoria...",
              editMode?.type === "subcategory"
                ? "Subcategoria a fost actualizata."
                : "Subcategoria a fost creata.",
              "Nu s-a putut salva subcategoria.",
            ),
          )
          .then(() => true)
          .catch(() => false),
      );

      if (!saved) return;

      refreshPage();
      closeModal();
    })();
  };

  const handleSaveAttributes = () => {
    if (!selectedCategoryId || !selectedSubcategoryId) return;

    void (async () => {
      const saved = await runWithPendingGuard("saveAttributes", () =>
        toast
          .promise(
            saveSubcategoryAttributesAction({
              subcategoryId: selectedSubcategoryId,
              attributeIds: selectedAttributes,
            }),
            toastOptions(
              "Se salveaza atributele...",
              "Atributele subcategoriei au fost salvate.",
              "Nu s-a putut salva atributele subcategoriei.",
            ),
          )
          .then(() => true)
          .catch(() => false),
      );

      if (!saved) return;

      refreshPage();
      closeModal();
    })();
  };

  const handleDeleteCategory = (categoryId: string) => {
    if (isActionPending("deleteCategory", categoryId)) return;
    if (
      !confirm(
        "Esti sigur ca vrei sa dezactivezi aceasta categorie si toate subcategoriile?",
      )
    ) {
      return;
    }

    void (async () => {
      const deleted = await runWithPendingGuard(
        "deleteCategory",
        () =>
          toast
            .promise(
              deleteCategoryAction(categoryId),
              toastOptions(
                "Se dezactiveaza categoria...",
                "Categoria a fost dezactivata.",
                "Nu s-a putut sterge categoria.",
              ),
            )
            .then(() => true)
            .catch(() => false),
        categoryId,
      );

      if (!deleted) return;

      refreshPage();
    })();
  };

  const handleDeleteSubcategory = (
    _categoryId: string,
    subcategoryId: string,
  ) => {
    if (isActionPending("deleteSubcategory", subcategoryId)) return;
    if (!confirm("Esti sigur ca vrei sa dezactivezi aceasta subcategorie?")) {
      return;
    }

    void (async () => {
      const deleted = await runWithPendingGuard(
        "deleteSubcategory",
        () =>
          toast
            .promise(
              deleteSubcategoryAction(subcategoryId),
              toastOptions(
                "Se dezactiveaza subcategoria...",
                "Subcategoria a fost dezactivata.",
                "Nu s-a putut sterge subcategoria.",
              ),
            )
            .then(() => true)
            .catch(() => false),
        subcategoryId,
      );

      if (!deleted) return;

      refreshPage();
    })();
  };

  const handleRestoreCategory = (categoryId: string) => {
    if (isActionPending("restoreCategory", categoryId)) return;

    void (async () => {
      const restored = await runWithPendingGuard(
        "restoreCategory",
        () =>
          toast
            .promise(
              restoreCategoryAction(categoryId),
              toastOptions(
                "Se reactiveaza categoria...",
                "Categoria a fost reactivata.",
                "Nu s-a putut reactiva categoria.",
              ),
            )
            .then(() => true)
            .catch(() => false),
        categoryId,
      );

      if (!restored) return;

      refreshPage();
    })();
  };

  const handleRestoreSubcategory = (subcategoryId: string) => {
    if (isActionPending("restoreSubcategory", subcategoryId)) return;

    void (async () => {
      const restored = await runWithPendingGuard(
        "restoreSubcategory",
        () =>
          toast
            .promise(
              restoreSubcategoryAction(subcategoryId),
              toastOptions(
                "Se reactiveaza subcategoria...",
                "Subcategoria a fost reactivata.",
                "Nu s-a putut reactiva subcategoria.",
              ),
            )
            .then(() => true)
            .catch(() => false),
        subcategoryId,
      );

      if (!restored) return;

      refreshPage();
    })();
  };

  const handleHardDeleteCategory = (categoryId: string) => {
    if (isActionPending("hardDeleteCategory", categoryId)) return;
    if (
      !confirm(
        "Stergi definitiv categoria din baza de date? Aceasta actiune nu poate fi anulata.",
      )
    ) {
      return;
    }

    void (async () => {
      const deleted = await runWithPendingGuard(
        "hardDeleteCategory",
        () =>
          toast
            .promise(
              hardDeleteCategoryAction(categoryId),
              toastOptions(
                "Se sterge definitiv categoria...",
                "Categoria a fost stearsa definitiv.",
                "Nu s-a putut sterge definitiv categoria.",
              ),
            )
            .then(() => true)
            .catch(() => false),
        categoryId,
      );

      if (!deleted) return;

      refreshPage();
    })();
  };

  const handleHardDeleteSubcategory = (subcategoryId: string) => {
    if (isActionPending("hardDeleteSubcategory", subcategoryId)) return;
    if (
      !confirm(
        "Stergi definitiv subcategoria din baza de date? Aceasta actiune nu poate fi anulata.",
      )
    ) {
      return;
    }

    void (async () => {
      const deleted = await runWithPendingGuard(
        "hardDeleteSubcategory",
        () =>
          toast
            .promise(
              hardDeleteSubcategoryAction(subcategoryId),
              toastOptions(
                "Se sterge definitiv subcategoria...",
                "Subcategoria a fost stearsa definitiv.",
                "Nu s-a putut sterge definitiv subcategoria.",
              ),
            )
            .then(() => true)
            .catch(() => false),
        subcategoryId,
      );

      if (!deleted) return;

      refreshPage();
    })();
  };

  return {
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
  };
}
