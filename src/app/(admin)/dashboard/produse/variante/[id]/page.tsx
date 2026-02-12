import { VariantDetailsClient } from "@/components/admin/products/components/VariantDetailsClient";
import { getVariantAttributeOptions, getVariantDetailsById } from "@/lib/services/products";
import { notFound } from "next/navigation";

type VariantPageProps = {
  params: Promise<{ id: string }> | { id: string };
};

export default async function VariantaPage({ params }: VariantPageProps) {
  const resolvedParams = await params;
  const variantId = resolvedParams?.id
    ? decodeURIComponent(resolvedParams.id).trim()
    : "";
  const parsedId = Number(variantId);
  if (!Number.isInteger(parsedId) || parsedId <= 0) {
    notFound();
  }

  const [initialDetalii, attributeOptions] = await Promise.all([
    getVariantDetailsById(parsedId),
    getVariantAttributeOptions(parsedId),
  ]);

  if (!initialDetalii) {
    notFound();
  }

  return (
    <VariantDetailsClient
      initialDetalii={initialDetalii}
      variantId={parsedId}
      attributeOptions={attributeOptions}
    />
  );
}
