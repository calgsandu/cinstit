"use client";

import { useMemo, useState } from "react";
import { ChevronDown, ChevronRight, Plus, Package } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAddProductWizard } from "@/components/admin/products/add/AddProductWizardContext";
import { generateSlug } from "@/components/admin/products/utils";

export function StepProduct() {
  const { state, actions } = useAddProductWizard();
  const { data } = state;
  const [showValidationErrors, setShowValidationErrors] = useState(false);

  const step2Errors = useMemo(() => {
    if (state.productMode === "existing") {
      return state.selectedProductId
        ? []
        : ["Selecteaza un produs existent pentru a continua."];
    }

    const errors: string[] = [];
    if (!state.selectedCategory) errors.push("Categoria este obligatorie.");
    if (!state.selectedSubcategory) errors.push("Subcategoria este obligatorie.");
    if (!state.productName.trim()) errors.push("Numele produsului este obligatoriu.");
    return errors;
  }, [
    state.productMode,
    state.productName,
    state.selectedCategory,
    state.selectedProductId,
    state.selectedSubcategory,
  ]);

  const handleProductNameChange = (value: string) => {
    actions.setProductName(value);
    if (!state.productSlugEdited) actions.setProductSlug(generateSlug(value));
  };

  const handleProductSlugChange = (value: string) => {
    actions.setProductSlug(value);
    actions.setProductSlugEdited(value.trim() !== "");
  };

  const showProductErrors = showValidationErrors && step2Errors.length > 0;
  const selectedProductInvalid =
    state.productMode === "existing" && showProductErrors && !state.selectedProductId;
  const categoryInvalid =
    state.productMode === "new" && showProductErrors && !state.selectedCategory;
  const subcategoryInvalid =
    state.productMode === "new" && showProductErrors && !state.selectedSubcategory;
  const nameInvalid =
    state.productMode === "new" && showProductErrors && !state.productName.trim();

  return (
    <div className="space-y-6">
      {showProductErrors && (
        <div
          role="alert"
          className="rounded-xl border-2 border-red-300 bg-red-50 p-4 text-red-800"
        >
          <p className={cn("mb-2 text-sm", "font-anton")}>
            Nu poti continua pana nu corectezi urmatoarele:
          </p>
          <ul className="list-disc pl-5 text-sm space-y-1">
            {step2Errors.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <button
          onClick={() => actions.setProductMode("new")}
          className={cn(
            "p-6 rounded-2xl border-2 transition-all duration-200 text-left",
            state.productMode === "new"
              ? "border-cinstit-brown bg-cinstit-main"
              : "border-cinstit-brown/30 bg-white hover:border-cinstit-brown/50",
          )}
        >
          <div className="flex items-center gap-3 mb-2">
            <Plus className="w-6 h-6 text-cinstit-brown" strokeWidth={2.5} />
            <span className={cn("text-lg text-cinstit-brown", "font-anton")}>
              Produs Nou
            </span>
          </div>
          <p className="text-cinstit-brown/70 text-sm font-medium">
            Creeaza un produs nou si adauga variante
          </p>
        </button>

        <button
          onClick={() => actions.setProductMode("existing")}
          className={cn(
            "p-6 rounded-2xl border-2 transition-all duration-200 text-left",
            state.productMode === "existing"
              ? "border-cinstit-brown bg-cinstit-main"
              : "border-cinstit-brown/30 bg-white hover:border-cinstit-brown/50",
          )}
        >
          <div className="flex items-center gap-3 mb-2">
            <Package className="w-6 h-6 text-cinstit-brown" strokeWidth={2.5} />
            <span className={cn("text-lg text-cinstit-brown", "font-anton")}>
              Produs Existent
            </span>
          </div>
          <p className="text-cinstit-brown/70 text-sm font-medium">
            Adauga variante la un produs existent
          </p>
        </button>
      </div>

      {state.productMode === "existing" && (
        <div className="bg-white rounded-2xl border-2 border-cinstit-brown/20 p-6">
          <label
            className={cn(
              "text-sm text-cinstit-brown mb-2 block",
              "font-anton",
            )}
          >
            Selecteaza Produsul
          </label>
          <div className="relative">
            <button
              onClick={() =>
                actions.setProductDropdownOpen(!state.productDropdownOpen)
              }
              className={cn(
                "w-full flex items-center justify-between px-4 py-3 border-2 rounded-xl bg-cinstit-secondary text-cinstit-brown font-medium transition-colors",
                selectedProductInvalid
                  ? "border-red-400"
                  : "border-cinstit-brown/30 hover:border-cinstit-brown/50",
              )}
            >
              <span>
                {state.selectedProductId
                  ? actions.getSelectedProduct()?.name
                  : "Alege un produs..."}
              </span>
              <ChevronDown
                className={cn(
                  "w-5 h-5 transition-transform",
                  state.productDropdownOpen && "rotate-180",
                )}
              />
            </button>
            {state.productDropdownOpen && (
              <div className="mt-2 bg-white border-2 border-cinstit-brown/20 rounded-xl shadow-lg max-h-60 overflow-y-auto">
                {data.existingProducts.map((product) => (
                  <button
                    key={product.id}
                    onClick={() => {
                      actions.setSelectedProductId(product.id);
                      actions.setProductDropdownOpen(false);
                    }}
                    className={cn(
                      "w-full px-4 py-3 text-left hover:bg-cinstit-highlight transition-colors first:rounded-t-xl last:rounded-b-xl",
                      state.selectedProductId === product.id &&
                        "bg-cinstit-main",
                    )}
                  >
                    <div className="font-bold text-cinstit-brown">
                      {product.name}
                    </div>
                    <div className="text-sm text-cinstit-brown/60">
                      {product.brand} • {product.subcategory}
                    </div>
                  </button>
                ))}
              </div>
            )}
            {selectedProductInvalid && (
              <p className="mt-2 text-sm text-red-600">
                Selectia produsului este obligatorie.
              </p>
            )}
          </div>
        </div>
      )}

      {state.productMode === "new" && (
        <div className="bg-white rounded-2xl border-2 border-cinstit-brown/20 p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label
                className={cn(
                  "text-sm text-cinstit-brown mb-2 block",
                  "font-anton",
                )}
              >
                Categorie *
              </label>
              <div className="relative">
                <button
                  onClick={() =>
                    actions.setCategoryDropdownOpen(!state.categoryDropdownOpen)
                  }
                  className={cn(
                    "w-full flex items-center justify-between px-4 py-3 border-2 rounded-xl bg-cinstit-secondary text-cinstit-brown font-medium transition-colors",
                    categoryInvalid
                      ? "border-red-400"
                      : "border-cinstit-brown/30 hover:border-cinstit-brown/50",
                  )}
                >
                  <span>
                    {state.selectedCategory
                      ? data.categories.find(
                          (c) => c.id === state.selectedCategory,
                        )?.name
                      : "Alege categoria..."}
                  </span>
                  <ChevronDown
                    className={cn(
                      "w-5 h-5 transition-transform",
                      state.categoryDropdownOpen && "rotate-180",
                    )}
                  />
                </button>
                {state.categoryDropdownOpen && (
                  <div className="absolute z-10 w-full mt-2 bg-white border-2 border-cinstit-brown/20 rounded-xl shadow-lg">
                    {data.categories.map((category) => (
                      <button
                        key={category.id}
                        onClick={() => {
                          actions.setSelectedCategory(category.id);
                          actions.setSelectedSubcategory("");
                          actions.setCategoryDropdownOpen(false);
                        }}
                        className={cn(
                          "w-full px-4 py-3 text-left hover:bg-cinstit-highlight transition-colors font-medium text-cinstit-brown first:rounded-t-xl last:rounded-b-xl",
                          state.selectedCategory === category.id &&
                            "bg-cinstit-main",
                        )}
                      >
                        {category.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              {categoryInvalid && (
                <p className="mt-2 text-sm text-red-600">
                  Categoria este obligatorie.
                </p>
              )}
            </div>

            <div>
              <label
                className={cn(
                  "text-sm text-cinstit-brown mb-2 block",
                  "font-anton",
                )}
              >
                Subcategorie *
              </label>
              <div className="relative">
                <button
                  onClick={() =>
                    state.selectedCategory &&
                    actions.setSubcategoryDropdownOpen(
                      !state.subcategoryDropdownOpen,
                    )
                  }
                  disabled={!state.selectedCategory}
                  className={cn(
                    "w-full flex items-center justify-between px-4 py-3 border-2 rounded-xl font-medium transition-colors",
                    subcategoryInvalid && "border-red-400",
                    state.selectedCategory
                      ? "border-cinstit-brown/30 bg-cinstit-secondary text-cinstit-brown hover:border-cinstit-brown/50"
                      : "border-cinstit-brown/10 bg-gray-100 text-gray-400 cursor-not-allowed",
                  )}
                >
                  <span>
                    {state.selectedSubcategory
                      ? data.subcategories[state.selectedCategory]?.find(
                          (s) => s.id === state.selectedSubcategory,
                        )?.name
                      : "Alege subcategoria..."}
                  </span>
                  <ChevronDown
                    className={cn(
                      "w-5 h-5 transition-transform",
                      state.subcategoryDropdownOpen && "rotate-180",
                    )}
                  />
                </button>
                {state.subcategoryDropdownOpen && state.selectedCategory && (
                  <div className="absolute z-10 w-full mt-2 bg-white border-2 border-cinstit-brown/20 rounded-xl shadow-lg">
                    {data.subcategories[state.selectedCategory]?.map((sub) => (
                      <button
                        key={sub.id}
                        onClick={() => {
                          actions.setSelectedSubcategory(sub.id);
                          actions.setSubcategoryDropdownOpen(false);
                        }}
                        className={cn(
                          "w-full px-4 py-3 text-left hover:bg-cinstit-highlight transition-colors font-medium text-cinstit-brown first:rounded-t-xl last:rounded-b-xl",
                          state.selectedSubcategory === sub.id &&
                            "bg-cinstit-main",
                        )}
                      >
                        {sub.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              {subcategoryInvalid && (
                <p className="mt-2 text-sm text-red-600">
                  Subcategoria este obligatorie.
                </p>
              )}
            </div>
          </div>

          <div>
            <label
              className={cn(
                "text-sm text-cinstit-brown mb-2 block",
                "font-anton",
              )}
            >
              Brand
            </label>
            <div className="relative">
              <button
                onClick={() =>
                  actions.setBrandDropdownOpen(!state.brandDropdownOpen)
                }
                className="w-full flex items-center justify-between px-4 py-3 border-2 border-cinstit-brown/30 rounded-xl bg-cinstit-secondary text-cinstit-brown font-medium hover:border-cinstit-brown/50 transition-colors"
              >
                <span>
                  {state.selectedBrand
                    ? state.brandOptions.find(
                        (b) => b.id === state.selectedBrand,
                      )?.name
                    : "Alege brandul (optional)..."}
                </span>
                <ChevronDown
                  className={cn(
                    "w-5 h-5 transition-transform",
                    state.brandDropdownOpen && "rotate-180",
                  )}
                />
              </button>
              {state.brandDropdownOpen && (
                <div className="absolute z-10 w-full mt-2 bg-white border-2 border-cinstit-brown/20 rounded-xl shadow-lg max-h-[70vh] overflow-y-auto">
                  <div className="p-3 border-b border-cinstit-brown/10">
                    <p
                      className={cn(
                        "text-xs uppercase tracking-wide font-bold text-cinstit-brown/60 mb-2",
                        "font-anton",
                      )}
                    >
                      Brand nou
                    </p>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        value={state.newBrandName}
                        onChange={(e) =>
                          actions.setNewBrandName(e.target.value)
                        }
                        placeholder="ex: JBL"
                        className="w-full sm:flex-1 px-3 py-2 rounded-xl border-2 border-cinstit-brown/20 focus:outline-none focus:border-cinstit-brown text-cinstit-brown"
                      />
                      <button
                        type="button"
                        className={cn(
                          "w-full sm:w-auto px-4 py-2 rounded-xl bg-cinstit-brown text-white font-bold whitespace-nowrap",
                          "font-anton",
                        )}
                        onClick={() => {
                          const trimmed = state.newBrandName.trim();
                          if (!trimmed) return;

                          const existing = state.brandOptions.find(
                            (b) =>
                              b.name.toLowerCase() === trimmed.toLowerCase(),
                          );
                          if (existing) {
                            actions.setSelectedBrand(existing.id);
                            actions.setNewBrandName("");
                            actions.setBrandDropdownOpen(false);
                            return;
                          }

                          const created = {
                            id: actions.nextId(),
                            name: trimmed,
                          };
                          actions.setBrandOptions((prev) => [...prev, created]);
                          actions.setSelectedBrand(created.id);
                          actions.setNewBrandName("");
                          actions.setBrandDropdownOpen(false);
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
                      actions.setSelectedBrand("");
                      actions.setBrandDropdownOpen(false);
                    }}
                    className="w-full px-4 py-3 text-left hover:bg-cinstit-highlight transition-colors font-medium text-cinstit-brown/50 first:rounded-t-xl"
                  >
                    Fara brand
                  </button>
                  {state.brandOptions.map((brand) => (
                    <button
                      key={brand.id}
                      onClick={() => {
                        actions.setSelectedBrand(brand.id);
                        actions.setBrandDropdownOpen(false);
                      }}
                      className={cn(
                        "w-full px-4 py-3 text-left hover:bg-cinstit-highlight transition-colors font-medium text-cinstit-brown last:rounded-b-xl",
                        state.selectedBrand === brand.id && "bg-cinstit-main",
                      )}
                    >
                      {brand.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div>
            <label
              className={cn(
                "text-sm text-cinstit-brown mb-2 block",
                "font-anton",
              )}
            >
              Nume Produs *
            </label>
            <input
              type="text"
              value={state.productName}
              onChange={(e) => handleProductNameChange(e.target.value)}
              placeholder="ex: iPhone 17 Pro Max"
              aria-invalid={nameInvalid}
              className={cn(
                "w-full px-4 py-3 border-2 rounded-xl bg-cinstit-secondary text-cinstit-brown font-medium placeholder:text-cinstit-brown/40 focus:outline-none transition-colors",
                nameInvalid
                  ? "border-red-400 focus:border-red-500"
                  : "border-cinstit-brown/30 focus:border-cinstit-brown",
              )}
            />
            {nameInvalid && (
              <p className="mt-2 text-sm text-red-600">
                Numele produsului este obligatoriu.
              </p>
            )}
          </div>

          <div>
            <label
              className={cn(
                "text-sm text-cinstit-brown mb-2 block",
                "font-anton",
              )}
            >
              Slug (URL)
            </label>
            <input
              type="text"
              value={state.productSlug}
              onChange={(e) => handleProductSlugChange(e.target.value)}
              placeholder="generat automat din nume"
              className="w-full px-4 py-3 border-2 border-cinstit-brown/30 rounded-xl bg-cinstit-secondary text-cinstit-brown font-medium placeholder:text-cinstit-brown/40 focus:outline-none focus:border-cinstit-brown transition-colors"
            />
            <p className="mt-2 text-xs text-cinstit-brown/60">
              {state.productSlugEdited
                ? "Slug editat manual (nu mai urmareste numele)."
                : "Slug generat automat din nume."}
            </p>
          </div>

          <div>
            <label
              className={cn(
                "text-sm text-cinstit-brown mb-2 block",
                "font-anton",
              )}
            >
              Descriere
            </label>
            <textarea
              value={state.productDescription}
              onChange={(e) => actions.setProductDescription(e.target.value)}
              placeholder="Descrierea produsului..."
              rows={4}
              className="w-full px-4 py-3 border-2 border-cinstit-brown/30 rounded-xl bg-cinstit-secondary text-cinstit-brown font-medium placeholder:text-cinstit-brown/40 focus:outline-none focus:border-cinstit-brown transition-colors resize-none"
            />
          </div>

          <div>
            <label
              className={cn(
                "text-sm text-cinstit-brown mb-2 block",
                "font-anton",
              )}
            >
              Meta Title (SEO)
            </label>
            <input
              type="text"
              value={state.productMetaTitle}
              onChange={(e) => actions.setProductMetaTitle(e.target.value)}
              placeholder="Titlu SEO pentru pagina produsului"
              className="w-full px-4 py-3 border-2 border-cinstit-brown/30 rounded-xl bg-cinstit-secondary text-cinstit-brown font-medium placeholder:text-cinstit-brown/40 focus:outline-none focus:border-cinstit-brown transition-colors"
            />
          </div>

          <div>
            <label
              className={cn(
                "text-sm text-cinstit-brown mb-2 block",
                "font-anton",
              )}
            >
              Meta Description (SEO)
            </label>
            <textarea
              value={state.productMetaDescription}
              onChange={(e) =>
                actions.setProductMetaDescription(e.target.value)
              }
              placeholder="Descriere SEO pentru pagina produsului..."
              rows={3}
              className="w-full px-4 py-3 border-2 border-cinstit-brown/30 rounded-xl bg-cinstit-secondary text-cinstit-brown font-medium placeholder:text-cinstit-brown/40 focus:outline-none focus:border-cinstit-brown transition-colors resize-none"
            />
          </div>
        </div>
      )}

      <div className="flex justify-end">
        <button
          onClick={() => {
            if (step2Errors.length > 0) {
              setShowValidationErrors(true);
              return;
            }

            actions.ensureVariantDefaults();
            actions.setCurrentStep(2);
          }}
          className={cn(
            "flex items-center gap-2 px-8 py-3 rounded-full font-bold transition-all duration-200",
            "font-anton",
            step2Errors.length === 0
              ? "bg-cinstit-brown text-cinstit-secondary hover:bg-cinstit-browndeschis"
              : "bg-gray-300 text-gray-700 hover:bg-gray-400",
          )}
        >
          Continua
          <ChevronRight className="w-5 h-5" strokeWidth={3} />
        </button>
      </div>
    </div>
  );
}
