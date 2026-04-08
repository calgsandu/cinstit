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
import { VariantAttributeDialog } from "@/features/admin-products/components/shared/VariantAttributeDialog";
import type {
  VariantaDetalii,
  Pret,
  StockEntry,
  ImagineProdus,
  VariantaAtribut,
  TipPret,
  VariantAttribute,
  VariantAttributeOption,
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
  generateAttributeValueSlug,
  formatVariantAttributeValueDisplay,
  generateVariantImageAlt,
  getActivePrice,
  isHexColorValue,
} from "@/features/admin-products/utils";
import { usePendingActionGuard } from "@/features/admin-products/components/usePendingActionGuard";
import { importImageFromUrl, uploadImageFile } from "@/lib/client/upload-image";
import { getCloudinaryImageProps } from "@/lib/utils/cloudinary-image";
import { normalizeSlugInput } from "@/lib/utils/slug";
import Image from "next/image";
import { toast } from "react-toastify";
import {
  AdminValidationError,
  getAdminFieldError,
  validateAdminInput,
} from "@/lib/admin/validation";
import {
  createAdminToastOptions,
  showAdminErrorToast,
} from "@/lib/admin/toast";
import {
  VARIANT_ALT_MAX_LENGTH as IMAGE_ALT_MAX_LENGTH,
  VARIANT_CURRENCY_MAX_LENGTH,
  VARIANT_NAME_MAX_LENGTH,
  VARIANT_SKU_MAX_LENGTH,
  VARIANT_SLUG_MAX_LENGTH,
  VARIANT_STOCK_NOTE_MAX_LENGTH,
  imageFieldLabelMap,
  imageSchema,
  stockFieldLabelMap,
  stockSchema,
  variantMetaFieldLabelMap,
  variantMetaSchema,
  variantPriceFieldLabelMap,
  variantPriceSchema,
} from "@/features/admin-products/validation";

const IMAGE_BLUR_PLACEHOLDER =
  "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==";

type VariantDetailsClientProps = {
  initialDetalii: VariantaDetalii;
  variantId: number;
  attributeOptions: VariantAttributeOption[];
};

type FieldErrors = Record<string, string[]>;

