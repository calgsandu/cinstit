import type { Metadata } from "next";
import type { CategorySearchParams } from "@/features/catalog/category-query-state";
import { buildCategoryMetadata, CategoryRoute } from "../category-route";

type PageProps = {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<CategorySearchParams>;
};

export async function generateMetadata({ params, searchParams }: PageProps): Promise<Metadata> {
  const [{ slug }, resolved] = await Promise.all([params, searchParams ?? Promise.resolve({})]);
  return buildCategoryMetadata({ slug, searchParams: resolved });
}

export default async function CategoryPage({ params, searchParams }: PageProps) {
  const [{ slug }, resolved] = await Promise.all([params, searchParams ?? Promise.resolve({})]);
  return <CategoryRoute slug={slug} searchParams={resolved} />;
}
