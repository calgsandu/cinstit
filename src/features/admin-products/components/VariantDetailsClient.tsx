"use client";

import {
  useMemo,
  useState,
  useEffect,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Tag,
  Plus,
  PenSquare,
  TrendingUp,
  History,
  Edit3,
  Trash2,
  ChevronDown,
  DollarSign,
  Eye,
  Sparkles,
  Star,
  Image as ImageIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { AdminGrid, AdminPanel } from "@/components/admin/AdminShell";
import { AccessibleDialog } from "@/components/admin/AccessibleDialog";
import { AdminDropdown } from "@/components/admin/AdminDropdown";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import type {
  VariantaDetalii,
  Pret,
  StockEntry,
  ImagineProdus,
  VariantaAtribut,
  TipPret,
} from "@/features/admin-products/types";
import {
  motivLabels,
  tipPretLabels,
} from "@/features/admin-products/constants";
import {
  adjustVariantStockAction,
  closeVariantPriceAction,
  deleteVariantAttributeAction,
  deleteVariantImageAction,
  hardDeleteVariantDetailsAction,
  restoreVariantDetailsAction,
  saveVariantAttributeAction,
  saveVariantImageAction,
  saveVariantPriceAction,
  softDeleteVariantDetailsAction,
  updateVariantMetaAction,
} from "@/features/admin-products/actions";
import {
  formatDate,
  generateVariantImageAlt,
  getActivePrice,
} from "@/features/admin-products/utils";
import { usePendingActionGuard } from "@/features/admin-products/components/usePendingActionGuard";
import { importImageFromUrl, uploadImageFile } from "@/lib/client/upload-image";
import { useAttributeOptionState } from "@/lib/hooks/useAttributeOptionState";
import Image from "next/image";
import { toast } from "react-toastify";

const IMAGE_BLUR_PLACEHOLDER =
  "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==";

type VariantDetailsClientProps = {
  initialDetalii: VariantaDetalii;
  variantId: number;
  attributeOptions: {
    id: number;
    nume: string;
    slug: string;
    tipValoare: "text" | "color" | "number" | "boolean";
    linkedToSubcategory: boolean;
    valori: { id: number; valoare: string; slug: string }[];
  }[];
};

export function VariantDetailsClient({
  initialDetalii,
  variantId,
  attributeOptions,
}: VariantDetailsClientProps) {
  const router = useRouter();

  const [detalii, setDetalii] = useState<VariantaDetalii | undefined>(() => structuredClone(initialDetalii));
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
    suggestedAlt: string;
  } | null>(null);
  const [variantModalOpen, setVariantModal] = useState(false);
  const [isPriceHistoryOpen, setPriceHistoryOpen] = useState(false);
  const [confirmState, setConfirmState] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    tone?: "default" | "danger";
    onConfirm: () => Promise<void>;
  } | null>(null);
  const [confirmPending, setConfirmPending] = useState(false);
  const { isActionPending, runGuarded } = usePendingActionGuard();

  const toastOptions = (
    pending: string,
    success: string,
    fallbackError: string,
  ) => ({
    pending,
    success,
    error: {
      render({ data }: { data: unknown }) {
        return data instanceof Error ? data.message : fallbackError;
      },
    },
  });

  const getDeleteAttributeKey = (attributeId: number) =>
    `attribute:${attributeId}:delete`;
  const getDeleteImageKey = (imageId: number) => `image:${imageId}:delete`;
  const getSetPrimaryImageKey = (imageId: number) => `image:${imageId}:primary`;
  const getClosePriceKey = (priceId: number) => `price:${priceId}:close`;
  const softDeleteVariantActionKey = "variant:soft-delete";
  const restoreVariantActionKey = "variant:restore";
  const hardDeleteVariantActionKey = "variant:hard-delete";
  const openConfirm = (config: {
    title: string;
    description: string;
    confirmLabel: string;
    tone?: "default" | "danger";
    onConfirm: () => Promise<void>;
  }) => setConfirmState(config);
  const handleConfirm = async () => {
    if (!confirmState) return;
    setConfirmPending(true);
    try {
      await confirmState.onConfirm();
      setConfirmState(null);
    } finally {
      setConfirmPending(false);
    }
  };

  const handleDeleteAttribute = (attributeId: number) => {
    const actionKey = getDeleteAttributeKey(attributeId);
    if (isActionPending(actionKey)) {
      return;
    }
    openConfirm({
      title: "Stergi atributul variantei?",
      description: "Atributul va fi eliminat din aceasta varianta.",
      confirmLabel: "Sterge atributul",
      tone: "danger",
      onConfirm: async () => {
        await runGuarded(actionKey, async () => {
          const snapshot = await toast
            .promise(
              deleteVariantAttributeAction({
                variantId,
                linkId: attributeId,
              }),
              toastOptions(
                "Se sterge atributul...",
                "Atributul a fost sters.",
                "Nu s-a putut sterge atributul.",
              ),
            )
            .catch(() => null);

          if (!snapshot) return null;

          setDetalii(snapshot);
          return snapshot;
        });
      },
    });
  };

  const handleDeleteImage = (imageId: number) => {
    const actionKey = getDeleteImageKey(imageId);
    if (isActionPending(actionKey)) {
      return;
    }
    openConfirm({
      title: "Stergi imaginea?",
      description: "Imaginea va fi eliminata din galeria acestei variante.",
      confirmLabel: "Sterge imaginea",
      tone: "danger",
      onConfirm: async () => {
        await runGuarded(actionKey, async () => {
          const snapshot = await toast
            .promise(
              deleteVariantImageAction({
                variantId,
                imageId,
              }),
              toastOptions(
                "Se sterge imaginea...",
                "Imaginea a fost stearsa.",
                "Nu s-a putut sterge imaginea.",
              ),
            )
            .catch(() => null);

          if (!snapshot) return null;

          setDetalii(snapshot);
          return snapshot;
        });
      },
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
            Varianta nu a fost gasita.
          </p>
          <p>Verifica daca varianta exista in baza de date.</p>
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
  const stockAdjustActionKey = "stock:adjust";
  const saveAttributeActionKey =
    attrModal && attrModal.mode === "edit"
      ? `attribute:${attrModal.entry?.id ?? "unknown"}:save`
      : "attribute:new:save";
  const saveImageActionKey =
    imageModal && imageModal.mode === "edit"
      ? `image:${imageModal.image?.id ?? "unknown"}:save`
      : "image:new:save";
  const saveVariantActionKey = "variant:save";
  const savePriceActionKey =
    priceModal && priceModal.mode === "edit"
      ? `price:${priceModal.price?.id ?? "unknown"}:save`
      : "price:new:save";
  const isVariantDeleted = !!detalii.varianta.deletedAt;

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

          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div className="min-w-0 flex-1">
              <p className="text-xs text-cinstit-brown/60 uppercase tracking-[0.2em] mb-1">
                ID varianta #{detalii.varianta.id}
              </p>
              <h1
                className={cn(
                  "text-2xl md:text-3xl text-cinstit-brown mb-2",
                  "font-anton",
                )}
              >
                {detalii.varianta.nume}
              </h1>
              <p className="text-sm md:text-base text-cinstit-brown/70 font-medium">
                Produs: {detalii.varianta.produs.nume} • SKU {detalii.varianta.sku} •{" "}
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
                    Pret activ: {tipPretLabels[pretActiv.tip as TipPret]}
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-2 md:justify-end md:max-w-[520px]">
              <button
                type="button"
                onClick={() => setVariantModal(true)}
                disabled={isVariantDeleted}
                className="px-3 py-2 rounded-full border-2 border-cinstit-brown/40 text-cinstit-brown font-semibold flex items-center justify-center gap-1.5 text-xs md:text-sm hover:border-cinstit-brown transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <PenSquare className="w-4 h-4" />
                <span>Editeaza</span>
              </button>
              {!isVariantDeleted ? (
                <button
                  type="button"
                  disabled={isActionPending(softDeleteVariantActionKey)}
                  onClick={() => {
                    openConfirm({
                      title: "Stergi varianta?",
                      description:
                        "Varianta va fi marcata ca stearsa si poate fi restabilita ulterior.",
                      confirmLabel: "Sterge varianta",
                      tone: "danger",
                      onConfirm: async () => {
                        await runGuarded(softDeleteVariantActionKey, async () => {
                          const snapshot = await toast
                            .promise(
                              softDeleteVariantDetailsAction({ variantId }),
                              toastOptions(
                                "Se sterge varianta...",
                                "Varianta a fost stearsa.",
                                "Nu s-a putut sterge varianta.",
                              ),
                            )
                            .catch(() => null);

                          if (!snapshot) return null;
                          setDetalii(snapshot);
                          return snapshot;
                        });
                      },
                    });
                  }}
                  className="px-3 py-2 rounded-full border-2 border-red-200 text-red-600 font-semibold flex items-center justify-center gap-1.5 text-xs md:text-sm hover:bg-red-50 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>
                    {isActionPending(softDeleteVariantActionKey)
                      ? "Se sterge..."
                      : "Sterge varianta"}
                  </span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={isActionPending(restoreVariantActionKey)}
                    onClick={() => {
                      void runGuarded(restoreVariantActionKey, async () => {
                        const snapshot = await toast
                          .promise(
                            restoreVariantDetailsAction({ variantId }),
                            toastOptions(
                              "Se restabileste varianta...",
                              "Varianta a fost restabilita.",
                              "Nu s-a putut restabili varianta.",
                            ),
                          )
                          .catch(() => null);

                        if (!snapshot) return null;
                        setDetalii(snapshot);
                        return snapshot;
                      });
                    }}
                    className="px-3 py-2 rounded-full border-2 border-green-400 text-green-700 font-semibold flex items-center justify-center gap-1.5 text-xs md:text-sm hover:bg-green-50 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    <History className="w-4 h-4" />
                    <span>
                      {isActionPending(restoreVariantActionKey)
                        ? "Se restabileste..."
                        : "Restabileste"}
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={isActionPending(hardDeleteVariantActionKey)}
                    onClick={() => {
                      openConfirm({
                        title: "Stergi definitiv varianta?",
                        description:
                          "Aceasta actiune este permanenta si nu poate fi anulata.",
                        confirmLabel: "Sterge definitiv",
                        tone: "danger",
                        onConfirm: async () => {
                          await runGuarded(hardDeleteVariantActionKey, async () => {
                            const result = await toast
                              .promise(
                                hardDeleteVariantDetailsAction({ variantId }),
                                toastOptions(
                                  "Se sterge definitiv varianta...",
                                  "Varianta a fost stearsa definitiv.",
                                  "Nu s-a putut sterge definitiv varianta.",
                                ),
                              )
                              .catch(() => null);

                            if (!result) return null;
                            router.push("/dashboard/produse/vizualizare");
                            return result;
                          });
                        },
                      });
                    }}
                    className="px-3 py-2 rounded-full border-2 border-red-200 text-red-600 font-semibold flex items-center justify-center gap-1.5 text-xs md:text-sm hover:bg-red-50 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>
                      {isActionPending(hardDeleteVariantActionKey)
                        ? "Se sterge..."
                        : "Sterge definitiv"}
                    </span>
                  </button>
                </>
              )}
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
                          ? tipPretLabels[pretActiv.tip as TipPret]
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
                        isClosing={isActionPending(getClosePriceKey(pret.id))}
                        onEdit={() =>
                          setPriceModal({ mode: "edit", price: pret })
                        }
                        onClose={() => {
                          const actionKey = getClosePriceKey(pret.id);
                          void runGuarded(actionKey, async () => {
                            const snapshot = await toast
                              .promise(
                                closeVariantPriceAction({
                                  variantId,
                                  priceId: pret.id,
                                }),
                                toastOptions(
                                  "Se inchide pretul...",
                                  "Pretul a fost inchis.",
                                  "Nu s-a putut inchide pretul.",
                                ),
                              )
                              .catch(() => null);

                            if (!snapshot) return null;

                            setDetalii(snapshot);
                            return snapshot;
                          });
                        }}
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
                onClick={() =>
                  setImageModal({
                    mode: "create",
                    suggestedAlt: generateVariantImageAlt(
                      detalii?.varianta.slug || detalii?.varianta.nume || "imagine-varianta",
                      imaginiSortate.length + 1,
                    ),
                  })
                }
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
                  isSettingPrimary={isActionPending(
                    getSetPrimaryImageKey(imagine.id),
                  )}
                  isDeleting={isActionPending(getDeleteImageKey(imagine.id))}
                  onSetPrimary={() => {
                    const actionKey = getSetPrimaryImageKey(imagine.id);
                    void runGuarded(actionKey, async () => {
                      const snapshot = await toast
                        .promise(
                          saveVariantImageAction({
                            variantId,
                            imageId: imagine.id,
                            url: imagine.url,
                            alt: imagine.alt,
                            isPrimary: true,
                          }),
                          toastOptions(
                            "Se actualizeaza imaginea principala...",
                            "Imaginea principala a fost actualizata.",
                            "Nu s-a putut seta imaginea principala.",
                          ),
                        )
                        .catch(() => null);

                      if (!snapshot) return null;

                      setDetalii(snapshot);
                      return snapshot;
                    });
                  }}
                  onEdit={() =>
                    setImageModal({
                      mode: "edit",
                      image: imagine,
                      suggestedAlt: generateVariantImageAlt(
                        detalii?.varianta.slug || detalii?.varianta.nume || "imagine-varianta",
                        imaginiSortate.findIndex((item) => item.id === imagine.id) + 1,
                      ),
                    })
                  }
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
                  isDeleting={isActionPending(getDeleteAttributeKey(atribut.id))}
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
            isSubmitting={isActionPending(savePriceActionKey)}
            onClose={() => {
              if (!isActionPending(savePriceActionKey)) {
                setPriceModal(null);
              }
            }}
            onSubmit={(payload) => {
              void runGuarded(savePriceActionKey, async () => {
                const snapshot = await toast
                  .promise(
                    saveVariantPriceAction({
                      variantId,
                      priceId:
                        priceModal.mode === "edit"
                          ? priceModal.price?.id
                          : undefined,
                      tip: payload.tip,
                      valoare: payload.valoare,
                      valuta: payload.valuta,
                      validDin: payload.validDin,
                      validPana: payload.validPana,
                    }),
                    toastOptions(
                      "Se salveaza pretul...",
                      "Pretul a fost salvat.",
                      "Nu s-a putut salva pretul.",
                    ),
                  )
                  .catch(() => null);

                if (!snapshot) return null;

                setDetalii(snapshot);
                setPriceModal(null);
                return snapshot;
              });
            }}
          />
        )}
        {stockModalOpen && detalii && (
          <StockModal
            currentStock={detalii.stoc.curent}
            isSubmitting={isActionPending(stockAdjustActionKey)}
            onClose={() => {
              if (!isActionPending(stockAdjustActionKey)) {
                setStockModalOpen(false);
              }
            }}
            onSubmit={(payload) => {
              void runGuarded(stockAdjustActionKey, async () => {
                const snapshot = await toast
                  .promise(
                    adjustVariantStockAction({
                      variantId,
                      delta: payload.delta,
                      motiv: payload.motiv,
                      nota: payload.nota,
                    }),
                    toastOptions(
                      "Se actualizeaza stocul...",
                      "Stocul a fost actualizat.",
                      "Nu s-a putut salva ajustarea de stoc.",
                    ),
                  )
                  .catch(() => null);

                if (!snapshot) return null;

                setDetalii(snapshot);
                setStockModalOpen(false);
                return snapshot;
              });
            }}
          />
        )}
        {attrModal && (
          <AttributeModal
            mode={attrModal.mode}
            entry={attrModal.entry}
            attributeOptions={attributeOptions}
            existingAttributeIds={detalii.atribute
              .filter((item) => item.id !== attrModal.entry?.id)
              .map((item) => item.atribut.id)}
            existingAttributeSlugs={detalii.atribute
              .filter((item) => item.id !== attrModal.entry?.id)
              .map((item) => item.atribut.slug.toLowerCase())}
            isSubmitting={isActionPending(saveAttributeActionKey)}
            onClose={() => {
              if (!isActionPending(saveAttributeActionKey)) {
                setAttrModal(null);
              }
            }}
            onSubmit={(payload) => {
              void runGuarded(saveAttributeActionKey, async () => {
                const snapshot = await toast
                  .promise(
                    saveVariantAttributeAction({
                      variantId,
                      linkId:
                        attrModal.mode === "edit"
                          ? attrModal.entry?.id
                          : undefined,
                      attributeId: payload.atributId,
                      valueId: payload.valoareId,
                      newAttribute: payload.newAttribute,
                      newValue: payload.newValue,
                    }),
                    toastOptions(
                      "Se salveaza atributul...",
                      "Atributul a fost salvat.",
                      "Nu s-a putut salva atributul.",
                    ),
                  )
                  .catch(() => null);

                if (!snapshot) return null;

                setDetalii(snapshot);
                setAttrModal(null);
                return snapshot;
              });
            }}
          />
        )}
        {imageModal && (
          <ImageModal
            mode={imageModal.mode}
            image={imageModal.image}
            suggestedAlt={imageModal.suggestedAlt}
            isSubmitting={isActionPending(saveImageActionKey)}
            onClose={() => {
              if (!isActionPending(saveImageActionKey)) {
                setImageModal(null);
              }
            }}
            onSubmit={(payload) => {
              void runGuarded(saveImageActionKey, async () => {
                const snapshot = await toast
                  .promise(
                    saveVariantImageAction({
                      variantId,
                      imageId:
                        imageModal.mode === "edit"
                          ? imageModal.image?.id
                          : undefined,
                      url: payload.url,
                      alt: payload.alt || imageModal.suggestedAlt,
                      isPrimary: payload.estePrincipala,
                    }),
                    toastOptions(
                      "Se salveaza imaginea...",
                      "Imaginea a fost salvata.",
                      "Nu s-a putut salva imaginea.",
                    ),
                  )
                  .catch(() => null);

                if (!snapshot) return null;

                setDetalii(snapshot);
                setImageModal(null);
                return snapshot;
              });
            }}
          />
        )}
        {variantModalOpen && detalii && (
          <VariantModal
            initial={{
              nume: detalii.varianta.nume,
              slug: detalii.varianta.slug,
              sku: detalii.varianta.sku ?? "",
              esteActiva: detalii.varianta.esteActiva ?? false,
              esteNou: detalii.varianta.esteNou ?? false,
              esteTop: detalii.varianta.esteTop ?? false,
            }}
            isSubmitting={isActionPending(saveVariantActionKey)}
            onClose={() => {
              if (!isActionPending(saveVariantActionKey)) {
                setVariantModal(false);
              }
            }}
            onSubmit={(payload) => {
              void runGuarded(saveVariantActionKey, async () => {
                const snapshot = await toast
                  .promise(
                    updateVariantMetaAction({
                      variantId,
                      name: payload.nume,
                      slug: payload.slug,
                      sku: payload.sku,
                      isActive: payload.esteActiva,
                      isNew: payload.esteNou,
                      isTop: payload.esteTop,
                    }),
                    toastOptions(
                      "Se actualizeaza varianta...",
                      "Varianta a fost actualizata.",
                      "Nu s-au putut salva modificarile variantei.",
                    ),
                  )
                  .catch(() => null);

                if (!snapshot) return null;

                setDetalii(snapshot);
                setVariantModal(false);
                return snapshot;
              });
            }}
          />
        )}
        <ConfirmDialog
          open={!!confirmState}
          title={confirmState?.title ?? ""}
          description={confirmState?.description ?? ""}
          confirmLabel={confirmState?.confirmLabel}
          tone={confirmState?.tone}
          pending={confirmPending}
          onClose={() => {
            if (confirmPending) return;
            setConfirmState(null);
          }}
          onConfirm={handleConfirm}
        />
      </AdminPanel>
    </AdminGrid>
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
  isSettingPrimary = false,
  isDeleting = false,
}: {
  imagine: ImagineProdus;
  onSetPrimary: () => void;
  onEdit: () => void;
  onDelete: () => void;
  isSettingPrimary?: boolean;
  isDeleting?: boolean;
}) {
  const disableActions = isSettingPrimary || isDeleting;

  return (
    <div
      className={cn(
        "h-full flex flex-col rounded-2xl border p-3",
        imagine.estePrincipala
          ? "border-cinstit-brown bg-cinstit-secondary/60"
          : "border-cinstit-brown/10",
      )}
    >
      <div className="relative w-full h-56 sm:h-72 rounded-xl bg-white overflow-hidden border border-cinstit-brown/10">
        <Image
          src={imagine.url}
          alt={imagine.alt}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 60vw, 40vw"
          quality={75}
          placeholder="blur"
          blurDataURL={IMAGE_BLUR_PLACEHOLDER}
          className="object-contain bg-white"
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
              disabled={disableActions}
              className="text-xs font-semibold text-cinstit-brown border border-cinstit-brown/40 rounded-full px-3 py-1 hover:bg-cinstit-main transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
              onClick={onSetPrimary}
            >
              {isSettingPrimary ? "Se seteaza..." : "Seteaza principala"}
            </button>
          )}
          <button
            type="button"
            disabled={disableActions}
            className="text-xs text-cinstit-brown border border-cinstit-brown/30 rounded-full px-3 py-1 hover:bg-cinstit-highlight transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
            onClick={onEdit}
          >
            Editeaza
          </button>
          <button
            type="button"
            disabled={disableActions}
            className="text-xs text-red-500 hover:text-red-600 disabled:opacity-60 disabled:cursor-not-allowed"
            onClick={onDelete}
          >
            {isDeleting ? "Se sterge..." : "Sterge"}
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
  isDeleting = false,
}: {
  atribut: VariantaAtribut;
  onEdit: () => void;
  onDelete: () => void;
  isDeleting?: boolean;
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
            disabled={isDeleting}
            onClick={onEdit}
            className="inline-flex items-center gap-1 text-xs md:text-sm text-cinstit-brown/70 hover:text-cinstit-brown disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <Edit3 className="w-3 h-3 md:w-4 md:h-4" /> Schimba
          </button>
          <button
            type="button"
            disabled={isDeleting}
            onClick={onDelete}
            className="inline-flex items-center gap-1 text-xs md:text-sm text-red-500 hover:text-red-600 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <Trash2 className="w-3 h-3 md:w-4 md:h-4" />{" "}
            {isDeleting ? "Se sterge..." : "Sterge"}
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
  isClosing = false,
}: {
  pret: Pret;
  onEdit: () => void;
  onClose: () => void;
  isClosing?: boolean;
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
            disabled={isClosing}
            onClick={onEdit}
            className="px-3 py-2 border border-cinstit-brown/30 rounded-full text-xs md:text-sm font-semibold text-cinstit-brown/80 hover:border-cinstit-brown transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
          >
            Editeaza
          </button>
          <button
            type="button"
            disabled={isClosing}
            onClick={onClose}
            className="px-3 py-2 border border-red-200 text-xs md:text-sm font-semibold text-red-500 rounded-full hover:bg-red-50 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isClosing ? "Se inchide..." : "Inchide"}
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
  isSubmitting = false,
  onClose,
  onSubmit,
}: {
  mode: "create" | "edit";
  price?: Pret;
  isSubmitting?: boolean;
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
      disableClose={isSubmitting}
      title={mode === "create" ? "Adauga pret" : "Editeaza pret"}
    >
      <form
        className="space-y-4"
        aria-busy={isSubmitting}
        onSubmit={(e) => {
          e.preventDefault();
          if (isSubmitting) return;
          onSubmit({ ...form, valoare: Number(form.valoare) });
        }}
      >
        <label className="block text-sm font-medium text-cinstit-brown">
          Tip pret
          <div className="mt-1">
            <AdminDropdown
              value={form.tip}
              onChange={(value) =>
                setForm((prev) => ({ ...prev, tip: value as TipPret }))
              }
              options={Object.entries(tipPretLabels).map(([value, label]) => ({
                value,
                label,
              }))}
              buttonClassName="bg-white"
            />
          </div>
        </label>

        <label className="block text-sm font-medium text-cinstit-brown">
          Valoare
          <input
            type="number"
            step="0.01"
            className="mt-1 w-full rounded-xl border-2 border-cinstit-brown/30 bg-white px-4 py-3"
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
            className="mt-1 w-full rounded-xl border-2 border-cinstit-brown/30 bg-white px-4 py-3"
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
            className="mt-1 w-full rounded-xl border-2 border-cinstit-brown/30 bg-white px-4 py-3"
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
            className="mt-1 w-full rounded-xl border-2 border-cinstit-brown/30 bg-white px-4 py-3"
            value={form.validPana}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, validPana: e.target.value }))
            }
          />
        </label>

        <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 border-t-2 border-cinstit-brown/20 pt-4">
          <button
            type="button"
            disabled={isSubmitting}
            className="px-6 py-2.5 rounded-full font-bold bg-cinstit-highlight text-cinstit-brown hover:bg-cinstit-main transition-colors"
            onClick={onClose}
          >
            Anuleaza
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-6 py-2.5 rounded-full font-bold bg-cinstit-brown text-cinstit-secondary hover:bg-cinstit-browndeschis transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isSubmitting ? "Se salveaza..." : "Salveaza"}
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
  nume: string;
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
  valueType: "text" | "color" | "number" | "boolean";
  isFilterable: boolean;
  isVisible: boolean;
  newAttribute?: {
    name: string;
    slug: string;
    valueType: "text" | "color" | "number" | "boolean";
    isFilterable: boolean;
    isVisible: boolean;
  };
  newValue?: {
    label: string;
    value: string;
    slug: string;
    unit?: string;
  };
};

