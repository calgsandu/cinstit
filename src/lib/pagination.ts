export const ADMIN_PAGE_SIZE = 10;

export type PaginationMeta = {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  offset: number;
};

export type PaginationView = Pick<
  PaginationMeta,
  "page" | "pageSize" | "totalItems" | "totalPages"
>;

export const parsePageParam = (value?: string | null): number => {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) return 1;
  return parsed;
};

export const buildPaginationMeta = ({
  page = 1,
  pageSize = ADMIN_PAGE_SIZE,
  totalItems,
}: {
  page?: number;
  pageSize?: number;
  totalItems: number;
}): PaginationMeta => {
  const normalizedPageSize = Math.max(
    1,
    Math.min(ADMIN_PAGE_SIZE, Math.trunc(pageSize)),
  );
  const totalPages = Math.max(1, Math.ceil(totalItems / normalizedPageSize));
  const normalizedPage = Math.max(1, Math.min(totalPages, Math.trunc(page)));
  const offset = (normalizedPage - 1) * normalizedPageSize;

  return {
    page: normalizedPage,
    pageSize: normalizedPageSize,
    totalItems,
    totalPages,
    offset,
  };
};

export const ensurePaginatedWindow = <T>(
  items: T[],
  pagination: Pick<PaginationMeta, "page" | "pageSize">,
): T[] => {
  if (items.length <= pagination.pageSize) {
    return items;
  }

  const start = (pagination.page - 1) * pagination.pageSize;
  const end = start + pagination.pageSize;
  return items.slice(start, end);
};
