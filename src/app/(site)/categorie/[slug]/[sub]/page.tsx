import type { Metadata } from "next";
import type { CategorySearchParams } from "@/features/catalog/category-query-state";
import { buildCategoryMetadata, CategoryRoute } from "../../category-route";

type PageProps = {
  params: Promise<{ slug: string; sub: string }>;
  searchParams?: Promise<CategorySearchParams>;
};

export async function generateMetadata({ params, searchParams }: PageProps): Promise<Metadata> {
  const [{ slug, sub }, resolved] = await Promise.all([params, searchParams ?? Promise.resolve({})]);
  return buildCategoryMetadata({ slug, sub, searchParams: resolved });
}

export default async function SubcategoryPage({ params, searchParams }: PageProps) {
  const [{ slug, sub }, resolved] = await Promise.all([params, searchParams ?? Promise.resolve({})]);
  return <CategoryRoute slug={slug} sub={sub} searchParams={resolved} />;
}
