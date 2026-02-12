"use client";

import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAttributesAdmin } from "@/context/admin/AttributesAdminContext";

type AttributesAdminHeaderProps = {
  titleClassName: string;
};

export function AttributesAdminHeader({ titleClassName }: AttributesAdminHeaderProps) {
  const { openAddAttributeModal } = useAttributesAdmin();

  return (
    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
      <div>
        <h1 className={cn("text-3xl text-cinstit-brown mb-1", titleClassName)}>
          Atribute & Valori
        </h1>
        <p className="text-cinstit-brown/70 font-medium">
          Administreaza atributele globale si valorile folosite la produse
        </p>
      </div>
      <button
        onClick={openAddAttributeModal}
        className={cn(
          "w-full md:w-auto justify-center flex items-center gap-2 bg-cinstit-brown text-cinstit-secondary px-6 py-3 rounded-full font-bold hover:bg-cinstit-browndeschis transition-colors",
          titleClassName,
        )}
      >
        <Plus className="w-5 h-5" strokeWidth={3} />
        Adauga Atribut
      </button>
    </div>
  );
}
