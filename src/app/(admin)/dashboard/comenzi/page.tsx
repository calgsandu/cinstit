import { mockOrders } from "@/components/admin/orders/mocks";
import { OrdersListProvider } from "@/context/admin/OrdersListContext";
import { OrdersListShell } from "@/components/admin/orders/components/OrdersListShell";

type AdminOrdersPageProps = {
  searchParams?: {
    q?: string;
  };
};

export default function AdminOrdersPage({
  searchParams,
}: AdminOrdersPageProps) {
  return (
    <OrdersListProvider
      orders={mockOrders}
      initialSearchTerm={searchParams?.q ?? ""}
    >
      <OrdersListShell />
    </OrdersListProvider>
  );
}
