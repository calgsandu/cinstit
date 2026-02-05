"use client";

import { useMemo, useState, useEffect, type ReactNode } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Tag,
  Plus,
  PenSquare,
  TrendingUp,
  History,
  X,
  Edit3,
  Trash2,
  ChevronDown,
  DollarSign,
  Image as ImageIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { AdminGrid, AdminPanel } from "@/components/admin/AdminShell";
import type {
  VariantaDetalii,
  Pret,
  StockEntry,
  ImagineProdus,
  VariantaAtribut,
  TipPret,
} from "@/components/admin/products/types";
import {
  attributeOptions,
  motivLabels,
  tipPretLabels,
  mockProducts,
  varianteDetalii,
} from "@/components/admin/products/mocks";
import {
  formatDate,
  getActivePrice,
  overlaps,
} from "@/components/admin/products/utils";
import Image from "next/image";

type VariantDetailsClientProps = {
  initialDetalii?: VariantaDetalii;
};

const resolveDetaliiFromId = (
  variantId: string,
): VariantaDetalii | undefined => {
  const cached =
    varianteDetalii[variantId] ??
    Object.values(varianteDetalii).find(
      (entry) => String(entry.varianta.dbId) === variantId,
    );
  if (cached) return structuredClone(cached);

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
};

export function VariantDetailsClient({
  initialDetalii,
}: VariantDetailsClientProps) {
  const params = useParams<{ id: string }>();
  const rawId = params?.id ? decodeURIComponent(params.id).trim() : "";
  const resolvedDetalii = useMemo(() => {
    if (initialDetalii) return structuredClone(initialDetalii);
    return rawId ? resolveDetaliiFromId(rawId) : undefined;
  }, [initialDetalii, rawId]);

  const key =
    rawId || (initialDetalii ? String(initialDetalii.varianta.id) : "missing");
  return (
    <VariantDetailsClientInner key={key} initialDetalii={resolvedDetalii} />
  );
}

