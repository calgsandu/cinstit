import { Suspense } from "react";
import {
  UserDetailsClient,
  getAdminUserDetailsData,
} from "@/features/admin-users";
import { AdminRouteLoading } from "@/components/admin/AdminRouteLoading";
import { notFound } from "next/navigation";

type UserDetailsPageProps = {
  params: Promise<{ id: string }>;
};

async function UserDetailsSection({ params }: UserDetailsPageProps) {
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

export default function UserDetailsPage({ params }: UserDetailsPageProps) {
  return (
    <Suspense fallback={<AdminRouteLoading />}>
      <UserDetailsSection params={params} />
    </Suspense>
  );
}
