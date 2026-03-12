import {
  UsersListProvider,
  UsersListShell,
  getAdminUsersPageDataPaginated,
  type RoleFilter,
} from "@/features/admin-users";
import { ADMIN_PAGE_SIZE, parsePageParam } from "@/lib/pagination";

type AdminUsersPageProps = {
  searchParams?: Promise<{ page?: string; q?: string; role?: string }>;
};

const parseRoleFilter = (value?: string): RoleFilter => {
  if (value === "admin" || value === "user" || value === "all") {
    return value;
  }
  return "all";
};

export default async function AdminUsersPage({
  searchParams,
}: AdminUsersPageProps) {
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const page = parsePageParam(resolvedSearchParams.page);
  const q = resolvedSearchParams.q?.trim() ?? "";
  const role = parseRoleFilter(resolvedSearchParams.role);
  const { users, orders, pagination } = await getAdminUsersPageDataPaginated({
    page,
    pageSize: ADMIN_PAGE_SIZE,
    q,
    role,
  });

  return (
    <UsersListProvider
      users={users}
      orders={orders}
      initialSearchTerm={q}
      initialRoleFilter={role}
      totalItems={pagination.totalItems}
    >
      <UsersListShell pagination={pagination} />
    </UsersListProvider>
  );
}
