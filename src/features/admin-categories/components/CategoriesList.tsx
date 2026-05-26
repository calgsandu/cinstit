"use client";

import Image from "next/image";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  Edit3,
  FolderTree,
  Layers,
  Plus,
  RotateCcw,
  Settings2,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  CategoryIconGlyph,
  getCategoryIconLabel,
} from "@/lib/icons/category-icons";
import { getCloudinaryImageProps } from "@/lib/utils/cloudinary-image";
import type {
  Category,
  Subcategory,
} from "@/features/catalog";
import { useCategories } from "@/features/admin-categories/context/CategoriesContext";

const IMAGE_BLUR_PLACEHOLDER =
  "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==";

type CategoriesListProps = {
  titleClassName: string;
};

export function CategoriesList({ titleClassName }: CategoriesListProps) {
  const { filteredCategories } = useCategories();

  return (
    <div className="flex-1 overflow-y-auto space-y-4">
      {filteredCategories.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-cinstit-brown/50">
          <FolderTree className="w-16 h-16 mb-4" />
          <p className="text-lg font-medium">Nu exista categorii</p>
          <p className="text-sm">Adauga prima categorie pentru a incepe</p>
        </div>
      ) : (
        filteredCategories.map((category) => (
          <CategoryCard
            key={category.id}
            category={category}
            titleClassName={titleClassName}
          />
        ))
      )}
    </div>
  );
}

type CategoryCardProps = {
  category: Category;
  titleClassName: string;
};

