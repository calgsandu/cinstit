import { VariantDetailsClient } from "@/components/admin/products/components/VariantDetailsClient";
import type { VariantaDetalii } from "@/components/admin/products/types";
import {
  mockProducts,
  varianteDetalii,
} from "@/components/admin/products/mocks";

function buildDetaliiFromMocks(variantId: string): VariantaDetalii | undefined {
  const match = mockProducts
    .flatMap((product) =>
      product.variants.map((variant) => ({ product, variant })),
    )
    .find(
      ({ variant }) =>
        variant.id === variantId || String(variant.dbId) === variantId,
    );

  if (!match) return undefined;

  const { product, variant } = match;
  const produsId = product.dbId ?? Number(product.id) ?? 0;
  const variantaDbId = variant.dbId ?? produsId;
  const nowIso = new Date().toISOString();

  return {
    varianta: {
      id: variant.id,
      dbId: variantaDbId,
      produsId: Number.isFinite(produsId) ? produsId : 0,
      produs: {
        id: Number.isFinite(produsId) ? produsId : 0,
        nume: product.name,
        brand: { id: 0, nume: product.brand },
        subcategorie: { id: 0, nume: product.subcategory },
      },
      slug: `${product.name}-${variant.sku}`.toLowerCase().replace(/\s+/g, "-"),
      sku: variant.sku,
      esteActiva: product.status === "Activ",
      esteNou: false,
      esteTop: false,
      createdAt: nowIso,
      deletedAt: product.status === "Activ" ? null : nowIso,
    },
    preturi: [
      {
        id: 0,
        variantaProdusId: Number.isFinite(variantaDbId) ? variantaDbId : 0,
        tip: "standard",
        valoare: variant.price,
        valuta: "LEI",
        validDin: nowIso,
      },
    ],
    atribute: [],
    imagini: [
      {
        id: 0,
        variantaProdusId: Number.isFinite(variantaDbId) ? variantaDbId : 0,
        url: variant.image,
        alt: variant.name,
        estePrincipala: true,
      },
    ],
    stoc: {
      curent: variant.stock,
      istoric: [],
    },
  };
}

type VariantPageProps = {
  params: { id: string };
};

export default function VariantaPage({ params }: VariantPageProps) {
  const variantId = params?.id ? decodeURIComponent(params.id).trim() : "";
  const cachedEntry =
    (variantId && varianteDetalii[variantId]) ||
    Object.values(varianteDetalii).find(
      (entry) => String(entry.varianta.dbId) === variantId,
    );
  const fromCache = cachedEntry ? structuredClone(cachedEntry) : undefined;
  const fromMocks = variantId ? buildDetaliiFromMocks(variantId) : undefined;
  const initialDetalii = fromCache ?? fromMocks;

  return <VariantDetailsClient initialDetalii={initialDetalii} />;
}
