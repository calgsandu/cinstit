export type AttributeAdminValue = {
  id: string;
  label: string;
  value: string;
  unit?: string;
  slug: string;
  usageCount: number;
  isActive?: boolean;
};

export type AttributeAdminItem = {
  id: string;
  name: string;
  slug: string;
  valueType: "text" | "color" | "number" | "boolean";
  isFilterable: boolean;
  isVisible: boolean;
  isActive?: boolean;
  linkedSubcategoriesCount: number;
  linkedVariantsCount: number;
  values: AttributeAdminValue[];
};
