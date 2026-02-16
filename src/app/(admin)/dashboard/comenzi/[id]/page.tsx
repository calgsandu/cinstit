import { OrderDetailsClient } from "@/components/admin/orders/components/OrderDetailsClient";
import { getAdminOrderDetailsData } from "@/lib/services/admin-orders";

type OrderDetailsPageProps = {
  params: Promise<{ id: string }>;
};

export default async function OrderDetailsPage({ params }: OrderDetailsPageProps) {
  const { id } = await params;
  const rawId = id ? decodeURIComponent(id).trim() : "";
  const { order } = await getAdminOrderDetailsData(rawId);

  return <OrderDetailsClient order={order} />;
}
