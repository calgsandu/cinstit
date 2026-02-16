import { OrdersListProvider } from "@/context/admin/OrdersListContext";
import { OrdersListShell } from "@/components/admin/orders/components/OrdersListShell";
import { getAdminOrdersPageData } from "@/lib/services/admin-orders";

type AdminOrdersPageProps = {
  searchParams?: Promise<{
    q?: string;
  }>;
};

export default async function AdminOrdersPage({
  searchParams,
}: AdminOrdersPageProps) {
  const orders = await getAdminOrdersPageData();
  const resolvedSearchParams = searchParams ? await searchParams : {};

  return (
    <OrdersListProvider
      orders={orders}
      initialSearchTerm={resolvedSearchParams.q ?? ""}
    >
      <OrdersListShell />
    </OrdersListProvider>
  );
}
