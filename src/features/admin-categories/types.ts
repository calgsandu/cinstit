export type AttributeValue = { id: string; value: string; slug: string };

export type Attribute = {
  id: string;
  name: string;
  slug: string;
  isFilterable: boolean;
  isVisible: boolean;
  values: AttributeValue[];
};

export type Subcategory = {
  id: string;
  name: string;
  slug: string;
  isActive?: boolean;
  metaTitle?: string;
  metaDescription?: string;
  attributeIds: string[];
  productCount: number;
};

export type Category = {
  id: string;
  name: string;
  slug: string;
  isActive?: boolean;
  icon?: string;
  image?: string;
  metaTitle?: string;
  metaDescription?: string;
  subcategories: Subcategory[];
};
