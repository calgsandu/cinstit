"use client";

import { useMemo, useState, useEffect, type ReactNode } from "react";
import { useRouter, useParams } from "next/navigation";
import { Anton } from "next/font/google";
import {
  ArrowLeft,
  Package,
  Tag,
  Warehouse,
  Plus,
  PenSquare,
  TrendingUp,
  History,
  X,
  Edit3,
  Trash2,
  ChevronDown,
} from "lucide-react";
import { cn } from "@/lib/utils";
import Sidemenu from "@/components/admin/sidemenu";
import { useSidemenu } from "@/context/SidemenuContext";
import { mockProducts } from "../../../mock-data";

const anton = Anton({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-anton",
});

// These types mirror the drizzle schema relationships so the UI stays aligned with the DB layer.
type TipPret = "standard" | "reducere" | "promo";

type VariantaProdus = {
  id: string;
  produsId: number;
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

type VariantaAtribut = {
  id: number;
  atribut: { id: number; nume: string; slug: string };
  valoare: { id: number; valoare: string; slug: string };
};

type Pret = {
  id: number;
  variantaProdusId: number;
  tip: TipPret;
  valoare: number;
  valuta: string;
  validDin: string;
  validPana?: string;
};

type StockEntry = {
  id: number;
  variantaProdusId: number;
  delta: number;
  motiv: "manual" | "comanda" | "retur" | "import";
  stocActual: number;
  nota?: string;
  createdAt: string;
};

type ImagineProdus = {
  id: number;
  variantaProdusId: number;
  url: string;
  alt: string;
  estePrincipala: boolean;
};

type VariantaDetalii = {
  varianta: VariantaProdus;
  preturi: Pret[];
  atribute: VariantaAtribut[];
  stoc: {
    curent: number;
    istoric: StockEntry[];
  };
  imagini: ImagineProdus[];
};

const varianteDetalii: Record<string, VariantaDetalii> = {
  v2: {
    varianta: {
      id: "v2",
      produsId: 2,
      produs: {
        id: 2,
        nume: "Apple iPhone 17 Pro Max",
        brand: { id: 1, nume: "Apple" },
        subcategorie: { id: 4, nume: "Telefoane" },
      },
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
        variantaProdusId: 2,
        tip: "standard",
        valoare: 24500,
        valuta: "MDL",
        validDin: "2024-10-01T00:00:00Z",
      },
      {
        id: 12,
        variantaProdusId: 2,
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
        variantaProdusId: 2,
        url: "/placeholder-iphone-orange.png",
        alt: "iPhone 17 Pro Orange Cosmic",
        estePrincipala: true,
      },
      {
        id: 802,
        variantaProdusId: 2,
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
          variantaProdusId: 2,
          delta: -2,
          motiv: "comanda",
          stocActual: 7,
          nota: "Comanda #10125",
          createdAt: "2025-01-24T10:15:00Z",
        },
        {
          id: 502,
          variantaProdusId: 2,
          delta: +5,
          motiv: "import",
          stocActual: 9,
          nota: "Import China batch 3",
          createdAt: "2025-01-10T09:00:00Z",
        },
        {
          id: 503,
          variantaProdusId: 2,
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
      produsId: 2,
      produs: {
        id: 2,
        nume: "Apple iPhone 17 Pro Max",
        brand: { id: 1, nume: "Apple" },
        subcategorie: { id: 4, nume: "Telefoane" },
      },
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
        variantaProdusId: 3,
        tip: "standard",
        valoare: 20750,
        valuta: "MDL",
        validDin: "2024-09-12T00:00:00Z",
      },
      {
        id: 22,
        variantaProdusId: 3,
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
        variantaProdusId: 3,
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
          variantaProdusId: 3,
          delta: +10,
          motiv: "import",
          stocActual: 12,
          nota: "Batch 12",
          createdAt: "2025-01-05T11:00:00Z",
        },
        {
          id: 602,
          variantaProdusId: 3,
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
      produsId: 1,
      produs: {
        id: 1,
        nume: "Apple Airpods Pro (2nd Generation)",
        brand: { id: 1, nume: "Apple" },
        subcategorie: { id: 3, nume: "Casti" },
      },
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
        variantaProdusId: 1,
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
        variantaProdusId: 1,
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
          variantaProdusId: 1,
          delta: -5,
          motiv: "comanda",
          stocActual: 15,
          createdAt: "2025-01-12T15:30:00Z",
        },
      ],
    },
  },
};

const tipPretLabels: Record<TipPret, string> = {
  standard: "Pret standard",
  reducere: "Reducere",
  promo: "Promotie",
};

