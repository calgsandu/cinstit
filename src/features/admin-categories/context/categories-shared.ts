import type { Dispatch, SetStateAction } from "react";

export type ModalType = "category" | "subcategory" | "attributes" | null;
export type EditMode = { type: "category" | "subcategory"; id: string } | null;

export type CategoryFormState = {
  name: string;
  slug: string;
  icon: string;
  image: string;
  metaTitle: string;
  metaDescription: string;
  showOnHome: boolean;
};

export type SubcategoryFormState = {
  name: string;
  slug: string;
  metaTitle: string;
  metaDescription: string;
};

export type NewAttributeFormState = {
  name: string;
  slug: string;
  valueType: "text" | "color" | "number" | "boolean";
  isFilterable: boolean;
  isVisible: boolean;
  values: { id: string; label: string; value: string; slug: string }[];
  valueLabelInput: string;
  valueInput: string;
};

export type CategoryFieldErrors = Record<string, string[]>;

export type CategoriesPendingAction =
  | "createAttribute"
  | "removeCustomAttribute"
  | "saveCategory"
  | "saveSubcategory"
  | "saveAttributes"
  | "deleteCategory"
  | "deleteSubcategory"
  | "restoreCategory"
  | "restoreSubcategory"
  | "hardDeleteCategory"
  | "hardDeleteSubcategory"
  | "reorderCategories"
  | "reorderSubcategories";

export type SetCategoryFormState = Dispatch<SetStateAction<CategoryFormState>>;
export type SetSubcategoryFormState = Dispatch<
  SetStateAction<SubcategoryFormState>
>;
export type SetNewAttributeFormState = Dispatch<
  SetStateAction<NewAttributeFormState>
>;

export const defaultCategoryForm: CategoryFormState = {
  name: "",
  slug: "",
  icon: "",
  image: "",
  metaTitle: "",
  metaDescription: "",
  showOnHome: false,
};

export const defaultSubcategoryForm: SubcategoryFormState = {
  name: "",
  slug: "",
  metaTitle: "",
  metaDescription: "",
};

export const defaultNewAttributeForm: NewAttributeFormState = {
  name: "",
  slug: "",
  valueType: "text",
  isFilterable: true,
  isVisible: true,
  values: [],
  valueLabelInput: "",
  valueInput: "",
};
