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
  moveCategoryOrderAction,
  reorderSubcategoriesAction,
  restoreCategoryAction,
  restoreSubcategoryAction,
  saveCategoryAction,
  saveSubcategoryAction,
  saveSubcategoryAttributesAction,
} from "@/features/admin-categories/actions";
import { normalizeCategoryIconKey } from "@/lib/icons/category-icons";
import {
  AdminValidationError,
  validateAdminInput,
} from "@/lib/admin/validation";
import {
  createAdminToastOptions,
  showAdminErrorToast,
} from "@/lib/admin/toast";
import type {
  CategoryFieldErrors,
  CategoriesPendingAction,
  CategoryFormState,
  EditMode,
  NewAttributeFormState,
  SubcategoryFormState,
} from "@/features/admin-categories/context/categories-shared";
import {
  categoryAttributeCreateSchema,
  categorySaveSchema,
  subcategorySaveSchema,
} from "@/lib/validations/admin-actions";

type UseCategoryActionsParams = {
  categoryForm: CategoryFormState;
  subcategoryForm: SubcategoryFormState;
  newAttributeForm: NewAttributeFormState;
  editMode: EditMode;
  selectedCategoryId: string | null;
  selectedSubcategoryId: string | null;
  selectedAttributes: string[];
  setCategoryFieldErrors: Dispatch<SetStateAction<CategoryFieldErrors>>;
  setSubcategoryFieldErrors: Dispatch<SetStateAction<CategoryFieldErrors>>;
  setNewAttributeFieldErrors: Dispatch<SetStateAction<CategoryFieldErrors>>;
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

export function useCategoryActions({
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
}: UseCategoryActionsParams) {
  const handleCreateAttribute = () => {
    try {
      const validated = validateAdminInput(
        categoryAttributeCreateSchema,
        {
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
        },
        {
          summary: "Verifica atributul nou:",
          formatPath(path) {
            if (path[0] === "values" && typeof path[1] === "number") {
              const field = typeof path[2] === "string" ? String(path[2]) : "Camp";
              const labelMap: Record<string, string> = {
                label: "Eticheta",
                value: "Valoare",
                unit: "Unitate",
                slug: "Slug",
              };
              return `Valoare ${Number(path[1]) + 1} > ${labelMap[field] ?? field}`;
            }

            const topLevelMap: Record<string, string> = {
              name: "Atribut > Nume",
              slug: "Atribut > Slug",
              valueType: "Atribut > Tip valoare",
              isFilterable: "Atribut > Filtrabil",
              isVisible: "Atribut > Vizibil",
              values: "Atribut > Valori",
            };

            return typeof path[0] === "string"
              ? (topLevelMap[String(path[0])] ?? String(path[0]))
              : "Atribut";
          },
        },
      );
      setNewAttributeFieldErrors({});

      void (async () => {
        const result = await runWithPendingGuard("createAttribute", () =>
          toast
            .promise(
              createAttributeAction(validated),
              createAdminToastOptions(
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
    } catch (error) {
      if (error instanceof AdminValidationError) {
        setNewAttributeFieldErrors(error.result.fieldErrors);
        showAdminErrorToast(error, "Nu s-a putut crea atributul.");
      }
      return;
    }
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
              createAdminToastOptions(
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
    try {
      const normalizedIcon = normalizeCategoryIconKey(categoryForm.icon);

      if (categoryForm.icon.trim() && !normalizedIcon) {
        toast.error(
          "Iconita trebuie sa fie un data URL SVG Lucide valid sau o cheie Lucide valida.",
        );
        return;
      }

      const payload = {
        id: editMode?.type === "category" ? editMode.id : undefined,
        name: categoryForm.name,
        slug: categoryForm.slug,
        icon: normalizedIcon,
        image: categoryForm.image,
        metaTitle: categoryForm.metaTitle,
        metaDescription: categoryForm.metaDescription,
        showOnHome: categoryForm.showOnHome,
      };

      validateAdminInput(
        categorySaveSchema,
        payload,
        {
          summary: "Verifica datele categoriei:",
          fieldMap: {
            id: "Categorie",
            name: "Categorie > Nume",
            slug: "Categorie > Slug",
            icon: "Categorie > Icon",
            image: "Categorie > Imagine",
            metaTitle: "Categorie > Meta title",
            metaDescription: "Categorie > Meta description",
            showOnHome: "Categorie > Afiseaza pe home",
          },
        },
      );
      setCategoryFieldErrors({});

      void (async () => {
        const saved = await runWithPendingGuard("saveCategory", () =>
          toast
            .promise(
              saveCategoryAction(payload),
              createAdminToastOptions(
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
    } catch (error) {
      if (error instanceof AdminValidationError) {
        setCategoryFieldErrors(error.result.fieldErrors);
        showAdminErrorToast(error, "Nu s-a putut salva categoria.");
      }
      return;
    }
  };

  const handleSaveSubcategory = () => {
    if (!selectedCategoryId) return;

    try {
      const payload = {
        id: editMode?.type === "subcategory" ? editMode.id : undefined,
        categoryId: selectedCategoryId,
        name: subcategoryForm.name,
        slug: subcategoryForm.slug,
        metaTitle: subcategoryForm.metaTitle,
        metaDescription: subcategoryForm.metaDescription,
      };

      validateAdminInput(
        subcategorySaveSchema,
        payload,
        {
          summary: "Verifica datele subcategoriei:",
          fieldMap: {
            id: "Subcategorie",
            categoryId: "Subcategorie > Categorie",
            name: "Subcategorie > Nume",
            slug: "Subcategorie > Slug",
            metaTitle: "Subcategorie > Meta title",
            metaDescription: "Subcategorie > Meta description",
          },
        },
      );
      setSubcategoryFieldErrors({});

      void (async () => {
        const saved = await runWithPendingGuard("saveSubcategory", () =>
          toast
            .promise(
              saveSubcategoryAction(payload),
              createAdminToastOptions(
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
    } catch (error) {
      if (error instanceof AdminValidationError) {
        setSubcategoryFieldErrors(error.result.fieldErrors);
        showAdminErrorToast(error, "Nu s-a putut salva subcategoria.");
      }
      return;
    }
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
            createAdminToastOptions(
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
              createAdminToastOptions(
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
              createAdminToastOptions(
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
              createAdminToastOptions(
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
              createAdminToastOptions(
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
              createAdminToastOptions(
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
              createAdminToastOptions(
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

  const handleMoveCategoryOrder = (
    categoryId: string,
    direction: "up" | "down",
  ) => {
    if (isActionPending("reorderCategories", categoryId)) return;

    void (async () => {
      const reordered = await runWithPendingGuard(
        "reorderCategories",
        () =>
          toast
            .promise(
              moveCategoryOrderAction({ categoryId, direction }),
              createAdminToastOptions(
                "Se muta categoria...",
                "Ordinea categoriilor a fost salvata.",
                "Nu s-a putut muta categoria.",
              ),
            )
            .then(() => true)
            .catch(() => false),
        categoryId,
      );

      if (!reordered) return;

      refreshPage();
    })();
  };

  const handleReorderSubcategories = (
    categoryId: string,
    orderedIds: string[],
  ) => {
    if (isActionPending("reorderSubcategories", categoryId)) return;

    void (async () => {
      const reordered = await runWithPendingGuard(
        "reorderSubcategories",
        () =>
          toast
            .promise(
              reorderSubcategoriesAction({ categoryId, orderedIds }),
              createAdminToastOptions(
                "Se salveaza ordinea subcategoriilor...",
                "Ordinea subcategoriilor a fost salvata.",
                "Nu s-a putut salva ordinea subcategoriilor.",
              ),
            )
            .then(() => true)
            .catch(() => false),
        categoryId,
      );

      if (!reordered) return;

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
    handleMoveCategoryOrder,
    handleReorderSubcategories,
  };
}