const attributeOptions = [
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

const motivLabels: Record<StockEntry["motiv"], string> = {
  manual: "Ajustare manuala",
  comanda: "Comanda",
  retur: "Retur",
  import: "Import",
};

function formatDate(value: string) {
  return new Date(value).toLocaleString("ro-RO", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function getActivePrice(preturi: Pret[]) {
  const now = Date.now();
  return preturi.find((pret) => {
    const start = new Date(pret.validDin).getTime();
    const end = pret.validPana ? new Date(pret.validPana).getTime() : Infinity;
    return start <= now && now <= end;
  });
}

function buildDetaliiFromMocks(variantId: string): VariantaDetalii | undefined {
  const match = mockProducts
    .flatMap((product) =>
      product.variants.map((variant) => ({ product, variant })),
    )
    .find(({ variant }) => variant.id === variantId);

  if (!match) return undefined;

  const { product, variant } = match;
  const produsId = Number(product.id);
  const nowIso = new Date().toISOString();

  return {
    varianta: {
      id: variant.id,
      produsId: Number.isFinite(produsId) ? produsId : 0,
      produs: {
        id: Number.isFinite(produsId) ? produsId : 0,
        nume: product.name,
        brand: { id: 0, nume: product.brand },
        subcategorie: { id: 0, nume: product.subcategory },
      },
      slug: `${product.name}-${variant.sku}`.toLowerCase().replace(/\s+/g, "-"),
      sku: variant.sku,
      esteActiva: product.status === "Activ",
      esteNou: false,
      esteTop: false,
      createdAt: nowIso,
      deletedAt: product.status === "Activ" ? null : nowIso,
    },
    preturi: [
      {
        id: 0,
        variantaProdusId: Number.isFinite(produsId) ? produsId : 0,
        tip: "standard",
        valoare: variant.price,
        valuta: "LEI",
        validDin: nowIso,
      },
    ],
    atribute: [],
    imagini: [
      {
        id: 0,
        variantaProdusId: Number.isFinite(produsId) ? produsId : 0,
        url: variant.image,
        alt: variant.name,
        estePrincipala: true,
      },
    ],
    stoc: {
      curent: variant.stock,
      istoric: [],
    },
  };
}

export default function VariantaPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const { isCollapsed } = useSidemenu();
  const [detalii, setDetalii] = useState<VariantaDetalii | undefined>(() => {
    if (!params?.id) return undefined;
    const fromCache = varianteDetalii[params.id]
      ? structuredClone(varianteDetalii[params.id])
      : undefined;
    const fromMocks = buildDetaliiFromMocks(params.id);
    return fromCache ?? fromMocks;
  });
  const [priceModal, setPriceModal] = useState<{
    mode: "create" | "edit";
    price?: Pret;
  } | null>(null);
  const [stockModalOpen, setStockModalOpen] = useState(false);
  const [attrModal, setAttrModal] = useState<{
    mode: "create" | "edit";
    entry?: VariantaAtribut;
  } | null>(null);
  const [imageModal, setImageModal] = useState<{
    mode: "create" | "edit";
    image?: ImagineProdus;
  } | null>(null);
  const [variantModalOpen, setVariantModal] = useState(false);
  const [isPriceHistoryOpen, setPriceHistoryOpen] = useState(false);

  const handleDeleteAttribute = (attributeId: number) => {
    if (!confirm("Esti sigur ca vrei sa stergi acest atribut?")) {
      return;
    }
    setDetalii((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        atribute: prev.atribute.filter((atribut) => atribut.id !== attributeId),
      };
    });
  };

  const handleDeleteImage = (imageId: number) => {
    if (!confirm("Stergi aceasta imagine?")) {
      return;
    }
    setDetalii((prev) => {
      if (!prev) return prev;
      const remaining = prev.imagini.filter((img) => img.id !== imageId);
      const hasPrincipal = remaining.some((img) => img.estePrincipala);
      const normalized = hasPrincipal
        ? remaining
        : remaining.map((img, idx) => ({
            ...img,
            estePrincipala: idx === 0,
          }));
      return {
        ...prev,
        imagini: normalized,
      };
    });
  };

  const pretActiv = useMemo(
    () => detalii && getActivePrice(detalii.preturi),
    [detalii],
  );
  const imaginiSortate = detalii
    ? [...detalii.imagini].sort(
        (a, b) => Number(b.estePrincipala) - Number(a.estePrincipala),
      )
    : [];

  if (!detalii) {
    return (
      <div className="min-h-screen grid grid-cols-12 gap-4">
        <div
          className={cn(
            "col-span-12 md:col-start-4 md:col-end-13 bg-white border border-dashed border-red-300 rounded-3xl p-10 text-center space-y-4",
            "text-cinstit-brown",
          )}
        >
          <p className={cn("text-2xl font-bold", anton.className)}>
            Varianta nu exista in cache-ul local.
          </p>
          <p>
            Verifica daca varianta a fost adaugata in schema drizzle sau
            actualizeaza mock-urile.
          </p>
          <button
            onClick={() => router.push("/dashboard/produse/vizualizare")}
            className="px-6 py-3 rounded-full bg-cinstit-brown text-cinstit-secondary font-semibold"
          >
            Inapoi la produse
          </button>
        </div>
      </div>
    );
  }

  const priceHistory = detalii.preturi.filter((pret) =>
    pretActiv ? pret.id !== pretActiv.id : true,
  );
  const priceHistoryCount = priceHistory.length;

  return (
    <div
      className={cn(
        "min-h-screen grid gap-4 transition-all duration-300",
        "grid-cols-12 auto-rows-auto",
        "md:grid-rows-11",
      )}
    >
      <div
        className={cn(
          "transition-all duration-300 row-span-2",
          isCollapsed ? "col-span-2" : "col-span-12",
          "md:row-start-1 md:row-end-6 md:col-start-1",
          isCollapsed ? "md:col-end-2" : "md:col-end-4",
        )}
      >
        <Sidemenu />
      </div>

      <div
        className={cn(
          "bg-cinstit-secondary border-2 border-cinstit-brown rounded-3xl p-4 md:p-8 flex flex-col shadow-sm relative overflow-hidden",
          isCollapsed ? "col-span-10" : "col-span-12",
          "md:row-start-1 md:row-end-6",
          isCollapsed
            ? "md:col-start-2 md:col-end-13"
            : "md:col-start-4 md:col-end-13",
        )}
      >
        <div className="flex flex-col gap-4 mb-8">
          <button
            type="button"
            onClick={() => router.back()}
            className="flex items-center gap-2 text-cinstit-brown/70 font-semibold hover:text-cinstit-brown transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Inapoi la produse
          </button>

          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-sm text-cinstit-brown/60 uppercase tracking-[0.2em]">
                ID varianta #{detalii.varianta.id}
              </p>
              <h1
                className={cn("text-3xl text-cinstit-brown", anton.className)}
              >
                {detalii.varianta.produs.nume}
              </h1>
              <p className="text-cinstit-brown/70 font-medium">
                SKU {detalii.varianta.sku} •{" "}
                {detalii.varianta.produs.brand.nume} •{" "}
                {detalii.varianta.produs.subcategorie.nume}
              </p>
              <div className="flex flex-wrap gap-2 mt-3">
                <span
                  className={cn(
                    "px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wide",
                    detalii.varianta.esteActiva
                      ? "bg-green-100 text-green-700"
                      : "bg-red-100 text-red-600",
                  )}
                >
                  {detalii.varianta.esteActiva ? "Activa" : "Inactiva"}
                </span>
                {detalii.varianta.deletedAt && (
                  <span className="px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wide bg-red-50 text-red-600">
                    Marcată pt. ștergere (
                    {formatDate(detalii.varianta.deletedAt)})
                  </span>
                )}
                {pretActiv && (
                  <span className="px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wide bg-cinstit-brown text-cinstit-secondary">
                    Pret activ: {tipPretLabels[pretActiv.tip]}
                  </span>
                )}
              </div>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setVariantModal(true)}
                className="px-5 py-3 rounded-full border border-cinstit-brown/40 text-cinstit-brown font-semibold flex items-center gap-2"
              >
                <PenSquare className="w-4 h-4" /> Editeaza varianta
              </button>
              <button
                type="button"
                onClick={() => setImageModal({ mode: "create" })}
                className="px-5 py-3 rounded-full border border-cinstit-brown/40 text-cinstit-brown font-semibold flex items-center gap-2"
              >
                <Plus className="w-4 h-4" /> Adauga imagine
              </button>
              <button
                type="button"
                onClick={() => setPriceModal({ mode: "create" })}
                className={cn(
                  "px-5 py-3 rounded-full bg-cinstit-brown text-cinstit-secondary font-bold flex items-center gap-2",
                  anton.className,
                )}
              >
                <Plus className="w-4 h-4" /> Pret nou
              </button>
            </div>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="grid gap-4">
            <div className="grid grid-cols-2 gap-4">
              <SummaryCard
                icon={<Tag className="w-5 h-5" />}
                title="Pret curent"
                value={
                  pretActiv
                    ? `${pretActiv.valoare.toLocaleString()} ${pretActiv.valuta}`
                    : "N/A"
                }
                subtitle={
                  pretActiv
                    ? `Pret activ · ${tipPretLabels[pretActiv.tip]}`
                    : "Fara pret activ"
                }
              />
              <SummaryCard
                icon={<Warehouse className="w-5 h-5" />}
                title="Stoc curent"
                value={`${detalii.stoc.curent} buc`}
                subtitle="Stoc curent (din jurnal)"
              />
            </div>

            <section className="bg-white rounded-2xl p-5 border border-cinstit-brown/10">
              <header className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-xs uppercase tracking-[0.3em] text-cinstit-brown/60">
                    imagini
                  </p>
                  <h2 className="text-xl font-bold text-cinstit-brown">
                    Galerie varianta
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setImageModal({ mode: "create" })}
                  className="flex items-center gap-2 text-sm font-semibold text-cinstit-brown border border-cinstit-brown/30 rounded-full px-3 py-1"
                >
                  <Plus className="w-4 h-4" /> Adauga imagine
                </button>
              </header>
              <div className="grid gap-3 md:grid-cols-2">
                {imaginiSortate.map((imagine) => (
                  <div
                    key={imagine.id}
                    className={cn(
                      "flex gap-3 rounded-2xl border p-3 transition-shadow",
                      imagine.estePrincipala
                        ? "border-cinstit-brown shadow-md bg-cinstit-secondary/60"
                        : "border-cinstit-brown/10",
                    )}
                  >
                    <div className="w-24 h-24 rounded-xl bg-cinstit-highlight overflow-hidden flex items-center justify-center border border-cinstit-brown/10">
                      <span className="text-[11px] text-cinstit-brown/70 text-center wrap-break-words">
                        {imagine.url}
                      </span>
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold text-cinstit-brown">
                          {imagine.alt}
                        </p>
                        {imagine.estePrincipala && (
                          <span className="text-[10px] uppercase tracking-[0.3em] text-cinstit-brown/70 border border-cinstit-brown/40 rounded-full px-2 py-0.5">
                            PRINCIPALA
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-cinstit-brown/60 break-all">
                        {imagine.url}
                      </p>
                      <div className="flex flex-wrap gap-2 mt-2">
                        {!imagine.estePrincipala && (
                          <button
                            type="button"
                            className="text-xs font-semibold text-cinstit-brown border border-cinstit-brown/40 rounded-full px-3 py-1"
                            onClick={() => {
                              setDetalii((prev) => {
                                if (!prev) return prev;
                                return {
                                  ...prev,
                                  imagini: prev.imagini.map((img) => ({
                                    ...img,
                                    estePrincipala: img.id === imagine.id,
                                  })),
                                };
                              });
                            }}
                          >
                            Seteaza principala
                          </button>
                        )}
                        <button
                          type="button"
                          className="text-xs text-cinstit-brown border border-cinstit-brown/30 rounded-full px-3 py-1"
                          onClick={() =>
                            setImageModal({ mode: "edit", image: imagine })
                          }
                        >
                          Editeaza
                        </button>
                        <button
                          type="button"
                          className="text-xs text-red-500"
                          onClick={() => handleDeleteImage(imagine.id)}
                        >
                          Sterge
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
                {imaginiSortate.length === 0 && (
                  <p className="text-sm text-cinstit-brown/60">
                    Nu exista imagini inca.
                  </p>
                )}
              </div>
            </section>

            <section className="bg-white rounded-2xl p-5 border border-cinstit-brown/10">
              <header className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-xs uppercase tracking-[0.3em] text-cinstit-brown/60">
                    atribute
                  </p>
                  <h2 className="text-xl font-bold text-cinstit-brown">
                    Caracteristici
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setAttrModal({ mode: "create" })}
                  className="flex items-center gap-2 text-sm font-semibold text-cinstit-brown border border-cinstit-brown/30 rounded-full px-3 py-1"
                >
                  <Plus className="w-4 h-4" /> Asociaza atribut
                </button>
              </header>

              <div className="space-y-3">
                {detalii.atribute.map((atribut) => (
                  <div
                    key={atribut.id}
                    className="flex items-center justify-between border border-cinstit-brown/10 rounded-xl px-4 py-3"
                  >
                    <div>
                      <p className="text-sm text-cinstit-brown/50 uppercase tracking-widest">
                        {atribut.atribut.slug}
                      </p>
                      <p className="text-lg font-semibold text-cinstit-brown">
                        {atribut.atribut.nume}
                      </p>
                    </div>
                    <div className="text-right space-y-2">
                      <div>
                        <p className="text-xs text-cinstit-brown/50">
                          valoare #{atribut.valoare.id}
                        </p>
                        <p className="text-xl font-bold text-cinstit-brown">
                          {atribut.valoare.valoare}
                        </p>
                      </div>
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setAttrModal({ mode: "edit", entry: atribut })
                          }
                          className="inline-flex items-center gap-1 text-sm text-cinstit-brown/70 hover:text-cinstit-brown"
                        >
                          <Edit3 className="w-4 h-4" /> Schimba valoare
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteAttribute(atribut.id)}
                          className="inline-flex items-center gap-1 text-sm text-red-500 hover:text-red-600"
                        >
                          <Trash2 className="w-4 h-4" /> Sterge
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <div className="grid gap-4">
            <section className="bg-white rounded-2xl p-5 border border-cinstit-brown/10">
              <header className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-xs uppercase tracking-[0.3em] text-cinstit-brown/60">
                    preturi
                  </p>
                  <h2 className="text-xl font-bold text-cinstit-brown">
                    Pret activ
                  </h2>
                  <p className="text-xs text-cinstit-brown/60 mt-1">
                    Focalizeaza-te pe pretul care ruleaza acum; istoricul ramane
                    disponibil la click.
                  </p>
                </div>
                <Package className="text-cinstit-brown/50" />
              </header>

              <div className="rounded-2xl border border-cinstit-brown/20 bg-cinstit-secondary/30 p-6 space-y-4">
                <div className="flex flex-col gap-2">
                  <p className="text-xs uppercase tracking-[0.3em] text-cinstit-brown/60">
                    Pret activ
                  </p>
                  <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                      <p
                        className={cn(
                          "text-5xl font-bold text-cinstit-brown",
                          anton.className,
                        )}
                      >
                        {pretActiv
                          ? `${pretActiv.valoare.toLocaleString()} ${pretActiv.valuta}`
                          : "—"}
                      </p>
                      <p className="text-sm text-cinstit-brown/70">
                        {pretActiv
                          ? tipPretLabels[pretActiv.tip]
                          : "Nu exista pret activ"}
                      </p>
                    </div>
                    {pretActiv && (
                      <span className="px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wide bg-green-100 text-green-700">
                        Activ acum
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-sm text-cinstit-brown/80">
                  <TrendingUp className="w-4 h-4" />
                  {pretActiv ? (
                    <>
                      <span>Din {formatDate(pretActiv.validDin)}</span>
                      {pretActiv.validPana ? (
                        <span>Pana la {formatDate(pretActiv.validPana)}</span>
                      ) : (
                        <span>Fara data de terminare</span>
                      )}
                    </>
                  ) : (
                    <span>Adauga un pret pentru a incepe</span>
                  )}
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      if (pretActiv) {
                        setPriceModal({ mode: "edit", price: pretActiv });
                        return;
                      }
                      setPriceModal({ mode: "create" });
                    }}
                    className="flex-1 min-w-[180px] px-5 py-3 rounded-full bg-cinstit-brown text-cinstit-secondary font-semibold flex items-center justify-center gap-2"
                  >
                    <PenSquare className="w-4 h-4" /> Editeaza pret activ
                  </button>
                  <button
                    type="button"
                    onClick={() => setPriceModal({ mode: "create" })}
                    className="flex-1 min-w-[180px] px-5 py-3 rounded-full border border-cinstit-brown/40 text-cinstit-brown font-semibold flex items-center justify-center gap-2"
                  >
                    <Plus className="w-4 h-4" /> Creeaza promotie
                  </button>
                </div>
              </div>

              <div className="mt-6 border-t border-cinstit-brown/10 pt-4">
                <button
                  type="button"
                  onClick={() => setPriceHistoryOpen((prev) => !prev)}
                  className="w-full flex items-center justify-between text-sm font-semibold text-cinstit-brown"
                >
                  <span>Vezi istoric preturi ({priceHistoryCount})</span>
                  <ChevronDown
                    className={cn(
                      "w-5 h-5 transition-transform",
                      isPriceHistoryOpen ? "rotate-180" : "rotate-0",
                    )}
                  />
                </button>
                {isPriceHistoryOpen && (
                  <div className="mt-4 space-y-3">
                    {priceHistory.length === 0 && (
                      <p className="text-sm text-cinstit-brown/60">
                        Nu exista alte inregistrari.
                      </p>
                    )}
                    {priceHistory.map((pret) => (
                      <div
                        key={pret.id}
                        className="border border-cinstit-brown/10 rounded-xl px-4 py-3 flex flex-col gap-1"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <p className="text-xs uppercase tracking-[0.3em] text-cinstit-brown/50">
                              {tipPretLabels[pret.tip]}
                            </p>
                            <p
                              className={cn(
                                "text-2xl font-bold text-cinstit-brown",
                                anton.className,
                              )}
                            >
                              {pret.valoare.toLocaleString()} {pret.valuta}
                            </p>
                          </div>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                setPriceModal({ mode: "edit", price: pret })
                              }
                              className="px-3 py-2 border border-cinstit-brown/30 rounded-full text-sm font-semibold text-cinstit-brown/80"
                            >
                              Editeaza
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                alert(
                                  `TODO: seteaza validPana pentru pretul ${pret.id} la acum`,
                                )
                              }
                              className="px-3 py-2 border border-red-200 text-sm font-semibold text-red-500 rounded-full"
                            >
                              Inchide pret
                            </button>
                          </div>
                        </div>
                        <div className="flex items-center text-xs text-cinstit-brown/70 gap-3">
                          <TrendingUp className="w-3 h-3" />
                          <span>Din {formatDate(pret.validDin)}</span>
                          {pret.validPana && (
                            <span>Pana la {formatDate(pret.validPana)}</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            <section className="bg-white rounded-2xl p-5 border border-cinstit-brown/10">
              <header className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-xs uppercase tracking-[0.3em] text-cinstit-brown/60">
                    stoc
                  </p>
                  <h2 className="text-xl font-bold text-cinstit-brown">
                    Administrare stoc
                  </h2>
                  <p className="text-xs text-cinstit-brown/60 mt-1">
                    Datele provin din jurnalul de ajustări (administrare_stock).
                  </p>
                </div>
                <History className="text-cinstit-brown/50" />
              </header>

              <div className="flex flex-col gap-3">
                <button
                  type="button"
                  onClick={() => setStockModalOpen(true)}
                  className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-cinstit-brown text-cinstit-secondary font-semibold"
                >
                  <Plus className="w-4 h-4" /> Ajustare stoc
                </button>

                <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                  {detalii.stoc.istoric.map((entry) => (
                    <div
                      key={entry.id}
                      className="border border-cinstit-brown/10 rounded-xl px-4 py-3"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-xs uppercase tracking-[0.2em] text-cinstit-brown/50">
                            {motivLabels[entry.motiv]}
                          </p>
                          <p className="text-sm text-cinstit-brown/70">
                            {formatDate(entry.createdAt)}
                          </p>
                        </div>
                        <div className="text-right">
                          <p
                            className={cn(
                              "text-xl font-bold",
                              entry.delta > 0
                                ? "text-green-600"
                                : "text-red-500",
                            )}
                          >
                            {entry.delta > 0 ? "+" : ""}
                            {entry.delta}
                          </p>
                          <p className="text-xs text-cinstit-brown/50">
                            Stoc actual {entry.stocActual}
                          </p>
                        </div>
                      </div>
                      {entry.nota && (
                        <p className="mt-2 text-sm text-cinstit-brown/80">
                          {entry.nota}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
      {priceModal && (
        <PriceModal
          mode={priceModal.mode}
          price={priceModal.price}
          onClose={() => setPriceModal(null)}
          onSubmit={(payload) => {
            setDetalii((prev) => {
              if (!prev) return prev;
              if (priceModal.mode === "edit" && priceModal.price) {
                return {
                  ...prev,
                  preturi: prev.preturi.map((existing) =>
                    existing.id === priceModal.price?.id
                      ? { ...existing, ...payload }
                      : existing,
                  ),
                };
              }
              return {
                ...prev,
                preturi: [
                  ...prev.preturi,
                  {
                    id: Date.now(),
                    variantaProdusId: prev.varianta.id as unknown as number,
                    ...payload,
                  },
                ],
              };
            });
            setPriceModal(null);
          }}
        />
      )}
      {stockModalOpen && detalii && (
        <StockModal
          currentStock={detalii.stoc.curent}
          onClose={() => setStockModalOpen(false)}
          onSubmit={(payload) => {
            setDetalii((prev) => {
              if (!prev) return prev;
              const newStoc = prev.stoc.curent + payload.delta;
              return {
                ...prev,
                stoc: {
                  curent: newStoc,
                  istoric: [
                    {
                      id: Date.now(),
                      variantaProdusId: prev.varianta.id as unknown as number,
                      stocActual: newStoc,
                      createdAt: new Date().toISOString(),
                      ...payload,
                    },
                    ...prev.stoc.istoric,
                  ],
                },
              };
            });
            setStockModalOpen(false);
          }}
        />
      )}
      {attrModal && (
        <AttributeModal
          mode={attrModal.mode}
          entry={attrModal.entry}
          existingAttributeIds={detalii.atribute
            .filter((item) => item.id !== attrModal.entry?.id)
            .map((item) => item.atribut.id)}
          existingAttributeSlugs={detalii.atribute
            .filter((item) => item.id !== attrModal.entry?.id)
            .map((item) => item.atribut.slug.toLowerCase())}
          onClose={() => setAttrModal(null)}
          onSubmit={(payload) => {
            setDetalii((prev) => {
              if (!prev) return prev;
              if (attrModal.mode === "edit" && attrModal.entry) {
                return {
                  ...prev,
                  atribute: prev.atribute.map((item) =>
                    item.id === attrModal.entry?.id
                      ? {
                          ...item,
                          atribut: {
                            id: payload.atributId ?? item.atribut.id,
                            nume: payload.nume,
                            slug: payload.slug,
                          },
                          valoare: {
                            id: payload.valoareId ?? item.valoare.id,
                            valoare: payload.valoare,
                            slug: payload.valoareSlug,
                          },
                        }
                      : item,
                  ),
                };
              }
              const newAttrId = payload.atributId ?? Date.now();
              const newValueId = payload.valoareId ?? newAttrId + 1;
              return {
                ...prev,
                atribute: [
                  ...prev.atribute,
                  {
                    id: Date.now(),
                    atribut: {
                      id: newAttrId,
                      nume: payload.nume,
                      slug: payload.slug,
                    },
                    valoare: {
                      id: newValueId,
                      valoare: payload.valoare,
                      slug: payload.valoareSlug,
                    },
                  },
                ],
              };
            });
            setAttrModal(null);
          }}
        />
      )}
      {imageModal && (
        <ImageModal
          mode={imageModal.mode}
          image={imageModal.image}
          onClose={() => setImageModal(null)}
          onSubmit={(payload) => {
            setDetalii((prev) => {
              if (!prev) return prev;
              const setPrincipal = (list: ImagineProdus[], id: number) =>
                list.map((img) => ({
                  ...img,
                  estePrincipala: img.id === id,
                }));
              if (imageModal.mode === "edit" && imageModal.image) {
                const targetId = imageModal.image.id;
                let updated = prev.imagini.map((img) =>
                  img.id === targetId
                    ? {
                        ...img,
                        url: payload.url,
                        alt: payload.alt,
                      }
                    : img,
                );
                if (payload.estePrincipala) {
                  updated = setPrincipal(updated, targetId);
                }
                return {
                  ...prev,
                  imagini: updated,
                };
              }
              const newImageId = Date.now();
              let newImages: ImagineProdus[] = [
                ...prev.imagini,
                {
                  id: newImageId,
                  variantaProdusId: prev.varianta.id as unknown as number,
                  url: payload.url,
                  alt: payload.alt,
                  estePrincipala:
                    payload.estePrincipala || prev.imagini.length === 0,
                },
              ];
              if (payload.estePrincipala || prev.imagini.length === 0) {
                newImages = setPrincipal(newImages, newImageId);
              }
              return {
                ...prev,
                imagini: newImages,
              };
            });
            setImageModal(null);
          }}
        />
      )}
      {variantModalOpen && detalii && (
        <VariantModal
          initial={{
            numeProdus: detalii.varianta.produs.nume,
            slug: detalii.varianta.slug,
            sku: detalii.varianta.sku ?? "",
            esteActiva: detalii.varianta.esteActiva ?? false,
            esteNou: detalii.varianta.esteNou ?? false,
            esteTop: detalii.varianta.esteTop ?? false,
          }}
          onClose={() => setVariantModal(false)}
          onSubmit={(payload) => {
            setDetalii((prev) => {
              if (!prev) return prev;
              return {
                ...prev,
                varianta: {
                  ...prev.varianta,
                  slug: payload.slug,
                  sku: payload.sku,
                  esteActiva: payload.esteActiva,
                  esteNou: payload.esteNou,
                  esteTop: payload.esteTop,
                  produs: {
                    ...prev.varianta.produs,
                    nume: payload.numeProdus,
                  },
                },
              };
            });
            setVariantModal(false);
          }}
        />
      )}
    </div>
  );
}

function SummaryCard({
  icon,
  title,
  value,
  subtitle,
}: {
  icon: ReactNode;
  title: string;
  value: string;
  subtitle?: string;
}) {
  return (
    <div className="bg-white rounded-2xl p-5 border border-cinstit-brown/10 flex items-center justify-between">
      <div>
        <p className="text-xs uppercase tracking-[0.3em] text-cinstit-brown/60">
          {title}
        </p>
        <p
          className={cn(
            "text-3xl font-bold text-cinstit-brown",
            anton.className,
          )}
        >
          {value}
        </p>
        {subtitle && (
          <p className="text-sm text-cinstit-brown/60">{subtitle}</p>
        )}
      </div>
      <div className="w-12 h-12 rounded-2xl bg-cinstit-secondary text-cinstit-brown flex items-center justify-center">
        {icon}
      </div>
    </div>
  );
}

type PriceFormValues = {
  tip: TipPret;
  valoare: number;
  valuta: string;
  validDin: string;
  validPana?: string;
};

function PriceModal({
  mode,
  price,
  onClose,
  onSubmit,
}: {
  mode: "create" | "edit";
  price?: Pret;
  onClose: () => void;
  onSubmit: (values: PriceFormValues) => void;
}) {
  const [form, setForm] = useState<PriceFormValues>(() => ({
    tip: price?.tip ?? "standard",
    valoare: price?.valoare ?? 0,
    valuta: price?.valuta ?? "MDL",
    validDin: price?.validDin ?? new Date().toISOString().slice(0, 16),
    validPana: price?.validPana ?? "",
  }));

  return (
    <Modal
      onClose={onClose}
      title={mode === "create" ? "Adauga pret" : "Editeaza pret"}
    >
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit({ ...form, valoare: Number(form.valoare) });
        }}
      >
        <label className="block text-sm font-medium text-cinstit-brown">
          Tip pret
          <select
            className="mt-1 w-full rounded-xl border border-cinstit-brown/30 px-3 py-2"
            value={form.tip}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, tip: e.target.value as TipPret }))
            }
          >
            {Object.entries(tipPretLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-sm font-medium text-cinstit-brown">
          Valoare
          <input
            type="number"
            step="0.01"
            className="mt-1 w-full rounded-xl border border-cinstit-brown/30 px-3 py-2"
            value={form.valoare}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, valoare: Number(e.target.value) }))
            }
          />
        </label>

        <label className="block text-sm font-medium text-cinstit-brown">
          Valuta
          <input
            type="text"
            className="mt-1 w-full rounded-xl border border-cinstit-brown/30 px-3 py-2"
            value={form.valuta}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, valuta: e.target.value }))
            }
          />
        </label>

        <label className="block text-sm font-medium text-cinstit-brown">
          Valabil din
          <input
            type="datetime-local"
            className="mt-1 w-full rounded-xl border border-cinstit-brown/30 px-3 py-2"
            value={form.validDin}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, validDin: e.target.value }))
            }
          />
        </label>

        <label className="block text-sm font-medium text-cinstit-brown">
          Valabil pana (optional)
          <input
            type="datetime-local"
            className="mt-1 w-full rounded-xl border border-cinstit-brown/30 px-3 py-2"
            value={form.validPana}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, validPana: e.target.value }))
            }
          />
        </label>

        <div className="flex justify-end gap-3">
          <button
            type="button"
            className="px-4 py-2 rounded-full border border-cinstit-brown/30"
            onClick={onClose}
          >
            Anuleaza
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded-full bg-cinstit-brown text-white font-semibold"
          >
            Salveaza
          </button>
        </div>
      </form>
    </Modal>
  );
}

