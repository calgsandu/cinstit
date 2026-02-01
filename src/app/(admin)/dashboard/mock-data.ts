import type { AdminUser } from "./utilizatori/data";
import type { AdminOrder } from "./comenzi/data";

export const revenueData = [
  { name: "Lun", value: 4000 },
  { name: "Mar", value: 3000 },
  { name: "Mie", value: 5000 },
  { name: "Joi", value: 2000 },
  { name: "Vin", value: 6000 },
  { name: "Sam", value: 7000 },
  { name: "Dum", value: 8000 },
];

export const trafficData = [
  { name: "10:00", value: 200 },
  { name: "12:00", value: 450 },
  { name: "14:00", value: 300 },
  { name: "16:00", value: 600 },
  { name: "18:00", value: 400 },
  { name: "20:00", value: 550 },
];

export const pieData = [
  { name: "Cosmic", value: 27, color: "#e88c30", label: "iPhone 17 Pro Max" },
  {
    name: "Apple AirPods",
    value: 16,
    color: "#d23f3a",
    label: "AirPods Pro 2",
  },
  { name: "Laptop ASUS", value: 45, color: "#feba17", label: "ASUS Zenbook S 16" },
];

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
  metaTitle?: string;
  metaDescription?: string;
  attributeIds: string[];
  productCount: number;
};

export type Category = {
  id: string;
  name: string;
  slug: string;
  icon?: string;
  image?: string;
  metaTitle?: string;
  metaDescription?: string;
  subcategories: Subcategory[];
};

export const mockAttributes: Attribute[] = [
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
      { id: "v23", value: "Verde", slug: "verde" },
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
  {
    id: "6",
    name: "Brand",
    slug: "brand",
    isFilterable: true,
    isVisible: true,
    values: [
      { id: "v24", value: "Apple", slug: "apple" },
      { id: "v25", value: "Samsung", slug: "samsung" },
      { id: "v26", value: "Asus", slug: "asus" },
      { id: "v27", value: "Sony", slug: "sony" },
      { id: "v28", value: "Xiaomi", slug: "xiaomi" },
    ],
  },
];

export const mockCategories: Category[] = [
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
        attributeIds: ["1", "3", "6"],
        productCount: 45,
      },
      {
        id: "s2",
        name: "Laptopuri",
        slug: "laptopuri",
        attributeIds: ["1", "3", "5", "6"],
        productCount: 32,
      },
      {
        id: "s3",
        name: "Casti",
        slug: "casti",
        attributeIds: ["1", "4", "6"],
        productCount: 28,
      },
      {
        id: "s4",
        name: "Tablete",
        slug: "tablete",
        attributeIds: ["1", "3", "6"],
        productCount: 18,
      },
      {
        id: "s10",
        name: "Televizoare",
        slug: "televizoare",
        attributeIds: ["1", "5", "6"],
        productCount: 14,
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
      {
        id: "s11",
        name: "Electrocasnice",
        slug: "electrocasnice",
        attributeIds: ["1", "6"],
        productCount: 41,
      },
    ],
  },
  {
    id: "4",
    name: "Beauty",
    slug: "beauty",
    icon: "💄",
    metaTitle: "Beauty - E-Cinstit",
    subcategories: [
      {
        id: "s12",
        name: "Parfumuri",
        slug: "parfumuri",
        attributeIds: ["6"],
        productCount: 58,
      },
      {
        id: "s13",
        name: "Ingrijire",
        slug: "ingrijire",
        attributeIds: ["6"],
        productCount: 96,
      },
    ],
  },
];

export type ProductVariant = {
  id: string;
  image: string;
  name: string;
  stock: number;
  price: number;
  sku: string;
};

export type Product = {
  id: string;
  name: string;
  category: string;
  subcategory: string;
  brand: string;
  status: "Activ" | "Inactiv";
  variants: ProductVariant[];
};

