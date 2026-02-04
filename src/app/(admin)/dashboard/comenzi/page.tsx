import { mockOrders } from "@/features/orders/mocks";
import { OrdersListProvider } from "@/features/orders/context/OrdersListContext";
import { OrdersListShell } from "@/features/orders/components/OrdersListShell";

type AdminOrdersPageProps = {
  searchParams?: {
    q?: string;
  };
};

export default function AdminOrdersPage({ searchParams }: AdminOrdersPageProps) {
  return (
    <OrdersListProvider
      orders={mockOrders}
      initialSearchTerm={searchParams?.q ?? ""}
    >
      <OrdersListShell />
    </OrdersListProvider>
  );
}
