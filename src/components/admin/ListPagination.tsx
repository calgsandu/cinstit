"use client";

import { PaginationControls } from "@/components/admin/PaginationControls";
import { cn } from "@/lib/utils";
import type { PaginationView } from "@/lib/pagination";

type ListPaginationProps = {
  pagination: PaginationView;
  className?: string;
};

export function ListPagination({ pagination, className }: ListPaginationProps) {
  return (
    <PaginationControls
      className={cn("mt-6", className)}
      page={pagination.page}
      pageSize={pagination.pageSize}
      totalItems={pagination.totalItems}
      totalPages={pagination.totalPages}
    />
  );
}
