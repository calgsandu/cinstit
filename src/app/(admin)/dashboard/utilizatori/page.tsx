import { mockUsers } from "@/features/users/mocks";
import { mockOrders } from "@/features/orders/mocks";
import { UsersListProvider } from "@/features/users/context/UsersListContext";
import { UsersListShell } from "@/features/users/components/UsersListShell";

export default function AdminUsersPage() {
  return (
    <UsersListProvider users={mockUsers} orders={mockOrders}>
      <UsersListShell />
    </UsersListProvider>
  );
}