function CategoryCard({ category, titleClassName }: CategoryCardProps) {
  const {
    categories,
    pagination,
    searchTerm,
    expandedCategories,
    toggleCategory,
    openAddSubcategoryModal,
    openEditCategoryModal,
    handleDeleteCategory,
    handleRestoreCategory,
    handleHardDeleteCategory,
    moveCategory,
    isActionPending,
  } = useCategories();

  const pageIndex = categories.findIndex((cat) => cat.id === category.id);
  const globalIndex =
    pageIndex >= 0 ? (pagination.page - 1) * pagination.pageSize + pageIndex : -1;
  const isFiltering = searchTerm.trim().length > 0;
  const isReorderPending = isActionPending("reorderCategories", category.id);
  const canMoveUp =
    !isFiltering && globalIndex > 0 && !isReorderPending;
  const canMoveDown =
    !isFiltering &&
    globalIndex >= 0 &&
    globalIndex < pagination.totalItems - 1 &&
    !isReorderPending;
  const isExpanded = expandedCategories.includes(category.id);
  const isActive = category.isActive !== false;
  const totalProducts = category.subcategories.reduce(
    (acc, sub) => acc + sub.productCount,
    0,
  );
  const isDeletingCategory = isActionPending("deleteCategory", category.id);
  const isRestoringCategory = isActionPending("restoreCategory", category.id);
  const isHardDeletingCategory = isActionPending(
    "hardDeleteCategory",
    category.id,
  );
  const categoryImage = category.image
    ? getCloudinaryImageProps(category.image, "adminThumb")
    : null;

  return (
    <div
      className={cn(
        "bg-white rounded-2xl border-2 border-cinstit-brown/20 overflow-hidden",
        !isActive && "opacity-80 grayscale-[0.35]",
      )}
    >
      <div
        className={cn(
          "flex flex-col md:flex-row md:items-center md:justify-between gap-4 px-4 md:px-6 py-4 transition-colors",
          isExpanded
            ? "bg-cinstit-brown text-cinstit-secondary"
            : isActive
              ? "bg-white hover:bg-cinstit-highlight"
              : "bg-gray-100 text-gray-700",
        )}
      >
        <button
          onClick={() => toggleCategory(category.id)}
          className="flex flex-col gap-2 flex-1 min-w-0 text-left bg-transparent border-0 appearance-none focus:outline-none"
        >
          <p
            className={cn(
              "text-xs tracking-wide font-bold text-left",
              isExpanded
                ? "text-cinstit-secondary/70"
                : isActive
                  ? "text-cinstit-brown/50"
                  : "text-gray-600",
            )}
          >
            /{category.slug} • {getCategoryIconLabel(category.icon)}
          </p>

          <div className="flex items-center gap-3 md:gap-4 min-w-0">
            <div
              className={cn(
                "relative w-14 h-14 md:w-16 md:h-16 rounded-full flex items-center justify-center text-2xl shrink-0 overflow-hidden ring-2",
                !isActive
                  ? "bg-gray-200 ring-gray-300"
                  : isExpanded
                    ? "bg-cinstit-secondary/20 ring-cinstit-secondary/30"
                    : "bg-cinstit-highlight ring-cinstit-brown/15",
              )}
            >
              {category.image ? (
                <Image
                  src={categoryImage?.src ?? category.image}
                  alt={category.name}
                  fill
                  sizes="(max-width: 768px) 56px, 64px"
                  quality={70}
                  placeholder="blur"
                  blurDataURL={IMAGE_BLUR_PLACEHOLDER}
                  className="object-cover object-center"
                  unoptimized={categoryImage?.unoptimized ?? false}
                />
              ) : (
                <CategoryIconGlyph
                  icon={category.icon}
                  className="h-7 w-7 md:h-8 md:w-8"
                />
              )}
            </div>

            <h2
              className={cn(
                "md:text-2xl text-xl flex-1 wrap-break-word",
                titleClassName,
              )}
            >
              {category.name}
            </h2>
          </div>

          <div className="text-left min-w-0">
            <div className="flex flex-wrap gap-1.5">
              <span
                className={cn(
                  "px-3 py-1 rounded-full text-sm font-bold",
                  isExpanded
                    ? "bg-cinstit-secondary/20 text-cinstit-secondary"
                    : "bg-cinstit-main text-cinstit-brown",
                )}
              >
                Subcategorii: {category.subcategories.length}
              </span>
              <span
                className={cn(
                  "px-3 py-1 rounded-full text-sm font-bold",
                  isExpanded
                    ? "bg-cinstit-secondary/20 text-cinstit-secondary"
                    : "bg-cinstit-main text-cinstit-brown",
                )}
              >
                Produse: {totalProducts}
              </span>
            </div>
            {!isActive && (
              <span className="inline-flex mt-1 text-xs px-2 py-0.5 rounded-full bg-gray-200 text-gray-700 font-semibold">
                Inactiva
              </span>
            )}
          </div>
        </button>

        <div className="flex items-center gap-2 flex-wrap justify-end md:justify-normal">
          <div
            className="flex items-center gap-1"
            title={
              isFiltering
                ? "Sterge cautarea pentru a reordona"
                : undefined
            }
          >
            <button
              onClick={(event) => {
                event.stopPropagation();
                moveCategory(category.id, "up");
              }}
              disabled={!canMoveUp}
              className={cn(
                "p-2 rounded-full transition-colors",
                isExpanded
                  ? "hover:bg-cinstit-secondary/20 text-cinstit-secondary"
                  : "hover:bg-cinstit-main text-cinstit-brown",
                !canMoveUp && "opacity-30 cursor-not-allowed",
              )}
              aria-label="Muta categoria mai sus"
              title="Muta mai sus"
            >
              <ArrowUp className="w-5 h-5" strokeWidth={2.5} />
            </button>
            <button
              onClick={(event) => {
                event.stopPropagation();
                moveCategory(category.id, "down");
              }}
              disabled={!canMoveDown}
              className={cn(
                "p-2 rounded-full transition-colors",
                isExpanded
                  ? "hover:bg-cinstit-secondary/20 text-cinstit-secondary"
                  : "hover:bg-cinstit-main text-cinstit-brown",
                !canMoveDown && "opacity-30 cursor-not-allowed",
              )}
              aria-label="Muta categoria mai jos"
              title="Muta mai jos"
            >
              <ArrowDown className="w-5 h-5" strokeWidth={2.5} />
            </button>
          </div>
          {isActive ? (
            <>
              <button
                onClick={(event) => {
                  event.stopPropagation();
                  openAddSubcategoryModal(category.id);
                }}
                className={cn(
                  "p-2 rounded-full transition-colors",
                  isExpanded
                    ? "hover:bg-cinstit-secondary/20 text-cinstit-secondary"
                    : "hover:bg-cinstit-main text-cinstit-brown",
                )}
                aria-label="Adauga subcategorie"
                title="Adauga subcategorie"
              >
                <Plus className="w-5 h-5" strokeWidth={2.5} />
              </button>
              <button
                onClick={(event) => {
                  event.stopPropagation();
                  openEditCategoryModal(category);
                }}
                className={cn(
                  "p-2 rounded-full transition-colors",
                  isExpanded
                    ? "hover:bg-cinstit-secondary/20 text-cinstit-secondary"
                    : "hover:bg-cinstit-highlight text-cinstit-brown",
                )}
                aria-label="Editeaza categoria"
                title="Editeaza categoria"
              >
                <Edit3 className="w-5 h-5" strokeWidth={2.5} />
              </button>
              <button
                onClick={(event) => {
                  event.stopPropagation();
                  handleDeleteCategory(category.id);
                }}
                disabled={isDeletingCategory}
                className={cn(
                  "p-2 rounded-full transition-colors",
                  isExpanded
                    ? "hover:bg-red-500/20 text-red-300"
                    : "hover:bg-red-100 text-red-500",
                  isDeletingCategory && "opacity-50 cursor-not-allowed",
                )}
                aria-label="Dezactiveaza categoria"
                title="Dezactiveaza categoria"
              >
                <Trash2 className="w-5 h-5" strokeWidth={2.5} />
              </button>
            </>
          ) : (
            <>
              <button
                onClick={(event) => {
                  event.stopPropagation();
                  handleRestoreCategory(category.id);
                }}
                disabled={isRestoringCategory}
                className={cn(
                  "p-2 rounded-full transition-colors",
                  isExpanded
                    ? "hover:bg-emerald-500/20 text-emerald-200"
                    : "hover:bg-emerald-100 text-emerald-700",
                  isRestoringCategory && "opacity-50 cursor-not-allowed",
                )}
                aria-label="Reactiveaza categoria"
                title="Reactiveaza categoria"
              >
                <RotateCcw className="w-5 h-5" strokeWidth={2.5} />
              </button>
              <button
                onClick={(event) => {
                  event.stopPropagation();
                  handleHardDeleteCategory(category.id);
                }}
                disabled={isHardDeletingCategory}
                className={cn(
                  "p-2 rounded-full transition-colors",
                  isExpanded
                    ? "hover:bg-red-500/20 text-red-300"
                    : "hover:bg-red-100 text-red-600",
                  isHardDeletingCategory && "opacity-50 cursor-not-allowed",
                )}
                aria-label="Sterge definitiv categoria"
                title="Sterge definitiv categoria"
              >
                <Trash2 className="w-5 h-5" strokeWidth={2.5} />
              </button>
            </>
          )}
          <button
            onClick={() => toggleCategory(category.id)}
            className={cn(
              "p-2 rounded-full transition-colors ml-2",
              isExpanded
                ? "hover:bg-cinstit-secondary/20"
                : "hover:bg-cinstit-highlight",
            )}
            aria-label={isExpanded ? "Strange categoria" : "Extinde categoria"}
          >
            {isExpanded ? (
              <ChevronUp className="w-6 h-6" strokeWidth={2.5} />
            ) : (
              <ChevronDown className="w-6 h-6" strokeWidth={2.5} />
            )}
          </button>
        </div>
      </div>

      {isExpanded && <SubcategoriesSection category={category} />}
    </div>
  );
}