function VariantDetailsClientInner({
  initialDetalii,
}: VariantDetailsClientProps) {
  const router = useRouter();

  const [detalii, setDetalii] = useState<VariantaDetalii | undefined>(() =>
    initialDetalii ? structuredClone(initialDetalii) : undefined,
  );
  const [priceModal, setPriceModal] = useState<{
    mode: "create" | "edit";
    price?: Pret;
  } | null>(null);
  const [stockModalOpen, setStockModalOpen] = useState(false);
  const [isStockHistoryOpen, setStockHistoryOpen] = useState(false);
  const [attrModal, setAttrModal] = useState<{
    mode: "create" | "edit";
    entry?: VariantaAtribut;
  } | null>(null);
  const [imageModal, setImageModal] = useState<{
    mode: "create" | "edit";
    image?: ImagineProdus;
  } | null>(null);
  const [variantModalOpen, setVariantModal] = useState(false);
  const [isPriceHistoryOpen, setPriceHistoryOpen] = useState(false);

  const handleDeleteAttribute = (attributeId: number) => {
    if (!confirm("Esti sigur ca vrei sa stergi acest atribut?")) {
      return;
    }
    setDetalii((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        atribute: prev.atribute.filter((atribut) => atribut.id !== attributeId),
      };
    });
  };

  const handleDeleteImage = (imageId: number) => {
    if (!confirm("Stergi aceasta imagine?")) {
      return;
    }
    setDetalii((prev) => {
      if (!prev) return prev;
      const remaining = prev.imagini.filter((img) => img.id !== imageId);
      const hasPrincipal = remaining.some((img) => img.estePrincipala);
      const normalized = hasPrincipal
        ? remaining
        : remaining.map((img, idx) => ({
            ...img,
            estePrincipala: idx === 0,
          }));
      return {
        ...prev,
        imagini: normalized,
      };
    });
  };

  const pretActiv = useMemo(
    () => detalii && getActivePrice(detalii.preturi),
    [detalii],
  );
  const imaginiSortate = detalii
    ? [...detalii.imagini].sort(
        (a, b) => Number(b.estePrincipala) - Number(a.estePrincipala),
      )
    : [];

  if (!detalii) {
    return (
      <div className="min-h-screen grid grid-cols-12 gap-4">
        <div
          className={cn(
            "col-span-12 md:col-start-4 md:col-end-13 bg-white border border-dashed border-red-300 rounded-3xl p-10 text-center space-y-4",
            "text-cinstit-brown",
          )}
        >
          <p className={cn("text-2xl font-bold", "font-anton")}>
            Varianta nu exista in cache-ul local.
          </p>
          <p>
            Verifica daca varianta a fost adaugata in schema drizzle sau
            actualizeaza mock-urile.
          </p>
          <button
            onClick={() => router.push("/dashboard/produse/vizualizare")}
            className="px-6 py-3 rounded-full bg-cinstit-brown text-cinstit-secondary font-semibold"
          >
            Inapoi la produse
          </button>
        </div>
      </div>
    );
  }

  const priceHistory = detalii.preturi.filter((pret) =>
    pretActiv ? pret.id !== pretActiv.id : true,
  );
  const priceHistoryCount = priceHistory.length;

  return (
    <AdminGrid>
      <AdminPanel className="p-4 md:p-8">
        {/* Header */}
        <div className="mb-6 md:mb-8">
          <button
            type="button"
            onClick={() => router.back()}
            className="flex items-center gap-2 text-cinstit-brown/70 font-semibold hover:text-cinstit-brown transition-colors mb-4"
          >
            <ArrowLeft className="w-4 h-4" /> Inapoi la produse
          </button>

          <div className="flex flex-col gap-4">
            <div>
              <p className="text-xs text-cinstit-brown/60 uppercase tracking-[0.2em] mb-1">
                ID varianta #{detalii.varianta.id}
              </p>
              <h1
                className={cn(
                  "text-2xl md:text-3xl text-cinstit-brown mb-2",
                  "font-anton",
                )}
              >
                {detalii.varianta.produs.nume}
              </h1>
              <p className="text-sm md:text-base text-cinstit-brown/70 font-medium">
                SKU {detalii.varianta.sku} •{" "}
                {detalii.varianta.produs.brand.nume} •{" "}
                {detalii.varianta.produs.subcategorie.nume}
              </p>
              <div className="flex flex-wrap gap-2 mt-3">
                <span
                  className={cn(
                    "px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wide",
                    detalii.varianta.esteActiva
                      ? "bg-green-100 text-green-700"
                      : "bg-red-100 text-red-600",
                  )}
                >
                  {detalii.varianta.esteActiva ? "Activa" : "Inactiva"}
                </span>
                {detalii.varianta.deletedAt && (
                  <span className="px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wide bg-red-50 text-red-600">
                    Marcată pt. ștergere (
                    {formatDate(detalii.varianta.deletedAt)})
                  </span>
                )}
                {pretActiv && (
                  <span className="px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wide bg-cinstit-brown text-cinstit-secondary">
                    Pret activ: {tipPretLabels[pretActiv.tip]}
                  </span>
                )}
              </div>
            </div>

            {/* Action Buttons - Mobile optimized */}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setVariantModal(true)}
                className="flex-1 min-w-[140px] px-4 py-2.5 rounded-full border-2 border-cinstit-brown/40 text-cinstit-brown font-semibold flex items-center justify-center gap-2 text-sm hover:border-cinstit-brown transition-colors"
              >
                <PenSquare className="w-4 h-4" />
                <span>Editeaza</span>
              </button>
              <button
                type="button"
                onClick={() => setImageModal({ mode: "create" })}
                className="flex-1 min-w-[140px] px-4 py-2.5 rounded-full border-2 border-cinstit-brown/40 text-cinstit-brown font-semibold flex items-center justify-center gap-2 text-sm hover:border-cinstit-brown transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Imagine</span>
              </button>
              <button
                type="button"
                onClick={() => setPriceModal({ mode: "create" })}
                className={cn(
                  "flex-1 min-w-[140px] px-4 py-2.5 rounded-full bg-cinstit-brown text-cinstit-secondary font-bold flex items-center justify-center gap-2 text-sm hover:bg-cinstit-browndeschis transition-colors",
                  "font-anton",
                )}
              >
                <Plus className="w-4 h-4" />
                <span>Pret nou</span>
              </button>
            </div>
          </div>
        </div>

        {/* Main Content - Improved responsive grid */}
        <div className="flex-1 overflow-y-auto space-y-4">
          {/* Price + Stock (before images) */}
          <div className="w-full grid gap-4 lg:grid-cols-2 lg:items-stretch">
            {/* Price Section */}
            <Section
              title="Preturi"
              subtitle="Pret activ si istoric"
              icon={<DollarSign className="w-5 h-5" />}
            >
              <div className="rounded-2xl border-2 border-cinstit-brown/10 bg-white p-4 md:p-6 space-y-4">
                <div className="flex flex-col gap-2">
                  <p className="text-xs uppercase tracking-[0.3em] text-cinstit-brown/60">
                    Pret activ
                  </p>
                  <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                      <p
                        className={cn(
                          "text-3xl md:text-5xl font-bold text-cinstit-brown",
                          "font-anton",
                        )}
                      >
                        {pretActiv
                          ? `${pretActiv.valoare.toLocaleString()} ${pretActiv.valuta}`
                          : "—"}
                      </p>
                      <p className="text-sm text-cinstit-brown/70 mt-1">
                        {pretActiv
                          ? tipPretLabels[pretActiv.tip]
                          : "Nu exista pret activ"}
                      </p>
                    </div>
                    {pretActiv && (
                      <span className="px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wide bg-green-100 text-green-700">
                        Activ acum
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 md:gap-3 text-xs md:text-sm text-cinstit-brown/80">
                  <TrendingUp className="w-4 h-4" />
                  {pretActiv ? (
                    <>
                      <span>Din {formatDate(pretActiv.validDin)}</span>
                      {pretActiv.validPana ? (
                        <span>Pana la {formatDate(pretActiv.validPana)}</span>
                      ) : (
                        <span>Fara data de terminare</span>
                      )}
                    </>
                  ) : (
                    <span>Adauga un pret pentru a incepe</span>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      if (pretActiv) {
                        setPriceModal({ mode: "edit", price: pretActiv });
                        return;
                      }
                      setPriceModal({ mode: "create" });
                    }}
                    className="flex-1 px-4 py-2.5 rounded-full bg-cinstit-brown text-cinstit-secondary font-semibold flex items-center justify-center gap-2 text-sm hover:bg-cinstit-browndeschis transition-colors"
                  >
                    <PenSquare className="w-4 h-4" /> Editeaza pret
                  </button>
                  <button
                    type="button"
                    onClick={() => setPriceModal({ mode: "create" })}
                    className="flex-1 px-4 py-2.5 rounded-full border-2 border-cinstit-brown/40 text-cinstit-brown font-semibold flex items-center justify-center gap-2 text-sm hover:border-cinstit-brown transition-colors"
                  >
                    <Plus className="w-4 h-4" /> Promotie noua
                  </button>
                </div>
              </div>

              {/* Price History */}
              <div className="mt-4 border-t border-cinstit-brown/10 pt-4">
                <button
                  type="button"
                  onClick={() => setPriceHistoryOpen((prev) => !prev)}
                  className="w-full flex items-center justify-between text-sm font-semibold text-cinstit-brown"
                >
                  <span>Vezi istoric preturi ({priceHistoryCount})</span>
                  <ChevronDown
                    className={cn(
                      "w-5 h-5 transition-transform",
                      isPriceHistoryOpen ? "rotate-180" : "rotate-0",
                    )}
                  />
                </button>
                {isPriceHistoryOpen && (
                  <div className="mt-4 space-y-3">
                    {priceHistory.length === 0 && (
                      <p className="text-sm text-cinstit-brown/60 text-center py-4">
                        Nu exista alte inregistrari.
                      </p>
                    )}
                    {priceHistory.map((pret) => (
                      <PriceHistoryCard
                        key={pret.id}
                        pret={pret}
                        onEdit={() =>
                          setPriceModal({ mode: "edit", price: pret })
                        }
                        onClose={() =>
                          alert(
                            `TODO: seteaza validPana pentru pretul ${pret.id} la acum`,
                          )
                        }
                      />
                    ))}
                  </div>
                )}
              </div>
            </Section>

            {/* Stock Section */}
            <Section
              title="Stoc"
              subtitle="Administrare stoc"
              icon={<History className="w-5 h-5" />}
            >
              <div className="flex flex-col gap-4 h-full">
                <div className="rounded-2xl border-2 border-cinstit-brown/10 bg-white p-4 md:p-6 space-y-4">
                  <div className="flex flex-col gap-2">
                    <p className="text-xs uppercase tracking-[0.3em] text-cinstit-brown/60">
                      Stoc curent
                    </p>
                    <div className="flex flex-wrap items-end justify-between gap-4">
                      <div>
                        <p
                          className={cn(
                            "text-3xl md:text-5xl font-bold text-cinstit-brown",
                            "font-anton",
                          )}
                        >
                          {detalii.stoc.curent} buc
                        </p>
                        <p className="text-sm text-cinstit-brown/70 mt-1">
                          Disponibil acum
                        </p>
                      </div>
                      <span
                        className={cn(
                          "px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wide",
                          detalii.stoc.curent > 0
                            ? "bg-green-100 text-green-700"
                            : "bg-red-100 text-red-600",
                        )}
                      >
                        {detalii.stoc.curent > 0 ? "In stoc" : "Stoc epuizat"}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setStockModalOpen(true)}
                    className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-full bg-cinstit-brown text-cinstit-secondary font-semibold hover:bg-cinstit-browndeschis transition-colors"
                  >
                    <Plus className="w-4 h-4" /> Ajustare stoc
                  </button>
                </div>

                <div className="border-t border-cinstit-brown/10 pt-4">
                  <button
                    type="button"
                    onClick={() => setStockHistoryOpen((prev) => !prev)}
                    className="w-full flex items-center justify-between text-sm font-semibold text-cinstit-brown"
                  >
                    <span>
                      Vezi istoric stoc ({detalii.stoc.istoric.length})
                    </span>
                    <ChevronDown
                      className={cn(
                        "w-5 h-5 transition-transform",
                        isStockHistoryOpen ? "rotate-180" : "rotate-0",
                      )}
                    />
                  </button>

                  {isStockHistoryOpen && (
                    <div className="mt-4 space-y-3 max-h-72 overflow-y-auto pr-1">
                      {detalii.stoc.istoric.map((entry) => (
                        <StockEntryCard key={entry.id} entry={entry} />
                      ))}
                      {detalii.stoc.istoric.length === 0 && (
                        <p className="text-sm text-cinstit-brown/60 text-center py-8">
                          Nu exista intrări in jurnal inca.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </Section>
          </div>

          {/* Images Section */}
          <Section
            title="Imagini"
            subtitle="Galerie varianta"
            icon={<ImageIcon className="w-5 h-5" />}
            action={
              <button
                type="button"
                onClick={() => setImageModal({ mode: "create" })}
                className="flex items-center gap-2 text-xs md:text-sm font-semibold text-cinstit-brown border border-cinstit-brown/30 rounded-full px-3 py-1.5 hover:border-cinstit-brown transition-colors"
              >
                <Plus className="w-3 h-3 md:w-4 md:h-4" /> Adauga
              </button>
            }
          >
            <div className="grid items-stretch gap-3 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 sm:auto-rows-fr">
              {imaginiSortate.map((imagine) => (
                <ImageCard
                  key={imagine.id}
                  imagine={imagine}
                  onSetPrimary={() => {
                    setDetalii((prev) => {
                      if (!prev) return prev;
                      return {
                        ...prev,
                        imagini: prev.imagini.map((img) => ({
                          ...img,
                          estePrincipala: img.id === imagine.id,
                        })),
                      };
                    });
                  }}
                  onEdit={() => setImageModal({ mode: "edit", image: imagine })}
                  onDelete={() => handleDeleteImage(imagine.id)}
                />
              ))}
              {imaginiSortate.length === 0 && (
                <p className="text-sm text-cinstit-brown/60 col-span-full text-center py-8">
                  Nu exista imagini inca.
                </p>
              )}
            </div>
          </Section>

          {/* Attributes Section */}
          <Section
            title="Atribute"
            subtitle="Caracteristici varianta"
            icon={<Tag className="w-5 h-5" />}
            action={
              <button
                type="button"
                onClick={() => setAttrModal({ mode: "create" })}
                className="flex items-center gap-2 text-xs md:text-sm font-semibold text-cinstit-brown border border-cinstit-brown/30 rounded-full px-3 py-1.5 hover:border-cinstit-brown transition-colors"
              >
                <Plus className="w-3 h-3 md:w-4 md:h-4" /> Asociaza
              </button>
            }
          >
            <div className="space-y-3">
              {detalii.atribute.map((atribut) => (
                <AttributeCard
                  key={atribut.id}
                  atribut={atribut}
                  onEdit={() => setAttrModal({ mode: "edit", entry: atribut })}
                  onDelete={() => handleDeleteAttribute(atribut.id)}
                />
              ))}
              {detalii.atribute.length === 0 && (
                <p className="text-sm text-cinstit-brown/60 text-center py-8">
                  Nu exista atribute inca.
                </p>
              )}
            </div>
          </Section>
        </div>

        {/* Modals */}
        {priceModal && (
          <PriceModal
            mode={priceModal.mode}
            price={priceModal.price}
            onClose={() => setPriceModal(null)}
            onSubmit={(payload) => {
              if (!detalii) return;

              const shouldValidateOverlap =
                payload.tip === "promo" || payload.tip === "reducere";
              if (shouldValidateOverlap) {
                const hasOverlap = detalii.preturi
                  .filter((p) => p.tip === payload.tip)
                  .filter((p) =>
                    priceModal.mode === "edit" && priceModal.price
                      ? p.id !== priceModal.price.id
                      : true,
                  )
                  .some((p) =>
                    overlaps(
                      p.validDin,
                      p.validPana,
                      payload.validDin,
                      payload.validPana || undefined,
                    ),
                  );

                if (hasOverlap) {
                  alert(
                    payload.tip === "promo"
                      ? "Exista deja o promotie care se suprapune in acelasi interval. Inchide/editeaza promotia existenta sau alege un interval diferit."
                      : "Exista deja o reducere care se suprapune in acelasi interval. Inchide/editeaza reducerea existenta sau alege un interval diferit.",
                  );
                  return;
                }
              }

              setDetalii((prev) => {
                if (!prev) return prev;
                if (priceModal.mode === "edit" && priceModal.price) {
                  return {
                    ...prev,
                    preturi: prev.preturi.map((existing) =>
                      existing.id === priceModal.price?.id
                        ? { ...existing, ...payload }
                        : existing,
                    ),
                  };
                }
                return {
                  ...prev,
                  preturi: [
                    ...prev.preturi,
                    {
                      id: Date.now(),
                      variantaProdusId: prev.varianta.dbId,
                      ...payload,
                    },
                  ],
                };
              });
              setPriceModal(null);
            }}
          />
        )}
        {stockModalOpen && detalii && (
          <StockModal
            currentStock={detalii.stoc.curent}
            onClose={() => setStockModalOpen(false)}
            onSubmit={(payload) => {
              setDetalii((prev) => {
                if (!prev) return prev;
                const newStoc = prev.stoc.curent + payload.delta;
                return {
                  ...prev,
                  stoc: {
                    curent: newStoc,
                    istoric: [
                      {
                        id: Date.now(),
                        variantaProdusId: prev.varianta.dbId,
                        stocActual: newStoc,
                        createdAt: new Date().toISOString(),
                        ...payload,
                      },
                      ...prev.stoc.istoric,
                    ],
                  },
                };
              });
              setStockModalOpen(false);
            }}
          />
        )}
        {attrModal && (
          <AttributeModal
            mode={attrModal.mode}
            entry={attrModal.entry}
            existingAttributeIds={detalii.atribute
              .filter((item) => item.id !== attrModal.entry?.id)
              .map((item) => item.atribut.id)}
            existingAttributeSlugs={detalii.atribute
              .filter((item) => item.id !== attrModal.entry?.id)
              .map((item) => item.atribut.slug.toLowerCase())}
            onClose={() => setAttrModal(null)}
            onSubmit={(payload) => {
              setDetalii((prev) => {
                if (!prev) return prev;
                if (attrModal.mode === "edit" && attrModal.entry) {
                  return {
                    ...prev,
                    atribute: prev.atribute.map((item) =>
                      item.id === attrModal.entry?.id
                        ? {
                            ...item,
                            atribut: {
                              id: payload.atributId ?? item.atribut.id,
                              nume: payload.nume,
                              slug: payload.slug,
                            },
                            valoare: {
                              id: payload.valoareId ?? item.valoare.id,
                              valoare: payload.valoare,
                              slug: payload.valoareSlug,
                            },
                          }
                        : item,
                    ),
                  };
                }
                const newAttrId = payload.atributId ?? Date.now();
                const newValueId = payload.valoareId ?? newAttrId + 1;
                return {
                  ...prev,
                  atribute: [
                    ...prev.atribute,
                    {
                      id: Date.now(),
                      atribut: {
                        id: newAttrId,
                        nume: payload.nume,
                        slug: payload.slug,
                      },
                      valoare: {
                        id: newValueId,
                        valoare: payload.valoare,
                        slug: payload.valoareSlug,
                      },
                    },
                  ],
                };
              });
              setAttrModal(null);
            }}
          />
        )}
        {imageModal && (
          <ImageModal
            mode={imageModal.mode}
            image={imageModal.image}
            onClose={() => setImageModal(null)}
            onSubmit={(payload) => {
              setDetalii((prev) => {
                if (!prev) return prev;
                const setPrincipal = (list: ImagineProdus[], id: number) =>
                  list.map((img) => ({
                    ...img,
                    estePrincipala: img.id === id,
                  }));
                if (imageModal.mode === "edit" && imageModal.image) {
                  const targetId = imageModal.image.id;
                  let updated = prev.imagini.map((img) =>
                    img.id === targetId
                      ? {
                          ...img,
                          url: payload.url,
                          alt: payload.alt,
                        }
                      : img,
                  );
                  if (payload.estePrincipala) {
                    updated = setPrincipal(updated, targetId);
                  }
                  return {
                    ...prev,
                    imagini: updated,
                  };
                }
                const newImageId = Date.now();
                let newImages: ImagineProdus[] = [
                  ...prev.imagini,
                  {
                    id: newImageId,
                    variantaProdusId: prev.varianta.dbId,
                    url: payload.url,
                    alt: payload.alt,
                    estePrincipala:
                      payload.estePrincipala || prev.imagini.length === 0,
                  },
                ];
                if (payload.estePrincipala || prev.imagini.length === 0) {
                  newImages = setPrincipal(newImages, newImageId);
                }
                return {
                  ...prev,
                  imagini: newImages,
                };
              });
              setImageModal(null);
            }}
          />
        )}
        {variantModalOpen && detalii && (
          <VariantModal
            initial={{
              numeProdus: detalii.varianta.produs.nume,
              slug: detalii.varianta.slug,
              sku: detalii.varianta.sku ?? "",
              esteActiva: detalii.varianta.esteActiva ?? false,
              esteNou: detalii.varianta.esteNou ?? false,
              esteTop: detalii.varianta.esteTop ?? false,
            }}
            onClose={() => setVariantModal(false)}
            onSubmit={(payload) => {
              setDetalii((prev) => {
                if (!prev) return prev;
                return {
                  ...prev,
                  varianta: {
                    ...prev.varianta,
                    slug: payload.slug,
                    sku: payload.sku,
                    esteActiva: payload.esteActiva,
                    esteNou: payload.esteNou,
                    esteTop: payload.esteTop,
                    produs: {
                      ...prev.varianta.produs,
                      nume: payload.numeProdus,
                    },
                  },
                };
              });
              setVariantModal(false);
            }}
          />
        )}
      </AdminPanel>
    </AdminGrid>
  );
}

// Component: InfoCard
function InfoCard({
  icon,
  title,
  value,
  subtitle,
}: {
  icon: ReactNode;
  title: string;
  value: string;
  subtitle?: string;
}) {
  return (
    <div className="bg-white rounded-2xl border-2 border-cinstit-brown/10 p-4 md:p-5 flex items-center justify-between">
      <div className="min-w-0 flex-1">
        <p className="text-xs uppercase tracking-[0.3em] text-cinstit-brown/60">
          {title}
        </p>
        <p
          className={cn(
            "text-2xl md:text-3xl font-bold text-cinstit-brown mt-1 word-break-words",
            "font-anton",
          )}
        >
          {value}
        </p>
        {subtitle && (
          <p className="text-xs md:text-sm text-cinstit-brown/60 mt-1">
            {subtitle}
          </p>
        )}
      </div>
      <div className="w-10 h-10 md:w-12 md:h-12 rounded-2xl bg-cinstit-secondary text-cinstit-brown flex items-center justify-center shrink-0 ml-3">
        {icon}
      </div>
    </div>
  );
}

// Component: Section
function Section({
  title,
  subtitle,
  icon,
  action,
  children,
}: {
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="bg-white rounded-2xl border-2 border-cinstit-brown/10 p-4 md:p-5">
      <header className="flex items-center justify-between mb-4 gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 mb-1">
            {icon && (
              <div className="text-cinstit-brown/60 shrink-0">{icon}</div>
            )}
            <p className="text-xs uppercase tracking-[0.3em] text-cinstit-brown/60 truncate">
              {title}
            </p>
          </div>
          {subtitle && (
            <h2 className="text-lg md:text-xl font-bold text-cinstit-brown">
              {subtitle}
            </h2>
          )}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </header>
      {children}
    </section>
  );
}

// Component: ImageCard
function ImageCard({
  imagine,
  onSetPrimary,
  onEdit,
  onDelete,
}: {
  imagine: ImagineProdus;
  onSetPrimary: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div
      className={cn(
        "h-full flex flex-col rounded-2xl border p-3 transition-shadow",
        imagine.estePrincipala
          ? "border-cinstit-brown shadow-md bg-cinstit-secondary/60"
          : "border-cinstit-brown/10",
      )}
    >
      <div className="w-full h-56 sm:h-72 rounded-xl bg-white overflow-hidden border border-cinstit-brown/10">
        <img
          src={imagine.url}
          alt={imagine.alt}
          className="w-full h-full object-contain bg-white"
          loading="lazy"
        />
      </div>
      <div className="mt-3 flex flex-col flex-1 min-w-0">
        <div className="flex flex-wrap items-center gap-2 mb-1">
          <p className="text-sm font-semibold text-cinstit-brown truncate">
            {imagine.alt}
          </p>
          {imagine.estePrincipala && (
            <span className="text-[10px] uppercase tracking-[0.3em] text-cinstit-brown/70 border border-cinstit-brown/40 rounded-full px-2 py-0.5 shrink-0">
              PRINCIPALA
            </span>
          )}
        </div>
        <p className="text-xs text-cinstit-brown/60 truncate mb-2">
          {imagine.url}
        </p>
        <div className="mt-auto flex flex-wrap gap-2">
          {!imagine.estePrincipala && (
            <button
              type="button"
              className="text-xs font-semibold text-cinstit-brown border border-cinstit-brown/40 rounded-full px-3 py-1 hover:bg-cinstit-main transition-colors"
              onClick={onSetPrimary}
            >
              Seteaza principala
            </button>
          )}
          <button
            type="button"
            className="text-xs text-cinstit-brown border border-cinstit-brown/30 rounded-full px-3 py-1 hover:bg-cinstit-highlight transition-colors"
            onClick={onEdit}
          >
            Editeaza
          </button>
          <button
            type="button"
            className="text-xs text-red-500 hover:text-red-600"
            onClick={onDelete}
          >
            Sterge
          </button>
        </div>
      </div>
    </div>
  );
}

// Component: AttributeCard
function AttributeCard({
  atribut,
  onEdit,
  onDelete,
}: {
  atribut: VariantaAtribut;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between border border-cinstit-brown/10 rounded-xl px-4 py-3 gap-3">
      <div className="min-w-0">
        <p className="text-xs text-cinstit-brown/50 uppercase tracking-widest">
          {atribut.atribut.slug}
        </p>
        <p className="text-base md:text-lg font-semibold text-cinstit-brown">
          {atribut.atribut.nume}
        </p>
      </div>
      <div className="flex flex-col sm:items-end gap-2">
        <div>
          <p className="text-xs text-cinstit-brown/50">
            valoare #{atribut.valoare.id}
          </p>
          <p className="text-lg md:text-xl font-bold text-cinstit-brown">
            {atribut.valoare.valoare}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onEdit}
            className="inline-flex items-center gap-1 text-xs md:text-sm text-cinstit-brown/70 hover:text-cinstit-brown"
          >
            <Edit3 className="w-3 h-3 md:w-4 md:h-4" /> Schimba
          </button>
          <button
            type="button"
            onClick={onDelete}
            className="inline-flex items-center gap-1 text-xs md:text-sm text-red-500 hover:text-red-600"
          >
            <Trash2 className="w-3 h-3 md:w-4 md:h-4" /> Sterge
          </button>
        </div>
      </div>
    </div>
  );
}

// Component: PriceHistoryCard
function PriceHistoryCard({
  pret,
  onEdit,
  onClose,
}: {
  pret: Pret;
  onEdit: () => void;
  onClose: () => void;
}) {
  return (
    <div className="border border-cinstit-brown/10 rounded-xl px-4 py-3 flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-cinstit-brown/50">
            {tipPretLabels[pret.tip]}
          </p>
          <p
            className={cn(
              "text-xl md:text-2xl font-bold text-cinstit-brown",
              "font-anton",
            )}
          >
            {pret.valoare.toLocaleString()} {pret.valuta}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onEdit}
            className="px-3 py-2 border border-cinstit-brown/30 rounded-full text-xs md:text-sm font-semibold text-cinstit-brown/80 hover:border-cinstit-brown transition-colors"
          >
            Editeaza
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-2 border border-red-200 text-xs md:text-sm font-semibold text-red-500 rounded-full hover:bg-red-50 transition-colors"
          >
            Inchide
          </button>
        </div>
      </div>
      <div className="flex items-center text-xs text-cinstit-brown/70 gap-3 flex-wrap">
        <TrendingUp className="w-3 h-3" />
        <span>Din {formatDate(pret.validDin)}</span>
        {pret.validPana && <span>Pana la {formatDate(pret.validPana)}</span>}
      </div>
    </div>
  );
}

// Component: StockEntryCard
function StockEntryCard({ entry }: { entry: StockEntry }) {
  return (
    <div className="border border-cinstit-brown/10 rounded-xl px-4 py-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-[0.2em] text-cinstit-brown/50">
            {motivLabels[entry.motiv]}
          </p>
          <p className="text-xs md:text-sm text-cinstit-brown/70">
            {formatDate(entry.createdAt)}
          </p>
        </div>
        <div className="text-left sm:text-right">
          <p
            className={cn(
              "text-lg md:text-xl font-bold",
              entry.delta > 0 ? "text-green-600" : "text-red-500",
            )}
          >
            {entry.delta > 0 ? "+" : ""}
            {entry.delta}
          </p>
          <p className="text-xs text-cinstit-brown/50">
            Stoc actual {entry.stocActual}
          </p>
        </div>
      </div>
      {entry.nota && (
        <p className="mt-2 text-xs md:text-sm text-cinstit-brown/80">
          {entry.nota}
        </p>
      )}
    </div>
  );
}

// Modal Components (keeping the same as original, just ensuring they work)
type PriceFormValues = {
  tip: TipPret;
  valoare: number;
  valuta: string;
  validDin: string;
  validPana?: string;
};

function PriceModal({
  mode,
  price,
  onClose,
  onSubmit,
}: {
  mode: "create" | "edit";
  price?: Pret;
  onClose: () => void;
  onSubmit: (values: PriceFormValues) => void;
}) {
  const [form, setForm] = useState<PriceFormValues>(() => ({
    tip: price?.tip ?? "standard",
    valoare: price?.valoare ?? 0,
    valuta: price?.valuta ?? "MDL",
    validDin: price?.validDin ?? new Date().toISOString().slice(0, 16),
    validPana: price?.validPana ?? "",
  }));

  return (
    <Modal
      onClose={onClose}
      title={mode === "create" ? "Adauga pret" : "Editeaza pret"}
    >
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit({ ...form, valoare: Number(form.valoare) });
        }}
      >
        <label className="block text-sm font-medium text-cinstit-brown">
          Tip pret
          <select
            className="mt-1 w-full rounded-xl border border-cinstit-brown/30 px-3 py-2"
            value={form.tip}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, tip: e.target.value as TipPret }))
            }
          >
            {Object.entries(tipPretLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-sm font-medium text-cinstit-brown">
          Valoare
          <input
            type="number"
            step="0.01"
            className="mt-1 w-full rounded-xl border border-cinstit-brown/30 px-3 py-2"
            value={form.valoare}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, valoare: Number(e.target.value) }))
            }
          />
        </label>

        <label className="block text-sm font-medium text-cinstit-brown">
          Valuta
          <input
            type="text"
            className="mt-1 w-full rounded-xl border border-cinstit-brown/30 px-3 py-2"
            value={form.valuta}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, valuta: e.target.value }))
            }
          />
        </label>

        <label className="block text-sm font-medium text-cinstit-brown">
          Valabil din
          <input
            type="datetime-local"
            className="mt-1 w-full rounded-xl border border-cinstit-brown/30 px-3 py-2"
            value={form.validDin}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, validDin: e.target.value }))
            }
          />
        </label>

        <label className="block text-sm font-medium text-cinstit-brown">
          Valabil pana (optional)
          <input
            type="datetime-local"
            className="mt-1 w-full rounded-xl border border-cinstit-brown/30 px-3 py-2"
            value={form.validPana}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, validPana: e.target.value }))
            }
          />
        </label>

        <div className="flex flex-col-reverse sm:flex-row justify-end gap-3">
          <button
            type="button"
            className="px-4 py-2 rounded-full border border-cinstit-brown/30 hover:bg-cinstit-highlight transition-colors"
            onClick={onClose}
          >
            Anuleaza
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded-full bg-cinstit-brown text-white font-semibold hover:bg-cinstit-browndeschis transition-colors"
          >
            Salveaza
          </button>
        </div>
      </form>
    </Modal>
  );
}

