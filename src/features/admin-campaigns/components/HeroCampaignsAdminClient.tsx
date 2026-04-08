"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import {
  Eye,
  EyeOff,
  Images,
  Monitor,
  Pencil,
  Plus,
  Smartphone,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "react-toastify";
import { AccessibleDialog } from "@/components/admin/AccessibleDialog";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import {
  AdminFormField,
  AdminPageHeader,
  adminGhostButtonClass,
  adminInputClass,
  adminPrimaryButtonClass,
  adminSecondaryButtonClass,
} from "@/components/admin/admin-ui";
import { AdminGrid, AdminPanel } from "@/components/admin/AdminShell";
import type { HeroCampaign, HeroCampaignStatus } from "@/features/admin-campaigns/types";
import {
  deleteHeroCampaignAction,
  saveHeroCampaignAction,
  setShowDefaultHeroAction,
  toggleHeroCampaignAction,
} from "@/features/admin-campaigns/actions";
import {
  AdminValidationError,
  getAdminFieldError,
  validateAdminInput,
} from "@/lib/admin/validation";
import {
  createAdminToastOptions,
  showAdminErrorToast,
} from "@/lib/admin/toast";
import { uploadImageFile } from "@/lib/client/upload-image";
import { cn } from "@/lib/utils";
import { getCloudinaryImageProps } from "@/lib/utils/cloudinary-image";
import { heroCampaignSaveSchema } from "@/lib/validations/admin-actions";

type HeroCampaignsAdminClientProps = {
  campaigns: HeroCampaign[];
  showDefaultHero: boolean;
};

type CampaignFormState = {
  name: string;
  href: string;
  desktopImageUrl: string;
  mobileImageUrl: string;
  startsAt: string;
  endsAt: string;
  sortOrder: string;
  isEnabled: boolean;
};

const emptyForm: CampaignFormState = {
  name: "",
  href: "",
  desktopImageUrl: "",
  mobileImageUrl: "",
  startsAt: "",
  endsAt: "",
  sortOrder: "0",
  isEnabled: true,
};

const imageBlurPlaceholder =
  "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==";
const CAMPAIGN_NAME_MAX_LENGTH = 255;
const CAMPAIGN_LINK_MAX_LENGTH = 2048;

const statusLabelMap: Record<HeroCampaignStatus, string> = {
  programata: "Programata",
  activa: "Activa",
  expirata: "Expirata",
  dezactivata: "Dezactivata",
};

const statusClassMap: Record<HeroCampaignStatus, string> = {
  programata: "bg-[#e9f1ff] text-[#23527c]",
  activa: "bg-[#e0f6e8] text-[#0f6b34]",
  expirata: "bg-[#f0ece7] text-cinstit-browndeschis/72",
  dezactivata: "bg-[#f7dfdf] text-[#8d2f2f]",
};

const formatDateTimeInput = (value?: string | null) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 10);
};

const formatDateRange = (startsAt: string, endsAt: string) => {
  const formatter = new Intl.DateTimeFormat("ro-RO", {
    dateStyle: "medium",
    timeStyle: "short",
  });
  return `${formatter.format(new Date(startsAt))} - ${formatter.format(new Date(endsAt))}`;
};

function StatusBadge({ status }: { status: HeroCampaignStatus }) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-3 py-1 text-xs font-bold",
        statusClassMap[status],
      )}
    >
      {statusLabelMap[status]}
    </span>
  );
}

function AssetBadges({ campaign }: { campaign: HeroCampaign }) {
  return (
    <div className="flex flex-wrap gap-2">
      {campaign.desktopImageUrl ? (
        <span className="inline-flex items-center gap-1 rounded-full bg-cinstit-highlight/35 px-2.5 py-1 text-xs font-semibold text-cinstit-brown">
          <Monitor className="h-3.5 w-3.5" />
          Desktop
        </span>
      ) : null}
      {campaign.mobileImageUrl ? (
        <span className="inline-flex items-center gap-1 rounded-full bg-cinstit-highlight/35 px-2.5 py-1 text-xs font-semibold text-cinstit-brown">
          <Smartphone className="h-3.5 w-3.5" />
          Mobil
        </span>
      ) : null}
    </div>
  );
}

