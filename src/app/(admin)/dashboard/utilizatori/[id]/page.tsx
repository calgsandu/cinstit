import { UserDetailsClient } from "@/components/admin/users/components/UserDetailsClient";
import { getAdminUserDetailsData } from "@/lib/services/admin-users";

type UserDetailsPageProps = {
  params: Promise<{ id: string }>;
};

export default async function UserDetailsPage({ params }: UserDetailsPageProps) {
  const { id } = await params;
  const currentId = id ? decodeURIComponent(id).trim() : "";
  const { user, orders } = await getAdminUserDetailsData(currentId);

  return <UserDetailsClient user={user} orders={orders} />;
}
