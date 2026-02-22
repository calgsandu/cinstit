"use client";

import { AdminGrid, AdminPanel } from "@/components/admin/AdminShell";
import { AttributesAdminHeader } from "@/components/admin/attributes/components/AttributesAdminHeader";
import { AttributesAdminFilters } from "@/components/admin/attributes/components/AttributesAdminFilters";
import { AttributesAdminList } from "@/components/admin/attributes/components/AttributesAdminList";
import { AttributesAdminModals } from "@/components/admin/attributes/components/AttributesAdminModals";
import { PaginationControls } from "@/components/admin/PaginationControls";

type AttributesAdminShellProps = {
  pagination: {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
  };
};

export function AttributesAdminShell({ pagination }: AttributesAdminShellProps) {
  return (
    <AdminGrid>
      <AdminPanel className="p-4 md:p-8 overflow-hidden">
        <AttributesAdminHeader titleClassName="font-anton" />
        <AttributesAdminFilters />
        <AttributesAdminList titleClassName="font-anton" />
        <PaginationControls
          className="mt-6"
          page={pagination.page}
          pageSize={pagination.pageSize}
          totalItems={pagination.totalItems}
          totalPages={pagination.totalPages}
        />
      </AdminPanel>
      <AttributesAdminModals titleClassName="font-anton" />
    </AdminGrid>
  );
}
