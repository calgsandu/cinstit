import { OrderDetailsClient } from "@/components/admin/orders/components/OrderDetailsClient";
import { notFound } from "next/navigation";
import { getAdminOrderDetailsData } from "@/lib/services/admin-orders";

type OrderDetailsPageProps = {
  params: Promise<{ id: string }>;
};

export default async function OrderDetailsPage({ params }: OrderDetailsPageProps) {
  const { id } = await params;
  const rawId = id ? decodeURIComponent(id).trim() : "";
  if (!/^\d+$/.test(rawId)) {
    notFound();
  }

  const { order } = await getAdminOrderDetailsData(rawId);
  if (!order) {
    notFound();
  }

  return <OrderDetailsClient order={order} />;
}
