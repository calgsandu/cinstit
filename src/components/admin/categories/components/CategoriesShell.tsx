"use client";

import { AdminGrid, AdminPanel } from "@/components/admin/AdminShell";
import { CategoriesHeader } from "@/components/admin/categories/components/CategoriesHeader";
import { CategoriesSearch } from "@/components/admin/categories/components/CategoriesSearch";
import { CategoriesList } from "@/components/admin/categories/components/CategoriesList";
import { CategoriesModals } from "@/components/admin/categories/components/CategoriesModals";
import { PaginationControls } from "@/components/admin/PaginationControls";

type CategoriesShellProps = {
  pagination: {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
  };
};

export function CategoriesShell({ pagination }: CategoriesShellProps) {
  return (
    <AdminGrid>
      <AdminPanel className="p-4 md:p-8 overflow-hidden">
        <CategoriesHeader titleClassName="font-anton" />
        <CategoriesSearch />
        <CategoriesList titleClassName="font-anton" />
        <PaginationControls
          className="mt-6"
          page={pagination.page}
          pageSize={pagination.pageSize}
          totalItems={pagination.totalItems}
          totalPages={pagination.totalPages}
        />
      </AdminPanel>
      <CategoriesModals titleClassName="font-anton" />
    </AdminGrid>
  );
}
