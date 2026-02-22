import { OrdersListProvider } from "@/context/admin/OrdersListContext";
import { OrdersListShell } from "@/components/admin/orders/components/OrdersListShell";
import { ADMIN_PAGE_SIZE, parsePageParam } from "@/lib/pagination";
import { getAdminOrdersPageData } from "@/lib/services/admin-orders";
import type {
  DateFilter,
  StatusFilter,
} from "@/components/admin/orders/types";

type AdminOrdersPageProps = {
  searchParams?: Promise<{
    q?: string;
    page?: string;
    status?: string;
    date?: string;
  }>;
};

const parseStatusFilter = (value?: string): StatusFilter => {
  if (
    value === "in_asteptare" ||
    value === "platita" ||
    value === "in_livrare" ||
    value === "finalizata" ||
    value === "anulata" ||
    value === "in_retur" ||
    value === "all"
  ) {
    return value;
  }
  return "all";
};

const parseDateFilter = (value?: string): DateFilter => {
  if (value === "today" || value === "week" || value === "month" || value === "all") {
    return value;
  }
  return "all";
};

export default async function AdminOrdersPage({
  searchParams,
}: AdminOrdersPageProps) {
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const page = parsePageParam(resolvedSearchParams.page);
  const q = resolvedSearchParams.q?.trim() ?? "";
  const status = parseStatusFilter(resolvedSearchParams.status);
  const date = parseDateFilter(resolvedSearchParams.date);
  const { orders, pagination } = await getAdminOrdersPageData({
    page,
    pageSize: ADMIN_PAGE_SIZE,
    q,
    status,
    date,
  });

  return (
    <OrdersListProvider
      orders={orders}
      initialSearchTerm={q}
      initialStatusFilter={status}
      initialDateFilter={date}
      totalItems={pagination.totalItems}
    >
      <OrdersListShell pagination={pagination} />
    </OrdersListProvider>
  );
}
