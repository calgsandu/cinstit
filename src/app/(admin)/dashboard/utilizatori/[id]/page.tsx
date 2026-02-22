import { UserDetailsClient } from "@/components/admin/users/components/UserDetailsClient";
import { notFound } from "next/navigation";
import { getAdminUserDetailsData } from "@/lib/services/admin-users";

type UserDetailsPageProps = {
  params: Promise<{ id: string }>;
};

export default async function UserDetailsPage({ params }: UserDetailsPageProps) {
  const { id } = await params;
  const currentId = id ? decodeURIComponent(id).trim() : "";
  if (!currentId) {
    notFound();
  }

  const { user, orders } = await getAdminUserDetailsData(currentId);
  if (!user) {
    notFound();
  }

  return <UserDetailsClient user={user} orders={orders} />;
}