type StockFormValues = {
  delta: number;
  motiv: StockEntry["motiv"];
  nota: string;
};

type ImageFormValues = {
  url: string;
  alt: string;
  estePrincipala: boolean;
  source: "url" | "upload";
};

type VariantFormValues = {
  numeProdus: string;
  slug: string;
  sku: string;
  esteActiva: boolean;
  esteNou: boolean;
  esteTop: boolean;
};

type AttributeFormValues = {
  nume: string;
  slug: string;
  valoare: string;
  valoareSlug: string;
  atributId?: number;
  valoareId?: number;
};

function StockModal({
  currentStock,
  onClose,
  onSubmit,
}: {
  currentStock: number;
  onClose: () => void;
  onSubmit: (values: StockFormValues) => void;
}) {
  const [form, setForm] = useState<StockFormValues>({
    delta: 0,
    motiv: "manual",
    nota: "",
  });
  const projectedStock = currentStock + form.delta;

  return (
    <Modal onClose={onClose} title="Ajustare stoc">
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit({ ...form, delta: Number(form.delta) });
        }}
      >
        <label className="block text-sm font-medium text-cinstit-brown">
          Delta stoc
          <input
            type="number"
            className="mt-1 w-full rounded-xl border border-cinstit-brown/30 px-3 py-2"
            value={form.delta}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, delta: Number(e.target.value) }))
            }
          />
        </label>

        <div className="grid gap-2 text-sm text-cinstit-brown/70 bg-cinstit-secondary/60 rounded-2xl p-3">
          <div className="flex justify-between font-semibold text-cinstit-brown">
            <span>Stoc curent (din jurnal)</span>
            <span>{currentStock} buc</span>
          </div>
          <div className="flex justify-between">
            <span>Stoc după ajustare</span>
            <span className="font-semibold">{projectedStock} buc</span>
          </div>
        </div>

        <label className="block text-sm font-medium text-cinstit-brown">
          Motiv
          <select
            className="mt-1 w-full rounded-xl border border-cinstit-brown/30 px-3 py-2"
            value={form.motiv}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                motiv: e.target.value as StockEntry["motiv"],
              }))
            }
          >
            {Object.entries(motivLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-sm font-medium text-cinstit-brown">
          Nota (optional)
          <textarea
            className="mt-1 w-full rounded-xl border border-cinstit-brown/30 px-3 py-2"
            rows={3}
            value={form.nota}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, nota: e.target.value }))
            }
          />
        </label>

        <div className="flex justify-end gap-3">
          <button
            type="button"
            className="px-4 py-2 rounded-full border border-cinstit-brown/30"
            onClick={onClose}
          >
            Anuleaza
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded-full bg-cinstit-brown text-white font-semibold"
          >
            Salveaza
          </button>
        </div>
      </form>
    </Modal>
  );
}