function StockModal({
  currentStock,
  isSubmitting = false,
  onClose,
  onSubmit,
}: {
  currentStock: number;
  isSubmitting?: boolean;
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
    <Modal onClose={onClose} disableClose={isSubmitting} title="Ajustare stoc">
      <form
        className="space-y-4"
        aria-busy={isSubmitting}
        onSubmit={(e) => {
          e.preventDefault();
          if (isSubmitting) return;
          onSubmit({ ...form, delta: Number(form.delta) });
        }}
      >
        <label className="block text-sm font-medium text-cinstit-brown">
          Delta stoc
          <input
            type="number"
            className="mt-1 w-full rounded-xl border-2 border-cinstit-brown/30 bg-white px-4 py-3"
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
          <div className="mt-1">
            <AdminDropdown
              value={form.motiv}
              onChange={(value) =>
                setForm((prev) => ({
                  ...prev,
                  motiv: value as StockEntry["motiv"],
                }))
              }
              options={Object.entries(motivLabels).map(([value, label]) => ({
                value,
                label,
              }))}
              buttonClassName="bg-white"
            />
          </div>
        </label>

        <label className="block text-sm font-medium text-cinstit-brown">
          Nota (optional)
          <textarea
            className="mt-1 w-full rounded-xl border-2 border-cinstit-brown/30 bg-white px-4 py-3"
            rows={3}
            value={form.nota}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, nota: e.target.value }))
            }
          />
        </label>

        <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 border-t-2 border-cinstit-brown/20 pt-4">
          <button
            type="button"
            disabled={isSubmitting}
            className="px-6 py-2.5 rounded-full font-bold bg-cinstit-highlight text-cinstit-brown hover:bg-cinstit-main transition-colors"
            onClick={onClose}
          >
            Anuleaza
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-6 py-2.5 rounded-full font-bold bg-cinstit-brown text-cinstit-secondary hover:bg-cinstit-browndeschis transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isSubmitting ? "Se salveaza..." : "Salveaza"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function ImageModal({
  mode,
  image,
  suggestedAlt,
  isSubmitting = false,
  onClose,
  onSubmit,
}: {
  mode: "create" | "edit";
  image?: ImagineProdus;
  suggestedAlt: string;
  isSubmitting?: boolean;
  onClose: () => void;
  onSubmit: (values: ImageFormValues) => void;
}) {
  const [form, setForm] = useState<ImageFormValues>(() => ({
    url: image?.url ?? "",
    alt: image?.alt ?? suggestedAlt,
    estePrincipala: image?.estePrincipala ?? false,
    source: image ? "url" : "url",
  }));
  const [localFile, setLocalFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isUploading, setUploading] = useState(false);
  const isBusy = isUploading || isSubmitting;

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
      disableClose={isBusy}
      title={mode === "create" ? "Adauga imagine" : "Editeaza imagine"}
    >
      <form
        className="space-y-4"
        aria-busy={isBusy}
        onSubmit={(e) => {
          e.preventDefault();
          if (isBusy) return;
          void (async () => {
            try {
              if (form.source === "url" && !form.url.trim()) {
                setError("Introdu un URL valid.");
                return;
              }
              if (form.source === "upload" && !localFile) {
                setError("Selecteaza un fisier de pe calculator.");
                return;
              }

              setError(null);

              let resolvedUrl = form.url.trim();
              if (form.source === "upload" && localFile) {
                setUploading(true);
                const uploaded = await uploadImageFile(localFile, {
                  folder: "e-cinstit/products/variants",
                });
                resolvedUrl = uploaded.url;
              } else if (form.source === "url") {
                setUploading(true);
                const imported = await importImageFromUrl(resolvedUrl, {
                  folder: "e-cinstit/products/variants",
                });
                resolvedUrl = imported.url;
              }

              onSubmit({
                ...form,
                url: resolvedUrl,
                alt: form.alt.trim() || suggestedAlt,
              });
            } catch (uploadError) {
              setError(
                uploadError instanceof Error
                  ? uploadError.message
                  : "Nu s-a putut incarca imaginea.",
              );
            } finally {
              setUploading(false);
            }
          })();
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
              className="mt-1 w-full rounded-xl border-2 border-cinstit-brown/30 bg-white px-4 py-3"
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
                setForm((prev) => ({ ...prev, alt: suggestedAlt }));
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
            className="mt-1 w-full rounded-xl border-2 border-cinstit-brown/30 bg-white px-4 py-3"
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
              Fisierul va fi incarcat in Cloudinary dupa apasarea butonului
              Salveaza.
            </p>
          </div>
        )}

        {error && <p className="text-sm text-red-500">{error}</p>}
        {isUploading && (
          <p className="text-sm text-cinstit-brown/70">
            Upload in Cloudinary...
          </p>
        )}

        <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 border-t-2 border-cinstit-brown/20 pt-4">
          <button
            type="button"
            disabled={isBusy}
            className="px-6 py-2.5 rounded-full font-bold bg-cinstit-highlight text-cinstit-brown hover:bg-cinstit-main transition-colors"
            onClick={onClose}
          >
            Anuleaza
          </button>
          <button
            type="submit"
            disabled={isBusy}
            className="px-6 py-2.5 rounded-full font-bold bg-cinstit-brown text-cinstit-secondary hover:bg-cinstit-browndeschis transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isBusy ? "Se proceseaza..." : "Salveaza"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function VariantModal({
  initial,
  isSubmitting = false,
  onClose,
  onSubmit,
}: {
  initial: VariantFormValues;
  isSubmitting?: boolean;
  onClose: () => void;
  onSubmit: (values: VariantFormValues) => void;
}) {
  const [form, setForm] = useState<VariantFormValues>(initial);

  return (
    <Modal onClose={onClose} disableClose={isSubmitting} title="Editeaza varianta">
      <form
        className="space-y-4"
        aria-busy={isSubmitting}
        onSubmit={(e) => {
          e.preventDefault();
          if (isSubmitting) return;
          onSubmit(form);
        }}
      >
        <label className="block text-sm font-medium text-cinstit-brown">
          Nume varianta
          <input
            className="mt-1 w-full rounded-xl border-2 border-cinstit-brown/30 bg-white px-4 py-3"
            value={form.nume}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, nume: e.target.value }))
            }
          />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium text-cinstit-brown">
            Slug varianta
            <input
              className="mt-1 w-full rounded-xl border-2 border-cinstit-brown/30 bg-white px-4 py-3"
              value={form.slug}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, slug: e.target.value }))
              }
            />
          </label>
          <label className="block text-sm font-medium text-cinstit-brown">
            SKU
            <input
              className="mt-1 w-full rounded-xl border-2 border-cinstit-brown/30 bg-white px-4 py-3"
              value={form.sku}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, sku: e.target.value }))
              }
            />
          </label>
        </div>
        <div>
          <label className="text-sm font-medium text-cinstit-brown mb-3 block">
            Optiuni
          </label>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() =>
                setForm((prev) => ({ ...prev, esteActiva: !prev.esteActiva }))
              }
              className={cn(
                "flex items-center gap-2 px-4 py-2 rounded-full border-2 font-bold transition-all",
                form.esteActiva
                  ? "bg-green-500 border-green-500 text-white"
                  : "bg-white border-cinstit-brown/30 text-cinstit-brown",
              )}
            >
              <Eye className="w-4 h-4" />
              Activa
            </button>
            <button
              type="button"
              onClick={() =>
                setForm((prev) => ({ ...prev, esteNou: !prev.esteNou }))
              }
              className={cn(
                "flex items-center gap-2 px-4 py-2 rounded-full border-2 font-bold transition-all",
                form.esteNou
                  ? "bg-cinstit-blue border-cinstit-blue text-white"
                  : "bg-white border-cinstit-brown/30 text-cinstit-brown",
              )}
            >
              <Sparkles className="w-4 h-4" />
              Nou
            </button>
            <button
              type="button"
              onClick={() =>
                setForm((prev) => ({ ...prev, esteTop: !prev.esteTop }))
              }
              className={cn(
                "flex items-center gap-2 px-4 py-2 rounded-full border-2 font-bold transition-all",
                form.esteTop
                  ? "bg-cinstit-main border-cinstit-main text-cinstit-brown"
                  : "bg-white border-cinstit-brown/30 text-cinstit-brown",
              )}
            >
              <Star className="w-4 h-4" />
              Top
            </button>
          </div>
        </div>

        <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 border-t-2 border-cinstit-brown/20 pt-4">
          <button
            type="button"
            disabled={isSubmitting}
            className="px-6 py-2.5 rounded-full font-bold bg-cinstit-highlight text-cinstit-brown hover:bg-cinstit-main transition-colors"
            onClick={onClose}
          >
            Anuleaza
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-6 py-2.5 rounded-full font-bold bg-cinstit-brown text-cinstit-secondary hover:bg-cinstit-browndeschis transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isSubmitting ? "Se salveaza..." : "Salveaza"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function AttributeModal({
  mode,
  entry,
  attributeOptions,
  isSubmitting = false,
  onClose,
  onSubmit,
  existingAttributeIds,
  existingAttributeSlugs,
}: {
  mode: "create" | "edit";
  entry?: VariantaAtribut;
  attributeOptions: {
    id: number;
    nume: string;
    slug: string;
    tipValoare: "text" | "color" | "number" | "boolean";
    linkedToSubcategory: boolean;
    valori: { id: number; valoare: string; slug: string }[];
  }[];
  isSubmitting?: boolean;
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
    valueType: "text",
    isFilterable: true,
    isVisible: true,
  }));
  const {
    attributeSource,
    setAttributeSource,
    valueSource,
    setValueSource,
    attributeDisplayMode,
    setAttributeDisplayMode,
    filteredAttributeOptions,
    linkedAttributeOptions,
    globalAttributeOptions,
  } = useAttributeOptionState(attributeOptions);
  const [error, setError] = useState<string | null>(null);

  const currentAttributeOption = form.atributId
    ? attributeOptions.find((option) => option.id === form.atributId)
    : undefined;

  return (
    <Modal
      onClose={onClose}
      disableClose={isSubmitting}
      title={mode === "create" ? "Adauga atribut" : "Editeaza atribut"}
    >
      <form
        className="space-y-4"
        aria-busy={isSubmitting}
        onSubmit={(e) => {
          e.preventDefault();
          if (isSubmitting) return;
          const normalizedAttributeSlug = form.slug.trim().toLowerCase();
          const normalizedValueSlug = form.valoareSlug.trim().toLowerCase();
          const isExistingAttribute = attributeSource === "existing";
          const isExistingValue = valueSource === "existing";

          if (isExistingAttribute) {
            if (!form.atributId) {
              setError("Selecteaza un atribut existent.");
              return;
            }
            if (
              form.atributId &&
              existingAttributeIds.includes(form.atributId)
            ) {
              setError("Atributul este deja adaugat la varianta.");
              return;
            }
          } else {
            if (!form.nume.trim() || !normalizedAttributeSlug) {
              setError("Completeaza numele si slug-ul atributului nou.");
              return;
            }
            if (existingAttributeSlugs.includes(normalizedAttributeSlug)) {
              setError("Atributul este deja adaugat la varianta.");
              return;
            }
          }

          if (isExistingValue) {
            if (!form.valoareId) {
              setError("Selecteaza o valoare existenta.");
              return;
            }
          } else if (!form.valoare.trim() || !normalizedValueSlug) {
            setError("Completeaza valoarea noua si slug-ul ei.");
            return;
          }

          setError(null);
          onSubmit({
            ...form,
            slug: normalizedAttributeSlug,
            valoareSlug: normalizedValueSlug,
            atributId: isExistingAttribute ? form.atributId : undefined,
            valoareId: isExistingValue ? form.valoareId : undefined,
            newAttribute: isExistingAttribute
              ? undefined
              : {
                  name: form.nume.trim(),
                  slug: normalizedAttributeSlug,
                  valueType: form.valueType,
                  isFilterable: form.isFilterable,
                  isVisible: form.isVisible,
                },
            newValue: isExistingValue
              ? undefined
              : {
                  label: form.valoare.trim(),
                  value: form.valoare.trim(),
                  slug: normalizedValueSlug,
                },
          });
        }}
      >
        <p className="text-xs text-cinstit-brown/60">
          Poti folosi atribute globale existente sau crea direct aici atribut si
          valoare. La salvare, atributul se leaga automat la subcategoria
          produsului.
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
                  setForm((prev) => ({
                    ...prev,
                    atributId: undefined,
                    valoareId: undefined,
                  }));
                }}
              />
              Creeaza nou
            </label>
          </div>

          {attributeSource === "existing" ? (
            <div className="space-y-3">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-cinstit-brown/60 mb-2">
                  Afisare
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setAttributeDisplayMode("all")}
                    className={cn(
                      "px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors",
                      attributeDisplayMode === "all"
                        ? "border-cinstit-brown bg-cinstit-main text-cinstit-brown"
                        : "border-cinstit-brown/30 text-cinstit-brown",
                    )}
                  >
                    Toate
                  </button>
                  <button
                    type="button"
                    onClick={() => setAttributeDisplayMode("linked")}
                    className={cn(
                      "px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors",
                      attributeDisplayMode === "linked"
                        ? "border-cinstit-brown bg-cinstit-main text-cinstit-brown"
                        : "border-cinstit-brown/30 text-cinstit-brown",
                    )}
                  >
                    Din subcategorie
                  </button>
                  <button
                    type="button"
                    onClick={() => setAttributeDisplayMode("global")}
                    className={cn(
                      "px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors",
                      attributeDisplayMode === "global"
                        ? "border-cinstit-brown bg-cinstit-main text-cinstit-brown"
                        : "border-cinstit-brown/30 text-cinstit-brown",
                    )}
                  >
                    Globale
                  </button>
                </div>
              </div>
              <label className="block text-sm font-medium text-cinstit-brown">
                Selecteaza atribut
                <div className="mt-1">
                  <AdminDropdown
                    value={String(form.atributId ?? "")}
                    onChange={(value) => {
                      const selectedId = Number(value) || undefined;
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
                    options={[
                      { value: "", label: "Alege atribut" },
                      ...linkedAttributeOptions.map((option) => ({
                        value: String(option.id),
                        label: option.nume,
                        group: "Atribute din subcategorie",
                      })),
                      ...globalAttributeOptions.map((option) => ({
                        value: String(option.id),
                        label: option.nume,
                        group: "Atribute globale",
                      })),
                    ]}
                    placeholder="Alege atribut"
                    buttonClassName="bg-white"
                  />
                </div>
              </label>
              {filteredAttributeOptions.length === 0 && (
                <p className="text-xs text-cinstit-brown/60">
                  Nu exista atribute in acest mod de afisare.
                </p>
              )}
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm font-medium text-cinstit-brown">
                Nume atribut
                <input
                  className="mt-1 w-full rounded-xl border-2 border-cinstit-brown/30 bg-white px-4 py-3"
                  value={form.nume}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, nume: e.target.value }))
                  }
                />
              </label>
              <label className="block text-sm font-medium text-cinstit-brown">
                Slug atribut
                <input
                  className="mt-1 w-full rounded-xl border-2 border-cinstit-brown/30 bg-white px-4 py-3"
                  value={form.slug}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, slug: e.target.value }))
                  }
                />
              </label>
              <label className="block text-sm font-medium text-cinstit-brown">
                Tip valoare
                <div className="mt-1">
                  <AdminDropdown
                    value={form.valueType}
                    onChange={(value) =>
                      setForm((prev) => ({
                        ...prev,
                        valueType: value as
                          | "text"
                          | "color"
                          | "number"
                          | "boolean",
                      }))
                    }
                    options={[
                      { value: "text", label: "Text" },
                      { value: "color", label: "Color" },
                      { value: "number", label: "Number" },
                      { value: "boolean", label: "Boolean" },
                    ]}
                    buttonClassName="bg-white"
                  />
                </div>
              </label>
              <div className="sm:col-span-2 flex gap-6 flex-wrap">
                <label className="flex items-center gap-2 text-sm text-cinstit-brown">
                  <input
                    type="checkbox"
                    className="accent-cinstit-brown"
                    checked={form.isFilterable}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        isFilterable: e.target.checked,
                      }))
                    }
                  />
                  Filtrabil
                </label>
                <label className="flex items-center gap-2 text-sm text-cinstit-brown">
                  <input
                    type="checkbox"
                    className="accent-cinstit-brown"
                    checked={form.isVisible}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        isVisible: e.target.checked,
                      }))
                    }
                  />
                  Vizibil
                </label>
              </div>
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
              <div className="mt-1">
                <AdminDropdown
                  value={String(form.valoareId ?? "")}
                  onChange={(value) => {
                    const id = Number(value) || undefined;
                    const selected = currentAttributeOption.valori.find(
                      (item) => item.id === id,
                    );
                    setForm((prev) => ({
                      ...prev,
                      valoareId: id,
                      valoare: selected?.valoare ?? "",
                      valoareSlug: selected?.slug ?? "",
                    }));
                  }}
                  options={[
                    { value: "", label: "Alege valoare" },
                    ...currentAttributeOption.valori.map((item) => ({
                      value: String(item.id),
                      label: item.valoare,
                    })),
                  ]}
                  placeholder="Alege valoare"
                  buttonClassName="bg-white"
                />
              </div>
            </label>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm font-medium text-cinstit-brown">
                Valoare
                <input
                  className="mt-1 w-full rounded-xl border-2 border-cinstit-brown/30 bg-white px-4 py-3"
                  value={form.valoare}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, valoare: e.target.value }))
                  }
                />
              </label>
              <label className="block text-sm font-medium text-cinstit-brown">
                Slug valoare
                <input
                  className="mt-1 w-full rounded-xl border-2 border-cinstit-brown/30 bg-white px-4 py-3"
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

        <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 border-t-2 border-cinstit-brown/20 pt-4">
          <button
            type="button"
            disabled={isSubmitting}
            className="px-6 py-2.5 rounded-full font-bold bg-cinstit-highlight text-cinstit-brown hover:bg-cinstit-main transition-colors"
            onClick={onClose}
          >
            Anuleaza
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-6 py-2.5 rounded-full font-bold bg-cinstit-brown text-cinstit-secondary hover:bg-cinstit-browndeschis transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isSubmitting ? "Se salveaza..." : "Salveaza"}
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
  disableClose = false,
}: {
  children: React.ReactNode;
  title: string;
  onClose: () => void;
  disableClose?: boolean;
}) {
  return (
    <AccessibleDialog
      title={title}
      onClose={disableClose ? () => {} : onClose}
      titleClassName="text-xl md:text-2xl text-cinstit-brown font-anton"
    >
      <div className="p-6">{children}</div>
    </AccessibleDialog>
  );
}
