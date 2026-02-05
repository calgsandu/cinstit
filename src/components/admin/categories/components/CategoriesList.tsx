"use client";

import {
  ChevronDown,
  ChevronUp,
  Edit3,
  FolderTree,
  Layers,
  Plus,
  Settings2,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { Category, Subcategory } from "@/components/admin/categories/types";
import { useCategories } from "@/context/admin/CategoriesContext";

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
    expandedCategories,
    toggleCategory,
    openAddSubcategoryModal,
    openEditCategoryModal,
    handleDeleteCategory,
  } = useCategories();

  const isExpanded = expandedCategories.includes(category.id);
  const totalProducts = category.subcategories.reduce(
    (acc, sub) => acc + sub.productCount,
    0,
  );

  return (
    <div className="bg-white rounded-2xl border-2 border-cinstit-brown/20 overflow-hidden">
      <div
        className={cn(
          "flex flex-col md:flex-row md:items-center md:justify-between gap-4 px-4 md:px-6 py-4 transition-colors",
          isExpanded
            ? "bg-cinstit-brown text-cinstit-secondary"
            : "bg-white hover:bg-cinstit-highlight",
        )}
      >
        <button
          onClick={() => toggleCategory(category.id)}
          className="flex items-start md:items-center gap-4 flex-1 min-w-0 text-left"
        >
          <div
            className={cn(
              "w-12 h-12 rounded-xl flex items-center justify-center text-2xl",
              isExpanded ? "bg-cinstit-secondary/20" : "bg-cinstit-highlight",
            )}
          >
            {category.icon || "📁"}
          </div>

          <div className="text-left min-w-0">
            <h2 className={cn("text-xl wrap-break-word", titleClassName)}>
              {category.name}
            </h2>
            <p
              className={cn(
                "text-sm font-medium",
                isExpanded
                  ? "text-cinstit-secondary/70"
                  : "text-cinstit-brown/60",
              )}
            >
              {category.subcategories.length} subcategorii • {totalProducts}{" "}
              produse
            </p>
          </div>
        </button>

        <div className="flex items-center gap-2 flex-wrap justify-end md:justify-normal">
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
            title="Editeaza categoria"
          >
            <Edit3 className="w-5 h-5" strokeWidth={2.5} />
          </button>
          <button
            onClick={(event) => {
              event.stopPropagation();
              handleDeleteCategory(category.id);
            }}
            className={cn(
              "p-2 rounded-full transition-colors",
              isExpanded
                ? "hover:bg-red-500/20 text-red-300"
                : "hover:bg-red-100 text-red-500",
            )}
            title="Sterge categoria"
          >
            <Trash2 className="w-5 h-5" strokeWidth={2.5} />
          </button>
          <button
            onClick={() => toggleCategory(category.id)}
            className={cn(
              "p-2 rounded-full transition-colors ml-2",
              isExpanded
                ? "hover:bg-cinstit-secondary/20"
                : "hover:bg-cinstit-highlight",
            )}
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

  return (
    <div className="p-4 bg-cinstit-secondary/50 space-y-3">
      {category.subcategories.length === 0 ? (
        <div className="text-center py-8 text-cinstit-brown/50">
          <Layers className="w-10 h-10 mx-auto mb-2 opacity-50" />
          <p className="font-medium">Nu exista subcategorii</p>
          <button
            onClick={() => openAddSubcategoryModal(category.id)}
            className="text-cinstit-brown underline text-sm mt-1"
          >
            Adauga prima subcategorie
          </button>
        </div>
      ) : (
        <>
          <div className="space-y-3 md:hidden">
            {category.subcategories.map((subcategory) => (
              <SubcategoryCard
                key={subcategory.id}
                categoryId={category.id}
                subcategory={subcategory}
              />
            ))}
          </div>

          <div className="hidden md:block -mx-4 px-4 overflow-x-auto">
            <div className="min-w-[820px]">
              <div className="grid grid-cols-12 gap-4 px-4 py-2 text-sm font-bold text-cinstit-brown/60 whitespace-nowrap">
                <div className="col-span-3">Nume</div>
                <div className="col-span-2">Slug</div>
                <div className="col-span-4">Atribute</div>
                <div className="col-span-1 text-center">Produse</div>
                <div className="col-span-2 text-center">Actiuni</div>
              </div>

              <div className="space-y-2">
                {category.subcategories.map((subcategory) => (
                  <SubcategoryRow
                    key={subcategory.id}
                    categoryId={category.id}
                    subcategory={subcategory}
                  />
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {category.subcategories.length > 0 && (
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
};

function SubcategoryCard({ categoryId, subcategory }: SubcategoryRowProps) {
  const {
    attributes,
    openAttributesModal,
    openEditSubcategoryModal,
    handleDeleteSubcategory,
  } = useCategories();

  return (
    <div className="bg-white rounded-2xl border border-cinstit-brown/10 p-4 space-y-4 overflow-hidden">
      <div className="flex items-start gap-3">
        <div className="w-11 h-11 rounded-xl bg-cinstit-highlight flex items-center justify-center shrink-0">
          <Layers className="w-5 h-5 text-cinstit-brown/70" />
        </div>
        <div className="min-w-0">
          <p className="font-bold text-cinstit-brown">{subcategory.name}</p>
          <span className="inline-flex items-center text-xs text-cinstit-brown/60 font-mono bg-cinstit-secondary px-2 py-1 rounded mt-1">
            /{subcategory.slug}
          </span>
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
                  className="px-2 py-0.5 bg-cinstit-highlight text-cinstit-brown text-xs font-medium rounded-full"
                >
                  {attr.name}
                </span>
              ) : null;
            })}
            {subcategory.attributeIds.length > 4 && (
              <span className="px-2 py-0.5 bg-cinstit-brown/10 text-cinstit-brown text-xs font-medium rounded-full">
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
        <div className="bg-cinstit-secondary/60 rounded-xl p-3">
          <p className="text-xs text-cinstit-brown/60 font-bold uppercase tracking-wide">
            Produse
          </p>
          <p className="mt-1 text-lg font-bold text-cinstit-brown">
            {subcategory.productCount}
          </p>
        </div>

        <div className="bg-cinstit-secondary/60 rounded-xl p-3">
          <p className="text-xs text-cinstit-brown/60 font-bold uppercase tracking-wide">
            Actiuni
          </p>
          <div className="mt-2 flex items-center gap-2 flex-wrap">
            <button
              onClick={() => openAttributesModal(categoryId, subcategory)}
              className="p-2 rounded-lg bg-white hover:bg-cinstit-main text-cinstit-brown transition-colors border border-cinstit-brown/10"
              title="Gestioneaza atribute"
            >
              <Settings2 className="w-4 h-4" strokeWidth={2.5} />
            </button>
            <button
              onClick={() => openEditSubcategoryModal(categoryId, subcategory)}
              className="p-2 rounded-lg bg-white hover:bg-cinstit-highlight text-cinstit-brown transition-colors border border-cinstit-brown/10"
              title="Editeaza"
            >
              <Edit3 className="w-4 h-4" strokeWidth={2.5} />
            </button>
            <button
              onClick={() =>
                handleDeleteSubcategory(categoryId, subcategory.id)
              }
              className="p-2 rounded-lg bg-white hover:bg-red-100 text-red-500 transition-colors border border-cinstit-brown/10"
              title="Sterge"
            >
              <Trash2 className="w-4 h-4" strokeWidth={2.5} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function SubcategoryRow({ categoryId, subcategory }: SubcategoryRowProps) {
  const {
    attributes,
    openAttributesModal,
    openEditSubcategoryModal,
    handleDeleteSubcategory,
  } = useCategories();

  return (
    <div className="grid grid-cols-12 gap-4 px-4 py-4 bg-white rounded-xl border border-cinstit-brown/10 items-center hover:border-cinstit-brown/30 transition-colors whitespace-nowrap">
      <div className="col-span-3">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-cinstit-brown/50" />
          <span className="font-bold text-cinstit-brown">
            {subcategory.name}
          </span>
        </div>
      </div>
      <div className="col-span-2">
        <span className="text-sm text-cinstit-brown/60 font-mono bg-cinstit-secondary px-2 py-1 rounded">
          /{subcategory.slug}
        </span>
      </div>
      <div className="col-span-4">
        {subcategory.attributeIds.length > 0 ? (
          <div className="flex flex-wrap gap-1">
            {subcategory.attributeIds.slice(0, 3).map((attrId) => {
              const attr = attributes.find((item) => item.id === attrId);
              return attr ? (
                <span
                  key={attrId}
                  className="px-2 py-0.5 bg-cinstit-highlight text-cinstit-brown text-xs font-medium rounded-full"
                >
                  {attr.name}
                </span>
              ) : null;
            })}
            {subcategory.attributeIds.length > 3 && (
              <span className="px-2 py-0.5 bg-cinstit-brown/10 text-cinstit-brown text-xs font-medium rounded-full">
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
      <div className="col-span-1 text-center">
        <span className="font-bold text-cinstit-brown">
          {subcategory.productCount}
        </span>
      </div>
      <div className="col-span-2 flex justify-center gap-1">
        <button
          onClick={() => openAttributesModal(categoryId, subcategory)}
          className="p-2 rounded-lg hover:bg-cinstit-main text-cinstit-brown transition-colors"
          title="Gestioneaza atribute"
        >
          <Settings2 className="w-4 h-4" strokeWidth={2.5} />
        </button>
        <button
          onClick={() => openEditSubcategoryModal(categoryId, subcategory)}
          className="p-2 rounded-lg hover:bg-cinstit-highlight text-cinstit-brown transition-colors"
          title="Editeaza"
        >
          <Edit3 className="w-4 h-4" strokeWidth={2.5} />
        </button>
        <button
          onClick={() => handleDeleteSubcategory(categoryId, subcategory.id)}
          className="p-2 rounded-lg hover:bg-red-100 text-red-500 transition-colors"
          title="Sterge"
        >
          <Trash2 className="w-4 h-4" strokeWidth={2.5} />
        </button>
      </div>
    </div>
  );
}