type StockFormValues = {
  delta: number;
  motiv: StockEntry["motiv"];
  nota: string;
};

type ImageFormValues = {
  url: string;
  alt: string;
  estePrincipala: boolean;
  source: "url" | "upload";
};

type VariantFormValues = {
  numeProdus: string;
  slug: string;
  sku: string;
  esteActiva: boolean;
  esteNou: boolean;
  esteTop: boolean;
};

type AttributeFormValues = {
  nume: string;
  slug: string;
  valoare: string;
  valoareSlug: string;
  atributId?: number;
  valoareId?: number;
};

function StockModal({
  currentStock,
  onClose,
  onSubmit,
}: {
  currentStock: number;
  onClose: () => void;
  onSubmit: (values: StockFormValues) => void;
}) {
  const [form, setForm] = useState<StockFormValues>({
    delta: 0,
    motiv: "manual",
    nota: "",
  });
  const projectedStock = currentStock + form.delta;

  return (
    <Modal onClose={onClose} title="Ajustare stoc">
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit({ ...form, delta: Number(form.delta) });
        }}
      >
        <label className="block text-sm font-medium text-cinstit-brown">
          Delta stoc
          <input
            type="number"
            className="mt-1 w-full rounded-xl border border-cinstit-brown/30 px-3 py-2"
            value={form.delta}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, delta: Number(e.target.value) }))
            }
          />
        </label>

        <div className="grid gap-2 text-sm text-cinstit-brown/70 bg-cinstit-secondary/60 rounded-2xl p-3">
          <div className="flex justify-between font-semibold text-cinstit-brown">
            <span>Stoc curent</span>
            <span>{currentStock} buc</span>
          </div>
          <div className="flex justify-between">
            <span>Stoc după ajustare</span>
            <span className="font-semibold">{projectedStock} buc</span>
          </div>
        </div>

        <label className="block text-sm font-medium text-cinstit-brown">
          Motiv
          <select
            className="mt-1 w-full rounded-xl border border-cinstit-brown/30 px-3 py-2"
            value={form.motiv}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                motiv: e.target.value as StockEntry["motiv"],
              }))
            }
          >
            {Object.entries(motivLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-sm font-medium text-cinstit-brown">
          Nota (optional)
          <textarea
            className="mt-1 w-full rounded-xl border border-cinstit-brown/30 px-3 py-2"
            rows={3}
            value={form.nota}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, nota: e.target.value }))
            }
          />
        </label>

        <div className="flex flex-col-reverse sm:flex-row justify-end gap-3">
          <button
            type="button"
            className="px-4 py-2 rounded-full border border-cinstit-brown/30 hover:bg-cinstit-highlight transition-colors"
            onClick={onClose}
          >
            Anuleaza
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded-full bg-cinstit-brown text-white font-semibold hover:bg-cinstit-browndeschis transition-colors"
          >
            Salveaza
          </button>
        </div>
      </form>
    </Modal>
  );
}

