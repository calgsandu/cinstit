"use client";

import { useDeferredValue, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { getCloudinaryImageProps } from "@/lib/utils/cloudinary-image";
import { AdminGrid, AdminPanel } from "@/components/admin/AdminShell";
import { AdminDropdown } from "@/components/admin/AdminDropdown";
import {
  Search,
  ChevronDown,
  ChevronUp,
  Plus,
  Edit3,
  Trash2,
  RotateCcw,
  Package,
  Tag,
} from "lucide-react";
import type {
  Product,
  ProductCategoryOption,
  ProductSubcategoryMap,
  ProductVariant,
} from "@/features/admin-products/types";
import {
  hardDeleteProductAction,
  restoreProductAction,
  softDeleteProductAction,
  updateProductBasicAction,
} from "@/features/admin-products/actions";
import { ProductEditModal } from "@/features/admin-products/components/ProductEditModal";
import { PaginationControls } from "@/components/admin/PaginationControls";
import { toast } from "react-toastify";
import { useSyncedState } from "@/lib/hooks/useSyncedState";
import { useToggleList } from "@/lib/hooks/useToggleList";
import { EmptyState } from "@/components/admin/EmptyState";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import {
  AdminPageHeader,
  adminGhostButtonClass,
  adminInputClass,
  adminPrimaryButtonClass,
} from "@/components/admin/admin-ui";

const IMAGE_BLUR_PLACEHOLDER =
  "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==";

type ProductsListClientProps = {
  products: Product[];
  categories: ProductCategoryOption[];
  subcategories: ProductSubcategoryMap;
  pagination: {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
  };
};

export function ProductsListClient({
  products,
  categories: categoryOptions,
  subcategories: subcategoryOptionsMap,
  pagination,
}: ProductsListClientProps) {
  const router = useRouter();
  const [rows] = useSyncedState<Product[]>(products);
  const { items: expandedRows, toggleItem: toggleRow } = useToggleList<string>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [selectedSubcategory, setSelectedSubcategory] = useState<string>("");
  const [selectedBrand, setSelectedBrand] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [confirmState, setConfirmState] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    tone?: "default" | "danger";
    onConfirm: () => Promise<void>;
  } | null>(null);
  const [confirmPending, setConfirmPending] = useState(false);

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

  const categoryNames = useMemo(() => {
    const unique = new Set(sortedProducts.map((p) => p.category));
    return Array.from(unique).sort((a, b) => a.localeCompare(b, "ro"));
  }, [sortedProducts]);

  const subcategoryNames = useMemo(() => {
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
    const q = deferredSearchQuery.trim().toLowerCase();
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
    deferredSearchQuery,
  ]);

  const handleClearFilters = () => {
    setSearchQuery("");
    setSelectedCategory("");
    setSelectedSubcategory("");
    setSelectedBrand("");
  };

  const openConfirm = (config: {
    title: string;
    description: string;
    confirmLabel: string;
    tone?: "default" | "danger";
    onConfirm: () => Promise<void>;
  }) => {
    setConfirmState(config);
  };

  const handleConfirm = async () => {
    if (!confirmState) return;
    setConfirmPending(true);
    try {
      await confirmState.onConfirm();
      setConfirmState(null);
    } finally {
      setConfirmPending(false);
    }
  };

  return (
    <AdminGrid>
      <AdminPanel className="p-4 md:p-8 overflow-hidden">
        <AdminPageHeader
          title="Produse & Variante"
          description="Gestioneaza produsele, variantele si stocurile"
          titleClassName="font-anton"
          actions={
            <div className="flex w-full flex-col gap-2 md:w-auto md:flex-row">
              <Link
                href="/dashboard/produse/branduri"
                className={cn(adminGhostButtonClass, "w-full gap-2 md:w-auto", "font-anton")}
              >
                <Tag className="w-5 h-5" strokeWidth={3}/>
                Branduri
              </Link>
              <Link
                href="/dashboard/produse/adauga"
                className={cn(adminPrimaryButtonClass, "w-full md:w-auto", "font-anton")}
              >
                <Plus className="w-5 h-5" strokeWidth={3} />
                Adauga Produs
              </Link>
            </div>
          }
        />

        <div className="grid grid-cols-1 min-[520px]:grid-cols-3 gap-3 mb-4">
          <div className="flex flex-col gap-2 min-w-0">
            <span
              className={cn(
                "text-xs uppercase tracking-wide font-bold text-cinstit-brown/60",
                "font-anton",
              )}
            >
              Categorie
            </span>
            <AdminDropdown
              value={selectedCategory}
              onChange={(nextCategory) => {
                setSelectedCategory(nextCategory);
                setSelectedBrand("");
                setSelectedSubcategory("");
              }}
              options={[
                { value: "", label: "Toate" },
                ...categoryNames.map((category) => ({
                  value: category,
                  label: category,
                })),
              ]}
              placeholder="Toate"
              buttonClassName="rounded-full text-sm font-semibold bg-white"
            />
          </div>

          <div className="flex flex-col gap-2 min-w-0">
            <span
              className={cn(
                "text-xs uppercase tracking-wide font-bold text-cinstit-brown/60",
                "font-anton",
              )}
            >
              Subcategorie
            </span>
            <AdminDropdown
              value={selectedSubcategory}
              onChange={setSelectedSubcategory}
              disabled={!selectedCategory}
              options={[
                { value: "", label: "Toate" },
                ...subcategoryNames.map((subcategory) => ({
                  value: subcategory,
                  label: subcategory,
                })),
              ]}
              placeholder="Toate"
              buttonClassName="rounded-full text-sm font-semibold bg-white"
            />
          </div>

          <div className="flex flex-col gap-2 min-w-0">
            <span
              className={cn(
                "text-xs uppercase tracking-wide font-bold text-cinstit-brown/60",
                "font-anton",
              )}
            >
              Brand
            </span>
            <AdminDropdown
              value={selectedBrand}
              onChange={setSelectedBrand}
              options={[
                { value: "", label: "Toate" },
                ...brands.map((brand) => ({ value: brand, label: brand })),
              ]}
              placeholder="Toate"
              buttonClassName="rounded-full text-sm font-semibold bg-white"
            />
          </div>
        </div>

        <div className="relative mb-6">
          <div className="absolute left-4 top-1/2 -translate-y-1/2 text-cinstit-brown">
            <Search className="w-6 h-6 stroke-[2.5px]" />
          </div>
          <label htmlFor="products-search" className="sr-only">
            Cauta produse
          </label>
          <input
            id="products-search"
            type="text"
            placeholder="Cauta dupa nume, brand sau categorie..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={cn(adminInputClass, "rounded-full py-3 pl-12 pr-4 font-medium")}
          />
        </div>

        <PaginationControls
          className="mb-6"
          page={pagination.page}
          pageSize={pagination.pageSize}
          totalItems={pagination.totalItems}
          totalPages={pagination.totalPages}
        />

        <div className="space-y-4 md:flex-1 md:overflow-y-auto md:pr-2">
          {filteredProducts.length === 0 ? (
            <EmptyState
              title="Nu exista produse pentru filtrele curente."
              description="Reseteaza filtrele pentru a vedea din nou toate produsele."
              action={
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className={adminGhostButtonClass}
                >
                  Reseteaza filtrele
                </button>
              }
            />
          ) : filteredProducts.map((product) => {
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
                    {isInactive ? (
                      <>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            openConfirm({
                              title: "Restabilesti produsul?",
                              description:
                                "Produsul si variantele sale vor deveni din nou active.",
                              confirmLabel: "Restabileste",
                              onConfirm: async () => {
                                try {
                                  await toast.promise(
                                    restoreProductAction({
                                      productId: product.dbId,
                                    }),
                                    {
                                      pending: "Se restabileste produsul...",
                                      success: "Produsul a fost restabilit.",
                                      error: {
                                        render({ data }) {
                                          return data instanceof Error
                                            ? data.message
                                            : "Nu s-a putut restabili produsul.";
                                        },
                                      },
                                    },
                                  );
                                  router.refresh();
                                } catch {
                                  // Error feedback is already handled by toast.promise.
                                }
                              },
                            });
                          }}
                          className={cn(
                            "p-2 rounded-full transition-colors",
                            isExpanded
                              ? "hover:bg-cinstit-secondary/20 text-cinstit-secondary"
                              : "hover:bg-cinstit-highlight text-cinstit-brown",
                          )}
                          title="Restabileste produs"
                        >
                          <RotateCcw className="w-5 h-5" strokeWidth={2.5} />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            openConfirm({
                              title: "Stergi definitiv produsul?",
                              description:
                                "Aceasta actiune este permanenta si nu poate fi anulata.",
                              confirmLabel: "Sterge definitiv",
                              tone: "danger",
                              onConfirm: async () => {
                                try {
                                  await toast.promise(
                                    hardDeleteProductAction({
                                      productId: product.dbId,
                                    }),
                                    {
                                      pending: "Se sterge definitiv produsul...",
                                      success: "Produsul a fost sters definitiv.",
                                      error: {
                                        render({ data }) {
                                          return data instanceof Error
                                            ? data.message
                                            : "Nu s-a putut sterge definitiv produsul.";
                                        },
                                      },
                                    },
                                  );
                                  router.refresh();
                                } catch {
                                  // Error feedback is already handled by toast.promise.
                                }
                              },
                            });
                          }}
                          className={cn(
                            "p-2 rounded-full transition-colors",
                            isExpanded
                              ? "hover:bg-red-500/20 text-red-300"
                              : "hover:bg-red-100 text-red-500",
                          )}
                          title="Sterge definitiv produs"
                        >
                          <Trash2 className="w-5 h-5" strokeWidth={2.5} />
                        </button>
                      </>
                    ) : (
                      <>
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
                            openConfirm({
                              title: "Stergi produsul?",
                              description:
                                "Produsul va fi marcat inactiv si poate fi restabilit ulterior.",
                              confirmLabel: "Sterge",
                              tone: "danger",
                              onConfirm: async () => {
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
                              },
                            });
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
                      </>
                    )}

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
                      {product.variants.map((variant) => {
                        const variantImage = variant.image
                          ? getCloudinaryImageProps(variant.image, "adminThumb")
                          : null;

                        return (
                          <Link
                            key={variant.id}
                            href={`/dashboard/produse/variante/${variant.id}`}
                            className={cn(
                              "block w-full rounded-2xl border p-4 md:p-5 transition-colors text-left",
                              variant.status === "Inactiv"
                                ? "bg-cinstit-secondary/40 border-cinstit-brown/10 opacity-70 grayscale hover:border-cinstit-brown/20"
                                : variant.stock > 0
                                ? "bg-white border-cinstit-brown/10 hover:border-cinstit-brown/30"
                                : "bg-cinstit-secondary/40 border-cinstit-brown/10 opacity-70 grayscale hover:border-cinstit-brown/20",
                            )}
                          >
                          <div className="flex items-start gap-3">
                            <div
                              className={cn(
                                "h-14 w-14 md:h-16 md:w-16 rounded-2xl flex items-center justify-center overflow-hidden border border-cinstit-brown/10 shrink-0",
                                variant.stock > 0
                                  ? "bg-cinstit-highlight"
                                  : "bg-cinstit-secondary",
                              )}
                            >
                              {variant.image ? (
                                <Image
                                  src={variantImage?.src ?? variant.image}
                                  alt={variant.name}
                                  width={64}
                                  height={64}
                                  sizes="64px"
                                  quality={70}
                                  placeholder="blur"
                                  blurDataURL={IMAGE_BLUR_PLACEHOLDER}
                                  className="w-full h-full object-cover"
                                  unoptimized={variantImage?.unoptimized ?? false}
                                />
                              ) : (
                                <span className="text-xs text-cinstit-brown/60 font-bold">
                                  Img
                                </span>
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="font-bold text-cinstit-brown whitespace-normal max-[420px]:text-sm">
                                {variant.name}
                              </p>
                              <p className="text-xs text-cinstit-brown/60">
                                SKU <span className="font-mono">{variant.sku}</span>
                              </p>
                              <p className="text-xs text-cinstit-brown/60 mt-1">
                                Slug:{" "}
                                <span className="font-mono break-all">{variant.slug ?? "-"}</span>
                              </p>
                              <p className="text-xs text-cinstit-brown/60 mt-1">
                                Status: {variant.status}
                              </p>
                            </div>
                          </div>

                          <div className="mt-4 grid grid-cols-2 gap-3">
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
                              <p className={cn("mt-1 font-bold text-cinstit-brown", "font-anton")}>
                                {variant.price.toLocaleString()} LEI
                              </p>
                            </div>
                          </div>
                          </Link>
                        );
                      })}
                    </div>

                    {!isInactive && (
                      <Link
                        href={`/dashboard/produse/adauga?mode=existing&productId=${product.id}&step=2`}
                        className="mt-3 w-full py-3 border-2 border-dashed border-cinstit-brown/30 rounded-xl text-cinstit-brown/60 hover:border-cinstit-brown hover:text-cinstit-brown transition-colors flex items-center justify-center gap-2 font-medium"
                      >
                        <Plus className="w-4 h-4" />
                        Adauga varianta
                      </Link>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        {editingProduct && (
          <ProductEditModal
            product={editingProduct}
            categories={categoryOptions}
            subcategories={subcategoryOptionsMap}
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
        <ConfirmDialog
          open={!!confirmState}
          title={confirmState?.title ?? ""}
          description={confirmState?.description ?? ""}
          confirmLabel={confirmState?.confirmLabel}
          tone={confirmState?.tone}
          pending={confirmPending}
          onClose={() => {
            if (confirmPending) return;
            setConfirmState(null);
          }}
          onConfirm={handleConfirm}
        />
      </AdminPanel>
    </AdminGrid>
  );
}
