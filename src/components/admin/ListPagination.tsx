"use client";

import { PaginationControls } from "@/components/admin/PaginationControls";
import type { PaginationView } from "@/lib/pagination";

type ListPaginationProps = {
  pagination: PaginationView;
};

export function ListPagination({ pagination }: ListPaginationProps) {
  return (
    <PaginationControls
      className="mt-6"
      page={pagination.page}
      pageSize={pagination.pageSize}
      totalItems={pagination.totalItems}
      totalPages={pagination.totalPages}
    />
  );
}
