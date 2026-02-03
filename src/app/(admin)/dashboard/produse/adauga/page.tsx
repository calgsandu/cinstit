"use client";

import { useRef, useState } from "react";
import { Anton } from "next/font/google";
import { useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";
import { useSidemenu } from "@/context/SidemenuContext";
import Sidemenu from "@/components/admin/sidemenu";
import {
  ChevronDown,
  ChevronRight,
  Plus,
  Trash2,
  Upload,
  Check,
  Package,
  Tag,
  Image as ImageIcon,
  Layers,
  DollarSign,
  Box,
  Sparkles,
  Star,
  Eye,
} from "lucide-react";
import Image from "next/image";
import type {
  BrandOption,
  Variant,
  VariantAttribute,
  VariantImage,
  VariantPrice,
  Step,
} from "@/features/products/types";
import {
  attributes,
  brands,
  categories,
  existingProducts,
  subcategories,
} from "@/features/products/mocks";
import { generateSku, generateSlug } from "@/features/products/utils";

const anton = Anton({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-anton",
});

export default function AddProductPage() {
  const { isCollapsed } = useSidemenu();
  const searchParams = useSearchParams();
  const idSeq = useRef(2);
  const nextId = () => String(idSeq.current++);

  const modeParam = searchParams.get("mode");
  const productIdParam = searchParams.get("productId");
  const stepParam = searchParams.get("step");
  const hasValidPreselect =
    modeParam === "existing" &&
    !!productIdParam &&
    existingProducts.some((p) => p.id === productIdParam);
  const initialStep: Step = stepParam === "3" ? 3 : stepParam === "2" ? 2 : 1;
  const preselectedProductName =
    hasValidPreselect && initialStep !== 1
      ? existingProducts.find((p) => p.id === productIdParam)?.name ?? ""
      : "";
  
  // Step management
  const [currentStep, setCurrentStep] = useState<Step>(() =>
    hasValidPreselect ? initialStep : 1,
  );
  
  // Step 1 - Product selection
  const [productMode, setProductMode] = useState<"existing" | "new">(() =>
    hasValidPreselect ? "existing" : "new",
  );
  const [selectedProductId, setSelectedProductId] = useState<string>(() =>
    hasValidPreselect ? (productIdParam as string) : "",
  );
  const [productDropdownOpen, setProductDropdownOpen] = useState(false);
  
  // Step 1 - New product details
  const [productName, setProductName] = useState("");
  const [productDescription, setProductDescription] = useState("");
  const [productSlug, setProductSlug] = useState("");
  const [productSlugEdited, setProductSlugEdited] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedSubcategory, setSelectedSubcategory] = useState("");
  const [brandOptions, setBrandOptions] = useState<BrandOption[]>(brands);
  const [selectedBrand, setSelectedBrand] = useState("");
  const [newBrandName, setNewBrandName] = useState("");
  const [categoryDropdownOpen, setCategoryDropdownOpen] = useState(false);
  const [subcategoryDropdownOpen, setSubcategoryDropdownOpen] = useState(false);
  const [brandDropdownOpen, setBrandDropdownOpen] = useState(false);
  
  const getSelectedBrandName = () =>
    brandOptions.find((b) => b.id === selectedBrand)?.name ?? "";

  // Step 2 - Variants
  const [variants, setVariants] = useState<Variant[]>([
    {
      id: "1",
      name: preselectedProductName,
      slug: preselectedProductName ? generateSlug(preselectedProductName) : "",
      slugEdited: false,
      sku: "",
      skuEdited: false,
      isActive: true,
      isNew: false,
      isTop: false,
      prices: [{ id: "1", value: "", type: "standard" }],
      images: [],
      stock: "",
      attributes: [],
    },
  ]);
  const [expandedVariant, setExpandedVariant] = useState<string>("1");

  const handleProductNameChange = (value: string) => {
    setProductName(value);
    if (!productSlugEdited) setProductSlug(generateSlug(value));
  };

  const handleProductSlugChange = (value: string) => {
    setProductSlug(value);
    setProductSlugEdited(value.trim() !== "");
  };

  const getBaseVariantName = () =>
    productMode === "existing" ? getSelectedProduct()?.name ?? "" : productName;

  const ensureVariantDefaults = (list: Variant[]) => {
    const baseName = getBaseVariantName();
    if (!baseName) return list;

    return list.map((variant) => {
      if (variant.name.trim()) return variant;
      const nextName = baseName;
      return {
        ...variant,
        name: nextName,
        slug: generateSlug(nextName),
        slugEdited: false,
        sku: variant.skuEdited ? variant.sku : generateSku(getSelectedBrandName(), nextName),
        skuEdited: variant.skuEdited,
      };
    });
  };

  const addVariant = () => {
    const baseName = getBaseVariantName();
    const newVariant: Variant = {
      id: nextId(),
      name: baseName,
      slug: baseName ? generateSlug(baseName) : "",
      slugEdited: false,
      sku: baseName ? generateSku(getSelectedBrandName(), baseName) : "",
      skuEdited: false,
      isActive: true,
      isNew: false,
      isTop: false,
      prices: [{ id: nextId(), value: "", type: "standard" }],
      images: [],
      stock: "",
      attributes: [],
    };
    setVariants([...variants, newVariant]);
    setExpandedVariant(newVariant.id);
  };

  const removeVariant = (variantId: string) => {
    if (variants.length > 1) {
      setVariants(variants.filter((v) => v.id !== variantId));
      if (expandedVariant === variantId) {
        setExpandedVariant(variants[0].id);
      }
    }
  };

  const updateVariant = (variantId: string, updates: Partial<Variant>) => {
    setVariants(
      variants.map((v) => (v.id === variantId ? { ...v, ...updates } : v))
    );
  };

  const updateVariantName = (variantId: string, name: string) => {
    setVariants(
      variants.map((variant) => {
        if (variant.id !== variantId) return variant;
        const nextName = name;
        const nextSlug = variant.slugEdited ? variant.slug : generateSlug(nextName);
        const nextSku = variant.skuEdited
          ? variant.sku
          : generateSku(getSelectedBrandName(), nextName);
        return { ...variant, name: nextName, slug: nextSlug, sku: nextSku };
      }),
    );
  };

  const updateVariantSlug = (variantId: string, slug: string) => {
    const nextSlug = slug;
    setVariants(
      variants.map((variant) => {
        if (variant.id !== variantId) return variant;
        const trimmed = nextSlug.trim();
        return {
          ...variant,
          slug: nextSlug,
          slugEdited: trimmed !== "",
        };
      }),
    );
  };

  const updateVariantSku = (variantId: string, sku: string) => {
    const nextSku = sku;
    setVariants(
      variants.map((variant) => {
        if (variant.id !== variantId) return variant;
        const trimmed = nextSku.trim();
        return {
          ...variant,
          sku: nextSku,
          skuEdited: trimmed !== "",
        };
      }),
    );
  };

  const addPrice = (variantId: string) => {
    setVariants(
      variants.map((v) =>
        v.id === variantId
          ? {
              ...v,
              prices: [
                ...v.prices,
                { id: nextId(), value: "", type: "standard" },
              ],
            }
          : v
      )
    );
  };

  const removePrice = (variantId: string, priceId: string) => {
    setVariants(
      variants.map((v) =>
        v.id === variantId
          ? { ...v, prices: v.prices.filter((p) => p.id !== priceId) }
          : v
      )
    );
  };

  const updatePrice = (
    variantId: string,
    priceId: string,
    updates: Partial<VariantPrice>
  ) => {
    setVariants(
      variants.map((v) =>
        v.id === variantId
          ? {
              ...v,
              prices: v.prices.map((p) =>
                p.id === priceId ? { ...p, ...updates } : p
              ),
            }
          : v
      )
    );
  };

  const addImage = (variantId: string) => {
    const variant = variants.find((v) => v.id === variantId);
    const newImage: VariantImage = {
      id: nextId(),
      url: "",
      alt: "",
      isPrimary: variant?.images.length === 0,
    };
    setVariants(
      variants.map((v) =>
        v.id === variantId ? { ...v, images: [...v.images, newImage] } : v
      )
    );
  };

  const removeImage = (variantId: string, imageId: string) => {
    setVariants(
      variants.map((v) =>
        v.id === variantId
          ? { ...v, images: v.images.filter((i) => i.id !== imageId) }
          : v
      )
    );
  };

  const updateImage = (
    variantId: string,
    imageId: string,
    updates: Partial<VariantImage>
  ) => {
    setVariants(
      variants.map((v) =>
        v.id === variantId
          ? {
              ...v,
              images: v.images.map((i) =>
                i.id === imageId ? { ...i, ...updates } : i
              ),
            }
          : v
      )
    );
  };

  const setPrimaryImage = (variantId: string, imageId: string) => {
    setVariants(
      variants.map((v) =>
        v.id === variantId
          ? {
              ...v,
              images: v.images.map((i) => ({
                ...i,
                isPrimary: i.id === imageId,
              })),
            }
          : v
      )
    );
  };

  const addAttribute = (variantId: string, attributeId: string) => {
    const attr = attributes.find((a) => a.id === attributeId);
    if (!attr) return;

    const variant = variants.find((v) => v.id === variantId);
    if (variant?.attributes.some((a) => a.attributeId === attributeId)) return;

    setVariants(
      variants.map((v) =>
        v.id === variantId
          ? {
              ...v,
              attributes: [
                ...v.attributes,
                { attributeId, attributeName: attr.name, value: "" },
              ],
            }
          : v
      )
    );
  };

  const removeAttribute = (variantId: string, attributeId: string) => {
    setVariants(
      variants.map((v) =>
        v.id === variantId
          ? {
              ...v,
              attributes: v.attributes.filter(
                (a) => a.attributeId !== attributeId
              ),
            }
          : v
      )
    );
  };

  const updateAttribute = (
    variantId: string,
    attributeId: string,
    value: string
  ) => {
    setVariants(
      variants.map((v) =>
        v.id === variantId
          ? {
              ...v,
              attributes: v.attributes.map((a) =>
                a.attributeId === attributeId ? { ...a, value } : a
              ),
            }
          : v
      )
    );
  };

  const canProceedToStep2 = () => {
    if (productMode === "existing") {
      return selectedProductId !== "";
    }
    return (
      productName.trim() !== "" &&
      selectedCategory !== "" &&
      selectedSubcategory !== ""
    );
  };

  const canProceedToStep3 = () => {
    return variants.every(
      (v) =>
        v.name.trim() !== "" &&
        v.slug.trim() !== "" &&
        v.sku.trim() !== "" &&
        v.prices.length > 0 &&
        v.prices.every((p) => p.value.trim() !== "")
    );
  };

  const getSelectedProduct = () => {
    return existingProducts.find((p) => p.id === selectedProductId);
  };

  const steps = [
    { number: 1, title: "Produs", icon: Package },
    { number: 2, title: "Variante", icon: Layers },
    { number: 3, title: "Confirmare", icon: Check },
  ];

  return (
    <div
      className={cn(
        "min-h-screen grid gap-4 transition-all duration-300",
        "grid-cols-12 auto-rows-auto",
        "md:grid-rows-11"
      )}
    >
      {/* SIDEMENU */}
      <div
        className={cn(
          "transition-all duration-300 row-span-2",
          isCollapsed ? "col-span-2" : "col-span-12",
          "md:row-start-1 md:row-end-6 md:col-start-1",
          isCollapsed ? "md:col-end-2" : "md:col-end-4"
        )}
      >
        <Sidemenu />
      </div>

      {/* CONTENT */}
      <div
        className={cn(
          "bg-cinstit-secondary border-2 border-cinstit-brown rounded-3xl p-4 md:p-8 flex flex-col shadow-sm relative overflow-x-hidden overflow-y-visible",
          isCollapsed ? "col-span-10" : "col-span-12",
          "md:row-start-1 md:row-end-6",
          isCollapsed ? "md:col-start-2 md:col-end-13" : "md:col-start-4 md:col-end-13"
        )}
      >
        {/* Header */}
        <div className="mb-8">
          <h1 className={cn("text-3xl text-cinstit-brown mb-2", anton.className)}>
            Adauga Produs
          </h1>
          <p className="text-cinstit-brown/70 font-medium">
            Adauga un produs nou sau variante la un produs existent
          </p>
        </div>

        {/* Progress Steps */}
        <div className="flex items-center justify-center mb-8">
          {steps.map((step, index) => (
            <div key={step.number} className="flex items-center">
              <button
                onClick={() => {
                  if (step.number === 1) setCurrentStep(1);
                  else if (step.number === 2 && canProceedToStep2()) setCurrentStep(2);
                  else if (step.number === 3 && canProceedToStep2() && canProceedToStep3()) setCurrentStep(3);
                }}
                className={cn(
                  "flex items-center gap-3 px-4 py-2 rounded-full transition-all duration-200",
                  currentStep === step.number
                    ? "bg-cinstit-brown text-cinstit-secondary"
                    : currentStep > step.number
                    ? "bg-cinstit-main text-cinstit-brown"
                    : "bg-cinstit-highlight text-cinstit-brown/50"
                )}
              >
                <step.icon className="w-5 h-5" strokeWidth={2.5} />
                <span className={cn("font-bold hidden sm:inline", anton.className)}>
                  {step.title}
                </span>
              </button>
              {index < steps.length - 1 && (
                <ChevronRight className="w-6 h-6 text-cinstit-brown/30 mx-2" />
              )}
            </div>
          ))}
        </div>

        {/* Step Content */}
        <div className="flex-1 overflow-visible">
          {/* STEP 1: Product Selection/Creation */}
          {currentStep === 1 && (
            <div className="space-y-6">
              {/* Mode Selection */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <button
                  onClick={() => setProductMode("new")}
                  className={cn(
                    "p-6 rounded-2xl border-2 transition-all duration-200 text-left",
                    productMode === "new"
                      ? "border-cinstit-brown bg-cinstit-main"
                      : "border-cinstit-brown/30 bg-white hover:border-cinstit-brown/50"
                  )}
                >
                  <div className="flex items-center gap-3 mb-2">
                    <Plus className="w-6 h-6 text-cinstit-brown" strokeWidth={2.5} />
                    <span className={cn("text-lg text-cinstit-brown", anton.className)}>
                      Produs Nou
                    </span>
                  </div>
                  <p className="text-cinstit-brown/70 text-sm font-medium">
                    Creeaza un produs nou si adauga variante
                  </p>
                </button>

                <button
                  onClick={() => setProductMode("existing")}
                  className={cn(
                    "p-6 rounded-2xl border-2 transition-all duration-200 text-left",
                    productMode === "existing"
                      ? "border-cinstit-brown bg-cinstit-main"
                      : "border-cinstit-brown/30 bg-white hover:border-cinstit-brown/50"
                  )}
                >
                  <div className="flex items-center gap-3 mb-2">
                    <Package className="w-6 h-6 text-cinstit-brown" strokeWidth={2.5} />
                    <span className={cn("text-lg text-cinstit-brown", anton.className)}>
                      Produs Existent
                    </span>
                  </div>
                  <p className="text-cinstit-brown/70 text-sm font-medium">
                    Adauga variante la un produs existent
                  </p>
                </button>
              </div>

              {/* Existing Product Selection */}
              {productMode === "existing" && (
                <div className="bg-white rounded-2xl border-2 border-cinstit-brown/20 p-6">
                  <label className={cn("text-sm text-cinstit-brown mb-2 block", anton.className)}>
                    Selecteaza Produsul
                  </label>
                  <div className="relative">
                    <button
                      onClick={() => setProductDropdownOpen(!productDropdownOpen)}
                      className="w-full flex items-center justify-between px-4 py-3 border-2 border-cinstit-brown/30 rounded-xl bg-cinstit-secondary text-cinstit-brown font-medium hover:border-cinstit-brown/50 transition-colors"
                    >
                      <span>
                        {selectedProductId
                          ? getSelectedProduct()?.name
                          : "Alege un produs..."}
                      </span>
                      <ChevronDown
                        className={cn(
                          "w-5 h-5 transition-transform",
                          productDropdownOpen && "rotate-180"
                        )}
                      />
                    </button>
                    {productDropdownOpen && (
                      <div className="mt-2 bg-white border-2 border-cinstit-brown/20 rounded-xl shadow-lg max-h-60 overflow-y-auto">
                        {existingProducts.map((product) => (
                          <button
                            key={product.id}
                            onClick={() => {
                              setSelectedProductId(product.id);
                              setProductDropdownOpen(false);
                            }}
                            className={cn(
                              "w-full px-4 py-3 text-left hover:bg-cinstit-highlight transition-colors first:rounded-t-xl last:rounded-b-xl",
                              selectedProductId === product.id && "bg-cinstit-main"
                            )}
                          >
                            <div className="font-bold text-cinstit-brown">{product.name}</div>
                            <div className="text-sm text-cinstit-brown/60">
                              {product.brand} • {product.subcategory}
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* New Product Form */}
              {productMode === "new" && (
                <div className="bg-white rounded-2xl border-2 border-cinstit-brown/20 p-6 space-y-6">
                  {/* Category & Subcategory */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Category Dropdown */}
                    <div>
                      <label className={cn("text-sm text-cinstit-brown mb-2 block", anton.className)}>
                        Categorie *
                      </label>
                      <div className="relative">
                        <button
                          onClick={() => setCategoryDropdownOpen(!categoryDropdownOpen)}
                          className="w-full flex items-center justify-between px-4 py-3 border-2 border-cinstit-brown/30 rounded-xl bg-cinstit-secondary text-cinstit-brown font-medium hover:border-cinstit-brown/50 transition-colors"
                        >
                          <span>
                            {selectedCategory
                              ? categories.find((c) => c.id === selectedCategory)?.name
                              : "Alege categoria..."}
                          </span>
                          <ChevronDown
                            className={cn(
                              "w-5 h-5 transition-transform",
                              categoryDropdownOpen && "rotate-180"
                            )}
                          />
                        </button>
                        {categoryDropdownOpen && (
                          <div className="absolute z-10 w-full mt-2 bg-white border-2 border-cinstit-brown/20 rounded-xl shadow-lg">
                            {categories.map((category) => (
                              <button
                                key={category.id}
                                onClick={() => {
                                  setSelectedCategory(category.id);
                                  setSelectedSubcategory("");
                                  setCategoryDropdownOpen(false);
                                }}
                                className={cn(
                                  "w-full px-4 py-3 text-left hover:bg-cinstit-highlight transition-colors font-medium text-cinstit-brown first:rounded-t-xl last:rounded-b-xl",
                                  selectedCategory === category.id && "bg-cinstit-main"
                                )}
                              >
                                {category.name}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Subcategory Dropdown */}
                    <div>
                      <label className={cn("text-sm text-cinstit-brown mb-2 block", anton.className)}>
                        Subcategorie *
                      </label>
                      <div className="relative">
                        <button
                          onClick={() => selectedCategory && setSubcategoryDropdownOpen(!subcategoryDropdownOpen)}
                          disabled={!selectedCategory}
                          className={cn(
                            "w-full flex items-center justify-between px-4 py-3 border-2 rounded-xl font-medium transition-colors",
                            selectedCategory
                              ? "border-cinstit-brown/30 bg-cinstit-secondary text-cinstit-brown hover:border-cinstit-brown/50"
                              : "border-cinstit-brown/10 bg-gray-100 text-gray-400 cursor-not-allowed"
                          )}
                        >
                          <span>
                            {selectedSubcategory
                              ? subcategories[selectedCategory]?.find(
                                  (s) => s.id === selectedSubcategory
                                )?.name
                              : "Alege subcategoria..."}
                          </span>
                          <ChevronDown
                            className={cn(
                              "w-5 h-5 transition-transform",
                              subcategoryDropdownOpen && "rotate-180"
                            )}
                          />
                        </button>
                        {subcategoryDropdownOpen && selectedCategory && (
                          <div className="absolute z-10 w-full mt-2 bg-white border-2 border-cinstit-brown/20 rounded-xl shadow-lg">
                            {subcategories[selectedCategory]?.map((sub) => (
                              <button
                                key={sub.id}
                                onClick={() => {
                                  setSelectedSubcategory(sub.id);
                                  setSubcategoryDropdownOpen(false);
                                }}
                                className={cn(
                                  "w-full px-4 py-3 text-left hover:bg-cinstit-highlight transition-colors font-medium text-cinstit-brown first:rounded-t-xl last:rounded-b-xl",
                                  selectedSubcategory === sub.id && "bg-cinstit-main"
                                )}
                              >
                                {sub.name}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Brand */}
                  <div>
                    <label className={cn("text-sm text-cinstit-brown mb-2 block", anton.className)}>
                      Brand
                    </label>
                    <div className="relative">
                      <button
                        onClick={() => setBrandDropdownOpen(!brandDropdownOpen)}
                        className="w-full flex items-center justify-between px-4 py-3 border-2 border-cinstit-brown/30 rounded-xl bg-cinstit-secondary text-cinstit-brown font-medium hover:border-cinstit-brown/50 transition-colors"
                      >
                        <span>
                          {selectedBrand
                            ? brandOptions.find((b) => b.id === selectedBrand)?.name
                            : "Alege brandul (optional)..."}
                        </span>
                        <ChevronDown
                          className={cn(
                            "w-5 h-5 transition-transform",
                            brandDropdownOpen && "rotate-180"
                          )}
                        />
                      </button>
                      {brandDropdownOpen && (
                        <div className="absolute z-10 w-full mt-2 bg-white border-2 border-cinstit-brown/20 rounded-xl shadow-lg max-h-[70vh] overflow-y-auto">
                          <div className="p-3 border-b border-cinstit-brown/10">
                            <p className={cn("text-xs uppercase tracking-wide font-bold text-cinstit-brown/60 mb-2", anton.className)}>
                              Brand nou
                            </p>
                            <div className="flex flex-col sm:flex-row gap-2">
                              <input
                                value={newBrandName}
                                onChange={(e) => setNewBrandName(e.target.value)}
                                placeholder="ex: JBL"
                                className="w-full sm:flex-1 px-3 py-2 rounded-xl border-2 border-cinstit-brown/20 focus:outline-none focus:border-cinstit-brown text-cinstit-brown"
                              />
                              <button
                                type="button"
                                className={cn(
                                  "w-full sm:w-auto px-4 py-2 rounded-xl bg-cinstit-brown text-white font-bold whitespace-nowrap",
                                  anton.className,
                                )}
                                onClick={() => {
                                  const trimmed = newBrandName.trim();
                                  if (!trimmed) return;

                                  const existing = brandOptions.find(
                                    (b) => b.name.toLowerCase() === trimmed.toLowerCase(),
                                  );
                                  if (existing) {
                                    setSelectedBrand(existing.id);
                                    setNewBrandName("");
                                    setBrandDropdownOpen(false);
                                    return;
                                  }

                                  const created: BrandOption = {
                                    id: nextId(),
                                    name: trimmed,
                                  };
                                  setBrandOptions((prev) => [...prev, created]);
                                  setSelectedBrand(created.id);
                                  setNewBrandName("");
                                  setBrandDropdownOpen(false);
                                }}
                              >
                                Adauga
                              </button>
                            </div>
                            <p className="text-xs text-cinstit-brown/60 mt-2">
                              Daca exista deja, va fi selectat automat.
                            </p>
                          </div>
                          <button
                            onClick={() => {
                              setSelectedBrand("");
                              setBrandDropdownOpen(false);
                            }}
                            className="w-full px-4 py-3 text-left hover:bg-cinstit-highlight transition-colors font-medium text-cinstit-brown/50 first:rounded-t-xl"
                          >
                            Fara brand
                          </button>
                          {brandOptions.map((brand) => (
                            <button
                              key={brand.id}
                              onClick={() => {
                                setSelectedBrand(brand.id);
                                setBrandDropdownOpen(false);
                              }}
                              className={cn(
                                "w-full px-4 py-3 text-left hover:bg-cinstit-highlight transition-colors font-medium text-cinstit-brown last:rounded-b-xl",
                                selectedBrand === brand.id && "bg-cinstit-main"
                              )}
                            >
                              {brand.name}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Product Name */}
                  <div>
                    <label className={cn("text-sm text-cinstit-brown mb-2 block", anton.className)}>
                      Nume Produs *
                    </label>
                    <input
                      type="text"
                      value={productName}
                      onChange={(e) => handleProductNameChange(e.target.value)}
                      placeholder="ex: iPhone 17 Pro Max"
                      className="w-full px-4 py-3 border-2 border-cinstit-brown/30 rounded-xl bg-cinstit-secondary text-cinstit-brown font-medium placeholder:text-cinstit-brown/40 focus:outline-none focus:border-cinstit-brown transition-colors"
                    />
                  </div>

                  {/* Slug */}
                  <div>
                    <label className={cn("text-sm text-cinstit-brown mb-2 block", anton.className)}>
                      Slug (URL)
                    </label>
                    <input
                      type="text"
                      value={productSlug}
                      onChange={(e) => handleProductSlugChange(e.target.value)}
                      placeholder="generat automat din nume"
                      className="w-full px-4 py-3 border-2 border-cinstit-brown/30 rounded-xl bg-cinstit-secondary text-cinstit-brown font-medium placeholder:text-cinstit-brown/40 focus:outline-none focus:border-cinstit-brown transition-colors"
                    />
                    <p className="mt-2 text-xs text-cinstit-brown/60">
                      {productSlugEdited
                        ? "Slug editat manual (nu mai urmareste numele)."
                        : "Slug generat automat din nume."}
                    </p>
                  </div>

                  {/* Description */}
                  <div>
                    <label className={cn("text-sm text-cinstit-brown mb-2 block", anton.className)}>
                      Descriere
                    </label>
                    <textarea
                      value={productDescription}
                      onChange={(e) => setProductDescription(e.target.value)}
                      placeholder="Descrierea produsului..."
                      rows={4}
                      className="w-full px-4 py-3 border-2 border-cinstit-brown/30 rounded-xl bg-cinstit-secondary text-cinstit-brown font-medium placeholder:text-cinstit-brown/40 focus:outline-none focus:border-cinstit-brown transition-colors resize-none"
                    />
                  </div>
                </div>
              )}

              {/* Next Button */}
              <div className="flex justify-end">
                <button
                  onClick={() => {
                    setVariants((prev) => ensureVariantDefaults(prev));
                    setCurrentStep(2);
                  }}
                  disabled={!canProceedToStep2()}
                  className={cn(
                    "flex items-center gap-2 px-8 py-3 rounded-full font-bold transition-all duration-200",
                    anton.className,
                    canProceedToStep2()
                      ? "bg-cinstit-brown text-cinstit-secondary hover:bg-cinstit-browndeschis"
                      : "bg-gray-300 text-gray-500 cursor-not-allowed"
                  )}
                >
                  Continua
                  <ChevronRight className="w-5 h-5" strokeWidth={3} />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: Variants */}
          {currentStep === 2 && (
            <div className="space-y-6">
              {/* Variant Cards */}
              {variants.map((variant, index) => (
                <div
                  key={variant.id}
                  className="bg-white rounded-2xl border-2 border-cinstit-brown/20 overflow-hidden"
                >
                  {/* Variant Header */}
                  <button
                    onClick={() =>
                      setExpandedVariant(
                        expandedVariant === variant.id ? "" : variant.id
                      )
                    }
                    className={cn(
                      "w-full flex items-center justify-between px-6 py-4 transition-colors",
                      expandedVariant === variant.id
                        ? "bg-cinstit-brown text-cinstit-secondary"
                        : "bg-cinstit-highlight text-cinstit-brown hover:bg-cinstit-main"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <Tag className="w-5 h-5" strokeWidth={2.5} />
                      <span className={cn("text-lg", anton.className)}>
                        {variant.name?.trim()
                          ? variant.name
                          : `Varianta ${index + 1}`}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {variants.length > 1 && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            removeVariant(variant.id);
                          }}
                          className="p-2 rounded-full hover:bg-red-500/20 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                      <ChevronDown
                        className={cn(
                          "w-5 h-5 transition-transform",
                          expandedVariant === variant.id && "rotate-180"
                        )}
                      />
                    </div>
                  </button>

                  {/* Variant Content */}
                  {expandedVariant === variant.id && (
                    <div className="p-6 space-y-6">
                      {/* Basic Info */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="md:col-span-2">
                          <label className={cn("text-sm text-cinstit-brown mb-2 block", anton.className)}>
                            Nume varianta *
                          </label>
                          <input
                            type="text"
                            value={variant.name}
                            onChange={(e) =>
                              updateVariantName(variant.id, e.target.value)
                            }
                            placeholder={`ex: ${getBaseVariantName()} 256GB Negru`}
                            className="w-full px-4 py-3 border-2 border-cinstit-brown/30 rounded-xl bg-cinstit-secondary text-cinstit-brown font-medium placeholder:text-cinstit-brown/40 focus:outline-none focus:border-cinstit-brown transition-colors"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className={cn("text-sm text-cinstit-brown mb-2 block", anton.className)}>
                            Slug Varianta *
                          </label>
                          <input
                            type="text"
                            value={variant.slug}
                            onChange={(e) => updateVariantSlug(variant.id, e.target.value)}
                            placeholder="generat automat din nume"
                            className="w-full px-4 py-3 border-2 border-cinstit-brown/30 rounded-xl bg-cinstit-secondary text-cinstit-brown font-medium placeholder:text-cinstit-brown/40 focus:outline-none focus:border-cinstit-brown transition-colors"
                          />
                          <p className="mt-2 text-xs text-cinstit-brown/60">
                            {variant.slugEdited
                              ? "Slug editat manual (nu mai urmareste numele)."
                              : "Slug generat automat din nume."}
                          </p>
                        </div>
                        <div>
                          <label className={cn("text-sm text-cinstit-brown mb-2 block", anton.className)}>
                            SKU
                          </label>
                          <input
                            type="text"
                            value={variant.sku}
                            onChange={(e) =>
                              updateVariantSku(variant.id, e.target.value)
                            }
                            placeholder="ex: APPL-IP17PM-256-BLK"
                            className="w-full px-4 py-3 border-2 border-cinstit-brown/30 rounded-xl bg-cinstit-secondary text-cinstit-brown font-medium placeholder:text-cinstit-brown/40 focus:outline-none focus:border-cinstit-brown transition-colors"
                          />
                          <p className="mt-2 text-xs text-cinstit-brown/60">
                            {variant.skuEdited
                              ? "SKU editat manual (nu mai urmareste numele)."
                              : "SKU generat automat din nume."}
                          </p>
                        </div>
                      </div>

                      {/* Flags */}
                      <div>
                        <label className={cn("text-sm text-cinstit-brown mb-3 block", anton.className)}>
                          Optiuni
                        </label>
                        <div className="flex flex-wrap gap-3">
                          <button
                            onClick={() =>
                              updateVariant(variant.id, {
                                isActive: !variant.isActive,
                              })
                            }
                            className={cn(
                              "flex items-center gap-2 px-4 py-2 rounded-full border-2 font-bold transition-all",
                              variant.isActive
                                ? "bg-green-500 border-green-500 text-white"
                                : "bg-white border-cinstit-brown/30 text-cinstit-brown"
                            )}
                          >
                            <Eye className="w-4 h-4" />
                            Activa
                          </button>
                          <button
                            onClick={() =>
                              updateVariant(variant.id, { isNew: !variant.isNew })
                            }
                            className={cn(
                              "flex items-center gap-2 px-4 py-2 rounded-full border-2 font-bold transition-all",
                              variant.isNew
                                ? "bg-cinstit-blue border-cinstit-blue text-white"
                                : "bg-white border-cinstit-brown/30 text-cinstit-brown"
                            )}
                          >
                            <Sparkles className="w-4 h-4" />
                            Nou
                          </button>
                          <button
                            onClick={() =>
                              updateVariant(variant.id, { isTop: !variant.isTop })
                            }
                            className={cn(
                              "flex items-center gap-2 px-4 py-2 rounded-full border-2 font-bold transition-all",
                              variant.isTop
                                ? "bg-cinstit-main border-cinstit-main text-cinstit-brown"
                                : "bg-white border-cinstit-brown/30 text-cinstit-brown"
                            )}
                          >
                            <Star className="w-4 h-4" />
                            Top
                          </button>
                        </div>
                      </div>

                      {/* Stock */}
                      <div>
                        <label className={cn("text-sm text-cinstit-brown mb-2 flex items-center gap-2", anton.className)}>
                          <Box className="w-4 h-4" />
                          Stoc Initial
                        </label>
                        <input
                          type="number"
                          value={variant.stock}
                          onChange={(e) =>
                            updateVariant(variant.id, { stock: e.target.value })
                          }
                          placeholder="0"
                          min="0"
                          className="w-full md:w-48 px-4 py-3 border-2 border-cinstit-brown/30 rounded-xl bg-cinstit-secondary text-cinstit-brown font-medium placeholder:text-cinstit-brown/40 focus:outline-none focus:border-cinstit-brown transition-colors"
                        />
                      </div>

                      {/* Prices */}
                      <div>
                        <label className={cn("text-sm text-cinstit-brown mb-3 flex items-center gap-2", anton.className)}>
                          <DollarSign className="w-4 h-4" />
                          Preturi *
                        </label>
                        <div className="space-y-3">
                          {variant.prices.map((price) => (
                            <div
                              key={price.id}
                              className="flex flex-wrap items-center gap-3"
                            >
                              <input
                                type="number"
                                value={price.value}
                                onChange={(e) =>
                                  updatePrice(variant.id, price.id, {
                                    value: e.target.value,
                                  })
                                }
                                placeholder="0.00"
                                step="0.01"
                                className="flex-1 min-w-[150px] px-4 py-3 border-2 border-cinstit-brown/30 rounded-xl bg-cinstit-secondary text-cinstit-brown font-medium placeholder:text-cinstit-brown/40 focus:outline-none focus:border-cinstit-brown transition-colors"
                              />
                              <select
                                value={price.type}
                                onChange={(e) =>
                                  updatePrice(variant.id, price.id, {
                                    type: e.target.value as "standard" | "reducere" | "promo",
                                  })
                                }
                                className="px-4 py-3 border-2 border-cinstit-brown/30 rounded-xl bg-cinstit-secondary text-cinstit-brown font-medium focus:outline-none focus:border-cinstit-brown transition-colors"
                              >
                                <option value="standard">Standard</option>
                                <option value="reducere">Reducere</option>
                                <option value="promo">Promo</option>
                              </select>
                              <span className="text-cinstit-brown font-bold">MDL</span>
                              {variant.prices.length > 1 && (
                                <button
                                  onClick={() => removePrice(variant.id, price.id)}
                                  className="p-2 text-red-500 hover:bg-red-100 rounded-full transition-colors"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          ))}
                          <button
                            onClick={() => addPrice(variant.id)}
                            className="flex items-center gap-2 text-cinstit-brown/70 hover:text-cinstit-brown font-medium transition-colors"
                          >
                            <Plus className="w-4 h-4" />
                            Adauga pret
                          </button>
                        </div>
                      </div>

                      {/* Attributes */}
                      <div>
                        <label className={cn("text-sm text-cinstit-brown mb-3 block", anton.className)}>
                          Atribute
                        </label>
                        <div className="space-y-3">
                          {variant.attributes.map((attr) => {
                            const attrDef = attributes.find(
                              (a) => a.id === attr.attributeId
                            );
                            return (
                              <div
                                key={attr.attributeId}
                                className="flex flex-wrap items-center gap-3"
                              >
                                <span className="w-24 text-cinstit-brown font-bold">
                                  {attr.attributeName}
                                </span>
                                <select
                                  value={attr.value}
                                  onChange={(e) =>
                                    updateAttribute(
                                      variant.id,
                                      attr.attributeId,
                                      e.target.value
                                    )
                                  }
                                  className="flex-1 min-w-[150px] px-4 py-3 border-2 border-cinstit-brown/30 rounded-xl bg-cinstit-secondary text-cinstit-brown font-medium focus:outline-none focus:border-cinstit-brown transition-colors"
                                >
                                  <option value="">Selecteaza...</option>
                                  {attrDef?.values.map((val) => (
                                    <option key={val} value={val}>
                                      {val}
                                    </option>
                                  ))}
                                </select>
                                <button
                                  onClick={() =>
                                    removeAttribute(variant.id, attr.attributeId)
                                  }
                                  className="p-2 text-red-500 hover:bg-red-100 rounded-full transition-colors"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            );
                          })}
                          {/* Add Attribute Dropdown */}
                          <div className="flex flex-wrap gap-2">
                            {attributes
                              .filter(
                                (a) =>
                                  !variant.attributes.some(
                                    (va) => va.attributeId === a.id
                                  )
                              )
                              .map((attr) => (
                                <button
                                  key={attr.id}
                                  onClick={() => addAttribute(variant.id, attr.id)}
                                  className="flex items-center gap-1 px-3 py-1.5 bg-cinstit-highlight text-cinstit-brown rounded-full text-sm font-medium hover:bg-cinstit-main transition-colors"
                                >
                                  <Plus className="w-3 h-3" />
                                  {attr.name}
                                </button>
                              ))}
                          </div>
                        </div>
                      </div>

                      {/* Images */}
                      <div>
                        <label className={cn("text-sm text-cinstit-brown mb-3 flex items-center gap-2", anton.className)}>
                          <ImageIcon className="w-4 h-4" />
                          Imagini
                        </label>
                        <div className="space-y-3">
                          {variant.images.map((image) => (
                            <div
                              key={image.id}
                              className="flex flex-wrap items-center gap-3 p-4 bg-cinstit-secondary rounded-xl"
                            >
                              <div className="w-20 h-20 bg-gray-200 rounded-lg flex items-center justify-center overflow-hidden border-2 border-cinstit-brown/20">
                                {image.url ? (
                                  <Image
                                    src={image.url}
                                    alt={image.alt}
                                    className="w-full h-full object-cover"
                                    fill
                                  />
                                ) : (
                                  <ImageIcon className="w-8 h-8 text-gray-400" />
                                )}
                              </div>
                              <div className="flex-1 min-w-[200px] space-y-2">
                                <input
                                  type="text"
                                  value={image.url}
                                  onChange={(e) =>
                                    updateImage(variant.id, image.id, {
                                      url: e.target.value,
                                    })
                                  }
                                  placeholder="URL imagine"
                                  className="w-full px-3 py-2 border-2 border-cinstit-brown/30 rounded-lg bg-white text-cinstit-brown text-sm placeholder:text-cinstit-brown/40 focus:outline-none focus:border-cinstit-brown transition-colors"
                                />
                                <input
                                  type="text"
                                  value={image.alt}
                                  onChange={(e) =>
                                    updateImage(variant.id, image.id, {
                                      alt: e.target.value,
                                    })
                                  }
                                  placeholder="Text alternativ (alt)"
                                  className="w-full px-3 py-2 border-2 border-cinstit-brown/30 rounded-lg bg-white text-cinstit-brown text-sm placeholder:text-cinstit-brown/40 focus:outline-none focus:border-cinstit-brown transition-colors"
                                />
                              </div>
                              <div className="flex items-center gap-2">
                                <button
                                  onClick={() =>
                                    setPrimaryImage(variant.id, image.id)
                                  }
                                  className={cn(
                                    "px-3 py-1.5 rounded-full text-sm font-bold transition-all",
                                    image.isPrimary
                                      ? "bg-cinstit-main text-cinstit-brown"
                                      : "bg-gray-200 text-gray-600 hover:bg-gray-300"
                                  )}
                                >
                                  {image.isPrimary ? "Principala" : "Seteaza principala"}
                                </button>
                                <button
                                  onClick={() => removeImage(variant.id, image.id)}
                                  className="p-2 text-red-500 hover:bg-red-100 rounded-full transition-colors"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          ))}
                          <button
                            onClick={() => addImage(variant.id)}
                            className="flex items-center gap-2 px-4 py-3 border-2 border-dashed border-cinstit-brown/30 rounded-xl text-cinstit-brown/70 hover:border-cinstit-brown hover:text-cinstit-brown transition-colors w-full justify-center font-medium"
                          >
                            <Upload className="w-5 h-5" />
                            Adauga imagine
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ))}

              {/* Add Variant Button */}
              <button
                onClick={addVariant}
                className="flex items-center gap-2 px-6 py-4 border-2 border-dashed border-cinstit-brown/30 rounded-2xl text-cinstit-brown/70 hover:border-cinstit-brown hover:text-cinstit-brown transition-colors w-full justify-center font-bold"
              >
                <Plus className="w-5 h-5" strokeWidth={3} />
                <span className={anton.className}>Adauga alta varianta</span>
              </button>

              {/* Navigation Buttons */}
              <div className="flex justify-between">
                <button
                  onClick={() => setCurrentStep(1)}
                  className={cn(
                    "flex items-center gap-2 px-8 py-3 rounded-full font-bold bg-cinstit-highlight text-cinstit-brown hover:bg-cinstit-main transition-all duration-200",
                    anton.className
                  )}
                >
                  Inapoi
                </button>
                <button
                  onClick={() => setCurrentStep(3)}
                  disabled={!canProceedToStep3()}
                  className={cn(
                    "flex items-center gap-2 px-8 py-3 rounded-full font-bold transition-all duration-200",
                    anton.className,
                    canProceedToStep3()
                      ? "bg-cinstit-brown text-cinstit-secondary hover:bg-cinstit-browndeschis"
                      : "bg-gray-300 text-gray-500 cursor-not-allowed"
                  )}
                >
                  Continua
                  <ChevronRight className="w-5 h-5" strokeWidth={3} />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: Review/Confirmation */}
          {currentStep === 3 && (
            <div className="space-y-6">
              {/* Product Summary */}
              <div className="bg-white rounded-2xl border-2 border-cinstit-brown/20 p-6">
                <h2 className={cn("text-xl text-cinstit-brown mb-4 flex items-center gap-2", anton.className)}>
                  <Package className="w-6 h-6" />
                  Rezumat Produs
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {productMode === "existing" ? (
                    <>
                      <div>
                        <span className="text-cinstit-brown/60 text-sm">Produs Existent</span>
                        <p className="text-cinstit-brown font-bold">{getSelectedProduct()?.name}</p>
                      </div>
                      <div>
                        <span className="text-cinstit-brown/60 text-sm">Brand</span>
                        <p className="text-cinstit-brown font-bold">{getSelectedProduct()?.brand}</p>
                      </div>
                    </>
                  ) : (
                    <>
                      <div>
                        <span className="text-cinstit-brown/60 text-sm">Nume Produs</span>
                        <p className="text-cinstit-brown font-bold">{productName}</p>
                      </div>
                      <div>
                        <span className="text-cinstit-brown/60 text-sm">Slug</span>
                        <p className="text-cinstit-brown font-bold">{productSlug}</p>
                      </div>
                      <div>
                        <span className="text-cinstit-brown/60 text-sm">Categorie</span>
                        <p className="text-cinstit-brown font-bold">
                          {categories.find((c) => c.id === selectedCategory)?.name} /{" "}
                          {subcategories[selectedCategory]?.find((s) => s.id === selectedSubcategory)?.name}
                        </p>
                      </div>
                      <div>
                        <span className="text-cinstit-brown/60 text-sm">Brand</span>
                        <p className="text-cinstit-brown font-bold">
                          {brandOptions.find((b) => b.id === selectedBrand)?.name ||
                            "Fara brand"}
                        </p>
                      </div>
                      {productDescription && (
                        <div className="md:col-span-2">
                          <span className="text-cinstit-brown/60 text-sm">Descriere</span>
                          <p className="text-cinstit-brown font-medium">{productDescription}</p>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>

              {/* Variants Summary */}
              <div className="bg-white rounded-2xl border-2 border-cinstit-brown/20 p-6">
                <h2 className={cn("text-xl text-cinstit-brown mb-4 flex items-center gap-2", anton.className)}>
                  <Layers className="w-6 h-6" />
                  Variante ({variants.length})
                </h2>
                <div className="space-y-4">
                  {variants.map((variant, index) => (
                    <div
                      key={variant.id}
                      className="p-4 bg-cinstit-secondary rounded-xl"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <h3 className={cn("text-lg text-cinstit-brown", anton.className)}>
                            {variant.name?.trim()
                              ? variant.name
                              : `Varianta ${index + 1}`}
                          </h3>
                          <p className="text-cinstit-brown/60 text-sm">
                            {variant.slug || "-"}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          {variant.isActive && (
                            <span className="px-2 py-1 bg-green-500 text-white text-xs font-bold rounded-full">
                              Activa
                            </span>
                          )}
                          {variant.isNew && (
                            <span className="px-2 py-1 bg-cinstit-blue text-white text-xs font-bold rounded-full">
                              Nou
                            </span>
                          )}
                          {variant.isTop && (
                            <span className="px-2 py-1 bg-cinstit-main text-cinstit-brown text-xs font-bold rounded-full">
                              Top
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div>
                          <span className="text-cinstit-brown/60">SKU</span>
                          <p className="text-cinstit-brown font-bold">{variant.sku || "-"}</p>
                        </div>
                        <div>
                          <span className="text-cinstit-brown/60">Stoc</span>
                          <p className="text-cinstit-brown font-bold">{variant.stock || "0"}</p>
                        </div>
                        <div>
                          <span className="text-cinstit-brown/60">Pret Principal</span>
                          <p className="text-cinstit-brown font-bold">
                            {variant.prices[0]?.value || "0"} MDL
                          </p>
                        </div>
                        <div>
                          <span className="text-cinstit-brown/60">Imagini</span>
                          <p className="text-cinstit-brown font-bold">{variant.images.length}</p>
                        </div>
                      </div>
                      {variant.attributes.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {variant.attributes.map((attr) => (
                            <span
                              key={attr.attributeId}
                              className="px-3 py-1 bg-cinstit-highlight text-cinstit-brown text-xs font-bold rounded-full"
                            >
                              {attr.attributeName}: {attr.value || "-"}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Navigation Buttons */}
              <div className="flex justify-between">
                <button
                  onClick={() => setCurrentStep(2)}
                  className={cn(
                    "flex items-center gap-2 px-8 py-3 rounded-full font-bold bg-cinstit-highlight text-cinstit-brown hover:bg-cinstit-main transition-all duration-200",
                    anton.className
                  )}
                >
                  Inapoi
                </button>
                <button
                  onClick={() => {
                    // Here you would submit the form
                    console.log("Submit:", {
                      productMode,
                      selectedProductId,
                      productName,
                      productDescription,
                      productSlug,
                      selectedCategory,
                      selectedSubcategory,
                      selectedBrand,
                      variants,
                    });
                    alert("Produsul a fost adaugat cu succes! (doar UI pentru moment)");
                  }}
                  className={cn(
                    "flex items-center gap-2 px-8 py-3 rounded-full font-bold bg-green-600 text-white hover:bg-green-700 transition-all duration-200",
                    anton.className
                  )}
                >
                  <Check className="w-5 h-5" strokeWidth={3} />
                  Salveaza Produsul
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
