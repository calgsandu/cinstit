"use client";

import { AdminGrid, AdminPanel } from "@/components/admin/AdminShell";
import { AttributesAdminHeader } from "@/components/admin/attributes/components/AttributesAdminHeader";
import { AttributesAdminFilters } from "@/components/admin/attributes/components/AttributesAdminFilters";
import { AttributesAdminList } from "@/components/admin/attributes/components/AttributesAdminList";
import { AttributesAdminModals } from "@/components/admin/attributes/components/AttributesAdminModals";

export function AttributesAdminShell() {
  return (
    <AdminGrid>
      <AdminPanel className="p-4 md:p-8 overflow-hidden">
        <AttributesAdminHeader titleClassName="font-anton" />
        <AttributesAdminFilters />
        <AttributesAdminList titleClassName="font-anton" />
      </AdminPanel>
      <AttributesAdminModals titleClassName="font-anton" />
    </AdminGrid>
  );
}
