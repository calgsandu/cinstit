"use client";

import Link from "next/link";
import { Pencil, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { useCategories } from "@/context/admin/CategoriesContext";

type CategoriesHeaderProps = {
  titleClassName: string;
};

export function CategoriesHeader({ titleClassName }: CategoriesHeaderProps) {
  const { openAddCategoryModal } = useCategories();

  return (
    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
      <div>
        <h1 className={cn("text-3xl text-cinstit-brown mb-1", titleClassName)}>
          Categorii & Subcategorii
        </h1>
        <p className="text-cinstit-brown/70 font-medium">
          Gestioneaza categoriile, subcategoriile si atributele
        </p>
      </div>
      <div className="flex flex-col sm:flex-row gap-2 w-full md:w-auto">
        <Link
          href="/dashboard/atribute"
          className={cn(
            "w-full md:w-auto justify-center flex items-center gap-2 bg-cinstit-secondary text-cinstit-brown px-6 py-3 rounded-full font-bold hover:bg-cinstit-highlight transition-colors border border-cinstit-brown",
            titleClassName,
          )}
        >
          <Pencil className="w-5 h-5" strokeWidth={3} />
          Atribute
        </Link>
        <button
          onClick={openAddCategoryModal}
          className={cn(
            "w-full md:w-auto justify-center flex items-center gap-2 bg-cinstit-brown text-cinstit-secondary px-6 py-3 rounded-full font-bold hover:bg-cinstit-browndeschis transition-colors",
            titleClassName,
          )}
        >
          <Plus className="w-5 h-5" strokeWidth={3} />
          Adauga Categorie
        </button>
      </div>
    </div>
  );
}
