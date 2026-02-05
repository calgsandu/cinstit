import { mockUsers } from "@/components/admin/users/mocks";
import { mockOrders } from "@/components/admin/orders/mocks";
import { UsersListProvider } from "@/context/admin/UsersListContext";
import { UsersListShell } from "@/components/admin/users/components/UsersListShell";

export default function AdminUsersPage() {
  return (
    <UsersListProvider users={mockUsers} orders={mockOrders}>
      <UsersListShell />
    </UsersListProvider>
  );
}
