import type { TipPret, VariantaDetalii, StockEntry, Product } from "./types";
import { mockAttributes, mockCategories } from "../categories/mocks";

export const varianteDetalii: Record<string, VariantaDetalii> = {
  v2: {
    varianta: {
      id: "v2",
      dbId: 12,
      produsId: 4,
      produs: {
        id: 4,
        nume: "Apple iPhone 17 Pro Max",
        brand: { id: 1, nume: "Apple" },
        subcategorie: { id: 4, nume: "Telefoane" },
      },
      nume: "iPhone 17 Pro Max 1TB Orange Cosmic",
      slug: "iphone-17-pro-max-1tb-orange",
      sku: "IP17PM-1TB-ORANGE",
      esteActiva: true,
      esteNou: true,
      esteTop: true,
      createdAt: "2024-11-02T08:32:00Z",
    },
    preturi: [
      {
        id: 11,
        variantaProdusId: 12,
        tip: "standard",
        valoare: 24500,
        valuta: "MDL",
        validDin: "2024-10-01T00:00:00Z",
      },
      {
        id: 12,
        variantaProdusId: 12,
        tip: "promo",
        valoare: 23000,
        valuta: "MDL",
        validDin: "2025-01-15T00:00:00Z",
        validPana: "2025-02-01T00:00:00Z",
      },
    ],
    atribute: [
      {
        id: 201,
        atribut: { id: 31, nume: "Culoare", slug: "culoare" },
        valoare: { id: 301, valoare: "Orange Cosmic", slug: "orange-cosmic" },
      },
      {
        id: 202,
        atribut: { id: 32, nume: "Capacitate Stocare", slug: "capacitate" },
        valoare: { id: 302, valoare: "1 TB", slug: "1tb" },
      },
      {
        id: 203,
        atribut: { id: 33, nume: "Memorie RAM", slug: "ram" },
        valoare: { id: 303, valoare: "12 GB", slug: "12gb" },
      },
    ],
    imagini: [
      {
        id: 801,
        variantaProdusId: 12,
        url: "/placeholder-iphone-orange.png",
        alt: "iPhone 17 Pro Orange Cosmic",
        estePrincipala: true,
      },
      {
        id: 802,
        variantaProdusId: 12,
        url: "/placeholder-iphone-orange-back.png",
        alt: "iPhone 17 Pro Orange spate",
        estePrincipala: false,
      },
    ],
    stoc: {
      curent: 7,
      istoric: [
        {
          id: 501,
          variantaProdusId: 12,
          delta: -2,
          motiv: "comanda",
          stocActual: 7,
          nota: "Comanda #10125",
          createdAt: "2025-01-24T10:15:00Z",
        },
        {
          id: 502,
          variantaProdusId: 12,
          delta: +5,
          motiv: "import",
          stocActual: 9,
          nota: "Import China batch 3",
          createdAt: "2025-01-10T09:00:00Z",
        },
        {
          id: 503,
          variantaProdusId: 12,
          delta: -3,
          motiv: "comanda",
          stocActual: 4,
          createdAt: "2024-12-15T13:47:00Z",
        },
      ],
    },
  },
  v3: {
    varianta: {
      id: "v3",
      dbId: 13,
      produsId: 4,
      produs: {
        id: 4,
        nume: "Apple iPhone 17 Pro Max",
        brand: { id: 1, nume: "Apple" },
        subcategorie: { id: 4, nume: "Telefoane" },
      },
      nume: "iPhone 17 Pro Max 256GB Deep Blue",
      slug: "iphone-17-pro-max-256-deep-blue",
      sku: "IP17PM-256-DEEP-BLUE",
      esteActiva: true,
      esteNou: false,
      esteTop: false,
      createdAt: "2024-09-12T08:00:00Z",
    },
    preturi: [
      {
        id: 21,
        variantaProdusId: 13,
        tip: "standard",
        valoare: 20750,
        valuta: "MDL",
        validDin: "2024-09-12T00:00:00Z",
      },
      {
        id: 22,
        variantaProdusId: 13,
        tip: "reducere",
        valoare: 19990,
        valuta: "MDL",
        validDin: "2024-12-20T00:00:00Z",
        validPana: "2025-01-05T00:00:00Z",
      },
    ],
    atribute: [
      {
        id: 204,
        atribut: { id: 31, nume: "Culoare", slug: "culoare" },
        valoare: { id: 304, valoare: "Deep Blue", slug: "deep-blue" },
      },
      {
        id: 205,
        atribut: { id: 32, nume: "Capacitate Stocare", slug: "capacitate" },
        valoare: { id: 305, valoare: "256 GB", slug: "256gb" },
      },
    ],
    imagini: [
      {
        id: 803,
        variantaProdusId: 13,
        url: "/placeholder-iphone-blue.png",
        alt: "iPhone 17 Pro Deep Blue",
        estePrincipala: true,
      },
    ],
    stoc: {
      curent: 12,
      istoric: [
        {
          id: 601,
          variantaProdusId: 13,
          delta: +10,
          motiv: "import",
          stocActual: 12,
          nota: "Batch 12",
          createdAt: "2025-01-05T11:00:00Z",
        },
        {
          id: 602,
          variantaProdusId: 13,
          delta: -3,
          motiv: "comanda",
          stocActual: 2,
          createdAt: "2024-12-29T18:20:00Z",
        },
      ],
    },
  },
  v1: {
    varianta: {
      id: "v1",
      dbId: 5,
      produsId: 2,
      produs: {
        id: 2,
        nume: "Apple Airpods Pro (2nd Generation)",
        brand: { id: 1, nume: "Apple" },
        subcategorie: { id: 3, nume: "Casti" },
      },
      nume: "Airpods Pro 2 White",
      slug: "airpods-pro-2-white",
      sku: "AIRPODS-PRO-2",
      esteActiva: true,
      esteNou: false,
      esteTop: true,
      createdAt: "2024-08-22T10:00:00Z",
    },
    preturi: [
      {
        id: 31,
        variantaProdusId: 5,
        tip: "standard",
        valoare: 1200,
        valuta: "MDL",
        validDin: "2024-08-22T00:00:00Z",
      },
    ],
    atribute: [
      {
        id: 206,
        atribut: { id: 34, nume: "Microfon", slug: "microfon" },
        valoare: { id: 306, valoare: "Dual", slug: "dual" },
      },
    ],
    imagini: [
      {
        id: 804,
        variantaProdusId: 5,
        url: "/placeholder-airpods.png",
        alt: "AirPods Pro 2",
        estePrincipala: true,
      },
    ],
    stoc: {
      curent: 15,
      istoric: [
        {
          id: 701,
          variantaProdusId: 5,
          delta: -5,
          motiv: "comanda",
          stocActual: 15,
          createdAt: "2025-01-12T15:30:00Z",
        },
      ],
    },
  },
};