const mapVariantDetailAttributeToFormValue = (
  entry: VariantaAtribut,
): VariantAttribute => ({
  attributeId: String(entry.atribut.id),
  attributeName: entry.atribut.nume,
  attributeSlug: entry.atribut.slug,
  attributeSource: "existing",
  valueId: String(entry.valoare.id),
  valueLabel: entry.valoare.eticheta,
  valueSlug: entry.valoare.slug,
  valueSource: "existing",
  value: entry.valoare.valoare,
});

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
    defaultTip?: TipPret;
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
  const [priceFieldErrors, setPriceFieldErrors] = useState<FieldErrors>({});
  const [stockFieldErrors, setStockFieldErrors] = useState<FieldErrors>({});
  const [imageFieldErrors, setImageFieldErrors] = useState<FieldErrors>({});
  const [variantFieldErrors, setVariantFieldErrors] = useState<FieldErrors>({});
  const { isActionPending, runGuarded } = usePendingActionGuard();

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
              createAdminToastOptions(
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
              createAdminToastOptions(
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
            Înapoi la produse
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
            <ArrowLeft className="w-4 h-4" /> Înapoi la produse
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
                onClick={() => {
                  setVariantFieldErrors({});
                  setVariantModal(true);
                }}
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
                              createAdminToastOptions(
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
                            createAdminToastOptions(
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
                                createAdminToastOptions(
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
                        setPriceFieldErrors({});
                        setPriceModal({ mode: "edit", price: pretActiv });
                        return;
                      }
                      setPriceFieldErrors({});
                      setPriceModal({ mode: "create", defaultTip: "standard" });
                    }}
                    className="flex-1 px-4 py-2.5 rounded-full bg-cinstit-brown text-cinstit-secondary font-semibold flex items-center justify-center gap-2 text-sm hover:bg-cinstit-browndeschis transition-colors"
                  >
                    <PenSquare className="w-4 h-4" /> Editeaza pret
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPriceFieldErrors({});
                      setPriceModal({ mode: "create", defaultTip: "promo" });
                    }}
                    className="flex-1 px-4 py-2.5 rounded-full border-2 border-cinstit-brown/40 text-cinstit-brown font-semibold flex items-center justify-center gap-2 text-sm hover:border-cinstit-brown transition-colors"
                  >
                    <Plus className="w-4 h-4" /> Promotie noua
                  </button>
                  {pretActiv && pretActiv.tip !== "standard" ? (
                    <button
                      type="button"
                      disabled={isActionPending(getClosePriceKey(pretActiv.id))}
                      onClick={() => {
                        const actionKey = getClosePriceKey(pretActiv.id);
                        void runGuarded(actionKey, async () => {
                          const snapshot = await toast
                            .promise(
                              closeVariantPriceAction({
                                variantId,
                                priceId: pretActiv.id,
                              }),
                              createAdminToastOptions(
                                "Se opreste promotia...",
                                "Promotia a fost oprita.",
                                "Nu s-a putut opri promotia.",
                              ),
                            )
                            .catch(() => null);

                          if (!snapshot) return null;

                          setDetalii(snapshot);
                          return snapshot;
                        });
                      }}
                      className="flex-1 px-4 py-2.5 rounded-full border-2 border-red-200 text-red-600 font-semibold flex items-center justify-center gap-2 text-sm hover:bg-red-50 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      <Trash2 className="w-4 h-4" />
                      {isActionPending(getClosePriceKey(pretActiv.id))
                        ? "Se opreste..."
                        : "Opreste promotia"}
                    </button>
                  ) : null}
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
                        onEdit={() => {
                          setPriceFieldErrors({});
                          setPriceModal({ mode: "edit", price: pret });
                        }}
                        onClose={() => {
                          const actionKey = getClosePriceKey(pret.id);
                          void runGuarded(actionKey, async () => {
                            const snapshot = await toast
                              .promise(
                                closeVariantPriceAction({
                                  variantId,
                                  priceId: pret.id,
                                }),
                                createAdminToastOptions(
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
                    onClick={() => {
                      setStockFieldErrors({});
                      setStockModalOpen(true);
                    }}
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
                onClick={() => {
                  setImageFieldErrors({});
                  setImageModal({
                    mode: "create",
                    suggestedAlt: generateVariantImageAlt(
                      detalii?.varianta.slug || detalii?.varianta.nume || "imagine-varianta",
                      imaginiSortate.length + 1,
                    ),
                  });
                }}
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
                          createAdminToastOptions(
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
                  onEdit={() => {
                    setImageFieldErrors({});
                    setImageModal({
                      mode: "edit",
                      image: imagine,
                      suggestedAlt: generateVariantImageAlt(
                        detalii?.varianta.slug || detalii?.varianta.nume || "imagine-varianta",
                        imaginiSortate.findIndex((item) => item.id === imagine.id) + 1,
                      ),
                    });
                  }}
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
            defaultTip={priceModal.defaultTip}
            fieldErrors={priceFieldErrors}
            isSubmitting={isActionPending(savePriceActionKey)}
            onClose={() => {
              if (!isActionPending(savePriceActionKey)) {
                setPriceFieldErrors({});
                setPriceModal(null);
              }
            }}
            onSubmit={(payload) => {
              try {
                const validated = validateAdminInput(
                  variantPriceSchema,
                  {
                    variantId,
                    priceId:
                      priceModal.mode === "edit"
                        ? priceModal.price?.id
                        : undefined,
                    tip: payload.tip,
                    valoare: payload.valoare,
                    valuta: payload.valuta,
                    validDin: payload.validDin,
                    validPana: payload.validPana || undefined,
                  },
                  {
                    summary: "Verifica datele pretului:",
                    fieldMap: variantPriceFieldLabelMap,
                  },
                );
                setPriceFieldErrors({});

                void runGuarded(savePriceActionKey, async () => {
                  const snapshot = await toast
                    .promise(
                      saveVariantPriceAction(validated),
                      createAdminToastOptions(
                        "Se salveaza pretul...",
                        "Pretul a fost salvat.",
                        "Nu s-a putut salva pretul.",
                      ),
                    )
                    .catch(() => null);

                  if (!snapshot) return null;

                  setDetalii(snapshot);
                  setPriceFieldErrors({});
                  setPriceModal(null);
                  return snapshot;
                });
              } catch (error) {
                if (error instanceof AdminValidationError) {
                  setPriceFieldErrors(error.result.fieldErrors);
                  showAdminErrorToast(error, "Nu s-a putut salva pretul.");
                }
              }
            }}
          />
        )}
        {stockModalOpen && detalii && (
          <StockModal
            currentStock={detalii.stoc.curent}
            fieldErrors={stockFieldErrors}
            isSubmitting={isActionPending(stockAdjustActionKey)}
            onClose={() => {
              if (!isActionPending(stockAdjustActionKey)) {
                setStockFieldErrors({});
                setStockModalOpen(false);
              }
            }}
            onSubmit={(payload) => {
              try {
                const validated = validateAdminInput(
                  stockSchema,
                  {
                    variantId,
                    delta: payload.delta,
                    motiv: payload.motiv,
                    nota: payload.nota || undefined,
                  },
                  {
                    summary: "Verifica ajustarea de stoc:",
                    fieldMap: stockFieldLabelMap,
                  },
                );
                setStockFieldErrors({});

                void runGuarded(stockAdjustActionKey, async () => {
                  const snapshot = await toast
                    .promise(
                      adjustVariantStockAction(validated),
                      createAdminToastOptions(
                        "Se actualizeaza stocul...",
                        "Stocul a fost actualizat.",
                        "Nu s-a putut salva ajustarea de stoc.",
                      ),
                    )
                    .catch(() => null);

                  if (!snapshot) return null;

                  setDetalii(snapshot);
                  setStockFieldErrors({});
                  setStockModalOpen(false);
                  return snapshot;
                });
              } catch (error) {
                if (error instanceof AdminValidationError) {
                  setStockFieldErrors(error.result.fieldErrors);
                  showAdminErrorToast(
                    error,
                    "Nu s-a putut salva ajustarea de stoc.",
                  );
                }
              }
            }}
          />
        )}
        {attrModal && (
          <VariantAttributeDialog
            attributeOptions={attributeOptions}
            existingAttributes={detalii.atribute
              .filter((item) => item.id !== attrModal.entry?.id)
              .map(mapVariantDetailAttributeToFormValue)}
            initialAttribute={
              attrModal.entry
                ? mapVariantDetailAttributeToFormValue(attrModal.entry)
                : undefined
            }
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
                      attributeId:
                        payload.attributeSource === "existing"
                          ? Number(payload.attributeId)
                          : undefined,
                      valueId:
                        payload.valueSource === "existing" && payload.valueId
                          ? Number(payload.valueId)
                          : undefined,
                      newAttribute:
                        payload.attributeSource === "new"
                          ? {
                              name: payload.attributeName.trim(),
                              slug: (payload.attributeSlug ?? "").trim(),
                              valueType: payload.valueType ?? "text",
                              isFilterable: payload.isFilterable ?? true,
                              isVisible: payload.isVisible ?? true,
                            }
                          : undefined,
                      newValue:
                        payload.valueSource === "new"
                          ? {
                              label: (payload.valueLabel || payload.value).trim(),
                              value: payload.value.trim(),
                              slug: (
                                payload.valueSlug ||
                                generateAttributeValueSlug(
                                  (payload.valueLabel || "").trim(),
                                  payload.value.trim(),
                                )
                              ).trim(),
                            }
                          : undefined,
                    }),
                    createAdminToastOptions(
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
            fieldErrors={imageFieldErrors}
            isSubmitting={isActionPending(saveImageActionKey)}
            onClose={() => {
              if (!isActionPending(saveImageActionKey)) {
                setImageFieldErrors({});
                setImageModal(null);
              }
            }}
            onSubmit={(payload) => {
              try {
                const validated = validateAdminInput(
                  imageSchema,
                  {
                    variantId,
                    imageId:
                      imageModal.mode === "edit"
                        ? imageModal.image?.id
                        : undefined,
                    url: payload.url,
                    alt: payload.alt || imageModal.suggestedAlt,
                    isPrimary: payload.estePrincipala,
                  },
                  {
                    summary: "Verifica datele imaginii:",
                    fieldMap: imageFieldLabelMap,
                  },
                );
                setImageFieldErrors({});

                void runGuarded(saveImageActionKey, async () => {
                  const snapshot = await toast
                    .promise(
                      saveVariantImageAction(validated),
                      createAdminToastOptions(
                        "Se salveaza imaginea...",
                        "Imaginea a fost salvata.",
                        "Nu s-a putut salva imaginea.",
                      ),
                    )
                    .catch(() => null);

                  if (!snapshot) return null;

                  setDetalii(snapshot);
                  setImageFieldErrors({});
                  setImageModal(null);
                  return snapshot;
                });
              } catch (error) {
                if (error instanceof AdminValidationError) {
                  setImageFieldErrors(error.result.fieldErrors);
                  showAdminErrorToast(error, "Nu s-a putut salva imaginea.");
                }
              }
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
            fieldErrors={variantFieldErrors}
            isSubmitting={isActionPending(saveVariantActionKey)}
            onClose={() => {
              if (!isActionPending(saveVariantActionKey)) {
                setVariantFieldErrors({});
                setVariantModal(false);
              }
            }}
            onSubmit={(payload) => {
              try {
                const validated = validateAdminInput(
                  variantMetaSchema,
                  {
                    variantId,
                    name: payload.nume,
                    slug: payload.slug,
                    sku: payload.sku,
                    isActive: payload.esteActiva,
                    isNew: payload.esteNou,
                    isTop: payload.esteTop,
                  },
                  {
                    summary: "Verifica datele variantei:",
                    fieldMap: variantMetaFieldLabelMap,
                  },
                );
                setVariantFieldErrors({});

                void runGuarded(saveVariantActionKey, async () => {
                  const snapshot = await toast
                    .promise(
                      updateVariantMetaAction(validated),
                      createAdminToastOptions(
                        "Se actualizeaza varianta...",
                        "Varianta a fost actualizata.",
                        "Nu s-au putut salva modificarile variantei.",
                      ),
                    )
                    .catch(() => null);

                  if (!snapshot) return null;

                  setDetalii(snapshot);
                  setVariantFieldErrors({});
                  setVariantModal(false);
                  return snapshot;
                });
              } catch (error) {
                if (error instanceof AdminValidationError) {
                  setVariantFieldErrors(error.result.fieldErrors);
                  showAdminErrorToast(
                    error,
                    "Nu s-au putut salva modificarile variantei.",
                  );
                }
              }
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
  const imagePreview = getCloudinaryImageProps(imagine.url, "adminPreview");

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
          src={imagePreview.src}
          alt={imagine.alt}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 60vw, 40vw"
          quality={75}
          placeholder="blur"
          blurDataURL={IMAGE_BLUR_PLACEHOLDER}
          className="object-contain bg-white"
          unoptimized={imagePreview.unoptimized}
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
            {formatVariantAttributeValueDisplay(
              atribut.valoare.valoare,
              atribut.valoare.eticheta,
            )}
          </p>
          {isHexColorValue(atribut.valoare.valoare) ? (
            <span
              className="mt-2 inline-flex h-5 w-5 rounded-full border border-cinstit-brown/20"
              style={{ backgroundColor: atribut.valoare.valoare }}
              aria-label={`Previzualizare culoare ${atribut.valoare.eticheta || atribut.valoare.valoare}`}
              title={atribut.valoare.eticheta || atribut.valoare.valoare}
            />
          ) : null}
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

const toDateTimeLocalValue = (value?: string | null) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const offsetMs = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
};

function PriceModal({
  mode,
  price,
  defaultTip = "standard",
  fieldErrors = {},
  isSubmitting = false,
  onClose,
  onSubmit,
}: {
  mode: "create" | "edit";
  price?: Pret;
  defaultTip?: TipPret;
  fieldErrors?: FieldErrors;
  isSubmitting?: boolean;
  onClose: () => void;
  onSubmit: (values: PriceFormValues) => void;
}) {
  const [form, setForm] = useState<PriceFormValues>(() => ({
    tip: price?.tip ?? defaultTip,
    valoare: price?.valoare ?? 0,
    valuta: price?.valuta ?? "MDL",
    validDin:
      toDateTimeLocalValue(price?.validDin) ||
      toDateTimeLocalValue(new Date().toISOString()),
    validPana: toDateTimeLocalValue(price?.validPana),
  }));
  const valueError = getAdminFieldError(fieldErrors, "valoare");
  const currencyError = getAdminFieldError(fieldErrors, "valuta");
  const validFromError = getAdminFieldError(fieldErrors, "validDin");
  const validUntilError = getAdminFieldError(fieldErrors, "validPana");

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
            className={cn(
              "mt-1 w-full rounded-xl border-2 bg-white px-4 py-3",
              valueError ? "border-red-300 text-red-700" : "border-cinstit-brown/30",
            )}
            value={form.valoare}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, valoare: Number(e.target.value) }))
            }
          />
          {valueError ? (
            <p className="mt-1 text-xs text-red-600">{valueError}</p>
          ) : null}
        </label>

        <label className="block text-sm font-medium text-cinstit-brown">
          Valuta
          <input
            type="text"
            className={cn(
              "mt-1 w-full rounded-xl border-2 bg-white px-4 py-3",
              currencyError ? "border-red-300 text-red-700" : "border-cinstit-brown/30",
            )}
            value={form.valuta}
            maxLength={VARIANT_CURRENCY_MAX_LENGTH}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, valuta: e.target.value }))
            }
          />
          <div className="mt-1 flex items-center justify-between gap-3">
            <span className="text-xs text-red-600">{currencyError ?? ""}</span>
            <span
              className={cn(
                "text-[11px]",
                form.valuta.length > VARIANT_CURRENCY_MAX_LENGTH
                  ? "text-red-600"
                  : "text-cinstit-brown/55",
              )}
            >
              {form.valuta.length}/{VARIANT_CURRENCY_MAX_LENGTH}
            </span>
          </div>
        </label>

        <label className="block text-sm font-medium text-cinstit-brown">
          Valabil din
          <input
            type="datetime-local"
            className={cn(
              "mt-1 w-full rounded-xl border-2 bg-white px-4 py-3",
              validFromError ? "border-red-300 text-red-700" : "border-cinstit-brown/30",
            )}
            value={form.validDin}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, validDin: e.target.value }))
            }
          />
          {validFromError ? (
            <p className="mt-1 text-xs text-red-600">{validFromError}</p>
          ) : null}
        </label>

        <label className="block text-sm font-medium text-cinstit-brown">
          Valabil pana (optional)
          <input
            type="datetime-local"
            className={cn(
              "mt-1 w-full rounded-xl border-2 bg-white px-4 py-3",
              validUntilError ? "border-red-300 text-red-700" : "border-cinstit-brown/30",
            )}
            value={form.validPana}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, validPana: e.target.value }))
            }
          />
          {validUntilError ? (
            <p className="mt-1 text-xs text-red-600">{validUntilError}</p>
          ) : null}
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

