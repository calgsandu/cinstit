"use client";

import { AdminGrid, AdminPanel } from "@/components/admin/AdminShell";
import { ListPagination } from "@/components/admin/ListPagination";
import { CategoriesHeader } from "@/features/admin-categories/components/CategoriesHeader";
import { CategoriesSearch } from "@/features/admin-categories/components/CategoriesSearch";
import { CategoriesList } from "@/features/admin-categories/components/CategoriesList";
import { CategoriesModals } from "@/features/admin-categories/components/CategoriesModals";
import type { PaginationView } from "@/lib/pagination";

type CategoriesShellProps = {
  pagination: PaginationView;
};

export function CategoriesShell({ pagination }: CategoriesShellProps) {
  return (
    <AdminGrid>
      <AdminPanel className="p-4 md:p-8 overflow-hidden">
        <CategoriesHeader titleClassName="font-anton" />
        <CategoriesSearch />
        <ListPagination pagination={pagination} className="mb-6 mt-0" />
        <CategoriesList titleClassName="font-anton" />
      </AdminPanel>
      <CategoriesModals titleClassName="font-anton" />
    </AdminGrid>
  );
}
