"use client";

import Link from "next/link";
import { Pencil, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { useCategories } from "@/features/admin-categories/context/CategoriesContext";
import {
  AdminPageHeader,
  adminPrimaryButtonClass,
  adminSecondaryButtonClass,
} from "@/components/admin/admin-ui";

type CategoriesHeaderProps = {
  titleClassName: string;
};

export function CategoriesHeader({ titleClassName }: CategoriesHeaderProps) {
  const { openAddCategoryModal } = useCategories();

  return (
    <AdminPageHeader
      title="Categorii & Subcategorii"
      description="Gestioneaza categoriile, subcategoriile si atributele"
      titleClassName={titleClassName}
      actions={
        <>
        <Link
          href="/dashboard/atribute"
          className={cn(
            adminSecondaryButtonClass,
            "w-full md:w-auto",
            titleClassName,
          )}
        >
          <Pencil className="w-5 h-5" strokeWidth={3} />
          Atribute
        </Link>
        <button
          onClick={openAddCategoryModal}
          className={cn(
            adminPrimaryButtonClass,
            "w-full md:w-auto",
            titleClassName,
          )}
        >
          <Plus className="w-5 h-5" strokeWidth={3} />
          Adauga Categorie
        </button>
        </>
      }
    />
  );
}
