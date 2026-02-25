"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

type PaginationControlsProps = {
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  className?: string;
};

function createPageUrl(
  pathname: string,
  searchParams: URLSearchParams,
  pageNumber: number,
  totalPages: number,
): string {
  const normalized = Math.max(1, Math.min(totalPages || 1, pageNumber));
  const params = new URLSearchParams(searchParams.toString());
  if (normalized <= 1) {
    params.delete("page");
  } else {
    params.set("page", String(normalized));
  }
  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
}

export function PaginationControls({
  page,
  totalPages,
  totalItems,
  pageSize,
  className,
}: PaginationControlsProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const hasMultiplePages = totalPages > 1;
  const canGoPrev = page > 1;
  const canGoNext = page < totalPages;
  const from = totalItems === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, totalItems);

  const prevUrl = createPageUrl(pathname, searchParams, page - 1, totalPages);
  const nextUrl = createPageUrl(pathname, searchParams, page + 1, totalPages);

  const buttonBaseClass =
    "inline-flex w-full items-center justify-center gap-1 rounded-full border px-2.5 py-1.5 text-xs font-semibold transition-colors sm:w-auto sm:px-3 sm:text-sm";

  return (
    <div
      className={cn(
        "rounded-2xl border border-cinstit-brown/15 bg-white/80 px-3 py-3 sm:px-4",
        className,
      )}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm font-medium text-cinstit-brown/70 text-center sm:text-left">
          Afisare {from}-{to} din {totalItems}
        </p>

        <div className="grid grid-cols-3 items-center gap-2 sm:flex sm:justify-end">
          {canGoPrev ? (
            <Link
              href={prevUrl}
              className={cn(
                buttonBaseClass,
                "border-cinstit-brown/25 text-cinstit-brown hover:bg-cinstit-highlight whitespace-nowrap",
              )}
            >
              <ChevronLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Inapoi</span>
            </Link>
          ) : (
            <span
              className={cn(
                buttonBaseClass,
                "cursor-not-allowed border-cinstit-brown/10 text-cinstit-brown/40 whitespace-nowrap",
              )}
            >
              <ChevronLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Inapoi</span>
            </span>
          )}

          <span className="min-w-0 text-center text-xs font-semibold text-cinstit-brown sm:min-w-24 sm:text-sm">
            Pagina {page} / {Math.max(totalPages, 1)}
          </span>

          {canGoNext && hasMultiplePages ? (
            <Link
              href={nextUrl}
              className={cn(
                buttonBaseClass,
                "border-cinstit-brown/25 text-cinstit-brown hover:bg-cinstit-highlight whitespace-nowrap",
              )}
            >
              <span className="hidden sm:inline">Inainte</span>
              <ChevronRight className="h-4 w-4" />
            </Link>
          ) : (
            <span
              className={cn(
                buttonBaseClass,
                "cursor-not-allowed border-cinstit-brown/10 text-cinstit-brown/40 whitespace-nowrap",
              )}
            >
              <span className="hidden sm:inline">Inainte</span>
              <ChevronRight className="h-4 w-4" />
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
