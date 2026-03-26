export type TipPret = "standard" | "reducere" | "promo";

export type VariantaProdus = {
  id: string;
  dbId: number;
  produsId: number;
  nume: string;
  produs: {
    id: number;
    nume: string;
    brand: { id: number; nume: string };
    subcategorie: { id: number; nume: string };
  };
  slug: string;
  sku: string;
  esteActiva: boolean;
  esteNou: boolean;
  esteTop: boolean;
  createdAt: string;
  deletedAt?: string | null;
};

export type VariantaAtribut = {
  id: number;
  atribut: { id: number; nume: string; slug: string };
  valoare: { id: number; eticheta: string; valoare: string; slug: string };
};

export type Pret = {
  id: number;
  variantaProdusId: number;
  tip: TipPret;
  valoare: number;
  valuta: string;
  validDin: string;
  validPana?: string;
};

export type StockEntry = {
  id: number;
  variantaProdusId: number;
  delta: number;
  motiv: "manual" | "comanda" | "retur" | "import";
  stocActual: number;
  nota?: string;
  createdAt: string;
};

export type ImagineProdus = {
  id: number;
  variantaProdusId: number;
  url: string;
  alt: string;
  estePrincipala: boolean;
};

export type VariantaDetalii = {
  varianta: VariantaProdus;
  preturi: Pret[];
  atribute: VariantaAtribut[];
  stoc: {
    curent: number;
    istoric: StockEntry[];
  };
  imagini: ImagineProdus[];
};

export type ProductVariant = {
  id: string;
  dbId: number;
  image: string;
  name: string;
  slug?: string;
  stock: number;
  price: number;
  sku: string;
  status: "Activ" | "Inactiv";
};

export type Product = {
  id: string;
  dbId: number;
  name: string;
  slug?: string;
  description?: string;
  metaTitle?: string;
  metaDescription?: string;
  category: string;
  categoryId: string;
  subcategory: string;
  subcategoryId: string;
  brand: string;
  status: "Activ" | "Inactiv";
  variants: ProductVariant[];
};

export type ProductCategoryOption = {
  id: string;
  name: string;
};

export type ProductSubcategoryMap = Record<
  string,
  { id: string; name: string }[]
>;

export type BrandOption = { id: string; name: string; logoUrl?: string | null };

export type AdminBrand = {
  id: string;
  name: string;
  slug: string;
  logoUrl?: string | null;
  isActive: boolean;
  productCount: number;
};

export type VariantImage = {
  id: string;
  url: string;
  alt: string;
  isPrimary: boolean;
};

export type VariantPrice = {
  id: string;
  value: string;
  type: "standard" | "reducere" | "promo";
};

export type VariantAttribute = {
  attributeId: string;
  attributeName: string;
  attributeSlug?: string;
  attributeSource?: "existing" | "new";
  valueId?: string;
  valueLabel?: string;
  valueSlug?: string;
  valueSource?: "existing" | "new";
  valueType?: "text" | "color" | "number" | "boolean";
  isFilterable?: boolean;
  isVisible?: boolean;
  isCommon?: boolean;
  value: string;
};

export type VariantAttributeOptionValue = {
  id: string;
  label: string;
  value: string;
  slug: string;
};

export type VariantAttributeOption = {
  id: string;
  name: string;
  slug: string;
  valueType: "text" | "color" | "number" | "boolean";
  isFilterable: boolean;
  isVisible: boolean;
  linkedToSubcategory: boolean;
  values: VariantAttributeOptionValue[];
};

export type Variant = {
  id: string;
  existingVariantId?: number;
  name: string;
  slug: string;
  slugEdited: boolean;
  sku: string;
  skuEdited: boolean;
  isActive: boolean;
  isNew: boolean;
  isTop: boolean;
  prices: VariantPrice[];
  images: VariantImage[];
  stock: string;
  attributes: VariantAttribute[];
};

export type Step = 1 | 2 | 3;