export const tipPretLabels: Record<TipPret, string> = {
  standard: "Pret standard",
  reducere: "Reducere",
  promo: "Promotie",
};

export const attributeOptions = [
  {
    id: 31,
    nume: "Culoare",
    slug: "culoare",
    valori: [
      { id: 301, valoare: "Orange Cosmic", slug: "orange-cosmic" },
      { id: 304, valoare: "Deep Blue", slug: "deep-blue" },
      { id: 401, valoare: "Graphite", slug: "graphite" },
    ],
  },
  {
    id: 32,
    nume: "Capacitate Stocare",
    slug: "capacitate",
    valori: [
      { id: 302, valoare: "1 TB", slug: "1tb" },
      { id: 305, valoare: "256 GB", slug: "256gb" },
      { id: 402, valoare: "512 GB", slug: "512gb" },
    ],
  },
  {
    id: 33,
    nume: "Memorie RAM",
    slug: "ram",
    valori: [
      { id: 303, valoare: "12 GB", slug: "12gb" },
      { id: 403, valoare: "8 GB", slug: "8gb" },
    ],
  },
  {
    id: 34,
    nume: "Microfon",
    slug: "microfon",
    valori: [{ id: 306, valoare: "Dual", slug: "dual" }],
  },
];

export const motivLabels: Record<StockEntry["motiv"], string> = {
  manual: "Ajustare manuala",
  comanda: "Comanda",
  retur: "Retur",
  import: "Import",
};

