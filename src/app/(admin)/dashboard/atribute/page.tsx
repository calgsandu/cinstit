import { AttributesAdminProvider } from "@/context/admin/AttributesAdminContext";
import { AttributesAdminShell } from "@/components/admin/attributes/components/AttributesAdminShell";
import { ADMIN_PAGE_SIZE, parsePageParam } from "@/lib/pagination";
import { getAttributesAdminDataPaginated } from "@/lib/services/attributes";

type AttributesAdminPageProps = {
  searchParams?: Promise<{ page?: string }>;
};

export default async function AttributesAdminPage({
  searchParams,
}: AttributesAdminPageProps) {
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const page = parsePageParam(resolvedSearchParams.page);
  const { attributes, pagination } = await getAttributesAdminDataPaginated({
    page,
    pageSize: ADMIN_PAGE_SIZE,
  });

  return (
    <AttributesAdminProvider initialAttributes={attributes}>
      <AttributesAdminShell pagination={pagination} />
    </AttributesAdminProvider>
  );
}