function ImageModal({
  mode,
  image,
  onClose,
  onSubmit,
}: {
  mode: "create" | "edit";
  image?: ImagineProdus;
  onClose: () => void;
  onSubmit: (values: ImageFormValues) => void;
}) {
  const [form, setForm] = useState<ImageFormValues>(() => ({
    url: image?.url ?? "",
    alt: image?.alt ?? "",
    estePrincipala: image?.estePrincipala ?? false,
    source: image ? "url" : "url",
  }));
  const [localFile, setLocalFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (filePreview) {
        URL.revokeObjectURL(filePreview);
      }
    };
  }, [filePreview]);

  return (
    <Modal
      onClose={onClose}
      title={mode === "create" ? "Adauga imagine" : "Editeaza imagine"}
    >
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (form.source === "url" && !form.url.trim()) {
            setError("Introdu un URL valid.");
            return;
          }
          if (form.source === "upload" && !localFile && !filePreview) {
            setError("Selecteaza un fisier de pe calculator.");
            return;
          }
          setError(null);
          onSubmit({
            ...form,
            url:
              form.source === "upload" ? (filePreview ?? form.url) : form.url,
          });
        }}
      >
        <div className="border border-cinstit-brown/20 rounded-2xl p-4 space-y-3">
          <p className="text-xs uppercase tracking-[0.3em] text-cinstit-brown/60">
            Sursa imagine
          </p>
          <div className="flex gap-4 text-sm flex-wrap">
            <label className="flex items-center gap-2">
              <input
                type="radio"
                className="accent-cinstit-brown"
                checked={form.source === "url"}
                onChange={() => setForm((prev) => ({ ...prev, source: "url" }))}
              />
              URL public
            </label>
            <label className="flex items-center gap-2">
              <input
                type="radio"
                className="accent-cinstit-brown"
                checked={form.source === "upload"}
                onChange={() => {
                  setForm((prev) => ({ ...prev, source: "upload" }));
                }}
              />
              Incarca fisier
            </label>
          </div>
        </div>

        {form.source === "url" ? (
          <label className="block text-sm font-medium text-cinstit-brown">
            URL imagine
            <input
              className="mt-1 w-full rounded-xl border border-cinstit-brown/30 px-3 py-2"
              value={form.url}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, url: e.target.value }))
              }
            />
          </label>
        ) : (
          <div className="space-y-2">
            <label className="block text-sm font-medium text-cinstit-brown">
              Selecteaza fisier
            </label>
            <input
              type="file"
              accept="image/*"
              className="w-full rounded-xl border border-dashed border-cinstit-brown/30 px-3 py-2 text-sm"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (!file) {
                  setLocalFile(null);
                  setFilePreview(null);
                  return;
                }
                if (filePreview) {
                  URL.revokeObjectURL(filePreview);
                }
                setLocalFile(file);
                const previewUrl = URL.createObjectURL(file);
                setFilePreview(previewUrl);
                if (!form.alt) {
                  setForm((prev) => ({ ...prev, alt: file.name }));
                }
              }}
            />
            {localFile && (
              <p className="text-xs text-cinstit-brown/60">
                {localFile.name} • {(localFile.size / 1024).toFixed(1)} KB
              </p>
            )}
          </div>
        )}
        <label className="block text-sm font-medium text-cinstit-brown">
          Text alternativ
          <input
            className="mt-1 w-full rounded-xl border border-cinstit-brown/30 px-3 py-2"
            value={form.alt}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, alt: e.target.value }))
            }
          />
        </label>
        <label className="flex items-center gap-2 text-sm font-medium text-cinstit-brown">
          <input
            type="checkbox"
            className="accent-cinstit-brown"
            checked={form.estePrincipala}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, estePrincipala: e.target.checked }))
            }
          />
          Marcheaza drept imagine principala
        </label>

        {filePreview && form.source === "upload" && (
          <div className="rounded-2xl border border-cinstit-brown/20 p-3 bg-cinstit-secondary/40 text-center">
            <p className="text-xs text-cinstit-brown/60 mb-2">
              Previzualizare temporara
            </p>
            <div className="relative w-full h-40 bg-white rounded-xl flex items-center justify-center overflow-hidden">
              <Image
                fill
                src={filePreview}
                alt="Previzualizare imagine"
                className="max-h-full"
                sizes="(max-width: 768px) 100vw, 640px"
              />
            </div>
            <p className="text-[11px] text-cinstit-brown/60 mt-2">
              Fisierul va fi incarcat in backend-ul tau dupa ce conectezi acest
              formular.
            </p>
          </div>
        )}

        {error && <p className="text-sm text-red-500">{error}</p>}

        <div className="flex flex-col-reverse sm:flex-row justify-end gap-3">
          <button
            type="button"
            className="px-4 py-2 rounded-full border border-cinstit-brown/30 hover:bg-cinstit-highlight transition-colors"
            onClick={onClose}
          >
            Anuleaza
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded-full bg-cinstit-brown text-white font-semibold hover:bg-cinstit-browndeschis transition-colors"
          >
            Salveaza
          </button>
        </div>
      </form>
    </Modal>
  );
}

