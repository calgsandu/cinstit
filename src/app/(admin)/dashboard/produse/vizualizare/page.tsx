"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Anton } from "next/font/google";
import { cn } from "@/lib/utils";
import { useSidemenu } from "@/context/SidemenuContext";
import Sidemenu from "@/components/admin/sidemenu";
import {
  Search,
  ChevronDown,
  ChevronUp,
  Plus,
  Edit3,
  Trash2,
  Package,
} from "lucide-react";
import { mockProducts } from "@/features/products/mocks";
import type { ProductVariant } from "@/features/products/types";

const anton = Anton({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-anton",
});

export default function ProductsPage() {
  const router = useRouter();
  const { isCollapsed } = useSidemenu();
  const [expandedRows, setExpandedRows] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [selectedSubcategory, setSelectedSubcategory] = useState<string>("");
  const [selectedBrand, setSelectedBrand] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");

  const toggleRow = (id: string) => {
    setExpandedRows((prev) =>
      prev.includes(id) ? prev.filter((rowId) => rowId !== id) : [...prev, id],
    );
  };

  const getStockColor = (stock: number) => {
    if (stock > 5) return "bg-green-500";
    if (stock > 0) return "bg-orange-500";
    return "bg-red-500";
  };

  const getTotalStock = (variants: ProductVariant[]) =>
    variants.reduce((acc, v) => acc + v.stock, 0);

  const sortedProducts = [...mockProducts].sort((a, b) => {
    if (a.status === b.status) return 0;
    return a.status === "Activ" ? -1 : 1;
  });

  const categories = useMemo(() => {
    const unique = new Set(sortedProducts.map((p) => p.category));
    return Array.from(unique).sort((a, b) => a.localeCompare(b, "ro"));
  }, [sortedProducts]);

  const subcategories = useMemo(() => {
    const pool = selectedCategory
      ? sortedProducts.filter((p) => p.category === selectedCategory)
      : sortedProducts;
    const unique = new Set(pool.map((p) => p.subcategory));
    return Array.from(unique).sort((a, b) => a.localeCompare(b, "ro"));
  }, [sortedProducts, selectedCategory]);

  const brands = useMemo(() => {
    const pool = selectedCategory
      ? sortedProducts.filter((p) => p.category === selectedCategory)
      : sortedProducts;
    const unique = new Set(pool.map((p) => p.brand));
    return Array.from(unique).sort((a, b) => a.localeCompare(b, "ro"));
  }, [sortedProducts, selectedCategory]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sortedProducts.filter((product) => {
      if (selectedCategory && product.category !== selectedCategory) return false;
      if (selectedSubcategory && product.subcategory !== selectedSubcategory)
        return false;
      if (selectedBrand && product.brand !== selectedBrand) return false;
      if (!q) return true;
      return (
        product.name.toLowerCase().includes(q) ||
        product.brand.toLowerCase().includes(q) ||
        product.category.toLowerCase().includes(q) ||
        product.subcategory.toLowerCase().includes(q) ||
        product.variants.some((variant) => {
          const hay = `${variant.name} ${variant.sku}`.toLowerCase();
          return hay.includes(q);
        })
      );
    });
  }, [
    sortedProducts,
    selectedCategory,
    selectedSubcategory,
    selectedBrand,
    searchQuery,
  ]);

  return (
    <div
      className={cn(
        "min-h-screen grid gap-4 transition-all duration-300",
        "grid-cols-12 auto-rows-auto",
        "md:grid-rows-11",
      )}
    >
      {/* DIV1 - SIDEMENU */}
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

      {/* DIV2 - CONTENT */}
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
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
          <div>
            <h1
              className={cn(
                "text-3xl text-cinstit-brown mb-1",
                anton.className,
              )}
            >
              Produse & Variante
            </h1>
            <p className="text-cinstit-brown/70 font-medium">
              Gestioneaza produsele, variantele si stocurile
            </p>
          </div>

          <button
            onClick={() => router.push("/dashboard/produse/adauga")}
            className={cn(
              "w-full md:w-auto justify-center flex items-center gap-2 bg-cinstit-brown text-cinstit-secondary px-6 py-3 rounded-full font-bold hover:bg-cinstit-browndeschis transition-colors",
              anton.className,
            )}
          >
            <Plus className="w-5 h-5" strokeWidth={3} />
            Adauga Produs
          </button>
        </div>

        {/* Search */}
        <div className="relative mb-4">
          <div className="absolute left-4 top-1/2 -translate-y-1/2 text-cinstit-brown">
            <Search className="w-6 h-6 stroke-[2.5px]" />
          </div>
          <input
            type="text"
            placeholder="Cauta dupa nume, brand sau categorie..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white border-2 border-cinstit-brown/30 rounded-full py-3 pl-12 pr-4 text-cinstit-brown placeholder:text-cinstit-brown/50 focus:outline-none focus:border-cinstit-brown transition-colors font-medium"
          />
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-6">
          <label className="flex flex-col gap-2">
            <span
              className={cn(
                "text-xs uppercase tracking-wide font-bold text-cinstit-brown/60",
                anton.className,
              )}
            >
              Categorie
            </span>
            <div className="relative">
              <select
                value={selectedCategory}
                onChange={(e) => {
                  const nextCategory = e.target.value;
                  setSelectedCategory(nextCategory);
                  setSelectedBrand("");

                  if (!nextCategory) {
                    setSelectedSubcategory("");
                    return;
                  }

                  const nextSubcategories = Array.from(
                    new Set(
                      sortedProducts
                        .filter((p) => p.category === nextCategory)
                        .map((p) => p.subcategory),
                    ),
                  ).sort((a, b) => a.localeCompare(b, "ro"));

                  setSelectedSubcategory(nextSubcategories[0] ?? "");
                }}
                className={cn(
                  "w-full appearance-none bg-white border-2 border-cinstit-brown/30 text-cinstit-brown px-5 py-3 rounded-full font-bold focus:outline-none focus:border-cinstit-brown transition-colors",
                  anton.className,
                )}
              >
                <option value="">Toate</option>
                {categories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
              <div className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-cinstit-brown">
                <ChevronDown className="w-5 h-5 stroke-[3px]" />
              </div>
            </div>
          </label>

          <label className="flex flex-col gap-2">
            <span
              className={cn(
                "text-xs uppercase tracking-wide font-bold text-cinstit-brown/60",
                anton.className,
              )}
            >
              Subcategorie
            </span>
            <div className="relative">
              <select
                value={selectedSubcategory}
                onChange={(e) => setSelectedSubcategory(e.target.value)}
                disabled={!selectedCategory}
                className={cn(
                  "w-full appearance-none bg-white border-2 border-cinstit-brown/30 text-cinstit-brown px-5 py-3 rounded-full font-bold focus:outline-none focus:border-cinstit-brown transition-colors disabled:opacity-60 disabled:cursor-not-allowed",
                  anton.className,
                )}
              >
                <option value="">Toate</option>
                {subcategories.map((subcategory) => (
                  <option key={subcategory} value={subcategory}>
                    {subcategory}
                  </option>
                ))}
              </select>
              <div className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-cinstit-brown">
                <ChevronDown className="w-5 h-5 stroke-[3px]" />
              </div>
            </div>
          </label>

          <label className="flex flex-col gap-2">
            <span
              className={cn(
                "text-xs uppercase tracking-wide font-bold text-cinstit-brown/60",
                anton.className,
              )}
            >
              Brand
            </span>
            <div className="relative">
              <select
                value={selectedBrand}
                onChange={(e) => setSelectedBrand(e.target.value)}
                className={cn(
                  "w-full appearance-none bg-white border-2 border-cinstit-brown/30 text-cinstit-brown px-5 py-3 rounded-full font-bold focus:outline-none focus:border-cinstit-brown transition-colors",
                  anton.className,
                )}
              >
                <option value="">Toate</option>
                {brands.map((brand) => (
                  <option key={brand} value={brand}>
                    {brand}
                  </option>
                ))}
              </select>
              <div className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-cinstit-brown">
                <ChevronDown className="w-5 h-5 stroke-[3px]" />
              </div>
            </div>
          </label>
        </div>

        {/* Products List (page scroll on mobile, inner scroll on desktop) */}
        <div className="space-y-4 md:flex-1 md:overflow-y-auto md:pr-2">
          {filteredProducts.map((product) => {
            const isExpanded = expandedRows.includes(product.id);
            const totalStock = getTotalStock(product.variants);
            const isInactive = product.status === "Inactiv";

            return (
              <div
                key={product.id}
                className={cn(
                  "bg-white rounded-2xl border-2 border-cinstit-brown/20 overflow-hidden transition-opacity",
                  isInactive && "opacity-60 grayscale",
                )}
              >
                {/* Product Header */}
                <div
                  className={cn(
                    "flex flex-col md:flex-row md:items-center md:justify-between gap-4 px-4 md:px-6 py-4 transition-colors",
                    isExpanded
                      ? "bg-cinstit-brown text-cinstit-secondary"
                      : "bg-white hover:bg-cinstit-highlight",
                  )}
                >
                  <button
                    onClick={() => toggleRow(product.id)}
                    className="flex flex-col gap-3 flex-1 text-left min-w-0"
                  >
                    <div className="flex flex-col gap-3 min-w-0">
                      <p
                        className={cn(
                          "text-xs uppercase tracking-wide font-bold text-left",
                          isExpanded
                            ? "text-cinstit-secondary/70"
                            : "text-cinstit-brown/50",
                        )}
                      >
                        {product.category} • {product.subcategory} •{" "}
                        {product.brand}
                      </p>

                      <div className="flex items-center gap-4 min-w-0">
                        <div
                          className={cn(
                            "w-12 h-12 rounded-xl flex items-center justify-center shrink-0",
                            isExpanded
                              ? "bg-cinstit-secondary/20"
                              : "bg-cinstit-highlight",
                          )}
                        >
                          <Package
                            className={cn(
                              "w-7 h-7",
                              isExpanded
                                ? "text-cinstit-secondary"
                                : "text-cinstit-brown",
                            )}
                          />
                        </div>

                        <h2
                          className={cn(
                            "md:text-2xl text-xl flex-1 wrap-break-word",
                            anton.className,
                          )}
                        >
                          {product.name}
                        </h2>
                      </div>
                    </div>

                    <div className="flex flex-wrap md:gap-2 gap-0.5">
                      {/* <span
                        className={cn(
                          "sm:px-3 px-2 py-1 rounded-full text-xs sm:text-sm font-bold",
                          isExpanded
                            ? "bg-cinstit-secondary/20 text-cinstit-secondary"
                            : "bg-cinstit-main text-cinstit-brown",
                        )}
                      >
                        Brand: {product.brand}
                      </span> */}
                      <span
                        className={cn(
                          "px-3 py-1 rounded-full text-sm font-bold",
                          isExpanded
                            ? "bg-cinstit-secondary/20 text-cinstit-secondary"
                            : "bg-cinstit-main text-cinstit-brown",
                        )}
                      >
                        Variante: {product.variants.length}
                      </span>
                      <span
                        className={cn(
                          "px-3 py-1 rounded-full text-sm font-bold",
                          isExpanded
                            ? "bg-cinstit-secondary/20 text-cinstit-secondary"
                            : "bg-cinstit-main text-cinstit-brown",
                        )}
                      >
                        Stoc total: {totalStock}
                      </span>
                    </div>
                  </button>

                  {/* Actions */}
                  <div className="flex items-center gap-2 flex-wrap justify-end md:justify-normal">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        router.push(
                          `/dashboard/produse/adauga?mode=existing&productId=${product.id}&step=2`,
                        );
                      }}
                      className={cn(
                        "p-2 rounded-full transition-colors",
                        isExpanded
                          ? "hover:bg-cinstit-secondary/20 text-cinstit-secondary"
                          : "hover:bg-cinstit-highlight text-cinstit-brown",
                      )}
                      title="Adauga varianta"
                    >
                      <Plus className="w-5 h-5" strokeWidth={2.5} />
                    </button>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        alert("TODO: Editeaza produs");
                      }}
                      className={cn(
                        "p-2 rounded-full transition-colors",
                        isExpanded
                          ? "hover:bg-cinstit-secondary/20 text-cinstit-secondary"
                          : "hover:bg-cinstit-highlight text-cinstit-brown",
                      )}
                      title="Editeaza produs"
                    >
                      <Edit3 className="w-5 h-5" strokeWidth={2.5} />
                    </button>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (
                          confirm("Esti sigur ca vrei sa stergi acest produs?")
                        ) {
                          alert("TODO: Sterge produs");
                        }
                      }}
                      className={cn(
                        "p-2 rounded-full transition-colors",
                        isExpanded
                          ? "hover:bg-red-500/20 text-red-300"
                          : "hover:bg-red-100 text-red-500",
                      )}
                      title="Sterge produs"
                    >
                      <Trash2 className="w-5 h-5" strokeWidth={2.5} />
                    </button>

                    <button
                      onClick={() => toggleRow(product.id)}
                      className={cn(
                        "p-2 rounded-full transition-colors ml-1",
                        isExpanded
                          ? "hover:bg-cinstit-secondary/20"
                          : "hover:bg-cinstit-highlight",
                      )}
                      title={isExpanded ? "Inchide" : "Vezi variante"}
                    >
                      {isExpanded ? (
                        <ChevronUp className="w-6 h-6" strokeWidth={2.5} />
                      ) : (
                        <ChevronDown className="w-6 h-6" strokeWidth={2.5} />
                      )}
                    </button>
                  </div>
                </div>

                {/* Variants */}
                {isExpanded && (
                  <div className="p-4 bg-cinstit-secondary/50 space-y-3">
                    {/* Variants (responsive: no horizontal scroll on mobile) */}
                    <div className="space-y-2">
                      {/* Desktop header */}
                      <div className="hidden md:grid grid-cols-12 gap-4 px-4 py-2 text-sm font-bold text-cinstit-brown/60 whitespace-nowrap">
                        <div className="col-span-6">Varianta</div>
                        <div className="col-span-2 text-center">SKU</div>
                        <div className="col-span-2 text-center">Stoc</div>
                        <div className="col-span-2 text-center">Pret</div>
                      </div>

                      {product.variants.map((variant) => (
                        <button
                          type="button"
                          key={variant.id}
                          onClick={() =>
                            router.push(
                              `/dashboard/produse/variante/${variant.id}`,
                            )
                          }
                          className={cn(
                            "w-full rounded-xl border transition-colors text-left",
                            variant.stock > 0
                              ? "bg-white border-cinstit-brown/10 hover:border-cinstit-brown/30"
                              : "bg-cinstit-secondary/40 border-cinstit-brown/10 opacity-70 grayscale hover:border-cinstit-brown/20",
                          )}
                        >
                          {/* Mobile layout */}
                          <div className="md:hidden p-4 space-y-3">
                            <div className="flex items-start gap-3">
                              <div
                                className={cn(
                                  "w-12 h-12 rounded-xl flex items-center justify-center overflow-hidden border border-cinstit-brown/10 shrink-0",
                                  variant.stock > 0
                                    ? "bg-cinstit-highlight"
                                    : "bg-cinstit-secondary",
                                )}
                              >
                                <span className="text-xs text-cinstit-brown/60 font-bold">
                                  Img
                                </span>
                              </div>
                              <div className="min-w-0">
                                <p className="font-bold text-cinstit-brown whitespace-normal">
                                  {variant.name}
                                </p>
                                <p className="text-xs text-cinstit-brown/60">
                                  SKU{" "}
                                  <span className="font-mono">{variant.sku}</span>
                                </p>
                              </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                              <div className="bg-cinstit-secondary/60 rounded-xl p-3">
                                <p className="text-xs text-cinstit-brown/60 font-bold uppercase tracking-wide">
                                  Stoc
                                </p>
                                <div className="mt-1 flex items-center gap-2">
                                  <div
                                    className={cn(
                                      "w-3 h-3 rounded-full",
                                      getStockColor(variant.stock),
                                    )}
                                  />
                                  <span className="font-bold text-cinstit-brown">
                                    {variant.stock} buc
                                  </span>
                                </div>
                              </div>

                              <div className="bg-cinstit-secondary/60 rounded-xl p-3">
                                <p className="text-xs text-cinstit-brown/60 font-bold uppercase tracking-wide">
                                  Pret
                                </p>
                                <p
                                  className={cn(
                                    "mt-1 font-bold text-cinstit-brown",
                                    anton.className,
                                  )}
                                >
                                  {variant.price.toLocaleString()} LEI
                                </p>
                              </div>
                            </div>
                          </div>

                          {/* Desktop layout */}
                          <div className="hidden md:grid grid-cols-12 gap-4 px-4 py-4 items-center whitespace-nowrap">
                            <div className="col-span-6">
                              <div className="flex items-center gap-3">
                                <div
                                  className={cn(
                                    "w-12 h-12 rounded-xl flex items-center justify-center overflow-hidden border border-cinstit-brown/10",
                                    variant.stock > 0
                                      ? "bg-cinstit-highlight"
                                      : "bg-cinstit-secondary",
                                  )}
                                >
                                  <span className="text-xs text-cinstit-brown/60 font-bold">
                                    Img
                                  </span>
                                </div>
                                <div>
                                  <p className="font-bold text-cinstit-brown whitespace-normal">
                                    {variant.name}
                                  </p>
                                  <p className="text-xs text-cinstit-brown/60">
                                    Stare:{" "}
                                    {variant.stock > 0
                                      ? "In stoc"
                                      : "Stoc epuizat"}
                                  </p>
                                </div>
                              </div>
                            </div>

                            <div className="col-span-2 text-center">
                              <span className="text-sm text-cinstit-brown/60 font-mono bg-cinstit-secondary px-2 py-1 rounded">
                                {variant.sku}
                              </span>
                            </div>

                            <div className="col-span-2 flex items-center justify-center gap-2">
                              <div
                                className={cn(
                                  "w-3 h-3 rounded-full",
                                  getStockColor(variant.stock),
                                )}
                              />
                              <span className="font-bold text-cinstit-brown">
                                {variant.stock} buc
                              </span>
                            </div>

                            <div
                              className={cn(
                                "col-span-2 text-center font-bold text-cinstit-brown",
                                anton.className,
                              )}
                            >
                              {variant.price.toLocaleString()} LEI
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>

                    <button
                      onClick={() =>
                        router.push(
                          `/dashboard/produse/adauga?mode=existing&productId=${product.id}&step=2`,
                        )
                      }
                      className="mt-3 w-full py-3 border-2 border-dashed border-cinstit-brown/30 rounded-xl text-cinstit-brown/60 hover:border-cinstit-brown hover:text-cinstit-brown transition-colors flex items-center justify-center gap-2 font-medium"
                    >
                      <Plus className="w-4 h-4" />
                      Adauga varianta
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
