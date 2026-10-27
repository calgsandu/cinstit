export type AttributeValue = {
  id: string;
  value: string;
  slug: string;
};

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
  /** Categoria are un carusel propriu pe home. */
  showOnHome?: boolean;
  subcategories: Subcategory[];
};

/**
 * Ce randeaza chiar navigatia (sidebar-ul de categorii + grila de pe home).
 * `Category`/`Subcategory` complete duc si attributeIds, meta si productCount:
 * 117 KB de RSC payload pe FIECARE pagina, degeaba.
 */
export type NavSubcategory = Pick<Subcategory, "id" | "name" | "slug">;

export type NavCategory = Pick<
  Category,
  "id" | "name" | "slug" | "isActive" | "icon" | "image"
> & {
  subcategories: NavSubcategory[];
  productCount: number;
};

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

export type BrandOption = {
  id: string;
  name: string;
  logoUrl?: string | null;
};
