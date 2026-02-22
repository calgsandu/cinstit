"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { AdminGrid, AdminPanel } from "@/components/admin/AdminShell";
import {
  Search,
  ChevronDown,
  ChevronUp,
  Plus,
  Edit3,
  Trash2,
  Package,
} from "lucide-react";
import type {
  Product,
  ProductVariant,
} from "@/components/admin/products/types";
import {
  softDeleteProductAction,
  updateProductBasicAction,
} from "@/app/(admin)/dashboard/produse/actions";
import { ProductEditModal } from "@/components/admin/products/components/ProductEditModal";
import { PaginationControls } from "@/components/admin/PaginationControls";
import { toast } from "react-toastify";

const IMAGE_BLUR_PLACEHOLDER =
  "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==";

type ProductsListClientProps = {
  products: Product[];
  pagination: {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
  };
};

export function ProductsListClient({
  products,
  pagination,
}: ProductsListClientProps) {
  const router = useRouter();
  const [rows, setRows] = useState<Product[]>(products);
  const [expandedRows, setExpandedRows] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [selectedSubcategory, setSelectedSubcategory] = useState<string>("");
  const [selectedBrand, setSelectedBrand] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  useEffect(() => {
    setRows(products);
  }, [products]);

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

  const sortedProducts = [...rows].sort((a, b) => {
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
      if (selectedCategory && product.category !== selectedCategory)
        return false;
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
    <AdminGrid>
      <AdminPanel className="p-4 md:p-8 overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
          <div>
            <h1
              className={cn("text-3xl text-cinstit-brown mb-1", "font-anton")}
            >
              Produse & Variante
            </h1>
            <p className="text-cinstit-brown/70 font-medium">
              Gestioneaza produsele, variantele si stocurile
            </p>
          </div>

          <Link
            href="/dashboard/produse/adauga"
            className={cn(
              "w-full md:w-auto justify-center flex items-center gap-2 bg-cinstit-brown text-cinstit-secondary px-6 py-3 rounded-full font-bold hover:bg-cinstit-browndeschis transition-colors",
              "font-anton",
            )}
          >
            <Plus className="w-5 h-5" strokeWidth={3} />
            Adauga Produs
          </Link>
        </div>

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

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-6">
          <label className="flex flex-col gap-2">
            <span
              className={cn(
                "text-xs uppercase tracking-wide font-bold text-cinstit-brown/60",
                "font-anton",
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
                  "font-anton",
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
                "font-anton",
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
                  "font-anton",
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
                "font-anton",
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
                  "font-anton",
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
                            "font-anton",
                          )}
                        >
                          {product.name}
                        </h2>
                      </div>
                    </div>

                    <div className="flex flex-wrap md:gap-2 gap-0.5">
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

                  <div className="flex items-center gap-2 flex-wrap justify-end md:justify-normal">
                    <Link
                      href={`/dashboard/produse/adauga?mode=existing&productId=${product.id}&step=2`}
                      onClick={(e) => {
                        e.stopPropagation();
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
                    </Link>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingProduct(product);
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
                          void (async () => {
                            try {
                              await toast.promise(
                                softDeleteProductAction({
                                  productId: product.dbId,
                                }),
                                {
                                  pending: "Se sterge produsul...",
                                  success: "Produsul a fost sters.",
                                  error: {
                                    render({ data }) {
                                      return data instanceof Error
                                        ? data.message
                                        : "Nu s-a putut sterge produsul.";
                                    },
                                  },
                                },
                              );
                              router.refresh();
                            } catch {
                              // Error feedback is already handled by toast.promise.
                            }
                          })();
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

                {isExpanded && (
                  <div className="p-4 bg-cinstit-secondary/50 space-y-3">
                    <div className="space-y-2">
                      <div className="hidden md:grid grid-cols-12 gap-4 px-4 py-2 text-sm font-bold text-cinstit-brown/60">
                        <div className="col-span-5">Varianta</div>
                        <div className="col-span-3 text-left">Slug</div>
                        <div className="col-span-2 text-center">Stoc</div>
                        <div className="col-span-2 text-center">Pret</div>
                      </div>

                      {product.variants.map((variant) => (
                        <Link
                          key={variant.id}
                          href={`/dashboard/produse/variante/${variant.id}`}
                          className={cn(
                            "block w-full rounded-2xl border transition-colors text-left overflow-hidden",
                            variant.stock > 0
                              ? "bg-white border-cinstit-brown/10 hover:border-cinstit-brown/30"
                              : "bg-cinstit-secondary/40 border-cinstit-brown/10 opacity-70 grayscale hover:border-cinstit-brown/20",
                          )}
                        >
                          <div className="md:hidden p-5 space-y-3">
                            <div className="flex items-start gap-3">
                              <div
                                className={cn(
                                  "w-14 h-14 rounded-2xl flex items-center justify-center overflow-hidden border border-cinstit-brown/10 shrink-0",
                                  variant.stock > 0
                                    ? "bg-cinstit-highlight"
                                    : "bg-cinstit-secondary",
                                )}
                              >
                                {variant.image ? (
                                  <Image
                                    src={variant.image}
                                    alt={variant.name}
                                    width={56}
                                    height={56}
                                    sizes="56px"
                                    quality={70}
                                    placeholder="blur"
                                    blurDataURL={IMAGE_BLUR_PLACEHOLDER}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <span className="text-xs text-cinstit-brown/60 font-bold">
                                    Img
                                  </span>
                                )}
                              </div>
                              <div className="min-w-0">
                                <p className="font-bold text-cinstit-brown whitespace-normal">
                                  {variant.name}
                                </p>
                                <p className="text-xs text-cinstit-brown/60">
                                  SKU{" "}
                                  <span className="font-mono">
                                    {variant.sku}
                                  </span>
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
                                    "font-anton",
                                  )}
                                >
                                  {variant.price.toLocaleString()} LEI
                                </p>
                              </div>
                            </div>
                          </div>

                          <div className="hidden md:grid grid-cols-12 gap-4 px-5 py-5 items-center">
                            <div className="col-span-5 min-w-0">
                              <div className="flex items-center gap-3">
                                <div
                                  className={cn(
                                    "w-16 h-16 rounded-2xl flex items-center justify-center overflow-hidden border border-cinstit-brown/10",
                                    variant.stock > 0
                                      ? "bg-cinstit-highlight"
                                      : "bg-cinstit-secondary",
                                  )}
                                >
                                  {variant.image ? (
                                    <Image
                                      src={variant.image}
                                      alt={variant.name}
                                      width={64}
                                      height={64}
                                      sizes="64px"
                                      quality={70}
                                      placeholder="blur"
                                      blurDataURL={IMAGE_BLUR_PLACEHOLDER}
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    <span className="text-xs text-cinstit-brown/60 font-bold">
                                      Img
                                    </span>
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <p className="font-bold text-cinstit-brown whitespace-normal">
                                    {variant.name}
                                  </p>
                                  <p className="text-xs text-cinstit-brown/60">
                                    SKU{" "}
                                    <span className="font-mono">
                                      {variant.sku}
                                    </span>
                                  </p>
                                </div>
                              </div>
                            </div>

                            <div className="col-span-3 min-w-0">
                              <span className="block w-full text-sm text-cinstit-brown/60 font-mono bg-cinstit-secondary px-2 py-1 rounded truncate">
                                {variant.slug ?? "-"}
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
                                "font-anton",
                              )}
                            >
                              {variant.price.toLocaleString()} LEI
                            </div>
                          </div>
                        </Link>
                      ))}
                    </div>

                    <Link
                      href={`/dashboard/produse/adauga?mode=existing&productId=${product.id}&step=2`}
                      className="mt-3 w-full py-3 border-2 border-dashed border-cinstit-brown/30 rounded-xl text-cinstit-brown/60 hover:border-cinstit-brown hover:text-cinstit-brown transition-colors flex items-center justify-center gap-2 font-medium"
                    >
                      <Plus className="w-4 h-4" />
                      Adauga varianta
                    </Link>
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <PaginationControls
          className="mt-6"
          page={pagination.page}
          pageSize={pagination.pageSize}
          totalItems={pagination.totalItems}
          totalPages={pagination.totalPages}
        />
        {editingProduct && (
          <ProductEditModal
            product={editingProduct}
            onClose={() => setEditingProduct(null)}
            onSubmit={async (payload) => {
              try {
                await toast.promise(updateProductBasicAction(payload), {
                  pending: "Se actualizeaza produsul...",
                  success: "Produsul a fost actualizat.",
                  error: {
                    render({ data }) {
                      return data instanceof Error
                        ? data.message
                        : "Nu s-a putut actualiza produsul.";
                    },
                  },
                });
                setEditingProduct(null);
                router.refresh();
              } catch {
                // Error feedback is already handled by toast.promise.
              }
            }}
          />
        )}
      </AdminPanel>
    </AdminGrid>
  );
}
