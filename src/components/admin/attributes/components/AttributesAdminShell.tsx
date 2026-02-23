"use client";

import { AdminGrid, AdminPanel } from "@/components/admin/AdminShell";
import { ListPagination } from "@/components/admin/ListPagination";
import { AttributesAdminHeader } from "@/components/admin/attributes/components/AttributesAdminHeader";
import { AttributesAdminFilters } from "@/components/admin/attributes/components/AttributesAdminFilters";
import { AttributesAdminList } from "@/components/admin/attributes/components/AttributesAdminList";
import { AttributesAdminModals } from "@/components/admin/attributes/components/AttributesAdminModals";
import type { PaginationView } from "@/lib/pagination";

type AttributesAdminShellProps = {
  pagination: PaginationView;
};

export function AttributesAdminShell({ pagination }: AttributesAdminShellProps) {
  return (
    <AdminGrid>
      <AdminPanel className="p-4 md:p-8 overflow-hidden">
        <AttributesAdminHeader titleClassName="font-anton" />
        <AttributesAdminFilters />
        <AttributesAdminList titleClassName="font-anton" />
        <ListPagination pagination={pagination} />
      </AdminPanel>
      <AttributesAdminModals titleClassName="font-anton" />
    </AdminGrid>
  );
}
