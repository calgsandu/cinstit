"use client";

import { useMemo, useState, type ReactNode } from "react";
import { ArrowDownUp, ArrowUp, ArrowDown, Rows3, Rows2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { EmptyState } from "@/components/admin/EmptyState";
import {
  adminFloatingSurfaceClass,
  adminPillSurfaceClass,
} from "@/components/admin/admin-theme";

type DataTableSortDirection = "asc" | "desc";
type DataTableDensity = "comfortable" | "compact";

export type DataTableColumn<T> = {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
  sortValue?: (row: T) => string | number;
  align?: "left" | "center" | "right";
  className?: string;
  headerClassName?: string;
};

type DataTableProps<T> = {
  columns: DataTableColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  mobileFallback?: ReactNode;
  defaultSortKey?: string;
  defaultSortDirection?: DataTableSortDirection;
  stickyHeader?: boolean;
  className?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
};

const alignClassMap: Record<NonNullable<DataTableColumn<unknown>["align"]>, string> = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
};

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  mobileFallback,
  defaultSortKey,
  defaultSortDirection = "asc",
  stickyHeader = true,
  className,
  emptyTitle = "Nu exista rezultate",
  emptyDescription = "Schimba filtrele sau incearca o cautare diferita.",
  emptyAction,
}: DataTableProps<T>) {
  const [sortKey, setSortKey] = useState<string | undefined>(defaultSortKey);
  const [sortDirection, setSortDirection] =
    useState<DataTableSortDirection>(defaultSortDirection);
  const [density, setDensity] = useState<DataTableDensity>("comfortable");

  const sortableColumns = useMemo(
    () => new Map(columns.filter((column) => column.sortValue).map((column) => [column.key, column])),
    [columns],
  );

  const sortedRows = useMemo(() => {
    if (!sortKey) return rows;
    const sortColumn = sortableColumns.get(sortKey);
    if (!sortColumn?.sortValue) return rows;
    return [...rows].sort((a, b) => {
      const left = sortColumn.sortValue!(a);
      const right = sortColumn.sortValue!(b);
      if (typeof left === "number" && typeof right === "number") {
        return sortDirection === "asc" ? left - right : right - left;
      }
      const result = String(left).localeCompare(String(right), "ro", {
        numeric: true,
        sensitivity: "base",
      });
      return sortDirection === "asc" ? result : -result;
    });
  }, [rows, sortDirection, sortKey, sortableColumns]);

  const rowPaddingClass =
    density === "compact" ? "px-3 py-2.5 text-xs" : "px-4 py-3.5 text-sm";

  const handleSort = (key: string) => {
    if (!sortableColumns.has(key)) return;
    if (sortKey === key) {
      setSortDirection((current) => (current === "asc" ? "desc" : "asc"));
      return;
    }
    setSortKey(key);
    setSortDirection("asc");
  };

  return (
    <>
      {mobileFallback ? <div className="md:hidden">{mobileFallback}</div> : null}

      <div className={cn("hidden md:block", className)}>
        <div className="mb-3 flex items-center justify-end">
          <div className={cn(adminPillSurfaceClass, "inline-flex items-center p-1")}>
            <button
              type="button"
              onClick={() => setDensity("comfortable")}
              className={cn(
                "rounded-full px-3 py-1.5 text-xs font-semibold transition-colors",
                density === "comfortable"
                  ? "bg-cinstit-brown text-cinstit-secondary"
                  : "text-cinstit-brown hover:bg-cinstit-highlight/28",
              )}
              title="Randuri confortabile"
            >
              <span className="inline-flex items-center gap-1">
                <Rows3 className="h-3.5 w-3.5" />
                Confort
              </span>
            </button>
            <button
              type="button"
              onClick={() => setDensity("compact")}
              className={cn(
                "rounded-full px-3 py-1.5 text-xs font-semibold transition-colors",
                density === "compact"
                  ? "bg-cinstit-brown text-cinstit-secondary"
                  : "text-cinstit-brown hover:bg-cinstit-highlight/28",
              )}
              title="Randuri compacte"
            >
              <span className="inline-flex items-center gap-1">
                <Rows2 className="h-3.5 w-3.5" />
                Compact
              </span>
            </button>
          </div>
        </div>

        <div className={cn(adminFloatingSurfaceClass, "overflow-x-auto rounded-[1.7rem]")}>
          <table className="w-full border-collapse">
            <thead
              className={cn(
                "bg-[#fbf6ea]/80",
                stickyHeader && "sticky top-0 z-10",
              )}
            >
              <tr>
                {columns.map((column) => {
                  const isSortable = Boolean(column.sortValue);
                  const isActive = sortKey === column.key;
                  const headerAlignClass = alignClassMap[column.align ?? "left"];
                  const sortIcon = !isActive ? (
                    <ArrowDownUp className="h-3.5 w-3.5" />
                  ) : sortDirection === "asc" ? (
                    <ArrowUp className="h-3.5 w-3.5" />
                  ) : (
                    <ArrowDown className="h-3.5 w-3.5" />
                  );
                  return (
                    <th
                      key={column.key}
                      className={cn(
                        "border-b border-cinstit-brown/12 px-4 py-3 text-xs font-bold uppercase tracking-wide text-cinstit-brown/72",
                        headerAlignClass,
                        column.headerClassName,
                      )}
                      scope="col"
                      aria-sort={
                        isSortable
                          ? isActive
                            ? sortDirection === "asc"
                              ? "ascending"
                              : "descending"
                            : "none"
                          : undefined
                      }
                    >
                      {isSortable ? (
                        <button
                          type="button"
                          onClick={() => handleSort(column.key)}
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-full px-2 py-1 transition-colors",
                            headerAlignClass,
                            headerAlignClass === "text-right" && "ml-auto",
                            headerAlignClass === "text-center" && "mx-auto",
                            isActive
                              ? "bg-cinstit-main/55 text-cinstit-brown"
                              : "text-cinstit-brown/78 hover:bg-cinstit-highlight/24",
                          )}
                        >
                          <span>{column.header}</span>
                          {sortIcon}
                        </button>
                      ) : (
                        column.header
                      )}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {sortedRows.length === 0 ? (
                <tr>
                  <td colSpan={columns.length} className="px-6 py-12 text-center">
                    <EmptyState
                      title={emptyTitle}
                      description={emptyDescription}
                      action={emptyAction}
                      className="border-0 bg-transparent px-0 py-0"
                    />
                  </td>
                </tr>
              ) : (
                sortedRows.map((row) => (
                  <tr
                    key={rowKey(row)}
                    className="border-b border-cinstit-brown/8 last:border-b-0 transition-colors hover:bg-cinstit-highlight/20"
                  >
                    {columns.map((column) => {
                      const alignClass = alignClassMap[column.align ?? "left"];
                      return (
                        <td
                          key={`${rowKey(row)}-${column.key}`}
                          className={cn(
                            rowPaddingClass,
                            "text-cinstit-brown",
                            alignClass,
                            column.className,
                          )}
                        >
                          {column.render(row)}
                        </td>
                      );
                    })}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