function CampaignAssetPreview({
  label,
  kind,
  imageUrl,
  fallbackText,
}: {
  label: string;
  kind: "desktop" | "mobile";
  imageUrl?: string | null;
  fallbackText: string;
}) {
  const aspectClass = kind === "desktop" ? "aspect-[16/9]" : "aspect-[4/5]";
  const sizeHint = kind === "desktop" ? "260px" : "180px";
  const previewImage = imageUrl
    ? getCloudinaryImageProps(
        imageUrl,
        kind === "desktop" ? "adminHeroDesktop" : "adminHeroMobile",
      )
    : null;

  return (
    <div className="rounded-[1.2rem] border border-cinstit-brown/10 bg-white p-3">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-cinstit-brown/52">
        {label}
      </p>
      <div
        className={cn(
          "mt-3 relative overflow-hidden rounded-[1rem] border border-cinstit-brown/10 bg-cinstit-highlight/18",
          aspectClass,
        )}
      >
        {imageUrl ? (
          <Image
            src={previewImage?.src ?? imageUrl}
            alt={label}
            fill
            sizes={sizeHint}
            placeholder="blur"
            blurDataURL={imageBlurPlaceholder}
            className="object-cover"
            unoptimized={previewImage?.unoptimized ?? false}
          />
        ) : (
          <div className="flex h-full items-center justify-center px-4 text-center text-sm text-cinstit-browndeschis/64">
            {fallbackText}
          </div>
        )}
      </div>
    </div>
  );
}

