"use client";

import { AdminGrid, AdminPanel } from "@/components/admin/AdminShell";
import { CategoriesHeader } from "@/components/admin/categories/components/CategoriesHeader";
import { CategoriesSearch } from "@/components/admin/categories/components/CategoriesSearch";
import { CategoriesList } from "@/components/admin/categories/components/CategoriesList";
import { CategoriesModals } from "@/components/admin/categories/components/CategoriesModals";

export function CategoriesShell() {
  return (
    <AdminGrid>
      <AdminPanel className="p-4 md:p-8 overflow-hidden">
        <CategoriesHeader titleClassName="font-anton" />
        <CategoriesSearch />
        <CategoriesList titleClassName="font-anton" />
      </AdminPanel>
      <CategoriesModals titleClassName="font-anton" />
    </AdminGrid>
  );
}
