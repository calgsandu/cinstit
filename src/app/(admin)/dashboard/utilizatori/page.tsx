import { UsersListProvider } from "@/context/admin/UsersListContext";
import { UsersListShell } from "@/components/admin/users/components/UsersListShell";
import { getAdminUsersPageData } from "@/lib/services/admin-users";

export default async function AdminUsersPage() {
  const { users, orders } = await getAdminUsersPageData();

  return (
    <UsersListProvider users={users} orders={orders}>
      <UsersListShell />
    </UsersListProvider>
  );
}