function VariantModal({
  initial,
  onClose,
  onSubmit,
}: {
  initial: VariantFormValues;
  onClose: () => void;
  onSubmit: (values: VariantFormValues) => void;
}) {
  const [form, setForm] = useState<VariantFormValues>(initial);

  return (
    <Modal onClose={onClose} title="Editeaza varianta">
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit(form);
        }}
      >
        <label className="block text-sm font-medium text-cinstit-brown">
          Nume produs
          <input
            className="mt-1 w-full rounded-xl border border-cinstit-brown/30 px-3 py-2"
            value={form.numeProdus}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, numeProdus: e.target.value }))
            }
          />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium text-cinstit-brown">
            Slug varianta
            <input
              className="mt-1 w-full rounded-xl border border-cinstit-brown/30 px-3 py-2"
              value={form.slug}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, slug: e.target.value }))
              }
            />
          </label>
          <label className="block text-sm font-medium text-cinstit-brown">
            SKU
            <input
              className="mt-1 w-full rounded-xl border border-cinstit-brown/30 px-3 py-2"
              value={form.sku}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, sku: e.target.value }))
              }
            />
          </label>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="flex items-center gap-2 text-sm font-medium text-cinstit-brown">
            <input
              type="checkbox"
              className="accent-cinstit-brown"
              checked={form.esteActiva}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, esteActiva: e.target.checked }))
              }
            />
            Activa
          </label>
          <label className="flex items-center gap-2 text-sm font-medium text-cinstit-brown">
            <input
              type="checkbox"
              className="accent-cinstit-brown"
              checked={form.esteNou}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, esteNou: e.target.checked }))
              }
            />
            Nou
          </label>
          <label className="flex items-center gap-2 text-sm font-medium text-cinstit-brown">
            <input
              type="checkbox"
              className="accent-cinstit-brown"
              checked={form.esteTop}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, esteTop: e.target.checked }))
              }
            />
            Top
          </label>
        </div>

        <div className="flex flex-col-reverse sm:flex-row justify-end gap-3">
          <button
            type="button"
            className="px-4 py-2 rounded-full border border-cinstit-brown/30 hover:bg-cinstit-highlight transition-colors"
            onClick={onClose}
          >
            Anuleaza
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded-full bg-cinstit-brown text-white font-semibold hover:bg-cinstit-browndeschis transition-colors"
          >
            Salveaza
          </button>
        </div>
      </form>
    </Modal>
  );
}

