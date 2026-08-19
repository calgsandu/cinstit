"use client";

import { useState } from "react";
import Image from "next/image";
import {
  Check,
  Eye,
  EyeOff,
  Filter,
  ListPlus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { AdminDropdown } from "@/components/admin/AdminDropdown";
import { uploadImageFile } from "@/lib/client/upload-image";
import { useCategories } from "@/features/admin-categories/context/CategoriesContext";
import { generateSlug } from "@/lib/utils/slug";
import { AccessibleDialog } from "@/components/admin/AccessibleDialog";
import {
  CategoryIconGlyph,
  extractLucideIconKeyFromDataUrl,
  getCategoryIconLabel,
} from "@/lib/icons/category-icons";
import { getAdminFieldError } from "@/lib/admin/validation";
import { getCloudinaryImageProps } from "@/lib/utils/cloudinary-image";

const CATEGORY_NAME_MAX_LENGTH = 255;
const CATEGORY_SLUG_MAX_LENGTH = 255;
const CATEGORY_META_TITLE_MAX_LENGTH = 255;
const CATEGORY_META_DESCRIPTION_MAX_LENGTH = 500;
const CATEGORY_ATTRIBUTE_NAME_MAX_LENGTH = 100;
const CATEGORY_ATTRIBUTE_VALUE_LABEL_MAX_LENGTH = 120;
const CATEGORY_ATTRIBUTE_VALUE_MAX_LENGTH = 100;

const getFieldClassName = (error?: string | null) =>
  cn(
    "w-full px-4 py-3 border-2 rounded-xl bg-white text-cinstit-brown font-medium placeholder:text-cinstit-brown/40 focus:outline-none transition-colors",
    error
      ? "border-red-400 focus:border-red-500"
      : "border-cinstit-brown/30 focus:border-cinstit-brown",
  );

type CategoriesModalsProps = {
  titleClassName: string;
};

export function CategoriesModals({ titleClassName }: CategoriesModalsProps) {
  const [isUploadingCategoryImage, setUploadingCategoryImage] = useState(false);
  const [categoryImageError, setCategoryImageError] = useState<string | null>(
    null,
  );
  const {
    modalType,
    editMode,
    categoryForm,
    setCategoryForm,
    subcategoryForm,
    setSubcategoryForm,
    categoryFieldErrors,
    subcategoryFieldErrors,
    newAttributeFieldErrors,
    attributeSearch,
    setAttributeSearch,
    selectedAttributes,
    filteredAttributesList,
    attributes,
    newAttributeForm,
    setNewAttributeForm,
    customAttributeIds,
    isNewAttributeReady,
    newAttributeValueError,
    getSelectedSubcategory,
    getSelectedCategory,
    closeModal,
    handleCategoryNameChange,
    handleCategorySlugChange,
    handleSubcategoryNameChange,
    handleSubcategorySlugChange,
    handleAttributeNameChange,
    handleNewAttributeSlugChange,
    handleNewAttributeValueLabelInput,
    handleNewAttributeValueInput,
    addNewAttributeValue,
    removeNewAttributeValue,
    toggleNewAttributeFlag,
    handleCreateAttribute,
    handleRemoveCustomAttribute,
    toggleAttribute,
    handleSaveCategory,
    handleSaveSubcategory,
    handleSaveAttributes,
    isActionPending,
  } = useCategories();

  if (!modalType) return null;

  const isCreatingAttribute = isActionPending("createAttribute");
  const isSavingCategory = isActionPending("saveCategory");
  const isSavingSubcategory = isActionPending("saveSubcategory");
  const isSavingAttributes = isActionPending("saveAttributes");
  const modalTitle =
    modalType === "category"
      ? editMode
        ? "Editeaza Categoria"
        : "Adauga Categorie"
      : modalType === "subcategory"
        ? editMode
          ? "Editeaza Subcategoria"
          : "Adauga Subcategorie"
        : "Gestioneaza Atribute";

  const categoryNameError = getAdminFieldError(categoryFieldErrors, "name");
  const categorySlugError = getAdminFieldError(categoryFieldErrors, "slug");
  const categoryMetaTitleError = getAdminFieldError(
    categoryFieldErrors,
    "metaTitle",
  );
  const categoryMetaDescriptionError = getAdminFieldError(
    categoryFieldErrors,
    "metaDescription",
  );
  const subcategoryNameError = getAdminFieldError(
    subcategoryFieldErrors,
    "name",
  );
  const subcategorySlugError = getAdminFieldError(
    subcategoryFieldErrors,
    "slug",
  );
  const subcategoryMetaTitleError = getAdminFieldError(
    subcategoryFieldErrors,
    "metaTitle",
  );
  const subcategoryMetaDescriptionError = getAdminFieldError(
    subcategoryFieldErrors,
    "metaDescription",
  );
  const newAttributeNameError = getAdminFieldError(
    newAttributeFieldErrors,
    "name",
  );
  const newAttributeSlugError = getAdminFieldError(
    newAttributeFieldErrors,
    "slug",
  );
  const categoryPreviewImage = categoryForm.image
    ? getCloudinaryImageProps(categoryForm.image, "adminPreview")
    : null;

  return (
    <AccessibleDialog
      title={modalTitle}
      onClose={closeModal}
      titleClassName={cn("text-xl text-cinstit-brown", titleClassName)}
    >
        <div className="p-6 space-y-4">
          {modalType === "category" && (
            <>
              <div>
                <label
                  className={cn(
                    "text-sm text-cinstit-brown mb-2 block",
                    titleClassName,
                  )}
                >
                  Nume Categorie *
                </label>
                <input
                  type="text"
                  value={categoryForm.name}
                  onChange={(event) =>
                    handleCategoryNameChange(event.target.value)
                  }
                  placeholder="ex: Electronice"
                  className={getFieldClassName(categoryNameError)}
                />
                <div className="mt-2 flex items-center justify-between gap-3 text-xs text-cinstit-browndeschis/68">
                  <span>Numele categoriei este obligatoriu.</span>
                  <span>{categoryForm.name.length}/{CATEGORY_NAME_MAX_LENGTH}</span>
                </div>
                {categoryNameError ? (
                  <p className="mt-2 text-sm text-red-600">{categoryNameError}</p>
                ) : null}
              </div>

              <div className="space-y-3 rounded-xl border border-cinstit-brown/20 p-3 bg-cinstit-highlight/30">
                <label
                  className={cn(
                    "text-xs text-cinstit-brown/70 block",
                    titleClassName,
                  )}
                >
                  Sau incarca imagine din calculator
                </label>
                <input
                  type="file"
                  accept="image/*"
                  className="w-full px-3 py-2 border-2 border-dashed border-cinstit-brown/30 rounded-xl bg-white text-cinstit-brown text-sm"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (!file) return;

                    setCategoryImageError(null);
                    setUploadingCategoryImage(true);

                    void (async () => {
                      try {
                        const { url } = await uploadImageFile(file, {
                          folder: "e-cinstit/categories",
                        });
                        setCategoryForm((prev) => ({
                          ...prev,
                          image: url,
                        }));
                      } catch (error) {
                        setCategoryImageError(
                          error instanceof Error
                            ? error.message
                            : "Nu s-a putut incarca imaginea.",
                        );
                      } finally {
                        setUploadingCategoryImage(false);
                      }
                    })();
                  }}
                />
                {isUploadingCategoryImage && (
                  <p className="text-xs text-cinstit-brown/70">
                    Upload in Cloudinary...
                  </p>
                )}
                {categoryImageError && (
                  <p className="text-xs text-red-500">{categoryImageError}</p>
                )}
                {categoryForm.image && (
                  <div className="rounded-xl overflow-hidden border border-cinstit-brown/20 bg-white p-2">
                    <div className="relative h-56 w-full md:h-72">
                      <Image
                        src={categoryPreviewImage?.src ?? categoryForm.image}
                        alt="Preview categorie"
                        fill
                        sizes="(max-width: 768px) 100vw, 720px"
                        className="rounded-lg object-contain object-center"
                        unoptimized={categoryPreviewImage?.unoptimized ?? false}
                      />
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label
                  className={cn(
                    "text-sm text-cinstit-brown mb-2 block",
                    titleClassName,
                  )}
                >
                  Slug (URL)
                </label>
                <input
                  type="text"
                  value={categoryForm.slug}
                  onChange={(event) =>
                    handleCategorySlugChange(event.target.value)
                  }
                  placeholder="generat automat din nume"
                  className={cn(getFieldClassName(categorySlugError), "font-mono")}
                />
                <div className="mt-2 flex items-center justify-between gap-3 text-xs text-cinstit-browndeschis/68">
                  <span>Slug-ul este normalizat automat.</span>
                  <span>{categoryForm.slug.length}/{CATEGORY_SLUG_MAX_LENGTH}</span>
                </div>
                {categorySlugError ? (
                  <p className="mt-2 text-sm text-red-600">{categorySlugError}</p>
                ) : null}
              </div>

              <div>
                <label
                  className={cn(
                    "text-sm text-cinstit-brown mb-2 block",
                    titleClassName,
                  )}
                >
                  Icon (Lucide)
                </label>
                <div className="rounded-2xl border border-cinstit-brown/20 bg-cinstit-highlight/30 p-3">
                  <div className="mb-3 flex items-center gap-3 rounded-xl border border-cinstit-brown/15 bg-white px-4 py-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-cinstit-main/20 text-cinstit-brown">
                      <CategoryIconGlyph
                        icon={categoryForm.icon}
                        className="h-6 w-6"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-cinstit-brown">
                        {getCategoryIconLabel(categoryForm.icon)}
                      </p>
                      <p className="text-xs text-cinstit-brown/60">
                        Lipeste un `data:image/svg+xml;base64,...` generat dintr-un icon Lucide.
                      </p>
                    </div>
                  </div>

                  <textarea
                    value={categoryForm.icon}
                    onChange={(event) =>
                      setCategoryForm((prev) => ({
                        ...prev,
                        icon: event.target.value,
                      }))
                    }
                    rows={4}
                    placeholder="data:image/svg+xml;base64,PHN2ZyB4bWxucz0i..."
                    className="w-full resize-y rounded-xl border-2 border-cinstit-brown/30 bg-white px-4 py-3 font-mono text-sm text-cinstit-brown placeholder:text-cinstit-brown/35 focus:outline-none focus:border-cinstit-brown transition-colors"
                  />
                  <p className="mt-2 text-xs text-cinstit-brown/65">
                    {extractLucideIconKeyFromDataUrl(categoryForm.icon)
                      ? `Icon detectat: ${extractLucideIconKeyFromDataUrl(categoryForm.icon)}`
                      : categoryForm.icon.trim()
                        ? "Nu s-a detectat un icon Lucide valid in SVG-ul introdus."
                        : "La salvare, data URL-ul este convertit automat in cheia Lucide."}
                  </p>
                </div>
              </div>

              <div>
                <label
                  className={cn(
                    "text-sm text-cinstit-brown mb-2 block",
                    titleClassName,
                  )}
                >
                  URL Imagine
                </label>
                <input
                  type="text"
                  value={categoryForm.image}
                  onChange={(event) =>
                    setCategoryForm((prev) => ({
                      ...prev,
                      image: event.target.value,
                    }))
                  }
                  placeholder="https://..."
                  className="w-full px-4 py-3 border-2 border-cinstit-brown/30 rounded-xl bg-white text-cinstit-brown font-medium placeholder:text-cinstit-brown/40 focus:outline-none focus:border-cinstit-brown transition-colors"
                />
              </div>

              <div>
                <label
                  className={cn(
                    "text-sm text-cinstit-brown mb-2 block",
                    titleClassName,
                  )}
                >
                  Meta Title (SEO)
                </label>
                <input
                  type="text"
                  value={categoryForm.metaTitle}
                  onChange={(event) =>
                    setCategoryForm((prev) => ({
                      ...prev,
                      metaTitle: event.target.value,
                    }))
                  }
                  placeholder="Titlu pentru motoare de cautare"
                  className={getFieldClassName(categoryMetaTitleError)}
                />
                <div className="mt-2 flex items-center justify-between gap-3 text-xs text-cinstit-browndeschis/68">
                  <span>Optional.</span>
                  <span>{categoryForm.metaTitle.length}/{CATEGORY_META_TITLE_MAX_LENGTH}</span>
                </div>
                {categoryMetaTitleError ? (
                  <p className="mt-2 text-sm text-red-600">{categoryMetaTitleError}</p>
                ) : null}
              </div>

              <div>
                <label
                  className={cn(
                    "text-sm text-cinstit-brown mb-2 block",
                    titleClassName,
                  )}
                >
                  Meta Description (SEO)
                </label>
                <textarea
                  value={categoryForm.metaDescription}
                  onChange={(event) =>
                    setCategoryForm((prev) => ({
                      ...prev,
                      metaDescription: event.target.value,
                    }))
                  }
                  placeholder="Descriere pentru motoare de cautare"
                  rows={3}
                  className={cn(
                    getFieldClassName(categoryMetaDescriptionError),
                    "resize-none",
                  )}
                />
                <div className="mt-2 flex items-center justify-between gap-3 text-xs text-cinstit-browndeschis/68">
                  <span>Optional.</span>
                  <span>
                    {categoryForm.metaDescription.length}/{CATEGORY_META_DESCRIPTION_MAX_LENGTH}
                  </span>
                </div>
                {categoryMetaDescriptionError ? (
                  <p className="mt-2 text-sm text-red-600">
                    {categoryMetaDescriptionError}
                  </p>
                ) : null}
              </div>

              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-cinstit-brown/12 p-3">
                <input
                  type="checkbox"
                  checked={categoryForm.showOnHome}
                  onChange={(event) =>
                    setCategoryForm((prev) => ({
                      ...prev,
                      showOnHome: event.target.checked,
                    }))
                  }
                  className="mt-0.5 h-4 w-4 accent-cinstit-brown"
                />
                <span className="min-w-0">
                  <span
                    className={cn("block text-sm text-cinstit-brown", titleClassName)}
                  >
                    Afiseaza pe home
                  </span>
                  <span className="mt-1 block text-xs text-cinstit-browndeschis/68">
                    Adauga un carusel cu ultimele produse din categorie pe pagina
                    principala. Ordinea randurilor urmeaza ordinea categoriilor.
                  </span>
                </span>
              </label>
            </>
          )}

          {modalType === "subcategory" && (
            <>
              <div className="bg-cinstit-highlight/50 rounded-xl p-3 mb-2">
                <p className="text-sm text-cinstit-brown">
                  <span className="font-bold">Categorie parinte:</span>{" "}
                  {getSelectedCategory()?.name}
                </p>
              </div>

              <div>
                <label
                  className={cn(
                    "text-sm text-cinstit-brown mb-2 block",
                    titleClassName,
                  )}
                >
                  Nume Subcategorie *
                </label>
                <input
                  type="text"
                  value={subcategoryForm.name}
                  onChange={(event) =>
                    handleSubcategoryNameChange(event.target.value)
                  }
                  placeholder="ex: Telefoane"
                  className={getFieldClassName(subcategoryNameError)}
                />
                <div className="mt-2 flex items-center justify-between gap-3 text-xs text-cinstit-browndeschis/68">
                  <span>Numele subcategoriei este obligatoriu.</span>
                  <span>{subcategoryForm.name.length}/{CATEGORY_NAME_MAX_LENGTH}</span>
                </div>
                {subcategoryNameError ? (
                  <p className="mt-2 text-sm text-red-600">{subcategoryNameError}</p>
                ) : null}
              </div>

              <div>
                <label
                  className={cn(
                    "text-sm text-cinstit-brown mb-2 block",
                    titleClassName,
                  )}
                >
                  Slug (URL)
                </label>
                <input
                  type="text"
                  value={subcategoryForm.slug}
                  onChange={(event) =>
                    handleSubcategorySlugChange(event.target.value)
                  }
                  placeholder="generat automat din nume"
                  className={cn(
                    getFieldClassName(subcategorySlugError),
                    "font-mono",
                  )}
                />
                <div className="mt-2 flex items-center justify-between gap-3 text-xs text-cinstit-browndeschis/68">
                  <span>Slug-ul este normalizat automat.</span>
                  <span>{subcategoryForm.slug.length}/{CATEGORY_SLUG_MAX_LENGTH}</span>
                </div>
                {subcategorySlugError ? (
                  <p className="mt-2 text-sm text-red-600">{subcategorySlugError}</p>
                ) : null}
              </div>

              <div>
                <label
                  className={cn(
                    "text-sm text-cinstit-brown mb-2 block",
                    titleClassName,
                  )}
                >
                  Meta Title (SEO)
                </label>
                <input
                  type="text"
                  value={subcategoryForm.metaTitle}
                  onChange={(event) =>
                    setSubcategoryForm((prev) => ({
                      ...prev,
                      metaTitle: event.target.value,
                    }))
                  }
                  placeholder="Titlu pentru motoare de cautare"
                  className={getFieldClassName(subcategoryMetaTitleError)}
                />
                <div className="mt-2 flex items-center justify-between gap-3 text-xs text-cinstit-browndeschis/68">
                  <span>Optional.</span>
                  <span>{subcategoryForm.metaTitle.length}/{CATEGORY_META_TITLE_MAX_LENGTH}</span>
                </div>
                {subcategoryMetaTitleError ? (
                  <p className="mt-2 text-sm text-red-600">
                    {subcategoryMetaTitleError}
                  </p>
                ) : null}
              </div>

              <div>
                <label
                  className={cn(
                    "text-sm text-cinstit-brown mb-2 block",
                    titleClassName,
                  )}
                >
                  Meta Description (SEO)
                </label>
                <textarea
                  value={subcategoryForm.metaDescription}
                  onChange={(event) =>
                    setSubcategoryForm((prev) => ({
                      ...prev,
                      metaDescription: event.target.value,
                    }))
                  }
                  placeholder="Descriere pentru motoare de cautare"
                  rows={3}
                  className={cn(
                    getFieldClassName(subcategoryMetaDescriptionError),
                    "resize-none",
                  )}
                />
                <div className="mt-2 flex items-center justify-between gap-3 text-xs text-cinstit-browndeschis/68">
                  <span>Optional.</span>
                  <span>
                    {subcategoryForm.metaDescription.length}/{CATEGORY_META_DESCRIPTION_MAX_LENGTH}
                  </span>
                </div>
                {subcategoryMetaDescriptionError ? (
                  <p className="mt-2 text-sm text-red-600">
                    {subcategoryMetaDescriptionError}
                  </p>
                ) : null}
              </div>
            </>
          )}

          {modalType === "attributes" && (
            <>
              <div className="bg-cinstit-highlight/50 rounded-xl p-3 mb-2">
                <p className="text-sm text-cinstit-brown">
                  <span className="font-bold">Subcategorie:</span>{" "}
                  {getSelectedSubcategory()?.name}
                </p>
                <p className="text-xs text-cinstit-brown/60 mt-1">
                  Selecteaza atributele disponibile pentru produsele din aceasta
                  subcategorie
                </p>
              </div>

              <div className="space-y-2">
                <div className="relative">
                  <Search className="w-4 h-4 text-cinstit-brown/40 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={attributeSearch}
                    onChange={(event) => setAttributeSearch(event.target.value)}
                    placeholder="Cauta atribut"
                    className="w-full pl-9 pr-3 py-2 rounded-lg border border-cinstit-brown/20 text-sm text-cinstit-brown bg-white focus:outline-none focus:border-cinstit-brown/60"
                  />
                </div>

                <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
                  {filteredAttributesList.length === 0 && (
                    <div className="text-center text-sm text-cinstit-brown/50 py-8 bg-white rounded-xl border border-dashed border-cinstit-brown/20">
                      Nu exista atribute care sa corespunda cautarii
                    </div>
                  )}

                  {filteredAttributesList.map((attr) => {
                    const isSelected = selectedAttributes.includes(attr.id);
                    return (
                      <button
                        key={attr.id}
                        onClick={() => toggleAttribute(attr.id)}
                        className={cn(
                          "w-full flex items-center justify-between px-4 py-3 rounded-xl border-2 transition-all",
                          isSelected
                            ? "border-cinstit-brown bg-cinstit-main"
                            : "border-cinstit-brown/20 bg-white hover:border-cinstit-brown/40",
                        )}
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={cn(
                              "w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all",
                              isSelected
                                ? "border-cinstit-brown bg-cinstit-brown"
                                : "border-cinstit-brown/30",
                            )}
                          >
                            {isSelected && (
                              <Check
                                className="w-4 h-4 text-cinstit-secondary"
                                strokeWidth={3}
                              />
                            )}
                          </div>
                          <div className="text-left">
                            <p className="font-bold text-cinstit-brown">
                              {attr.name}
                            </p>
                            <p className="text-xs text-cinstit-brown/60">
                              {attr.values.length} valori •{" "}
                              {attr.isFilterable && "Filtrabil"}{" "}
                              {attr.isVisible && "• Vizibil"}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {attr.isFilterable && (
                            <Filter className="w-4 h-4 text-cinstit-brown/50" />
                          )}
                          {attr.isVisible ? (
                            <Eye className="w-4 h-4 text-cinstit-brown/50" />
                          ) : (
                            <EyeOff className="w-4 h-4 text-cinstit-brown/30" />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {selectedAttributes.length > 0 && (
                <div className="mt-4 p-3 bg-white rounded-xl border border-cinstit-brown/20">
                  <p className="text-sm font-bold text-cinstit-brown mb-2">
                    Atribute selectate ({selectedAttributes.length}):
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {selectedAttributes.map((attrId) => {
                      const attr = attributes.find(
                        (item) => item.id === attrId,
                      );
                      return attr ? (
                        <span
                          key={attrId}
                          className="px-3 py-1 bg-cinstit-main text-cinstit-brown text-sm font-medium rounded-full"
                        >
                          {attr.name}
                        </span>
                      ) : null;
                    })}
                  </div>
                </div>
              )}

              <div className="pt-4 border-t border-cinstit-brown/20 space-y-4">
                <div className="flex items-center gap-2">
                  <ListPlus className="w-4 h-4 text-cinstit-brown" />
                  <p className="font-bold text-cinstit-brown text-sm">
                    Adauga un atribut nou pentru aceasta subcategorie
                  </p>
                </div>

                <div className="space-y-3">
                  <div>
                    <label
                      className={cn(
                        "text-xs text-cinstit-brown/70 mb-1 block",
                        titleClassName,
                      )}
                    >
                      Nume atribut
                    </label>
                    <input
                      type="text"
                      value={newAttributeForm.name}
                      onChange={(event) =>
                        handleAttributeNameChange(event.target.value)
                      }
                      placeholder="ex: Lungime"
                      className={cn(
                        "w-full px-3 py-2 rounded-lg border bg-white text-sm text-cinstit-brown focus:outline-none",
                        newAttributeNameError
                          ? "border-red-400 focus:border-red-500"
                          : "border-cinstit-brown/30 focus:border-cinstit-brown",
                      )}
                    />
                    <div className="mt-1 flex items-center justify-between gap-3 text-[11px] text-cinstit-browndeschis/68">
                      <span>Obligatoriu.</span>
                      <span>
                        {newAttributeForm.name.length}/{CATEGORY_ATTRIBUTE_NAME_MAX_LENGTH}
                      </span>
                    </div>
                    {newAttributeNameError ? (
                      <p className="mt-1 text-xs text-red-600">
                        {newAttributeNameError}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <label
                      className={cn(
                        "text-xs text-cinstit-brown/70 mb-1 block",
                        titleClassName,
                      )}
                    >
                      Slug (generat automat)
                    </label>
                    <input
                      type="text"
                      value={newAttributeForm.slug}
                      onChange={(event) =>
                        handleNewAttributeSlugChange(event.target.value)
                      }
                      className={cn(
                        "w-full px-3 py-2 rounded-lg border bg-white text-sm text-cinstit-brown focus:outline-none font-mono",
                        newAttributeSlugError
                          ? "border-red-400 focus:border-red-500"
                          : "border-cinstit-brown/30 focus:border-cinstit-brown",
                      )}
                    />
                    <div className="mt-1 flex items-center justify-between gap-3 text-[11px] text-cinstit-browndeschis/68">
                      <span>Generat automat, dar poate fi editat.</span>
                      <span>
                        {newAttributeForm.slug.length}/{CATEGORY_ATTRIBUTE_NAME_MAX_LENGTH}
                      </span>
                    </div>
                    {newAttributeSlugError ? (
                      <p className="mt-1 text-xs text-red-600">
                        {newAttributeSlugError}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <label
                      className={cn(
                        "text-xs text-cinstit-brown/70 mb-1 block",
                        titleClassName,
                      )}
                    >
                      Tip valoare
                    </label>
                    <AdminDropdown
                      value={newAttributeForm.valueType}
                      onChange={(value) =>
                        setNewAttributeForm((prev) => ({
                          ...prev,
                          valueType: value as
                            | "text"
                            | "color"
                            | "number"
                            | "boolean",
                        }))
                      }
                      options={[
                        { value: "text", label: "Text" },
                        { value: "color", label: "Color (HEX)" },
                        { value: "number", label: "Number" },
                        { value: "boolean", label: "Boolean" },
                      ]}
                      buttonClassName="w-full px-3 py-2 rounded-lg border border-cinstit-brown/30 bg-white text-sm"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => toggleNewAttributeFlag("isFilterable")}
                      className={cn(
                        "px-3 py-2 rounded-xl border text-sm font-semibold transition-colors",
                        newAttributeForm.isFilterable
                          ? "border-cinstit-brown bg-cinstit-main text-cinstit-brown"
                          : "border-cinstit-brown/30 text-cinstit-brown",
                      )}
                    >
                      Filtrabil
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleNewAttributeFlag("isVisible")}
                      className={cn(
                        "px-3 py-2 rounded-xl border text-sm font-semibold transition-colors",
                        newAttributeForm.isVisible
                          ? "border-cinstit-brown bg-cinstit-main text-cinstit-brown"
                          : "border-cinstit-brown/30 text-cinstit-brown",
                      )}
                    >
                      Vizibil pe pagina
                    </button>
                  </div>

                  <div>
                    <label
                      className={cn(
                        "text-xs text-cinstit-brown/70 mb-1 block",
                        titleClassName,
                      )}
                    >
                      Valori atribut
                    </label>
                    <div className="grid grid-cols-1 md:grid-cols-[1fr_1fr_auto] gap-2">
                      <input
                        type="text"
                        value={newAttributeForm.valueLabelInput}
                        onChange={(event) =>
                          handleNewAttributeValueLabelInput(event.target.value)
                        }
                        placeholder="Nume valoare (ex: Mediu)"
                        className="px-3 py-2 rounded-lg border border-cinstit-brown/30 bg-white text-sm text-cinstit-brown focus:outline-none focus:border-cinstit-brown"
                        maxLength={CATEGORY_ATTRIBUTE_VALUE_LABEL_MAX_LENGTH}
                      />
                      <input
                        type="text"
                        value={newAttributeForm.valueInput}
                        onChange={(event) =>
                          handleNewAttributeValueInput(event.target.value)
                        }
                        placeholder={
                          newAttributeForm.valueType === "color"
                            ? "Valoare (ex: #FF6600)"
                            : newAttributeForm.valueType === "number"
                              ? "Valoare (ex: 50)"
                              : newAttributeForm.valueType === "boolean"
                                ? "Valoare (ex: true)"
                                : "Valoare (ex: 50 cm)"
                        }
                        className="px-3 py-2 rounded-lg border border-cinstit-brown/30 bg-white text-sm text-cinstit-brown focus:outline-none focus:border-cinstit-brown"
                        maxLength={CATEGORY_ATTRIBUTE_VALUE_MAX_LENGTH}
                      />
                      <button
                        type="button"
                        onClick={addNewAttributeValue}
                        className="px-3 py-2 rounded-lg bg-cinstit-brown text-cinstit-secondary text-sm font-bold disabled:opacity-50"
                        disabled={
                          !newAttributeForm.valueLabelInput.trim() ||
                          !newAttributeForm.valueInput.trim()
                        }
                      >
                        Adauga
                      </button>
                    </div>
                    <p className="mt-1 text-[11px] text-cinstit-brown/60">
                      Slug automat:{" "}
                      <span className="font-mono">
                        {generateSlug(newAttributeForm.valueLabelInput.trim(), 100) ||
                          generateSlug(newAttributeForm.valueInput.trim(), 100) ||
                          "—"}
                      </span>
                    </p>
                    <div className="mt-1 flex items-center justify-between gap-3 text-[11px] text-cinstit-browndeschis/68">
                      <span>Eticheta si valoarea concreta se salveaza separat.</span>
                      <span>
                        {newAttributeForm.valueLabelInput.length}/{CATEGORY_ATTRIBUTE_VALUE_LABEL_MAX_LENGTH}
                        {" • "}
                        {newAttributeForm.valueInput.length}/{CATEGORY_ATTRIBUTE_VALUE_MAX_LENGTH}
                      </span>
                    </div>
                    {newAttributeForm.values.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-2">
                        {newAttributeForm.values.map((val) => (
                          <span
                            key={val.id}
                            className="flex items-center gap-2 px-3 py-1 bg-cinstit-highlight rounded-full text-xs text-cinstit-brown"
                          >
                            <span>
                              {val.label} • {val.value}
                            </span>
                            <span className="font-mono text-cinstit-brown/70">
                              /{val.slug}
                            </span>
                            <button
                              type="button"
                              onClick={() => removeNewAttributeValue(val.id)}
                              className="text-cinstit-brown/70 hover:text-cinstit-brown"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                    {newAttributeValueError && (
                      <p className="mt-2 text-xs text-red-600">
                        {newAttributeValueError}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleCreateAttribute}
                    disabled={!isNewAttributeReady || isCreatingAttribute}
                    className={cn(
                      "w-full py-2 rounded-xl font-bold text-sm transition-colors",
                      isNewAttributeReady && !isCreatingAttribute
                        ? "bg-cinstit-brown text-cinstit-secondary hover:bg-cinstit-browndeschis"
                        : "bg-gray-200 text-gray-500 cursor-not-allowed",
                    )}
                  >
                    Salveaza atributul si asociaza-l
                  </button>
                </div>

                {customAttributeIds.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs text-cinstit-brown/60 font-semibold">
                      Atribute create in aceasta sesiune
                    </p>
                    {customAttributeIds.map((attrId) => {
                      const attr = attributes.find(
                        (item) => item.id === attrId,
                      );
                      if (!attr) return null;

                      return (
                        <div
                          key={attrId}
                          className="flex items-center justify-between px-3 py-2 rounded-lg border border-cinstit-brown/20 bg-white text-sm"
                        >
                          <div>
                            <p className="font-semibold text-cinstit-brown">
                              {attr.name}
                            </p>
                            <p className="text-xs text-cinstit-brown/60">
                              {attr.values.length} valori •{" "}
                              {attr.isFilterable ? "Filtrabil" : "Static"}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveCustomAttribute(attrId)}
                            disabled={isActionPending(
                              "removeCustomAttribute",
                              attrId,
                            )}
                            className="p-2 rounded-full text-red-500 hover:bg-red-50 disabled:opacity-50 disabled:cursor-not-allowed"
                            title="Sterge atributul personalizat"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        <div className="flex justify-end gap-3 px-6 py-4 border-t-2 border-cinstit-brown/20 sticky bottom-0 bg-cinstit-secondary rounded-b-3xl">
          <button
            onClick={closeModal}
            className={cn(
              "px-6 py-2.5 rounded-full font-bold bg-cinstit-highlight text-cinstit-brown hover:bg-cinstit-main transition-colors",
              titleClassName,
            )}
          >
            Anuleaza
          </button>
          <button
            onClick={() => {
              if (modalType === "category") handleSaveCategory();
              else if (modalType === "subcategory") handleSaveSubcategory();
              else if (modalType === "attributes") handleSaveAttributes();
            }}
            disabled={
              isSavingCategory ||
              isSavingSubcategory ||
              isSavingAttributes ||
              (modalType === "category" && isUploadingCategoryImage) ||
              (modalType === "category" && !categoryForm.name.trim()) ||
              (modalType === "subcategory" && !subcategoryForm.name.trim())
            }
            className={cn(
              "px-6 py-2.5 rounded-full font-bold transition-colors",
              titleClassName,
              isSavingCategory ||
                isSavingSubcategory ||
                isSavingAttributes ||
                (modalType === "category" &&
                (isUploadingCategoryImage || !categoryForm.name.trim())) ||
                (modalType === "subcategory" && !subcategoryForm.name.trim())
                ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                : "bg-cinstit-brown text-cinstit-secondary hover:bg-cinstit-browndeschis",
            )}
          >
            {modalType === "attributes"
              ? "Salveaza atributele"
              : editMode
                ? "Salveaza Modificarile"
                : "Adauga"}
          </button>
        </div>
    </AccessibleDialog>
  );
}