export const mockProducts: Product[] = [
  {
    id: "1",
    dbId: 2,
    name: "Apple Airpods Pro (2nd Generation)",
    category: "Electronice",
    categoryId: "1",
    subcategory: "Casti",
    subcategoryId: "s3",
    brand: "Apple",
    status: "Activ",
    variants: [
      {
        id: "v1",
        dbId: 5,
        image: "/placeholder-airpods.png",
        name: "Apple Airpods Pro (2nd Generation) White",
        stock: 15,
        price: 1200,
        sku: "APP-AP2",
      },
      {
        id: "v1b",
        dbId: 6,
        image: "/placeholder-airpods.png",
        name: "Apple Airpods Pro (2nd Generation) Black",
        stock: 3,
        price: 1200,
        sku: "APP-AP2-BK",
      },
    ],
  },
  {
    id: "2",
    dbId: 4,
    name: "Apple iPhone 17 Pro Max",
    category: "Electronice",
    categoryId: "1",
    subcategory: "Telefoane",
    subcategoryId: "s1",
    brand: "Apple",
    status: "Activ",
    variants: [
      {
        id: "v2",
        dbId: 12,
        image: "/placeholder-iphone-orange.png",
        name: "Apple iPhone 17 Pro Max 1 TB Orange Cosmic",
        stock: 7,
        price: 24500,
        sku: "IP17PM-1TB-OC",
      },
      {
        id: "v3",
        dbId: 13,
        image: "/placeholder-iphone-blue.png",
        name: "Apple iPhone 17 Pro Max 256GB Deep Blue",
        stock: 12,
        price: 20750,
        sku: "IP17PM-256-DB",
      },
      {
        id: "v3b",
        dbId: 14,
        image: "/placeholder-iphone-blue.png",
        name: "Apple iPhone 17 Pro Max 256GB Deep Blue (Demo)",
        stock: 1,
        price: 19990,
        sku: "IP17PM-256-DB-DEMO",
      },
    ],
  },
  {
    id: "3",
    dbId: 7,
    name: 'Laptop 16" ASUS Zenbook S 16 OLED UM5606WA',
    category: "Electronice",
    categoryId: "1",
    subcategory: "Laptopuri",
    subcategoryId: "s2",
    brand: "Asus",
    status: "Activ",
    variants: [
      {
        id: "v4",
        dbId: 22,
        image: "/placeholder-asus.png",
        name: 'Laptop 16" ASUS Zenbook S 16 OLED UM5606WA Grey',
        stock: 5,
        price: 35000,
        sku: "ASUS-ZEN-S16-GR",
      },
      {
        id: "v4b",
        dbId: 23,
        image: "/placeholder-asus.png",
        name: 'Laptop 16" ASUS Zenbook S 16 OLED UM5606WA Black',
        stock: 0,
        price: 35500,
        sku: "ASUS-ZEN-S16-BK",
      },
    ],
  },
  {
    id: "4",
    dbId: 9,
    name: "Sony WH-1000XM6",
    category: "Electronice",
    categoryId: "1",
    subcategory: "Casti",
    subcategoryId: "s3",
    brand: "Sony",
    status: "Activ",
    variants: [
      {
        id: "v5",
        dbId: 61,
        image: "/placeholder-3.png",
        name: "Sony WH-1000XM6 Black",
        stock: 9,
        price: 7999,
        sku: "SONY-XM6-BK",
      },
      {
        id: "v6",
        dbId: 62,
        image: "/placeholder-3.png",
        name: "Sony WH-1000XM6 Silver",
        stock: 2,
        price: 7999,
        sku: "SONY-XM6-SL",
      },
    ],
  },
  {
    id: "5",
    dbId: 10,
    name: "Samsung Galaxy Z Fold 6",
    category: "Electronice",
    categoryId: "1",
    subcategory: "Telefoane",
    subcategoryId: "s1",
    brand: "Samsung",
    status: "Inactiv",
    variants: [
      {
        id: "v7",
        dbId: 88,
        image: "/placeholder-2.png",
        name: "Samsung Galaxy Z Fold 6 512GB",
        stock: 0,
        price: 28999,
        sku: "SAM-ZF6-512",
      },
    ],
  },
];

export const existingProducts = mockProducts.map((product) => ({
  id: product.id,
  name: product.name,
  brand: product.brand,
  subcategory: product.subcategory,
}));

export const categories = mockCategories.map((category) => ({
  id: category.id,
  name: category.name,
}));

export const subcategories: Record<string, { id: string; name: string }[]> =
  Object.fromEntries(
    mockCategories.map((category) => [
      category.id,
      category.subcategories.map((subcategory) => ({
        id: subcategory.id,
        name: subcategory.name,
      })),
    ]),
  );

const brandAttribute = mockAttributes.find(
  (attribute) => attribute.slug === "brand",
);
export const brands = brandAttribute?.values.map((value, index) => ({
  id: String(index + 1),
  name: value.value,
})) ?? [
  { id: "1", name: "Apple" },
  { id: "2", name: "Asus" },
  { id: "3", name: "Samsung" },
  { id: "4", name: "Sony" },
];

export const attributes = mockAttributes
  .filter((attribute) =>
    ["culoare", "marime", "capacitate", "material"].includes(attribute.slug),
  )
  .map((attribute) => ({
    id: attribute.id,
    name: attribute.name,
    values: attribute.values.map((value) => value.value),
  }));