export const mockProducts: Product[] = [
  {
    id: "1",
    name: "Apple Airpods Pro (2nd Generation)",
    category: "Electronice",
    subcategory: "Casti",
    brand: "Apple",
    status: "Activ",
    variants: [
      {
        id: "v1",
        image: "/placeholder-airpods.png",
        name: "Apple Airpods Pro (2nd Generation) White",
        stock: 15,
        price: 1200,
        sku: "APP-AP2",
      },
      {
        id: "v1b",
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
    name: "Apple iPhone 17 Pro Max",
    category: "Electronice",
    subcategory: "Telefoane",
    brand: "Apple",
    status: "Activ",
    variants: [
      {
        id: "v2",
        image: "/placeholder-iphone-orange.png",
        name: "Apple iPhone 17 Pro Max 1 TB Orange Cosmic",
        stock: 7,
        price: 24500,
        sku: "IP17PM-1TB-OC",
      },
      {
        id: "v3",
        image: "/placeholder-iphone-blue.png",
        name: "Apple iPhone 17 Pro Max 256GB Deep Blue",
        stock: 12,
        price: 20750,
        sku: "IP17PM-256-DB",
      },
      {
        id: "v3b",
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
    name: 'Laptop 16" ASUS Zenbook S 16 OLED UM5606WA',
    category: "Electronice",
    subcategory: "Laptopuri",
    brand: "Asus",
    status: "Activ",
    variants: [
      {
        id: "v4",
        image: "/placeholder-asus.png",
        name: 'Laptop 16" ASUS Zenbook S 16 OLED UM5606WA Grey',
        stock: 5,
        price: 35000,
        sku: "ASUS-ZEN-S16-GR",
      },
      {
        id: "v4b",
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
    name: "Sony WH-1000XM6",
    category: "Electronice",
    subcategory: "Casti",
    brand: "Sony",
    status: "Activ",
    variants: [
      {
        id: "v5",
        image: "/placeholder-3.png",
        name: "Sony WH-1000XM6 Black",
        stock: 9,
        price: 7999,
        sku: "SONY-XM6-BK",
      },
      {
        id: "v6",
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
    name: "Samsung Galaxy Z Fold 6",
    category: "Electronice",
    subcategory: "Telefoane",
    brand: "Samsung",
    status: "Inactiv",
    variants: [
      {
        id: "v7",
        image: "/placeholder-2.png",
        name: "Samsung Galaxy Z Fold 6 512GB",
        stock: 0,
        price: 28999,
        sku: "SAM-ZF6-512",
      },
    ],
  },
];

export const mockUsers: AdminUser[] = [
  {
    id: "USR-001",
    email: "adina.popescu@ecinstit.ro",
    name: "Adina Popescu",
    role: "admin",
    status: "active",
    createdAt: "2024-03-12T10:20:00Z",
    lastLogin: "2026-01-28T08:10:00Z",
    avatarColor: "bg-[#feba17]",
    addresses: [
      {
        id: "a-01",
        label: "Acasa",
        city: "Chisinau",
        addressLine: "Str. Independentei 14",
        isDefault: true,
      },
      {
        id: "a-02",
        label: "Birou",
        city: "Chisinau",
        addressLine: "Str. Bucuresti 121",
      },
    ],
    wishlist: [
      { id: "w-01", name: 'iPad Pro 13"', thumbnail: "/placeholder-1.png" },
      { id: "w-02", name: "Samsung Z Fold 6", thumbnail: "/placeholder-2.png" },
    ],
    cart: [
      { id: "c-01", name: "AirPods Max", qty: 1, price: "11.500 MDL" },
      { id: "c-02", name: "Apple Pencil Pro", qty: 2, price: "4.000 MDL" },
    ],
  },
  {
    id: "USR-002",
    email: "mihai.ilie@ecinstit.ro",
    name: "Mihai Ilie",
    role: "client",
    status: "active",
    createdAt: "2024-08-01T08:00:00Z",
    lastLogin: "2026-01-29T16:42:00Z",
    avatarColor: "bg-[#fbd8a5]",
    addresses: [
      {
        id: "a-03",
        label: "Acasa",
        city: "Balti",
        addressLine: "Str. Stefan cel Mare 8",
        isDefault: true,
      },
    ],
    wishlist: [
      { id: "w-03", name: "Sony WH-1000XM6", thumbnail: "/placeholder-3.png" },
    ],
    cart: [],
  },
  {
    id: "USR-003",
    email: "clienta.maria@gmail.com",
    name: "Maria Cojocaru",
    role: "client",
    status: "blocked",
    createdAt: "2023-11-20T14:00:00Z",
    lastLogin: "2025-10-05T21:12:00Z",
    avatarColor: "bg-[#fbd0c5]",
    addresses: [
      {
        id: "a-04",
        label: "Acasa",
        city: "Iasi",
        addressLine: "Bd. Carol I 37",
        isDefault: true,
      },
    ],
    wishlist: [],
    cart: [
      { id: "c-03", name: "Dyson Supersonic", qty: 1, price: "12.800 MDL" },
    ],
  },
  {
    id: "USR-004",
    email: "andrei.rusu@gmail.com",
    name: "Andrei Rusu",
    role: "client",
    status: "active",
    createdAt: "2025-01-04T09:40:00Z",
    lastLogin: "2026-01-30T07:05:00Z",
    avatarColor: "bg-[#d6f0f0]",
    addresses: [
      {
        id: "a-05",
        label: "Acasa",
        city: "Cluj-Napoca",
        addressLine: "Str. Regele Ferdinand 3",
      },
      {
        id: "a-06",
        label: "Parinti",
        city: "Cluj-Napoca",
        addressLine: "Str. Memorandumului 22",
      },
    ],
    wishlist: [
      { id: "w-04", name: "PlayStation 5 Pro", thumbnail: "/placeholder-4.png" },
      { id: "w-05", name: "Xbox Elite Controller", thumbnail: "/placeholder-5.png" },
      { id: "w-06", name: "Apple Watch Series 10", thumbnail: "/placeholder-6.png" },
    ],
    cart: [],
  },
  {
    id: "USR-005",
    email: "staff.ion@ecinstit.ro",
    name: "Ion Neagu",
    role: "staff",
    status: "active",
    createdAt: "2024-12-18T11:05:00Z",
    lastLogin: "2026-01-31T18:11:00Z",
    avatarColor: "bg-[#e8f1ff]",
    addresses: [
      {
        id: "a-07",
        label: "Acasa",
        city: "Chisinau",
        addressLine: "Str. Ismail 17",
        isDefault: true,
      },
    ],
    wishlist: [{ id: "w-07", name: "Apple AirPods Pro 2", thumbnail: "/placeholder-airpods.png" }],
    cart: [{ id: "c-04", name: "iPhone 17 Pro Max", qty: 1, price: "24.500 MDL" }],
  },
  {
    id: "USR-006",
    email: "anca.dumitru@gmail.com",
    name: "Anca Dumitru",
    role: "client",
    status: "active",
    createdAt: "2025-06-10T09:15:00Z",
    lastLogin: "2026-01-27T10:01:00Z",
    avatarColor: "bg-[#fff0d6]",
    addresses: [
      {
        id: "a-08",
        label: "Acasa",
        city: "Bucuresti",
        addressLine: "Bd. Unirii 33",
        isDefault: true,
      },
    ],
    wishlist: [
      { id: "w-08", name: "Sony WH-1000XM6", thumbnail: "/placeholder-3.png" },
      { id: "w-09", name: "Apple Pencil Pro", thumbnail: "/placeholder-1.png" },
    ],
    cart: [{ id: "c-05", name: "Apple iPad Pro 13\"", qty: 1, price: "18.900 MDL" }],
  },
  {
    id: "USR-007",
    email: "bogdan.stan@ecinstit.ro",
    name: "Bogdan Stan",
    role: "client",
    status: "blocked",
    createdAt: "2025-10-02T13:00:00Z",
    lastLogin: "2025-12-22T19:45:00Z",
    avatarColor: "bg-[#f0e3e3]",
    addresses: [],
    wishlist: [],
    cart: [],
  },
  {
    id: "USR-008",
    email: "diana.ionescu@ecinstit.ro",
    name: "Diana Ionescu",
    role: "client",
    status: "active",
    createdAt: "2025-11-09T07:20:00Z",
    lastLogin: "2026-01-26T09:22:00Z",
    avatarColor: "bg-[#e7f7ef]",
    addresses: [
      { id: "a-09", label: "Acasa", city: "Iasi", addressLine: "Str. Palat 2" },
    ],
    wishlist: [{ id: "w-10", name: "Samsung Galaxy Z Fold 6", thumbnail: "/placeholder-2.png" }],
    cart: [],
  },
];

const img = (name: string) => `/placeholder-${name}.png`;

export const mockOrders: AdminOrder[] = [
  {
    id: 10125,
    userId: "USR-001",
    emailVizitator: null,
    telefon: "+373 69 123 456",
    esteGuest: false,
    subtotal: "31200",
    taxa: "0",
    discount: "1200",
    total: "30000",
    status: "platita",
    createdAt: "2026-01-30T12:44:00.000Z",
    adresa: {
      id: 1,
      strada: "Str. Stefan cel Mare 10, ap. 12",
      oras: "Chisinau",
      regiune: "Centru",
      codPostal: "2001",
      tara: "MD",
    },
    items: [
      {
        id: 1,
        variantaProdusId: 12,
        cantitate: 1,
        pretUnitar: "24500",
        numeProdusSnapshot: "Apple iPhone 17 Pro Max 1 TB Orange Cosmic",
        skuProdusSnapshot: "IP17PM-1TB-OC",
        produs: { id: 4, slug: "iphone-17-pro-max", nume: "Apple iPhone 17 Pro Max" },
        varianta: {
          id: 12,
          slug: "iphone-17-pro-max-1tb-orange-cosmic",
          sku: "IP17PM-1TB-OC",
          imagine: img("iphone-orange"),
        },
      },
      {
        id: 2,
        variantaProdusId: 5,
        cantitate: 1,
        pretUnitar: "6700",
        numeProdusSnapshot: "Apple AirPods Pro 2",
        skuProdusSnapshot: "APP-AP2",
        produs: { id: 2, slug: "airpods-pro-2", nume: "Apple AirPods Pro 2" },
        varianta: { id: 5, slug: "airpods-pro-2-white", sku: "APP-AP2", imagine: img("airpods") },
      },
    ],
    plati: [
      {
        id: 9001,
        metoda: "card",
        status: "reusita",
        valoare: "30000",
        createdAt: "2026-01-30T12:45:10.000Z",
        raspunsRaw: "{\"provider\":\"stripe\",\"status\":\"succeeded\"}",
      },
    ],
    livrare: {
      id: 7001,
      metoda: "curier",
      curier: "Nova Poshta",
      telefon: "+373 69 123 456",
      trackingCode: "NP-MD-20260130-10125",
      cost: "0",
      status: "pregatire",
    },
  },
  {
    id: 10126,
    userId: null,
    emailVizitator: "guest@example.com",
    telefon: "+373 79 555 000",
    esteGuest: true,
    subtotal: "20750",
    taxa: "0",
    discount: "0",
    total: "20750",
    status: "in_asteptare",
    createdAt: "2026-01-31T09:12:00.000Z",
    adresa: {
      id: 2,
      strada: "Str. Alba Iulia 150",
      oras: "Balti",
      regiune: "Balti",
      codPostal: "3100",
      tara: "MD",
    },
    items: [
      {
        id: 3,
        variantaProdusId: 13,
        cantitate: 1,
        pretUnitar: "20750",
        numeProdusSnapshot: "Apple iPhone 17 Pro Max 256GB Deep Blue",
        skuProdusSnapshot: "IP17PM-256-DB",
        produs: { id: 4, slug: "iphone-17-pro-max", nume: "Apple iPhone 17 Pro Max" },
        varianta: {
          id: 13,
          slug: "iphone-17-pro-max-256gb-deep-blue",
          sku: "IP17PM-256-DB",
          imagine: img("iphone-blue"),
        },
      },
    ],
    plati: [
      {
        id: 9002,
        metoda: "card",
        status: "initiata",
        valoare: "20750",
        createdAt: "2026-01-31T09:13:22.000Z",
        raspunsRaw: "{\"provider\":\"stripe\",\"status\":\"requires_payment_method\"}",
      },
    ],
    livrare: {
      id: 7002,
      metoda: "curier",
      curier: "Fan Courier",
      telefon: "+373 79 555 000",
      trackingCode: null,
      cost: "0",
      status: "pregatire",
    },
  },
  {
    id: 10127,
    userId: "USR-003",
    emailVizitator: null,
    telefon: "+373 68 222 222",
    esteGuest: false,
    subtotal: "35000",
    taxa: "0",
    discount: "1500",
    total: "33500",
    status: "in_livrare",
    createdAt: "2026-01-28T16:02:00.000Z",
    adresa: {
      id: 3,
      strada: "Bd. Dacia 45",
      oras: "Chisinau",
      regiune: "Botanica",
      codPostal: "2038",
      tara: "MD",
    },
    items: [
      {
        id: 4,
        variantaProdusId: 22,
        cantitate: 1,
        pretUnitar: "35000",
        numeProdusSnapshot: "Laptop ASUS Zenbook S 16 OLED UM5606WA Grey",
        skuProdusSnapshot: "ASUS-ZEN-S16-GR",
        produs: { id: 7, slug: "asus-zenbook-s16", nume: "ASUS Zenbook S 16" },
        varianta: { id: 22, slug: "asus-zenbook-s16-grey", sku: "ASUS-ZEN-S16-GR", imagine: img("asus") },
      },
    ],
    plati: [
      {
        id: 9003,
        metoda: "card",
        status: "reusita",
        valoare: "33500",
        createdAt: "2026-01-28T16:03:08.000Z",
        raspunsRaw: "{\"provider\":\"stripe\",\"status\":\"succeeded\"}",
      },
    ],
    livrare: {
      id: 7003,
      metoda: "curier",
      curier: "DHL",
      telefon: "+373 68 222 222",
      trackingCode: "DHL-MD-20260128-10127",
      cost: "0",
      status: "expediata",
    },
  },
  {
    id: 10128,
    userId: "USR-006",
    emailVizitator: null,
    telefon: "+40 721 000 111",
    esteGuest: false,
    subtotal: "7999",
    taxa: "0",
    discount: "0",
    total: "7999",
    status: "finalizata",
    createdAt: "2026-01-24T14:18:00.000Z",
    adresa: {
      id: 4,
      strada: "Bd. Unirii 33",
      oras: "Bucuresti",
      regiune: "Sector 3",
      codPostal: "030167",
      tara: "RO",
    },
    items: [
      {
        id: 5,
        variantaProdusId: 61,
        cantitate: 1,
        pretUnitar: "7999",
        numeProdusSnapshot: "Sony WH-1000XM6 Black",
        skuProdusSnapshot: "SONY-XM6-BK",
        produs: { id: 9, slug: "sony-wh-1000xm6", nume: "Sony WH-1000XM6" },
        varianta: { id: 61, slug: "sony-wh-1000xm6-black", sku: "SONY-XM6-BK", imagine: img("3") },
      },
    ],
    plati: [
      {
        id: 9004,
        metoda: "card",
        status: "reusita",
        valoare: "7999",
        createdAt: "2026-01-24T14:19:15.000Z",
        raspunsRaw: "{\"provider\":\"stripe\",\"status\":\"succeeded\"}",
      },
    ],
    livrare: {
      id: 7004,
      metoda: "curier",
      curier: "Sameday",
      telefon: "+40 721 000 111",
      trackingCode: "RO-20260124-10128",
      cost: "0",
      status: "livrata",
    },
  },
  {
    id: 10129,
    userId: "USR-002",
    emailVizitator: null,
    telefon: "+373 69 888 777",
    esteGuest: false,
    subtotal: "1200",
    taxa: "0",
    discount: "0",
    total: "1200",
    status: "anulata",
    createdAt: "2026-01-23T08:41:00.000Z",
    adresa: {
      id: 5,
      strada: "Str. Stefan cel Mare 8",
      oras: "Balti",
      regiune: "Balti",
      codPostal: "3100",
      tara: "MD",
    },
    items: [
      {
        id: 6,
        variantaProdusId: 5,
        cantitate: 1,
        pretUnitar: "1200",
        numeProdusSnapshot: "Apple Airpods Pro (2nd Generation) White",
        skuProdusSnapshot: "APP-AP2",
        produs: { id: 2, slug: "airpods-pro-2", nume: "Apple AirPods Pro 2" },
        varianta: { id: 5, slug: "airpods-pro-2-white", sku: "APP-AP2", imagine: img("airpods") },
      },
    ],
    plati: [
      {
        id: 9005,
        metoda: "card",
        status: "esuat",
        valoare: "1200",
        createdAt: "2026-01-23T08:42:05.000Z",
        raspunsRaw: "{\"provider\":\"stripe\",\"status\":\"failed\"}",
      },
    ],
    livrare: null,
  },
  {
    id: 10130,
    userId: null,
    emailVizitator: "guest2@example.com",
    telefon: "+373 60 111 222",
    esteGuest: true,
    subtotal: "28999",
    taxa: "0",
    discount: "500",
    total: "28499",
    status: "in_retur",
    createdAt: "2026-01-20T11:10:00.000Z",
    adresa: {
      id: 6,
      strada: "Str. Mircea cel Batran 6",
      oras: "Chisinau",
      regiune: "Ciocana",
      codPostal: "2075",
      tara: "MD",
    },
    items: [
      {
        id: 7,
        variantaProdusId: 88,
        cantitate: 1,
        pretUnitar: "28999",
        numeProdusSnapshot: "Samsung Galaxy Z Fold 6 512GB",
        skuProdusSnapshot: "SAM-ZF6-512",
        produs: { id: 10, slug: "galaxy-z-fold-6", nume: "Samsung Galaxy Z Fold 6" },
        varianta: { id: 88, slug: "galaxy-z-fold-6-512gb", sku: "SAM-ZF6-512", imagine: img("2") },
      },
    ],
    plati: [
      {
        id: 9006,
        metoda: "card",
        status: "reusita",
        valoare: "28499",
        createdAt: "2026-01-20T11:11:22.000Z",
        raspunsRaw: "{\"provider\":\"stripe\",\"status\":\"succeeded\"}",
      },
    ],
    livrare: {
      id: 7005,
      metoda: "curier",
      curier: "Nova Poshta",
      telefon: "+373 60 111 222",
      trackingCode: "NP-MD-20260120-10130",
      cost: "0",
      status: "retur",
    },
  },
];