type SubcategoriesSectionProps = {
  category: Category;
};

function SubcategoriesSection({ category }: SubcategoriesSectionProps) {
  const { openAddSubcategoryModal } = useCategories();
  const isActive = category.isActive !== false;

  return (
    <div className="p-4 bg-cinstit-secondary/50 space-y-3">
      {category.subcategories.length === 0 ? (
        <div className="text-center py-8 text-cinstit-brown/50">
          <Layers className="w-10 h-10 mx-auto mb-2 opacity-50" />
          <p className="font-medium">Nu exista subcategorii</p>
          {isActive && (
            <button
              onClick={() => openAddSubcategoryModal(category.id)}
              className="text-cinstit-brown underline text-sm mt-1"
            >
              Adauga prima subcategorie
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="space-y-3 md:hidden">
            {category.subcategories.map((subcategory, index) => (
              <SubcategoryCard
                key={subcategory.id}
                categoryId={category.id}
                subcategory={subcategory}
                index={index}
                total={category.subcategories.length}
              />
            ))}
          </div>

          <div className="hidden md:block">
            <div className="grid grid-cols-12 gap-4 px-4 py-2 text-sm font-bold text-cinstit-brown/60">
              <div className="col-span-3 min-w-0">Nume</div>
              <div className="col-span-2 min-w-0">Slug</div>
              <div className="col-span-3 min-w-0">Atribute</div>
              <div className="col-span-2 text-center min-w-0">Produse</div>
              <div className="col-span-2 text-center min-w-0">Actiuni</div>
            </div>

            <div className="space-y-2">
              {category.subcategories.map((subcategory, index) => (
                <SubcategoryRow
                  key={subcategory.id}
                  categoryId={category.id}
                  subcategory={subcategory}
                  index={index}
                  total={category.subcategories.length}
                />
              ))}
            </div>
          </div>
        </>
      )}

      {category.subcategories.length > 0 && isActive && (
        <button
          onClick={() => openAddSubcategoryModal(category.id)}
          className="mt-3 w-full py-3 border-2 border-dashed border-cinstit-brown/30 rounded-xl text-cinstit-brown/60 hover:border-cinstit-brown hover:text-cinstit-brown transition-colors flex items-center justify-center gap-2 font-medium"
        >
          <Plus className="w-4 h-4" />
          Adauga subcategorie
        </button>
      )}
    </div>
  );
}

type SubcategoryRowProps = {
  categoryId: string;
  subcategory: Subcategory;
  index: number;
  total: number;
};

function SubcategoryCard({
  categoryId,
  subcategory,
  index,
  total,
}: SubcategoryRowProps) {
  const {
    attributes,
    searchTerm,
    openAttributesModal,
    openEditSubcategoryModal,
    handleDeleteSubcategory,
    handleRestoreSubcategory,
    handleHardDeleteSubcategory,
    moveSubcategory,
    isActionPending,
  } = useCategories();
  const isFiltering = searchTerm.trim().length > 0;
  const isReorderPending = isActionPending("reorderSubcategories", categoryId);
  const canMoveUp = !isFiltering && index > 0 && !isReorderPending;
  const canMoveDown =
    !isFiltering && index < total - 1 && !isReorderPending;
  const isActive = subcategory.isActive !== false;
  const isDeletingSubcategory = isActionPending(
    "deleteSubcategory",
    subcategory.id,
  );
  const isRestoringSubcategory = isActionPending(
    "restoreSubcategory",
    subcategory.id,
  );
  const isHardDeletingSubcategory = isActionPending(
    "hardDeleteSubcategory",
    subcategory.id,
  );

  return (
    <div
      className={cn(
        "bg-white rounded-2xl border border-cinstit-brown/10 p-4 space-y-4 overflow-hidden",
        !isActive && "bg-gray-50 border-gray-300 opacity-80 grayscale-[0.35]",
      )}
    >
      <div className="flex items-start gap-3">
        <div
          className={cn(
            "w-11 h-11 rounded-xl flex items-center justify-center shrink-0",
            isActive ? "bg-cinstit-highlight" : "bg-gray-200",
          )}
        >
          <Layers
            className={cn(
              "w-5 h-5",
              isActive ? "text-cinstit-brown/70" : "text-gray-500",
            )}
          />
        </div>
        <div className="min-w-0">
          <p
            className={cn(
              "font-bold",
              isActive ? "text-cinstit-brown" : "text-gray-700",
            )}
          >
            {subcategory.name}
          </p>
          <p
            className={cn(
              "text-xs tracking-wide font-bold mt-1",
              isActive ? "text-cinstit-brown/50" : "text-gray-600",
            )}
          >
            /{subcategory.slug}
          </p>
          {!isActive && (
            <span className="inline-flex mt-2 text-xs px-2 py-0.5 rounded-full bg-gray-200 text-gray-700 font-semibold">
              Inactiva
            </span>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-xs uppercase tracking-[0.2em] text-cinstit-brown/50 font-semibold">
          Atribute
        </p>
        {subcategory.attributeIds.length > 0 ? (
          <div className="flex flex-wrap gap-1">
            {subcategory.attributeIds.slice(0, 4).map((attrId) => {
              const attr = attributes.find((item) => item.id === attrId);
              return attr ? (
                <span
                  key={attrId}
                  className="px-2 py-0.5 bg-cinstit-highlight text-cinstit-brown text-sm font-medium rounded-full"
                >
                  {attr.name}
                </span>
              ) : null;
            })}
            {subcategory.attributeIds.length > 4 && (
              <span className="px-2 py-0.5 bg-cinstit-brown/10 text-cinstit-brown text-sm font-medium rounded-full">
                +{subcategory.attributeIds.length - 4}
              </span>
            )}
          </div>
        ) : (
          <span className="text-sm text-cinstit-brown/40 italic">
            Niciun atribut
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="bg-cinstit-secondary/60 rounded-xl p-3 flex items-center justify-between">
          <p className="text-xs text-cinstit-brown/60 font-bold uppercase tracking-wide">
            Produse
          </p>
          <p className="text-lg font-bold text-cinstit-brown">
            {subcategory.productCount}
          </p>
        </div>

        <div className="bg-cinstit-secondary/60 rounded-xl p-3 flex items-center justify-between">
          <p className="text-xs text-cinstit-brown/60 font-bold uppercase tracking-wide">
            Actiuni
          </p>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => moveSubcategory(categoryId, subcategory.id, "up")}
              disabled={!canMoveUp}
              className={cn(
                "p-2 rounded-lg bg-white hover:bg-cinstit-main text-cinstit-brown transition-colors border border-cinstit-brown/10",
                !canMoveUp && "opacity-30 cursor-not-allowed",
              )}
              aria-label="Muta subcategoria mai sus"
              title="Muta mai sus"
            >
              <ArrowUp className="w-4 h-4" strokeWidth={2.5} />
            </button>
            <button
              onClick={() =>
                moveSubcategory(categoryId, subcategory.id, "down")
              }
              disabled={!canMoveDown}
              className={cn(
                "p-2 rounded-lg bg-white hover:bg-cinstit-main text-cinstit-brown transition-colors border border-cinstit-brown/10",
                !canMoveDown && "opacity-30 cursor-not-allowed",
              )}
              aria-label="Muta subcategoria mai jos"
              title="Muta mai jos"
            >
              <ArrowDown className="w-4 h-4" strokeWidth={2.5} />
            </button>
            <button
              onClick={() => openAttributesModal(categoryId, subcategory)}
              disabled={!isActive}
              className="p-2 rounded-lg bg-white hover:bg-cinstit-main text-cinstit-brown transition-colors border border-cinstit-brown/10 disabled:opacity-40 disabled:cursor-not-allowed"
              aria-label="Gestioneaza atribute"
              title="Gestioneaza atribute"
            >
              <Settings2 className="w-4 h-4" strokeWidth={2.5} />
            </button>
            <button
              onClick={() => openEditSubcategoryModal(categoryId, subcategory)}
              disabled={!isActive}
              className="p-2 rounded-lg bg-white hover:bg-cinstit-highlight text-cinstit-brown transition-colors border border-cinstit-brown/10 disabled:opacity-40 disabled:cursor-not-allowed"
              aria-label="Editeaza subcategoria"
              title="Editeaza"
            >
              <Edit3 className="w-4 h-4" strokeWidth={2.5} />
            </button>
            {isActive ? (
              <button
                onClick={() =>
                  handleDeleteSubcategory(categoryId, subcategory.id)
                }
                disabled={isDeletingSubcategory}
                className="p-2 rounded-lg bg-white hover:bg-red-100 text-red-500 transition-colors border border-cinstit-brown/10 disabled:opacity-50 disabled:cursor-not-allowed"
                aria-label="Dezactiveaza subcategoria"
                title="Dezactiveaza"
              >
                <Trash2 className="w-4 h-4" strokeWidth={2.5} />
              </button>
            ) : (
              <>
                <button
                  onClick={() => handleRestoreSubcategory(subcategory.id)}
                  disabled={isRestoringSubcategory}
                  className="p-2 rounded-lg bg-white hover:bg-emerald-100 text-emerald-700 transition-colors border border-cinstit-brown/10 disabled:opacity-50 disabled:cursor-not-allowed"
                  aria-label="Reactiveaza subcategoria"
                  title="Reactiveaza"
                >
                  <RotateCcw className="w-4 h-4" strokeWidth={2.5} />
                </button>
                <button
                  onClick={() => handleHardDeleteSubcategory(subcategory.id)}
                  disabled={isHardDeletingSubcategory}
                  className="p-2 rounded-lg bg-white hover:bg-red-100 text-red-600 transition-colors border border-cinstit-brown/10 disabled:opacity-50 disabled:cursor-not-allowed"
                  aria-label="Sterge definitiv subcategoria"
                  title="Sterge definitiv"
                >
                  <Trash2 className="w-4 h-4" strokeWidth={2.5} />
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function SubcategoryRow({
  categoryId,
  subcategory,
  index,
  total,
}: SubcategoryRowProps) {
  const {
    attributes,
    searchTerm,
    openAttributesModal,
    openEditSubcategoryModal,
    handleDeleteSubcategory,
    handleRestoreSubcategory,
    handleHardDeleteSubcategory,
    moveSubcategory,
    isActionPending,
  } = useCategories();
  const isFiltering = searchTerm.trim().length > 0;
  const isReorderPending = isActionPending("reorderSubcategories", categoryId);
  const canMoveUp = !isFiltering && index > 0 && !isReorderPending;
  const canMoveDown =
    !isFiltering && index < total - 1 && !isReorderPending;
  const isActive = subcategory.isActive !== false;
  const isDeletingSubcategory = isActionPending(
    "deleteSubcategory",
    subcategory.id,
  );
  const isRestoringSubcategory = isActionPending(
    "restoreSubcategory",
    subcategory.id,
  );
  const isHardDeletingSubcategory = isActionPending(
    "hardDeleteSubcategory",
    subcategory.id,
  );

  return (
    <div
      className={cn(
        "grid grid-cols-12 gap-4 px-4 py-4 rounded-xl border items-center transition-colors",
        isActive
          ? "bg-white border-cinstit-brown/10 hover:border-cinstit-brown/30"
          : "bg-gray-100 border-gray-300 text-gray-700 opacity-80 grayscale-[0.35]",
      )}
    >
      <div className="col-span-3 min-w-0">
        <div className="flex items-center gap-2">
          <Layers
            className={cn(
              "w-4 h-4",
              isActive ? "text-cinstit-brown/50" : "text-gray-500",
            )}
          />
          <span
            className={cn(
              "font-bold break-words",
              isActive ? "text-cinstit-brown" : "text-gray-700",
            )}
          >
            {subcategory.name}
          </span>
          {!isActive && (
            <span className="text-[10px] uppercase tracking-wide px-2 py-0.5 rounded-full bg-gray-200 text-gray-700">
              Inactiva
            </span>
          )}
        </div>
      </div>
      <div className="col-span-2 min-w-0">
        <span
          className={cn(
            "text-sm font-mono px-2 py-1 rounded inline-block max-w-full whitespace-normal break-words",
            isActive
              ? "text-cinstit-brown/60 bg-cinstit-secondary"
              : "text-gray-600 bg-gray-200",
          )}
        >
          /{subcategory.slug}
        </span>
      </div>
      <div className="col-span-3 min-w-0">
        {subcategory.attributeIds.length > 0 ? (
          <div className="flex flex-wrap gap-1">
            {subcategory.attributeIds.slice(0, 3).map((attrId) => {
              const attr = attributes.find((item) => item.id === attrId);
              return attr ? (
                <span
                  key={attrId}
                  className={cn(
                    "px-2 py-0.5 text-sm font-medium rounded-full",
                    isActive
                      ? "bg-cinstit-highlight text-cinstit-brown"
                      : "bg-gray-200 text-gray-700",
                  )}
                >
                  {attr.name}
                </span>
              ) : null;
            })}
            {subcategory.attributeIds.length > 3 && (
              <span className="px-2 py-0.5 bg-cinstit-brown/10 text-cinstit-brown text-sm font-medium rounded-full">
                +{subcategory.attributeIds.length - 3}
              </span>
            )}
          </div>
        ) : (
          <span className="text-sm text-cinstit-brown/40 italic">
            Niciun atribut
          </span>
        )}
      </div>
      <div className="col-span-2 text-center min-w-0">
        <span
          className={cn(
            "font-bold",
            isActive ? "text-cinstit-brown" : "text-gray-700",
          )}
        >
          {subcategory.productCount}
        </span>
      </div>
      <div className="col-span-2 flex justify-center gap-1.5 flex-nowrap min-w-0">
        <button
          onClick={() => moveSubcategory(categoryId, subcategory.id, "up")}
          disabled={!canMoveUp}
          className={cn(
            "p-2 rounded-lg hover:bg-cinstit-main text-cinstit-brown transition-colors",
            !canMoveUp && "opacity-30 cursor-not-allowed",
          )}
          aria-label="Muta subcategoria mai sus"
          title="Muta mai sus"
        >
          <ArrowUp className="w-4 h-4" strokeWidth={2.5} />
        </button>
        <button
          onClick={() => moveSubcategory(categoryId, subcategory.id, "down")}
          disabled={!canMoveDown}
          className={cn(
            "p-2 rounded-lg hover:bg-cinstit-main text-cinstit-brown transition-colors",
            !canMoveDown && "opacity-30 cursor-not-allowed",
          )}
          aria-label="Muta subcategoria mai jos"
          title="Muta mai jos"
        >
          <ArrowDown className="w-4 h-4" strokeWidth={2.5} />
        </button>
        <button
          onClick={() => openAttributesModal(categoryId, subcategory)}
          disabled={!isActive}
          className="p-2 rounded-lg hover:bg-cinstit-main text-cinstit-brown transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          aria-label="Gestioneaza atribute"
          title="Gestioneaza atribute"
        >
          <Settings2 className="w-4 h-4" strokeWidth={2.5} />
        </button>
        <button
          onClick={() => openEditSubcategoryModal(categoryId, subcategory)}
          disabled={!isActive}
          className="p-2 rounded-lg hover:bg-cinstit-highlight text-cinstit-brown transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          aria-label="Editeaza subcategoria"
          title="Editeaza"
        >
          <Edit3 className="w-4 h-4" strokeWidth={2.5} />
        </button>
        {isActive ? (
          <button
            onClick={() => handleDeleteSubcategory(categoryId, subcategory.id)}
            disabled={isDeletingSubcategory}
            className="p-2 rounded-lg hover:bg-red-100 text-red-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            aria-label="Dezactiveaza subcategoria"
            title="Dezactiveaza"
          >
            <Trash2 className="w-4 h-4" strokeWidth={2.5} />
          </button>
        ) : (
          <>
            <button
              onClick={() => handleRestoreSubcategory(subcategory.id)}
              disabled={isRestoringSubcategory}
              className="p-2 rounded-lg hover:bg-emerald-100 text-emerald-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              aria-label="Reactiveaza subcategoria"
              title="Reactiveaza"
            >
              <RotateCcw className="w-4 h-4" strokeWidth={2.5} />
            </button>
            <button
              onClick={() => handleHardDeleteSubcategory(subcategory.id)}
              disabled={isHardDeletingSubcategory}
              className="p-2 rounded-lg hover:bg-red-100 text-red-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              aria-label="Sterge definitiv subcategoria"
              title="Sterge definitiv"
            >
              <Trash2 className="w-4 h-4" strokeWidth={2.5} />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
