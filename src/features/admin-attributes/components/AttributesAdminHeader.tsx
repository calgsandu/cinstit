"use client";

import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAttributesAdmin } from "@/features/admin-attributes/context/AttributesAdminContext";
import { AdminPageHeader, adminPrimaryButtonClass } from "@/components/admin/admin-ui";

type AttributesAdminHeaderProps = {
  titleClassName: string;
};

export function AttributesAdminHeader({ titleClassName }: AttributesAdminHeaderProps) {
  const { openAddAttributeModal } = useAttributesAdmin();

  return (
    <AdminPageHeader
      className="mb-6"
      title="Atribute & Valori"
      description="Administreaza atributele globale si valorile folosite la produse"
      titleClassName={titleClassName}
      actions={
        <button
          onClick={openAddAttributeModal}
          className={cn(adminPrimaryButtonClass, "w-full md:w-auto", titleClassName)}
        >
          <Plus className="w-5 h-5" strokeWidth={3} />
          Adauga Atribut
        </button>
      }
    />
  );
}
