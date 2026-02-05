import { mockOrders } from "@/components/admin/orders/mocks";
import { OrderDetailsClient } from "@/components/admin/orders/components/OrderDetailsClient";

type OrderDetailsPageProps = {
  params: { id: string };
};

export default function OrderDetailsPage({ params }: OrderDetailsPageProps) {
  const rawId = params?.id ? decodeURIComponent(params.id).trim() : "";
  const normalizedDigits = rawId.replace(/\D/g, "");
  const numericId = Number(normalizedDigits || rawId);
  const candidates = new Set<string>();
  if (rawId) candidates.add(rawId);
  if (normalizedDigits) candidates.add(normalizedDigits);
  if (!Number.isNaN(numericId)) candidates.add(String(numericId));

  const order =
    mockOrders.find((candidate) => candidates.has(String(candidate.id))) ??
    null;

  return <OrderDetailsClient order={order} />;
}