function ImageModal({
  mode,
  image,
  onClose,
  onSubmit,
}: {
  mode: "create" | "edit";
  image?: ImagineProdus;
  onClose: () => void;
  onSubmit: (values: ImageFormValues) => void;
}) {
  const [form, setForm] = useState<ImageFormValues>(() => ({
    url: image?.url ?? "",
    alt: image?.alt ?? "",
    estePrincipala: image?.estePrincipala ?? false,
    source: image ? "url" : "url",
  }));
  const [localFile, setLocalFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (filePreview) {
        URL.revokeObjectURL(filePreview);
      }
    };
  }, [filePreview]);

  return (
    <Modal
      onClose={onClose}
      title={mode === "create" ? "Adauga imagine" : "Editeaza imagine"}
    >
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (form.source === "url" && !form.url.trim()) {
            setError("Introdu un URL valid.");
            return;
          }
          if (form.source === "upload" && !localFile && !filePreview) {
            setError("Selecteaza un fisier de pe calculator.");
            return;
          }
          setError(null);
          onSubmit({
            ...form,
            url:
              form.source === "upload" ? (filePreview ?? form.url) : form.url,
          });
        }}
      >
        <div className="border border-cinstit-brown/20 rounded-2xl p-4 space-y-3">
          <p className="text-xs uppercase tracking-[0.3em] text-cinstit-brown/60">
            Sursa imagine
          </p>
          <div className="flex gap-4 text-sm">
            <label className="flex items-center gap-2">
              <input
                type="radio"
                className="accent-cinstit-brown"
                checked={form.source === "url"}
                onChange={() => setForm((prev) => ({ ...prev, source: "url" }))}
              />
              URL public
            </label>
            <label className="flex items-center gap-2">
              <input
                type="radio"
                className="accent-cinstit-brown"
                checked={form.source === "upload"}
                onChange={() => {
                  setForm((prev) => ({ ...prev, source: "upload" }));
                }}
              />
              Incarca fisier
            </label>
          </div>
        </div>

        {form.source === "url" ? (
          <label className="block text-sm font-medium text-cinstit-brown">
            URL imagine
            <input
              className="mt-1 w-full rounded-xl border border-cinstit-brown/30 px-3 py-2"
              value={form.url}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, url: e.target.value }))
              }
            />
          </label>
        ) : (
          <div className="space-y-2">
            <label className="block text-sm font-medium text-cinstit-brown">
              Selecteaza fisier
            </label>
            <input
              type="file"
              accept="image/*"
              className="w-full rounded-xl border border-dashed border-cinstit-brown/30 px-3 py-2"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (!file) {
                  setLocalFile(null);
                  setFilePreview(null);
                  return;
                }
                if (filePreview) {
                  URL.revokeObjectURL(filePreview);
                }
                setLocalFile(file);
                const previewUrl = URL.createObjectURL(file);
                setFilePreview(previewUrl);
                if (!form.alt) {
                  setForm((prev) => ({ ...prev, alt: file.name }));
                }
              }}
            />
            {localFile && (
              <p className="text-xs text-cinstit-brown/60">
                {localFile.name} • {(localFile.size / 1024).toFixed(1)} KB
              </p>
            )}
          </div>
        )}
        <label className="block text-sm font-medium text-cinstit-brown">
          Text alternativ
          <input
            className="mt-1 w-full rounded-xl border border-cinstit-brown/30 px-3 py-2"
            value={form.alt}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, alt: e.target.value }))
            }
          />
        </label>
        <label className="flex items-center gap-2 text-sm font-medium text-cinstit-brown">
          <input
            type="checkbox"
            className="accent-cinstit-brown"
            checked={form.estePrincipala}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, estePrincipala: e.target.checked }))
            }
          />
          Marcheaza drept imagine principala
        </label>

        {filePreview && form.source === "upload" && (
          <div className="rounded-2xl border border-cinstit-brown/20 p-3 bg-cinstit-secondary/40 text-center">
            <p className="text-xs text-cinstit-brown/60 mb-2">
              Previzualizare temporara
            </p>
            <div className="w-full h-40 bg-white rounded-xl flex items-center justify-center overflow-hidden">
              <img
                src={filePreview}
                alt="Previzualizare imagine"
                className="max-h-full"
              />
            </div>
            <p className="text-[11px] text-cinstit-brown/60 mt-2">
              Fisierul va fi incarcat in backend-ul tau dupa ce conectezi acest
              formular.
            </p>
          </div>
        )}

        {error && <p className="text-sm text-red-500">{error}</p>}

        <div className="flex justify-end gap-3">
          <button
            type="button"
            className="px-4 py-2 rounded-full border border-cinstit-brown/30"
            onClick={onClose}
          >
            Anuleaza
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded-full bg-cinstit-brown text-white font-semibold"
          >
            Salveaza
          </button>
        </div>
      </form>
    </Modal>
  );
}