function CampaignHeroPreview({ campaign }: { campaign: HeroCampaign }) {
  const desktopPreviewUrl = campaign.desktopImageUrl ?? campaign.mobileImageUrl;
  const mobilePreviewUrl = campaign.mobileImageUrl ?? campaign.desktopImageUrl;
  const hasAnyImage = Boolean(desktopPreviewUrl || mobilePreviewUrl);
  const desktopPreviewImage = desktopPreviewUrl
    ? getCloudinaryImageProps(desktopPreviewUrl, "adminHeroDesktop")
    : null;
  const mobilePreviewImage = mobilePreviewUrl
    ? getCloudinaryImageProps(mobilePreviewUrl, "adminHeroMobile")
    : null;

  return (
    <div className="relative overflow-hidden rounded-[1.7rem] border border-cinstit-brown/10 bg-cinstit-highlight/20">
      <div className="relative aspect-[16/9] overflow-hidden">
        {desktopPreviewUrl ? (
          <Image
            src={desktopPreviewImage?.src ?? desktopPreviewUrl}
            alt={campaign.name}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            placeholder="blur"
            blurDataURL={imageBlurPlaceholder}
            className="object-cover"
            unoptimized={desktopPreviewImage?.unoptimized ?? false}
          />
        ) : (
          <div className="flex h-full items-center justify-center text-cinstit-brown/45">
            <div className="flex flex-col items-center gap-3">
              <Images className="h-10 w-10" />
              <p className="text-sm font-semibold">Fara preview</p>
            </div>
          </div>
        )}

        <div className="absolute left-4 top-4 flex items-center gap-2">
          <StatusBadge status={campaign.status} />
          <span className="inline-flex items-center rounded-full bg-white/88 px-3 py-1 text-xs font-semibold text-cinstit-brown">
            Ordine {campaign.sortOrder}
          </span>
        </div>

        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 bg-gradient-to-t from-[rgba(27,11,1,0.34)] via-[rgba(27,11,1,0.12)] to-transparent px-4 pb-4 pt-10">
          <div className="min-w-0">
            <p className="truncate text-lg font-bold text-white">{campaign.name}</p>
            <p className="mt-1 text-xs font-medium text-white/82">
              {formatDateRange(campaign.startsAt, campaign.endsAt)}
            </p>
          </div>

          {mobilePreviewUrl && hasAnyImage ? (
            <div className="relative hidden h-24 w-[4.6rem] shrink-0 overflow-hidden rounded-[1.1rem] border border-white/40 bg-white/10 sm:block">
              <Image
                src={mobilePreviewImage?.src ?? mobilePreviewUrl}
                alt={`${campaign.name} mobil`}
                fill
                sizes="74px"
                placeholder="blur"
                blurDataURL={imageBlurPlaceholder}
                className="object-cover"
                unoptimized={mobilePreviewImage?.unoptimized ?? false}
              />
              <div className="absolute inset-x-0 bottom-0 bg-[rgba(27,11,1,0.42)] px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-white">
                Mobil
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function HeroCampaignsAdminClient({
  campaigns: initialCampaigns,
  showDefaultHero: initialShowDefaultHero,
}: HeroCampaignsAdminClientProps) {
  const [campaigns, setCampaigns] = useState(initialCampaigns);
  const [showDefaultHero, setShowDefaultHero] = useState(initialShowDefaultHero);
  const [togglingHero, setTogglingHero] = useState(false);
  const [search, setSearch] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState<HeroCampaign | null>(null);
  const [form, setForm] = useState<CampaignFormState>(emptyForm);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [uploadingField, setUploadingField] = useState<"desktop" | "mobile" | null>(null);
  const [confirmState, setConfirmState] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    tone?: "default" | "danger";
    onConfirm: () => Promise<void>;
  } | null>(null);
  const [confirmPending, setConfirmPending] = useState(false);

  const filteredCampaigns = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return campaigns;
    return campaigns.filter((campaign) =>
      campaign.name.toLowerCase().includes(query),
    );
  }, [campaigns, search]);
  const nameError = getAdminFieldError(fieldErrors, "name");
  const hrefError = getAdminFieldError(fieldErrors, "href");
  const desktopImageError = getAdminFieldError(fieldErrors, "desktopImageUrl");
  const mobileImageError = getAdminFieldError(fieldErrors, "mobileImageUrl");
  const startsAtError = getAdminFieldError(fieldErrors, "startsAt");
  const endsAtError = getAdminFieldError(fieldErrors, "endsAt");
  const sortOrderError = getAdminFieldError(fieldErrors, "sortOrder");
  const formDesktopImage = form.desktopImageUrl
    ? getCloudinaryImageProps(form.desktopImageUrl, "adminHeroDesktop")
    : null;
  const formMobileImage = form.mobileImageUrl
    ? getCloudinaryImageProps(form.mobileImageUrl, "adminHeroMobile")
    : null;

  const openCreate = () => {
    setEditingCampaign(null);
    setForm(emptyForm);
    setFieldErrors({});
    setIsDialogOpen(true);
  };

  const openEdit = (campaign: HeroCampaign) => {
    setEditingCampaign(campaign);
    setForm({
      name: campaign.name,
      href: campaign.href ?? "",
      desktopImageUrl: campaign.desktopImageUrl ?? "",
      mobileImageUrl: campaign.mobileImageUrl ?? "",
      startsAt: formatDateTimeInput(campaign.startsAt),
      endsAt: formatDateTimeInput(campaign.endsAt),
      sortOrder: String(campaign.sortOrder),
      isEnabled: campaign.isEnabled,
    });
    setFieldErrors({});
    setIsDialogOpen(true);
  };

  const closeDialog = () => {
    if (isSubmitting || uploadingField) return;
    setIsDialogOpen(false);
    setEditingCampaign(null);
    setForm(emptyForm);
    setFieldErrors({});
  };

  const applySnapshot = (nextCampaigns: HeroCampaign[]) => {
    setCampaigns(nextCampaigns);
  };

  const handleSubmit = async () => {
    try {
      const payload = {
        id: editingCampaign?.id,
        name: form.name.trim(),
        href: form.href.trim() || undefined,
        desktopImageUrl: form.desktopImageUrl.trim() || undefined,
        mobileImageUrl: form.mobileImageUrl.trim() || undefined,
        startsAt: form.startsAt ? `${form.startsAt}T00:00:00` : "",
        endsAt: form.endsAt ? `${form.endsAt}T23:59:59` : "",
        sortOrder: Number(form.sortOrder || 0),
        isEnabled: form.isEnabled,
      };

      validateAdminInput(
        heroCampaignSaveSchema,
        payload,
        {
          summary: "Verifica datele campaniei:",
          fieldMap: {
            id: "Campanie",
            name: "Campanie > Nume",
            href: "Campanie > Link destinatie",
            desktopImageUrl: "Campanie > Imagine desktop",
            mobileImageUrl: "Campanie > Imagine mobil",
            startsAt: "Campanie > Data start",
            endsAt: "Campanie > Data sfarsit",
            sortOrder: "Campanie > Ordine afisare",
            isEnabled: "Campanie > Activa",
          },
        },
      );
      setFieldErrors({});
      setIsSubmitting(true);
      const nextCampaigns = await toast.promise(
        saveHeroCampaignAction(payload),
        createAdminToastOptions(
          editingCampaign
            ? "Se actualizeaza campania..."
            : "Se creeaza campania...",
          editingCampaign ? "Campanie actualizata." : "Campanie creata.",
          "Campania nu a putut fi salvata.",
        ),
      );

      applySnapshot(nextCampaigns);
      closeDialog();
    } catch (error) {
      if (error instanceof AdminValidationError) {
        setFieldErrors(error.result.fieldErrors);
        showAdminErrorToast(error, "Campania nu a putut fi salvata.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpload = async (file: File, kind: "desktop" | "mobile") => {
    setUploadingField(kind);
    try {
      const result = await toast.promise(
        uploadImageFile(file, {
          folder: "e-cinstit/hero-campaigns",
        }),
        {
          pending: "Se încarcă imaginea...",
          success: "Imagine încărcată.",
          error: "Imaginea nu a putut fi încărcată.",
        },
      );

      setForm((current) => ({
        ...current,
        desktopImageUrl:
          kind === "desktop" ? result.url : current.desktopImageUrl,
        mobileImageUrl: kind === "mobile" ? result.url : current.mobileImageUrl,
      }));
    } finally {
      setUploadingField(null);
    }
  };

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

  const promptToggle = (campaign: HeroCampaign) => {
    setConfirmState({
      title: campaign.isEnabled ? "Dezactiveaza campania" : "Activeaza campania",
      description: campaign.isEnabled
        ? `Campania ${campaign.name} nu va mai aparea in hero pana o reactivezi.`
        : `Campania ${campaign.name} va putea aparea din nou in hero daca este in intervalul activ.`,
      confirmLabel: campaign.isEnabled ? "Dezactiveaza" : "Activeaza",
      onConfirm: async () => {
        const nextCampaigns = await toast.promise(
          toggleHeroCampaignAction({
            id: campaign.id,
            isEnabled: !campaign.isEnabled,
          }),
          createAdminToastOptions(
            "Se actualizeaza statusul...",
            campaign.isEnabled ? "Campanie dezactivata." : "Campanie activata.",
            "Statusul nu a putut fi actualizat.",
          ),
        );
        applySnapshot(nextCampaigns);
      },
    });
  };

  const handleToggleDefaultHero = async (value: boolean) => {
    setTogglingHero(true);
    try {
      await toast.promise(
        setShowDefaultHeroAction(value),
        createAdminToastOptions(
          "Se salveaza...",
          value ? "Hero-ul de baza activat." : "Hero-ul de baza ascuns.",
          "Eroare la salvare.",
        ),
      );
      setShowDefaultHero(value);
    } finally {
      setTogglingHero(false);
    }
  };

  const promptDelete = (campaign: HeroCampaign) => {
    setConfirmState({
      title: "Sterge campania",
      description: `Campania ${campaign.name} va fi stearsa definitiv din admin si din hero.`,
      confirmLabel: "Sterge",
      tone: "danger",
      onConfirm: async () => {
        const nextCampaigns = await toast.promise(
          deleteHeroCampaignAction(campaign.id),
          createAdminToastOptions(
            "Se sterge campania...",
            "Campanie stearsa.",
            "Campania nu a putut fi stearsa.",
          ),
        );
        applySnapshot(nextCampaigns);
      },
    });
  };

  return (
    <AdminGrid>
      <AdminPanel className="overflow-hidden p-4 md:p-8">
        <AdminPageHeader
          title="Campanii"
          description="Gestioneaza bannerele promotionale afisate in hero pe homepage. Daca nu exista campanii active, hero-ul obisnuit ramane neschimbat."
          titleClassName="font-anton"
          actions={
            <button
              type="button"
              onClick={openCreate}
              className={cn(adminPrimaryButtonClass, "w-full md:w-auto", "font-anton")}
            >
              <Plus className="h-5 w-5" strokeWidth={2.8} />
              Campanie noua
            </button>
          }
        />

        <div className="mb-6 flex items-center justify-between gap-4 rounded-[1.4rem] border border-cinstit-brown/10 bg-cinstit-highlight/20 px-4 py-3">
          <div>
            <p className="text-sm font-semibold text-cinstit-brown">Afișează hero-ul de bază</p>
            <p className="mt-0.5 text-xs text-cinstit-browndeschis/68">
              Când e activ, hero-ul cu branding și CTA-uri apare chiar dacă există campanii.
            </p>
          </div>
          <button
            type="button"
            disabled={togglingHero}
            onClick={() => handleToggleDefaultHero(!showDefaultHero)}
            className={cn(
              "relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/30 disabled:opacity-50",
              showDefaultHero ? "bg-cinstit-brown" : "bg-cinstit-brown/20",
            )}
            aria-checked={showDefaultHero}
            role="switch"
          >
            <span
              className={cn(
                "pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-lg transition duration-200",
                showDefaultHero ? "translate-x-5" : "translate-x-0",
              )}
            />
          </button>
        </div>

        <div className="mb-5">
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cauta campanii dupa nume..."
            className={cn(adminInputClass, "rounded-full")}
          />
        </div>

        {filteredCampaigns.length === 0 ? (
          <div className="rounded-[1.9rem] border border-cinstit-brown/12 bg-white px-5 py-10 text-center md:px-8 md:py-14">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-cinstit-highlight/36 text-cinstit-brown">
              <Images className="h-6 w-6" />
            </div>
            <p className="mt-4 font-semibold text-cinstit-brown">Nu exista campanii</p>
            <p className="mt-2 text-sm text-cinstit-browndeschis/72">
              Adauga prima campanie pentru a afisa bannere in hero.
            </p>
            <div className="mt-5">
              <button
                type="button"
                onClick={openCreate}
                className={cn(adminPrimaryButtonClass, "font-anton")}
              >
                <Plus className="h-5 w-5" strokeWidth={2.8} />
                Campanie noua
              </button>
            </div>
          </div>
        ) : (
          <div className="grid gap-5 xl:grid-cols-2">
            {filteredCampaigns.map((campaign) => (
              <article
                key={campaign.id}
                className="overflow-hidden rounded-[1.9rem] border border-cinstit-brown/12 bg-white p-4 md:p-5"
              >
                <CampaignHeroPreview campaign={campaign} />

                <div className="mt-4 rounded-[1.15rem] border border-cinstit-brown/10 bg-cinstit-highlight/18 px-4 py-3.5">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-cinstit-brown/52">
                    Link campanie
                  </p>
                  <p className="mt-2 break-words text-sm leading-6 text-cinstit-browndeschis/78">
                    {campaign.href ?? "Fara link. Bannerul este doar vizual."}
                  </p>
                </div>

                <div className="mt-4 flex items-start justify-between gap-3 rounded-[1.15rem] border border-cinstit-brown/10 bg-white px-4 py-3.5">
                  <div className="min-w-0">
                    <p className="truncate text-lg font-bold text-cinstit-brown">
                      {campaign.name}
                    </p>
                  </div>
                  <span className="inline-flex shrink-0 items-center rounded-full bg-cinstit-highlight/35 px-3 py-1 text-xs font-semibold text-cinstit-brown">
                    Ordine {campaign.sortOrder}
                  </span>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-[1.15rem] border border-cinstit-brown/10 bg-cinstit-highlight/18 px-4 py-3.5">
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-cinstit-brown/52">
                      Data start
                    </p>
                    <p className="mt-2 text-sm leading-6 text-cinstit-browndeschis/78">
                      {new Intl.DateTimeFormat("ro-RO", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      }).format(new Date(campaign.startsAt))}
                    </p>
                  </div>
                  <div className="rounded-[1.15rem] border border-cinstit-brown/10 bg-cinstit-highlight/18 px-4 py-3.5">
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-cinstit-brown/52">
                      Data sfarsit
                    </p>
                    <p className="mt-2 text-sm leading-6 text-cinstit-browndeschis/78">
                      {new Intl.DateTimeFormat("ro-RO", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      }).format(new Date(campaign.endsAt))}
                    </p>
                  </div>
                </div>

                <div className="mt-4 grid gap-3 lg:grid-cols-2">
                  <CampaignAssetPreview
                    label="Imagine desktop"
                    kind="desktop"
                    imageUrl={campaign.desktopImageUrl ?? campaign.mobileImageUrl}
                    fallbackText="Nu exista imagine desktop."
                  />
                  <CampaignAssetPreview
                    label="Imagine mobil"
                    kind="mobile"
                    imageUrl={campaign.mobileImageUrl ?? campaign.desktopImageUrl}
                    fallbackText="Nu exista imagine mobil."
                  />
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <AssetBadges campaign={campaign} />
                  {!campaign.desktopImageUrl && !campaign.mobileImageUrl ? (
                    <span className="text-xs font-medium text-cinstit-browndeschis/60">
                      Adauga o imagine pentru preview.
                    </span>
                  ) : null}
                </div>

                <div className="mt-4 rounded-[1.15rem] border border-cinstit-brown/10 bg-cinstit-highlight/18 px-4 py-3.5">
                  <p className="text-sm font-semibold text-cinstit-brown">
                    Campania {campaign.isEnabled ? "este activa" : "este dezactivata"} si{" "}
                    {campaign.isEnabled
                      ? "poate aparea in hero in intervalul selectat."
                      : "nu va aparea in hero pana nu este activata din nou."}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => openEdit(campaign)}
                    className={cn(adminGhostButtonClass, "gap-1.5")}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Editeaza
                  </button>
                  <button
                    type="button"
                    onClick={() => promptToggle(campaign)}
                    className={cn(adminGhostButtonClass, "gap-1.5")}
                  >
                    {campaign.isEnabled ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" />
                        Dezactiveaza
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" />
                        Activeaza
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => promptDelete(campaign)}
                    className={cn(adminGhostButtonClass, "gap-1.5")}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Sterge
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </AdminPanel>

      {isDialogOpen ? (
        <AccessibleDialog
          title={editingCampaign ? "Editeaza campania" : "Campanie noua"}
          onClose={closeDialog}
          panelClassName="max-w-4xl"
          titleClassName="font-anton"
        >
          <div className="grid gap-4 p-6 md:grid-cols-2">
            <div className="md:col-span-2">
              <AdminFormField
                label="Link destinatie"
                htmlFor="campaign-href"
                error={hrefError}
                counter={`${form.href.length}/${CAMPAIGN_LINK_MAX_LENGTH}`}
              >
                <input
                  id="campaign-href"
                  value={form.href}
                  onChange={(event) => {
                    setFieldErrors((prev) => ({ ...prev, href: [] }));
                    setForm((current) => ({ ...current, href: event.target.value }));
                  }}
                  className={cn(
                    adminInputClass,
                    hrefError && "border-red-400 focus:border-red-500 focus:ring-red-100",
                  )}
                  placeholder="/catalog?categorie=telefoane sau https://..."
                />
                <p className="mt-2 text-xs text-cinstit-browndeschis/68">
                  Poti folosi un path intern cu filtre sau un URL complet. Daca il lasi
                  gol, bannerul nu va fi clickabil.
                </p>
              </AdminFormField>
            </div>

            <AdminFormField
              label="Nume campanie"
              htmlFor="campaign-name"
              required
              error={nameError}
              counter={`${form.name.length}/${CAMPAIGN_NAME_MAX_LENGTH}`}
            >
              <input
                id="campaign-name"
                value={form.name}
                onChange={(event) => {
                  setFieldErrors((prev) => ({ ...prev, name: [] }));
                  setForm((current) => ({ ...current, name: event.target.value }));
                }}
                className={cn(
                  adminInputClass,
                  nameError && "border-red-400 focus:border-red-500 focus:ring-red-100",
                )}
                placeholder="Ex: Campanie de primavara"
              />
            </AdminFormField>

            <AdminFormField
              label="Ordine afisare"
              htmlFor="campaign-sort-order"
              required
              error={sortOrderError}
            >
              <input
                id="campaign-sort-order"
                type="number"
                min={0}
                step={1}
                value={form.sortOrder}
                onChange={(event) => {
                  setFieldErrors((prev) => ({ ...prev, sortOrder: [] }));
                  setForm((current) => ({ ...current, sortOrder: event.target.value }));
                }}
                className={cn(
                  adminInputClass,
                  sortOrderError &&
                    "border-red-400 focus:border-red-500 focus:ring-red-100",
                )}
              />
            </AdminFormField>

            <AdminFormField
              label="Data start"
              htmlFor="campaign-start"
              required
              error={startsAtError}
            >
              <input
                id="campaign-start"
                type="date"
                value={form.startsAt}
                onChange={(event) => {
                  setFieldErrors((prev) => ({ ...prev, startsAt: [] }));
                  setForm((current) => ({ ...current, startsAt: event.target.value }));
                }}
                className={cn(
                  adminInputClass,
                  startsAtError &&
                    "border-red-400 focus:border-red-500 focus:ring-red-100",
                )}
              />
            </AdminFormField>

            <AdminFormField
              label="Data sfarsit"
              htmlFor="campaign-end"
              required
              error={endsAtError}
            >
              <input
                id="campaign-end"
                type="date"
                value={form.endsAt}
                onChange={(event) => {
                  setFieldErrors((prev) => ({ ...prev, endsAt: [] }));
                  setForm((current) => ({ ...current, endsAt: event.target.value }));
                }}
                className={cn(
                  adminInputClass,
                  endsAtError && "border-red-400 focus:border-red-500 focus:ring-red-100",
                )}
              />
            </AdminFormField>

            <div className="grid gap-4 md:col-span-2 xl:grid-cols-2">
              <div className="space-y-3 rounded-[1.4rem] border border-cinstit-brown/10 bg-white px-4 py-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-cinstit-brown">Imagine desktop</p>
                    <p className="text-xs text-cinstit-browndeschis/68">
                      Banner afisat pe ecrane mari. Ideal: 1920 x 1080 px.
                    </p>
                  </div>
                  <label className={cn(adminSecondaryButtonClass, "cursor-pointer px-4 py-2.5 text-xs")}>
                    <Upload className="h-4 w-4" />
                    {uploadingField === "desktop" ? "Se incarca..." : "Upload"}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      disabled={uploadingField !== null}
                      onChange={async (event) => {
                        const file = event.target.files?.[0];
                        if (!file) return;
                        await handleUpload(file, "desktop");
                        event.target.value = "";
                      }}
                    />
                  </label>
                </div>

                {form.desktopImageUrl ? (
                  <div className="space-y-3">
                    <div className="relative aspect-[16/9] overflow-hidden rounded-[1.2rem] border border-cinstit-brown/10 bg-cinstit-highlight/18">
                      <Image
                        src={formDesktopImage?.src ?? form.desktopImageUrl}
                        alt="Preview desktop"
                        fill
                        sizes="(max-width: 1280px) 100vw, 520px"
                        placeholder="blur"
                        blurDataURL={imageBlurPlaceholder}
                        className="object-cover"
                        unoptimized={formDesktopImage?.unoptimized ?? false}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setForm((current) => ({ ...current, desktopImageUrl: "" }))
                      }
                      className={cn(adminGhostButtonClass, "gap-1.5")}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Scoate imaginea
                    </button>
                  </div>
                ) : (
                  <div className="rounded-[1.2rem] border border-dashed border-cinstit-brown/16 bg-cinstit-highlight/18 px-4 py-6 text-center text-sm text-cinstit-browndeschis/68">
                    Nu exista imagine desktop.
                  </div>
                )}
                {desktopImageError ? (
                  <p className="text-sm text-red-600">{desktopImageError}</p>
                ) : null}
              </div>

              <div className="space-y-3 rounded-[1.4rem] border border-cinstit-brown/10 bg-white px-4 py-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-cinstit-brown">Imagine mobil</p>
                    <p className="text-xs text-cinstit-browndeschis/68">
                      Banner afisat pe telefon. Ideal: 1080 x 1350 px. Daca lipseste, se foloseste imaginea desktop.
                    </p>
                  </div>
                  <label className={cn(adminSecondaryButtonClass, "cursor-pointer px-4 py-2.5 text-xs")}>
                    <Upload className="h-4 w-4" />
                    {uploadingField === "mobile" ? "Se incarca..." : "Upload"}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      disabled={uploadingField !== null}
                      onChange={async (event) => {
                        const file = event.target.files?.[0];
                        if (!file) return;
                        await handleUpload(file, "mobile");
                        event.target.value = "";
                      }}
                    />
                  </label>
                </div>

                {form.mobileImageUrl ? (
                  <div className="space-y-3">
                    <div className="relative mx-auto aspect-[4/5] w-full max-w-[15rem] overflow-hidden rounded-[1.2rem] border border-cinstit-brown/10 bg-cinstit-highlight/18">
                      <Image
                        src={formMobileImage?.src ?? form.mobileImageUrl}
                        alt="Preview mobil"
                        fill
                        sizes="240px"
                        placeholder="blur"
                        blurDataURL={imageBlurPlaceholder}
                        className="object-cover"
                        unoptimized={formMobileImage?.unoptimized ?? false}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setForm((current) => ({ ...current, mobileImageUrl: "" }))
                      }
                      className={cn(adminGhostButtonClass, "gap-1.5")}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Scoate imaginea
                    </button>
                  </div>
                ) : (
                  <div className="rounded-[1.2rem] border border-dashed border-cinstit-brown/16 bg-cinstit-highlight/18 px-4 py-6 text-center text-sm text-cinstit-browndeschis/68">
                    Nu exista imagine mobil.
                  </div>
                )}
                {mobileImageError ? (
                  <p className="text-sm text-red-600">{mobileImageError}</p>
                ) : null}
              </div>
            </div>

            <label className="flex items-center gap-3 rounded-[1.4rem] border border-cinstit-brown/10 bg-white px-4 py-4 text-sm font-semibold text-cinstit-brown md:col-span-2">
              <input
                type="checkbox"
                checked={form.isEnabled}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    isEnabled: event.target.checked,
                  }))
                }
                className="h-4 w-4 rounded border-cinstit-brown/20 text-cinstit-brown"
              />
              Campania este activa si poate aparea in hero in intervalul selectat.
            </label>
          </div>

          <div className="flex flex-col gap-2 border-t border-cinstit-brown/10 px-6 py-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={closeDialog}
              className={cn(adminSecondaryButtonClass, "font-anton")}
              disabled={isSubmitting || uploadingField !== null}
            >
              Renunta
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              className={cn(adminPrimaryButtonClass, "font-anton")}
              disabled={isSubmitting || uploadingField !== null}
            >
              {editingCampaign ? "Salveaza modificarile" : "Creeaza campania"}
            </button>
          </div>
        </AccessibleDialog>
      ) : null}

      {confirmState ? (
        <ConfirmDialog
          open
          title={confirmState.title}
          description={confirmState.description}
          confirmLabel={confirmState.confirmLabel}
          onClose={() => {
            if (!confirmPending) {
              setConfirmState(null);
            }
          }}
          onConfirm={handleConfirm}
          pending={confirmPending}
          tone={confirmState.tone}
        />
      ) : null}
    </AdminGrid>
  );
}
