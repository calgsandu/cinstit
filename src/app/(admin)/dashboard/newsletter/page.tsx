import {
  AdminNewsletterShell,
  getAdminNewsletterPageDataPaginated,
} from "@/features/admin-newsletter";
import { buildAdminNewsletterBaseEmail } from "@/lib/notifications/admin-newsletter-base";
import { ADMIN_PAGE_SIZE, parsePageParam } from "@/lib/pagination";

type AdminNewsletterPageProps = {
  searchParams?: Promise<{ page?: string; q?: string }>;
};

export default async function AdminNewsletterPage({
  searchParams,
}: AdminNewsletterPageProps) {
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const page = parsePageParam(resolvedSearchParams.page);
  const q = resolvedSearchParams.q?.trim() ?? "";
  const data = await getAdminNewsletterPageDataPaginated({
    page,
    pageSize: ADMIN_PAGE_SIZE,
    q,
  });
  const template = buildAdminNewsletterBaseEmail();

  return (
    <AdminNewsletterShell
      subscribers={data.subscribers}
      pagination={data.pagination}
      searchTerm={data.searchTerm}
      allEmails={data.allEmails}
      stats={data.stats}
      template={template}
    />
  );
}