function VariantModal({
  initial,
  onClose,
  onSubmit,
}: {
  initial: VariantFormValues;
  onClose: () => void;
  onSubmit: (values: VariantFormValues) => void;
}) {
  const [form, setForm] = useState<VariantFormValues>(initial);

  return (
    <Modal onClose={onClose} title="Editeaza varianta">
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit(form);
        }}
      >
        <label className="block text-sm font-medium text-cinstit-brown">
          Nume produs
          <input
            className="mt-1 w-full rounded-xl border border-cinstit-brown/30 px-3 py-2"
            value={form.numeProdus}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, numeProdus: e.target.value }))
            }
          />
        </label>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="block text-sm font-medium text-cinstit-brown">
            Slug varianta
            <input
              className="mt-1 w-full rounded-xl border border-cinstit-brown/30 px-3 py-2"
              value={form.slug}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, slug: e.target.value }))
              }
            />
          </label>
          <label className="block text-sm font-medium text-cinstit-brown">
            SKU
            <input
              className="mt-1 w-full rounded-xl border border-cinstit-brown/30 px-3 py-2"
              value={form.sku}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, sku: e.target.value }))
              }
            />
          </label>
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          <label className="flex items-center gap-2 text-sm font-medium text-cinstit-brown">
            <input
              type="checkbox"
              className="accent-cinstit-brown"
              checked={form.esteActiva}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, esteActiva: e.target.checked }))
              }
            />
            Activa
          </label>
          <label className="flex items-center gap-2 text-sm font-medium text-cinstit-brown">
            <input
              type="checkbox"
              className="accent-cinstit-brown"
              checked={form.esteNou}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, esteNou: e.target.checked }))
              }
            />
            Nou
          </label>
          <label className="flex items-center gap-2 text-sm font-medium text-cinstit-brown">
            <input
              type="checkbox"
              className="accent-cinstit-brown"
              checked={form.esteTop}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, esteTop: e.target.checked }))
              }
            />
            Top
          </label>
        </div>

        <div className="flex justify-end gap-3">
          <button
            type="button"
            className="px-4 py-2 rounded-full border border-cinstit-brown/30"
            onClick={onClose}
          >
            Anuleaza
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded-full bg-cinstit-brown text-white font-semibold"
          >
            Salveaza
          </button>
        </div>
      </form>
    </Modal>
  );
}