function AttributeModal({
  mode,
  entry,
  onClose,
  onSubmit,
  existingAttributeIds,
  existingAttributeSlugs,
}: {
  mode: "create" | "edit";
  entry?: VariantaAtribut;
  onClose: () => void;
  onSubmit: (values: AttributeFormValues) => void;
  existingAttributeIds: number[];
  existingAttributeSlugs: string[];
}) {
  const [form, setForm] = useState<AttributeFormValues>(() => ({
    atributId: entry?.atribut.id,
    nume: entry?.atribut.nume ?? "",
    slug: entry?.atribut.slug ?? "",
    valoareId: entry?.valoare.id,
    valoare: entry?.valoare.valoare ?? "",
    valoareSlug: entry?.valoare.slug ?? "",
  }));
  const [attributeSource, setAttributeSource] = useState<"existing" | "new">(
    entry ? "existing" : "existing",
  );
  const [valueSource, setValueSource] = useState<"existing" | "new">(
    entry ? "existing" : "existing",
  );
  const [error, setError] = useState<string | null>(null);

  const currentAttributeOption = form.atributId
    ? attributeOptions.find((option) => option.id === form.atributId)
    : undefined;

  return (
    <Modal
      onClose={onClose}
      title={mode === "create" ? "Adauga atribut" : "Editeaza atribut"}
    >
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          const normalizedAttributeSlug = form.slug.trim().toLowerCase();
          const normalizedValueSlug = form.valoareSlug.trim().toLowerCase();
          if (attributeSource === "existing" && !form.atributId) {
            setError("Selecteaza un atribut existent.");
            return;
          }
          if (attributeSource === "new") {
            if (!form.nume.trim() || !normalizedAttributeSlug) {
              setError("Completeaza numele si slug-ul atributului.");
              return;
            }
            if (existingAttributeSlugs.includes(normalizedAttributeSlug)) {
              setError("Atributul este deja adaugat la varianta.");
              return;
            }
          }
          if (
            attributeSource === "existing" &&
            form.atributId &&
            existingAttributeIds.includes(form.atributId)
          ) {
            setError("Atributul este deja adaugat la varianta.");
            return;
          }
          if (valueSource === "existing") {
            if (!form.valoareId) {
              setError("Selecteaza o valoare existenta.");
              return;
            }
          } else {
            if (!form.valoare.trim() || !normalizedValueSlug) {
              setError("Completeaza valoarea si slug-ul acesteia.");
              return;
            }
          }

          setError(null);
          onSubmit({
            ...form,
            slug:
              attributeSource === "new" ? normalizedAttributeSlug : form.slug,
            valoareSlug:
              valueSource === "new" ? normalizedValueSlug : form.valoareSlug,
          });
        }}
      >
        <p className="text-xs text-cinstit-brown/60">
          Ajustezi ce atribut si valoare sunt asociate acestei variante (nu
          editezi catalogul global de atribute).
        </p>
        <div className="border border-cinstit-brown/20 rounded-2xl p-4 space-y-3">
          <p className="text-xs uppercase tracking-[0.3em] text-cinstit-brown/60">
            Atribut
          </p>
          <div className="flex gap-4 text-sm flex-wrap">
            <label className="flex items-center gap-2">
              <input
                type="radio"
                className="accent-cinstit-brown"
                checked={attributeSource === "existing"}
                onChange={() => setAttributeSource("existing")}
              />
              Foloseste existent
            </label>
            <label className="flex items-center gap-2">
              <input
                type="radio"
                className="accent-cinstit-brown"
                checked={attributeSource === "new"}
                onChange={() => {
                  setAttributeSource("new");
                  setValueSource("new");
                  setForm((prev) => ({ ...prev, atributId: undefined }));
                }}
              />
              Creeaza nou
            </label>
          </div>

          {attributeSource === "existing" ? (
            <label className="block text-sm font-medium text-cinstit-brown">
              Selecteaza atribut
              <select
                className="mt-1 w-full rounded-xl border border-cinstit-brown/30 px-3 py-2"
                value={form.atributId ?? ""}
                onChange={(e) => {
                  const selectedId = Number(e.target.value) || undefined;
                  const selected = attributeOptions.find(
                    (item) => item.id === selectedId,
                  );
                  setForm((prev) => ({
                    ...prev,
                    atributId: selectedId,
                    nume: selected?.nume ?? "",
                    slug: selected?.slug ?? "",
                    valoareId: undefined,
                    valoare: "",
                    valoareSlug: "",
                  }));
                  setValueSource("existing");
                }}
              >
                <option value="">Alege atribut</option>
                {attributeOptions.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.nume}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm font-medium text-cinstit-brown">
                Nume atribut
                <input
                  className="mt-1 w-full rounded-xl border border-cinstit-brown/30 px-3 py-2"
                  value={form.nume}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, nume: e.target.value }))
                  }
                />
              </label>
              <label className="block text-sm font-medium text-cinstit-brown">
                Slug atribut
                <input
                  className="mt-1 w-full rounded-xl border border-cinstit-brown/30 px-3 py-2"
                  value={form.slug}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, slug: e.target.value }))
                  }
                />
              </label>
            </div>
          )}
        </div>

        <div className="border border-cinstit-brown/20 rounded-2xl p-4 space-y-3">
          <p className="text-xs uppercase tracking-[0.3em] text-cinstit-brown/60">
            Valoare
          </p>
          <div className="flex gap-4 text-sm flex-wrap">
            <label className="flex items-center gap-2">
              <input
                type="radio"
                className="accent-cinstit-brown"
                checked={valueSource === "existing"}
                onChange={() => setValueSource("existing")}
                disabled={!currentAttributeOption}
              />
              Foloseste existenta
            </label>
            <label className="flex items-center gap-2">
              <input
                type="radio"
                className="accent-cinstit-brown"
                checked={valueSource === "new"}
                onChange={() => {
                  setValueSource("new");
                  setForm((prev) => ({ ...prev, valoareId: undefined }));
                }}
              />
              Creeaza noua
            </label>
          </div>

          {valueSource === "existing" && currentAttributeOption ? (
            <label className="block text-sm font-medium text-cinstit-brown">
              Selecteaza valoare
              <select
                className="mt-1 w-full rounded-xl border border-cinstit-brown/30 px-3 py-2"
                value={form.valoareId ?? ""}
                onChange={(e) => {
                  const id = Number(e.target.value) || undefined;
                  const selected = currentAttributeOption.valori.find(
                    (value) => value.id === id,
                  );
                  setForm((prev) => ({
                    ...prev,
                    valoareId: id,
                    valoare: selected?.valoare ?? "",
                    valoareSlug: selected?.slug ?? "",
                  }));
                }}
              >
                <option value="">Alege valoare</option>
                {currentAttributeOption.valori.map((value) => (
                  <option key={value.id} value={value.id}>
                    {value.valoare}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm font-medium text-cinstit-brown">
                Valoare
                <input
                  className="mt-1 w-full rounded-xl border border-cinstit-brown/30 px-3 py-2"
                  value={form.valoare}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, valoare: e.target.value }))
                  }
                />
              </label>
              <label className="block text-sm font-medium text-cinstit-brown">
                Slug valoare
                <input
                  className="mt-1 w-full rounded-xl border border-cinstit-brown/30 px-3 py-2"
                  value={form.valoareSlug}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      valoareSlug: e.target.value,
                    }))
                  }
                />
              </label>
            </div>
          )}
        </div>

        {error && <p className="text-sm text-red-500">{error}</p>}

        <div className="flex flex-col-reverse sm:flex-row justify-end gap-3">
          <button
            type="button"
            className="px-4 py-2 rounded-full border border-cinstit-brown/30 hover:bg-cinstit-highlight transition-colors"
            onClick={onClose}
          >
            Anuleaza
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded-full bg-cinstit-brown text-white font-semibold hover:bg-cinstit-browndeschis transition-colors"
          >
            Salveaza
          </button>
        </div>
      </form>
    </Modal>
  );
}

function Modal({
  children,
  title,
  onClose,
}: {
  children: React.ReactNode;
  title: string;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 px-4 py-4 overflow-y-auto">
      <div className="w-full max-w-lg rounded-3xl bg-white p-4 md:p-6 shadow-2xl relative my-auto">
        <button
          type="button"
          className="absolute top-4 right-4 text-cinstit-brown/60 hover:text-cinstit-brown transition-colors"
          onClick={onClose}
        >
          <X className="w-5 h-5" />
        </button>
        <h3 className="text-xl md:text-2xl font-bold text-cinstit-brown mb-4 pr-8">
          {title}
        </h3>
        {children}
      </div>
    </div>
  );
}
