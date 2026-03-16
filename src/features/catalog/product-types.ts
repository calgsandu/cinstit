export type ProductSpecification = {
  label: string;
  value: string;
};

export type ProductColorOption = {
  hex: string;
  label: string;
  variantSlug: string;
  isCurrent: boolean;
};

export type ProductVariantSelectorOption = {
  label: string;
  value: string;
  variantSlug: string;
  isCurrent: boolean;
  hex?: string;
};

export type ProductVariantSelectorGroup = {
  attributeName: string;
  attributeSlug: string;
  valueType: "text" | "color" | "number" | "boolean";
  options: ProductVariantSelectorOption[];
};

export type ProductView = {
  id: string;
  variantId: number;
  slug: string;
  title: string;
  description?: string;
  price: string;
  oldPrice?: string;
  image: string;
  images: string[];
  isNew: boolean;
  isDiscounted: boolean;
  inStock: boolean;
  stockCount?: number;
  category: string;
  subcategory: string;
  brand: string;
  isWishlisted?: boolean;
  colorOptions: ProductColorOption[];
  variantSelectors: ProductVariantSelectorGroup[];
  specifications: ProductSpecification[];
};
