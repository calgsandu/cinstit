import { mockUsers } from "@/features/users/mocks";
import { mockOrders } from "@/features/orders/mocks";
import { UserDetailsClient } from "@/features/users/components/UserDetailsClient";

type UserDetailsPageProps = {
  params: { id: string };
};

export default function UserDetailsPage({ params }: UserDetailsPageProps) {
  const currentId = params?.id ? decodeURIComponent(params.id).trim() : "";
  const normalized = currentId.toLowerCase();
  const user =
    mockUsers.find((candidate) => candidate.id.toLowerCase() === normalized) ??
    null;

  return <UserDetailsClient user={user} orders={mockOrders} />;
}