function StockModal({
  currentStock,
  fieldErrors = {},
  isSubmitting = false,
  onClose,
  onSubmit,
}: {
  currentStock: number;
  fieldErrors?: FieldErrors;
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
  const deltaError = getAdminFieldError(fieldErrors, "delta");
  const noteError = getAdminFieldError(fieldErrors, "nota");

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
            className={cn(
              "mt-1 w-full rounded-xl border-2 bg-white px-4 py-3",
              deltaError ? "border-red-300 text-red-700" : "border-cinstit-brown/30",
            )}
            value={form.delta}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, delta: Number(e.target.value) }))
            }
          />
          {deltaError ? (
            <p className="mt-1 text-xs text-red-600">{deltaError}</p>
          ) : null}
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
            className={cn(
              "mt-1 w-full rounded-xl border-2 bg-white px-4 py-3",
              noteError ? "border-red-300 text-red-700" : "border-cinstit-brown/30",
            )}
            rows={3}
            value={form.nota}
            maxLength={VARIANT_STOCK_NOTE_MAX_LENGTH}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, nota: e.target.value }))
            }
          />
          <div className="mt-1 flex items-center justify-between gap-3">
            <span className="text-xs text-red-600">{noteError ?? ""}</span>
            <span
              className={cn(
                "text-[11px]",
                form.nota.length > VARIANT_STOCK_NOTE_MAX_LENGTH
                  ? "text-red-600"
                  : "text-cinstit-brown/55",
              )}
            >
              {form.nota.length}/{VARIANT_STOCK_NOTE_MAX_LENGTH}
            </span>
          </div>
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
  fieldErrors = {},
  isSubmitting = false,
  onClose,
  onSubmit,
}: {
  mode: "create" | "edit";
  image?: ImagineProdus;
  suggestedAlt: string;
  fieldErrors?: FieldErrors;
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
  const urlError = getAdminFieldError(fieldErrors, "url");
  const altError = getAdminFieldError(fieldErrors, "alt");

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
              className={cn(
                "mt-1 w-full rounded-xl border-2 bg-white px-4 py-3",
                urlError || (error && form.source === "url")
                  ? "border-red-300 text-red-700"
                  : "border-cinstit-brown/30",
              )}
              value={form.url}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, url: e.target.value }))
              }
            />
            {urlError ? (
              <p className="mt-1 text-xs text-red-600">{urlError}</p>
            ) : null}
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
            className={cn(
              "mt-1 w-full rounded-xl border-2 bg-white px-4 py-3",
              altError ? "border-red-300 text-red-700" : "border-cinstit-brown/30",
            )}
            value={form.alt}
            maxLength={IMAGE_ALT_MAX_LENGTH}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, alt: e.target.value }))
            }
          />
          <div className="mt-1 flex items-center justify-between gap-3">
            <span className="text-xs text-red-600">{altError ?? ""}</span>
            <span
              className={cn(
                "text-[11px]",
                form.alt.length > IMAGE_ALT_MAX_LENGTH
                  ? "text-red-600"
                  : "text-cinstit-brown/55",
              )}
            >
              {form.alt.length}/{IMAGE_ALT_MAX_LENGTH}
            </span>
          </div>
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
  fieldErrors = {},
  isSubmitting = false,
  onClose,
  onSubmit,
}: {
  initial: VariantFormValues;
  fieldErrors?: FieldErrors;
  isSubmitting?: boolean;
  onClose: () => void;
  onSubmit: (values: VariantFormValues) => void;
}) {
  const [form, setForm] = useState<VariantFormValues>(initial);
  const nameError = getAdminFieldError(fieldErrors, "name");
  const slugError = getAdminFieldError(fieldErrors, "slug");
  const skuError = getAdminFieldError(fieldErrors, "sku");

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
            className={cn(
              "mt-1 w-full rounded-xl border-2 bg-white px-4 py-3",
              nameError ? "border-red-300 text-red-700" : "border-cinstit-brown/30",
            )}
            value={form.nume}
            maxLength={VARIANT_NAME_MAX_LENGTH}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, nume: e.target.value }))
            }
          />
          <div className="mt-1 flex items-center justify-between gap-3">
            <span className="text-xs text-red-600">{nameError ?? ""}</span>
            <span className="text-[11px] text-cinstit-brown/55">
              {form.nume.length}/{VARIANT_NAME_MAX_LENGTH}
            </span>
          </div>
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium text-cinstit-brown">
            Slug varianta
            <input
              className={cn(
                "mt-1 w-full rounded-xl border-2 bg-white px-4 py-3",
                slugError ? "border-red-300 text-red-700" : "border-cinstit-brown/30",
              )}
              value={form.slug}
              maxLength={VARIANT_SLUG_MAX_LENGTH}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  slug: normalizeSlugInput(
                    e.target.value,
                    VARIANT_SLUG_MAX_LENGTH,
                  ),
                }))
              }
            />
            <div className="mt-1 flex items-center justify-between gap-3">
              <span className="text-xs text-red-600">{slugError ?? ""}</span>
              <span className="text-[11px] text-cinstit-brown/55">
                {form.slug.length}/{VARIANT_SLUG_MAX_LENGTH}
              </span>
            </div>
          </label>
          <label className="block text-sm font-medium text-cinstit-brown">
            SKU
            <input
              className={cn(
                "mt-1 w-full rounded-xl border-2 bg-white px-4 py-3",
                skuError ? "border-red-300 text-red-700" : "border-cinstit-brown/30",
              )}
              value={form.sku}
              maxLength={VARIANT_SKU_MAX_LENGTH}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, sku: e.target.value }))
              }
            />
            <div className="mt-1 flex items-center justify-between gap-3">
              <span className="text-xs text-red-600">{skuError ?? ""}</span>
              <span className="text-[11px] text-cinstit-brown/55">
                {form.sku.length}/{VARIANT_SKU_MAX_LENGTH}
              </span>
            </div>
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