function AttributeModal({
  mode,
  entry,
  onClose,
  onSubmit,
  existingAttributeIds,
  existingAttributeSlugs,
}: {
  mode: "create" | "edit";
  entry?: VariantaAtribut;
  onClose: () => void;
  onSubmit: (values: AttributeFormValues) => void;
  existingAttributeIds: number[];
  existingAttributeSlugs: string[];
}) {
  const [form, setForm] = useState<AttributeFormValues>(() => ({
    atributId: entry?.atribut.id,
    nume: entry?.atribut.nume ?? "",
    slug: entry?.atribut.slug ?? "",
    valoareId: entry?.valoare.id,
    valoare: entry?.valoare.valoare ?? "",
    valoareSlug: entry?.valoare.slug ?? "",
  }));
  const [attributeSource, setAttributeSource] = useState<"existing" | "new">(
    entry ? "existing" : "existing",
  );
  const [valueSource, setValueSource] = useState<"existing" | "new">(
    entry ? "existing" : "existing",
  );
  const [error, setError] = useState<string | null>(null);

  const currentAttributeOption = form.atributId
    ? attributeOptions.find((option) => option.id === form.atributId)
    : undefined;

  return (
    <Modal
      onClose={onClose}
      title={mode === "create" ? "Adauga atribut" : "Editeaza atribut"}
    >
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          const normalizedAttributeSlug = form.slug.trim().toLowerCase();
          const normalizedValueSlug = form.valoareSlug.trim().toLowerCase();
          if (attributeSource === "existing" && !form.atributId) {
            setError("Selecteaza un atribut existent.");
            return;
          }
          if (attributeSource === "new") {
            if (!form.nume.trim() || !normalizedAttributeSlug) {
              setError("Completeaza numele si slug-ul atributului.");
              return;
            }
            if (existingAttributeSlugs.includes(normalizedAttributeSlug)) {
              setError("Atributul este deja adaugat la varianta.");
              return;
            }
          }
          if (
            attributeSource === "existing" &&
            form.atributId &&
            existingAttributeIds.includes(form.atributId)
          ) {
            setError("Atributul este deja adaugat la varianta.");
            return;
          }
          if (valueSource === "existing") {
            if (!form.valoareId) {
              setError("Selecteaza o valoare existenta.");
              return;
            }
          } else {
            if (!form.valoare.trim() || !normalizedValueSlug) {
              setError("Completeaza valoarea si slug-ul acesteia.");
              return;
            }
          }

          setError(null);
          onSubmit({
            ...form,
            slug:
              attributeSource === "new" ? normalizedAttributeSlug : form.slug,
            valoareSlug:
              valueSource === "new" ? normalizedValueSlug : form.valoareSlug,
          });
        }}
      >
        <p className="text-xs text-cinstit-brown/60">
          Ajustezi ce atribut si valoare sunt asociate acestei variante (nu
          editezi catalogul global de atribute).
        </p>
        <div className="border border-cinstit-brown/20 rounded-2xl p-4 space-y-3">
          <p className="text-xs uppercase tracking-[0.3em] text-cinstit-brown/60">
            Atribut
          </p>
          <div className="flex gap-4 text-sm">
            <label className="flex items-center gap-2">
              <input
                type="radio"
                className="accent-cinstit-brown"
                checked={attributeSource === "existing"}
                onChange={() => setAttributeSource("existing")}
              />
              Foloseste atribut existent
            </label>
            <label className="flex items-center gap-2">
              <input
                type="radio"
                className="accent-cinstit-brown"
                checked={attributeSource === "new"}
                onChange={() => {
                  setAttributeSource("new");
                  setValueSource("new");
                  setForm((prev) => ({ ...prev, atributId: undefined }));
                }}
              />
              Creeaza atribut nou
            </label>
          </div>

          {attributeSource === "existing" ? (
            <label className="block text-sm font-medium text-cinstit-brown">
              Selecteaza atribut
              <select
                className="mt-1 w-full rounded-xl border border-cinstit-brown/30 px-3 py-2"
                value={form.atributId ?? ""}
                onChange={(e) => {
                  const selectedId = Number(e.target.value) || undefined;
                  const selected = attributeOptions.find(
                    (item) => item.id === selectedId,
                  );
                  setForm((prev) => ({
                    ...prev,
                    atributId: selectedId,
                    nume: selected?.nume ?? "",
                    slug: selected?.slug ?? "",
                    valoareId: undefined,
                    valoare: "",
                    valoareSlug: "",
                  }));
                  setValueSource("existing");
                }}
              >
                <option value="">Alege atribut</option>
                {attributeOptions.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.nume}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              <label className="block text-sm font-medium text-cinstit-brown">
                Nume atribut
                <input
                  className="mt-1 w-full rounded-xl border border-cinstit-brown/30 px-3 py-2"
                  value={form.nume}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, nume: e.target.value }))
                  }
                />
              </label>
              <label className="block text-sm font-medium text-cinstit-brown">
                Slug atribut
                <input
                  className="mt-1 w-full rounded-xl border border-cinstit-brown/30 px-3 py-2"
                  value={form.slug}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, slug: e.target.value }))
                  }
                />
              </label>
            </div>
          )}
        </div>

        <div className="border border-cinstit-brown/20 rounded-2xl p-4 space-y-3">
          <p className="text-xs uppercase tracking-[0.3em] text-cinstit-brown/60">
            Valoare
          </p>
          <div className="flex gap-4 text-sm">
            <label className="flex items-center gap-2">
              <input
                type="radio"
                className="accent-cinstit-brown"
                checked={valueSource === "existing"}
                onChange={() => setValueSource("existing")}
                disabled={!currentAttributeOption}
              />
              Foloseste valoare existenta
            </label>
            <label className="flex items-center gap-2">
              <input
                type="radio"
                className="accent-cinstit-brown"
                checked={valueSource === "new"}
                onChange={() => {
                  setValueSource("new");
                  setForm((prev) => ({ ...prev, valoareId: undefined }));
                }}
              />
              Creeaza valoare noua
            </label>
          </div>

          {valueSource === "existing" && currentAttributeOption ? (
            <label className="block text-sm font-medium text-cinstit-brown">
              Selecteaza valoare
              <select
                className="mt-1 w-full rounded-xl border border-cinstit-brown/30 px-3 py-2"
                value={form.valoareId ?? ""}
                onChange={(e) => {
                  const id = Number(e.target.value) || undefined;
                  const selected = currentAttributeOption.valori.find(
                    (value) => value.id === id,
                  );
                  setForm((prev) => ({
                    ...prev,
                    valoareId: id,
                    valoare: selected?.valoare ?? "",
                    valoareSlug: selected?.slug ?? "",
                  }));
                }}
              >
                <option value="">Alege valoare</option>
                {currentAttributeOption.valori.map((value) => (
                  <option key={value.id} value={value.id}>
                    {value.valoare}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              <label className="block text-sm font-medium text-cinstit-brown">
                Valoare
                <input
                  className="mt-1 w-full rounded-xl border border-cinstit-brown/30 px-3 py-2"
                  value={form.valoare}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, valoare: e.target.value }))
                  }
                />
              </label>
              <label className="block text-sm font-medium text-cinstit-brown">
                Slug valoare
                <input
                  className="mt-1 w-full rounded-xl border border-cinstit-brown/30 px-3 py-2"
                  value={form.valoareSlug}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      valoareSlug: e.target.value,
                    }))
                  }
                />
              </label>
            </div>
          )}
        </div>

        {error && <p className="text-sm text-red-500">{error}</p>}

        <div className="flex justify-end gap-3">
          <button
            type="button"
            className="px-4 py-2 rounded-full border border-cinstit-brown/30"
            onClick={onClose}
          >
            Anuleaza
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded-full bg-cinstit-brown text-white font-semibold"
          >
            Salveaza
          </button>
        </div>
      </form>
    </Modal>
  );
}

function Modal({
  children,
  title,
  onClose,
}: {
  children: React.ReactNode;
  title: string;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 px-4">
      <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl relative">
        <button
          type="button"
          className="absolute top-4 right-4 text-cinstit-brown/60 hover:text-cinstit-brown"
          onClick={onClose}
        >
          <X className="w-5 h-5" />
        </button>
        <h3 className="text-2xl font-bold text-cinstit-brown mb-4">{title}</h3>
        {children}
      </div>
    </div>
  );
}
