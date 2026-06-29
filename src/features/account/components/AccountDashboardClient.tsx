"use client";

import Image from "next/image";
import Link from "next/link";
import { startTransition, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Check,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Download,
  Gift,
  LayoutDashboard,
  LogOut,
  Mail,
  MapPin,
  Package,
  Pencil,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import { MotionProvider, Reveal } from "@/components/site/MotionPrimitives";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { getCloudinaryPresetImageUrl } from "@/lib/utils/cloudinary-image";
import {
  deleteAccountAction,
  deleteAccountAddressAction,
  saveAccountAddressAction,
  setDefaultAccountAddressAction,
  updateAccountProfileAction,
} from "@/features/account/actions/account";
import {
  DEFAULT_ACCOUNT_SECTION,
  parseAccountSection,
  type AccountSection,
} from "@/features/account/lib/account-sections";
import type { AccountAddress, AccountData } from "@/features/account/server/account";
import { RewardsPanel } from "@/features/account/components/RewardsPanel";

const ORDER_STATUS_META = {
  in_asteptare: { label: "In asteptare", className: "border-amber-300 bg-amber-50 text-amber-800" },
  platita: { label: "Platita", className: "border-sky-300 bg-sky-50 text-sky-800" },
  in_livrare: { label: "In livrare", className: "border-indigo-300 bg-indigo-50 text-indigo-800" },
  finalizata: { label: "Finalizata", className: "border-emerald-300 bg-emerald-50 text-emerald-800" },
  anulata: { label: "Anulata", className: "border-rose-300 bg-rose-50 text-rose-800" },
  in_retur: { label: "In retur", className: "border-orange-300 bg-orange-50 text-orange-800" },
} as const;

type AddressFormState = {
  id?: number;
  label: string;
  numeDestinatar: string;
  telefon: string;
  oras: string;
  strada: string;
  regiune: string;
  codPostal: string;
  tara: string;
  esteDefault: boolean;
};

const getInitialAddressState = (address?: AccountAddress | null): AddressFormState => ({
  id: address?.id,
  label: address?.label ?? "",
  numeDestinatar: address?.numeDestinatar ?? "",
  telefon: address?.telefon ?? "",
  oras: address?.oras ?? "",
  strada: address?.strada ?? "",
  regiune: address?.regiune ?? "",
  codPostal: address?.codPostal ?? "",
  tara: address?.tara ?? "MD",
  esteDefault: address?.esteDefault ?? false,
});

const formatDate = (value?: string | null) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("ro-RO", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
};

const formatMoney = (value?: string | null, currency = "MDL") => {
  if (value == null) return "-";
  const numeric = Number(value);
  if (Number.isNaN(numeric)) return `${value} ${currency}`;
  return new Intl.NumberFormat("ro-RO", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(numeric);
};

const formatAddressPrimary = (address: AccountAddress) =>
  [address.numeDestinatar, address.strada, address.oras].filter(Boolean).join(" • ");

const formatAddressSecondary = (address: AccountAddress) =>
  [address.regiune, address.codPostal, address.tara, address.telefon].filter(Boolean).join(" • ");

export function AccountDashboardClient({
  account,
  isAdmin = false,
  initialSection = DEFAULT_ACCOUNT_SECTION,
}: {
  account: AccountData;
  isAdmin?: boolean;
  initialSection?: AccountSection;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [displayName, setDisplayName] = useState(account.user.name ?? "");
  const [profileMessage, setProfileMessage] = useState<string | null>(null);
  const [addressMessage, setAddressMessage] = useState<string | null>(null);
  const [sessionMessage, setSessionMessage] = useState<string | null>(null);
  const [profilePending, setProfilePending] = useState(false);
  const [addressPending, setAddressPending] = useState(false);
  const [signOutPending, setSignOutPending] = useState(false);
  const [deletePending, setDeletePending] = useState(false);
  const [deleteConfirmStep, setDeleteConfirmStep] = useState<"idle" | "confirm">("idle");
  const [deleteMessage, setDeleteMessage] = useState<string | null>(null);
  const [editingAddressId, setEditingAddressId] = useState<number | "new" | null>(null);
  const [expandedOrderId, setExpandedOrderId] = useState<number | null>(null);
  const [addressForm, setAddressForm] = useState<AddressFormState>(getInitialAddressState());
  const [activeSection, setActiveSection] = useState<AccountSection>(initialSection);

  const memberSince = useMemo(
    () => (account.user.createdAt ? formatDate(account.user.createdAt) : null),
    [account.user.createdAt],
  );
  const avatarLabel = (displayName || account.user.email || "C").trim().charAt(0).toUpperCase();
  const sections: Array<{
    id: AccountSection;
    label: string;
    count?: number;
    icon: typeof ClipboardList;
  }> = [
    {
      id: "profile",
      label: "Profil",
      icon: UserRound,
    },
    {
      id: "orders",
      label: "Comenzi",
      count: account.stats.ordersCount,
      icon: ClipboardList,
    },
    {
      id: "addresses",
      label: "Adrese",
      count: account.stats.addressesCount,
      icon: MapPin,
    },
    {
      id: "rewards",
      label: "Premiile mele",
      count: account.stats.activeRewardsCount,
      icon: Gift,
    },
  ];

  useEffect(() => {
    const nextSection = parseAccountSection(searchParams.get("tab"));
    setActiveSection((current) => (current === nextSection ? current : nextSection));
  }, [searchParams]);

  const syncSectionInUrl = (section: AccountSection) => {
    const params = new URLSearchParams(searchParams.toString());
    if (section === DEFAULT_ACCOUNT_SECTION) {
      params.delete("tab");
    } else {
      params.set("tab", section);
    }

    const nextUrl = params.size > 0 ? `${pathname}?${params.toString()}` : pathname;
    router.replace(nextUrl, { scroll: false });
  };

  const activateSection = (section: AccountSection) => {
    setActiveSection(section);
    syncSectionInUrl(section);
  };

  const beginAddressEdit = (address?: AccountAddress) => {
    setAddressMessage(null);
    activateSection("addresses");
    setEditingAddressId(address ? address.id : "new");
    setAddressForm(getInitialAddressState(address));
  };

  const cancelAddressEdit = () => {
    setEditingAddressId(null);
    setAddressForm(getInitialAddressState());
  };

  const handleProfileSave = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setProfileMessage(null);
    setProfilePending(true);
    try {
      const result = await updateAccountProfileAction({ name: displayName });
      setProfileMessage(result.message);
      if (result.success) {
        startTransition(() => router.refresh());
      }
    } finally {
      setProfilePending(false);
    }
  };

  const handleAddressSave = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAddressMessage(null);
    setAddressPending(true);
    try {
      const result = await saveAccountAddressAction({
        id: addressForm.id,
        label: addressForm.label || null,
        numeDestinatar: addressForm.numeDestinatar || null,
        telefon: addressForm.telefon || null,
        oras: addressForm.oras,
        strada: addressForm.strada,
        regiune: addressForm.regiune || null,
        codPostal: addressForm.codPostal || null,
        tara: addressForm.tara || "MD",
        esteDefault: addressForm.esteDefault,
      });
      setAddressMessage(result.message);
      if (result.success) {
        cancelAddressEdit();
        startTransition(() => router.refresh());
      }
    } finally {
      setAddressPending(false);
    }
  };

  const handleSetDefault = async (addressId: number) => {
    setAddressMessage(null);
    setAddressPending(true);
    try {
      const result = await setDefaultAccountAddressAction({ addressId });
      setAddressMessage(result.message);
      if (result.success) {
        startTransition(() => router.refresh());
      }
    } finally {
      setAddressPending(false);
    }
  };

  const handleDeleteAddress = async (addressId: number) => {
    setAddressMessage(null);
    setAddressPending(true);
    try {
      const result = await deleteAccountAddressAction({ addressId });
      setAddressMessage(result.message);
      if (result.success) {
        if (editingAddressId === addressId) {
          cancelAddressEdit();
        }
        startTransition(() => router.refresh());
      }
    } finally {
      setAddressPending(false);
    }
  };

  const handleSignOut = async () => {
    setSessionMessage(null);
    setSignOutPending(true);

    try {
      await authClient.signOut({
        fetchOptions: {
          throw: true,
        },
      });
      startTransition(() => {
        router.replace("/");
        router.refresh();
      });
    } catch (error) {
      setSessionMessage(error instanceof Error ? error.message : "Deconectarea a esuat.");
    } finally {
      setSignOutPending(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeleteMessage(null);
    setDeletePending(true);

    try {
      const result = await deleteAccountAction();
      if (!result.success) {
        setDeleteMessage(result.message ?? "Nu am putut sterge datele contului.");
        return;
      }
      await authClient.signOut({ fetchOptions: { throw: false } });
      startTransition(() => {
        router.replace("/");
        router.refresh();
      });
    } catch {
      setDeleteMessage("A aparut o eroare. Incearca din nou.");
    } finally {
      setDeletePending(false);
    }
  };

  const handleSectionChange = (section: AccountSection) => {
    if (section === activeSection) {
      return;
    }

    activateSection(section);
  };

  const handleOrderToggle = (orderId: number) => {
    setExpandedOrderId((current) => (current === orderId ? null : orderId));
  };

  return (
    <MotionProvider>
      <section className="space-y-4 sm:space-y-5">
        <Reveal className="lg:hidden">
          <div className="sticky top-20 z-10 flex justify-center">
            <div className="flex w-full max-w-[28rem] items-stretch justify-center gap-1 rounded-[1.6rem] border border-cinstit-brown/8 bg-white/60 p-1.5 shadow-[0_24px_60px_-44px_rgba(78,31,0,0.36)] backdrop-blur">
              {sections.map((section) => {
                const Icon = section.icon;
                const isActive = activeSection === section.id;

                return (
                  <button
                    key={section.id}
                    type="button"
                    onClick={() => handleSectionChange(section.id)}
                  className={cn(
                    "flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-[1rem] border px-2 py-2 text-[11px] font-semibold transition",
                    isActive
                      ? "border-cinstit-brown bg-cinstit-brown text-cinstit-secondary shadow-[0_20px_45px_-30px_rgba(78,31,0,0.6)]"
                      : "border-transparent bg-cinstit-secondary/45 text-cinstit-brown hover:bg-cinstit-secondary",
                  )}
                >
                  <div className="relative">
                    <Icon className="h-[1.05rem] w-[1.05rem]" />
                      {typeof section.count === "number" && section.count > 0 ? (
                        <span
                          className={cn(
                            "absolute -right-2 -top-2 inline-flex min-w-[1.1rem] items-center justify-center rounded-full px-1 py-[1px] text-[9px] font-bold leading-none",
                            isActive
                              ? "bg-cinstit-main text-cinstit-brown"
                              : "bg-cinstit-main/80 text-cinstit-brown",
                          )}
                        >
                          {section.count}
                        </span>
                      ) : null}
                    </div>
                    <span className="truncate">{section.label}</span>
                  </button>
                );
              })}

              {isAdmin ? (
              <Link
                href="/dashboard"
                  className="flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-[1rem] border border-transparent bg-cinstit-secondary/45 px-2 py-2 text-[11px] font-semibold text-cinstit-brown transition hover:bg-cinstit-secondary"
              >
                <LayoutDashboard className="h-[1.05rem] w-[1.05rem]" />
                <span className="truncate">Admin</span>
                </Link>
              ) : null}
            </div>
          </div>
        </Reveal>

        <div className="grid gap-4 lg:grid-cols-[15.5rem_minmax(0,1fr)] xl:grid-cols-[16.5rem_minmax(0,1fr)]">
          <Reveal className="hidden lg:block lg:sticky lg:top-28 lg:self-start">
            <aside className="rounded-[1.75rem] border border-cinstit-brown/8 bg-white/60 p-3.5 shadow-[0_24px_60px_-44px_rgba(78,31,0,0.36)]">
              <p className="px-2.5 pb-3 pt-1 text-xs font-semibold uppercase tracking-[0.16em] text-cinstit-browndeschis/62">
                Navigare cont
              </p>

              <div className="space-y-2">
                {sections.map((section) => {
                  const Icon = section.icon;
                  const isActive = activeSection === section.id;

                  return (
                    <button
                      key={section.id}
                      type="button"
                      onClick={() => handleSectionChange(section.id)}
                      className={cn(
                        "flex w-full items-center justify-between gap-3 rounded-[1.2rem] border px-3.5 py-3 text-left transition",
                        isActive
                          ? "border-cinstit-brown bg-cinstit-brown text-cinstit-secondary shadow-[0_20px_45px_-30px_rgba(78,31,0,0.6)]"
                          : "border-transparent bg-cinstit-secondary/45 text-cinstit-brown hover:bg-cinstit-secondary",
                      )}
                    >
                      <span className="inline-flex min-w-0 items-center gap-3">
                        <Icon
                          className={cn(
                            "h-4 w-4 shrink-0",
                            isActive ? "text-cinstit-secondary" : "text-cinstit-brown/60",
                          )}
                        />
                        <span className="text-sm font-semibold">{section.label}</span>
                      </span>

                      {typeof section.count === "number" ? (
                        <span
                          className={cn(
                            "inline-flex min-w-[1.6rem] items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-bold",
                            isActive
                              ? "bg-cinstit-main text-cinstit-brown"
                              : "bg-cinstit-main/80 text-cinstit-brown",
                          )}
                        >
                          {section.count}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>

              {isAdmin ? (
                <div className="mt-4 border-t border-cinstit-brown/8 pt-4">
                  <Link
                    href="/dashboard"
                    className="flex items-center gap-3 rounded-[1.2rem] border border-cinstit-brown/12 bg-white px-3.5 py-3 text-sm font-semibold text-cinstit-brown transition hover:bg-cinstit-secondary"
                  >
                    <LayoutDashboard className="h-4 w-4 text-cinstit-brown/70" />
                    Dashboard admin
                  </Link>
                </div>
              ) : null}
            </aside>
          </Reveal>

          <Reveal delay={0.08}>
            {activeSection === "profile" ? (
              <div className="rounded-[1.75rem] border border-cinstit-brown/8 bg-white/60 p-4 shadow-[0_24px_60px_-44px_rgba(78,31,0,0.36)] sm:p-6">
                <div className="mb-5 border-b border-cinstit-brown/8 pb-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <UserRound className="mt-1 h-4 w-4 shrink-0 text-cinstit-brown/60 sm:h-5 sm:w-5" />
                      <div className="min-w-0">
                        <p className="section-kicker text-cinstit-browndeschis/72">Date cont</p>
                        <h2 className="text-xl font-semibold text-cinstit-brown sm:text-2xl">
                          Profil
                        </h2>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleSignOut()}
                      disabled={signOutPending}
                      className="inline-flex h-10 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full border border-cinstit-brown/10 bg-white/85 px-3.5 text-[12px] font-semibold text-cinstit-browndeschis transition hover:bg-cinstit-secondary disabled:opacity-70 sm:px-4 sm:text-sm"
                    >
                      <LogOut className="h-4 w-4" />
                      {signOutPending ? "Se inchide sesiunea..." : "Deconectare"}
                    </button>
                  </div>

                  <div className="mt-1.5 pl-7 sm:pl-8">
                    <p className="max-w-none text-[13px] leading-5 text-cinstit-browndeschis/76 sm:text-sm sm:leading-6">
                      Actualizeaza numele afisat si pastreaza datele contului gata pentru checkout.
                    </p>
                  </div>
                </div>

                {sessionMessage ? (
                  <div className="mb-4 rounded-[1rem] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {sessionMessage}
                  </div>
                ) : null}

                <div className="rounded-[1.4rem] border border-cinstit-brown/8 bg-white/50 p-4 sm:p-5">
                  <div className="border-b border-cinstit-brown/8 pb-5">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[1rem] bg-cinstit-brown text-base font-bold text-cinstit-secondary">
                        {avatarLabel}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-base font-semibold text-cinstit-brown sm:text-lg">
                          {displayName || "Cont client"}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-cinstit-browndeschis/76 sm:text-sm">
                          {account.user.email ? (
                            <span className="inline-flex items-center gap-1.5">
                              <Mail className="h-3.5 w-3.5" />
                              {account.user.email}
                            </span>
                          ) : null}
                          {memberSince ? (
                            <span className="inline-flex items-center gap-1.5">
                              <ShieldCheck className="h-3.5 w-3.5" />
                              Membru din {memberSince}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  </div>

                  <form className="mt-5 space-y-4" onSubmit={handleProfileSave}>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <label className="block">
                        <span className="mb-2 block text-[13px] font-semibold text-cinstit-brown sm:text-sm">
                          Nume afisat
                        </span>
                        <span className="flex items-center gap-3 rounded-[1rem] border border-cinstit-brown/10 bg-white px-3.5 py-3 shadow-[0_12px_28px_-24px_rgba(78,31,0,0.3)]">
                          <UserRound className="h-4 w-4 shrink-0 text-cinstit-brown/50" />
                          <input
                            type="text"
                            value={displayName}
                            onChange={(event) => setDisplayName(event.target.value)}
                            className="w-full bg-transparent text-[14px] text-cinstit-brown outline-none sm:text-[15px]"
                            placeholder="Numele tau"
                          />
                        </span>
                      </label>

                      <label className="block">
                        <span className="mb-2 block text-[13px] font-semibold text-cinstit-brown sm:text-sm">
                          Email
                        </span>
                        <span className="flex items-center gap-3 rounded-[1rem] border border-cinstit-brown/10 bg-cinstit-secondary/45 px-3.5 py-3 text-[14px] text-cinstit-browndeschis/78 sm:text-[15px]">
                          <Mail className="h-4 w-4 shrink-0 text-cinstit-brown/45" />
                          <span className="truncate">{account.user.email || "-"}</span>
                        </span>
                      </label>
                    </div>

                    {profileMessage ? (
                      <div className="rounded-[1rem] border border-cinstit-brown/10 bg-cinstit-secondary/55 px-4 py-3 text-sm text-cinstit-brown">
                        {profileMessage}
                      </div>
                    ) : null}

                    <div className="flex flex-col gap-2.5 pt-1 sm:flex-row sm:flex-wrap">
                      <button
                        type="submit"
                        disabled={profilePending}
                        className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-cinstit-brown px-5 text-sm font-bold text-cinstit-secondary transition hover:bg-cinstit-browndeschis disabled:opacity-70"
                      >
                        <Save className="h-4 w-4" />
                        {profilePending ? "Se salveaza..." : "Salveaza"}
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-cinstit-brown/8 pt-3">
                      <a
                        href="/api/account/export-data"
                        download
                        className="inline-flex items-center gap-1.5 text-[12px] font-medium text-cinstit-browndeschis/62 transition hover:text-cinstit-brown sm:text-[13px]"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Exporta datele
                      </a>
                      <button
                        type="button"
                        onClick={() =>
                          setDeleteConfirmStep((current) =>
                            current === "idle" ? "confirm" : "idle",
                          )
                        }
                        className="inline-flex items-center gap-1.5 text-[12px] font-medium text-red-700/58 transition hover:text-red-700 sm:text-[13px]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Sterge datele contului
                      </button>
                    </div>
                  </form>
                </div>

              </div>
            ) : null}

            {deleteConfirmStep === "confirm" ? (
              <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/35 px-4 backdrop-blur-[2px]">
                <div className="w-full max-w-md rounded-[1.6rem] border border-red-200/90 bg-[#fff8f8] p-5 shadow-[0_40px_90px_-40px_rgba(120,0,0,0.35)] sm:p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="section-kicker text-red-600/72">Stergere date</p>
                      <h3 className="mt-1 text-xl font-semibold text-red-700 sm:text-2xl">
                        Stergerea datelor este definitiva.
                      </h3>
                    </div>

                    <button
                      type="button"
                      disabled={deletePending}
                      onClick={() => setDeleteConfirmStep("idle")}
                      className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-red-200 bg-white/90 text-red-700 transition hover:bg-red-50 disabled:opacity-70"
                      aria-label="Inchide dialogul"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <p className="mt-3 text-sm leading-6 text-red-700/78">
                    Datele personale din cont si adresele salvate se sterg, iar comenzile raman arhivate legal in forma anonimizata.
                  </p>

                  {deleteMessage ? (
                    <div className="mt-4 rounded-[0.9rem] border border-red-200 bg-red-100 px-3 py-2 text-sm text-red-700">
                      {deleteMessage}
                    </div>
                  ) : null}

                  <div className="mt-5 flex flex-col gap-2 sm:flex-row">
                    <button
                      type="button"
                      onClick={() => void handleDeleteAccount()}
                      disabled={deletePending}
                      className="inline-flex h-11 items-center justify-center rounded-full bg-red-600 px-5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-70"
                    >
                      {deletePending ? "Se sterg datele..." : "Confirma stergerea datelor"}
                    </button>
                    <button
                      type="button"
                      disabled={deletePending}
                      onClick={() => setDeleteConfirmStep("idle")}
                      className="inline-flex h-11 items-center justify-center rounded-full border border-cinstit-brown/12 bg-white/90 px-4 text-sm font-semibold text-cinstit-browndeschis transition hover:bg-cinstit-secondary disabled:opacity-70"
                    >
                      Renunta
                    </button>
                  </div>
                </div>
              </div>
            ) : null}

            {activeSection === "orders" ? (
              <div className="rounded-[1.75rem] border border-cinstit-brown/8 bg-white/60 p-4 shadow-[0_24px_60px_-44px_rgba(78,31,0,0.36)] sm:p-6">
                <div className="mb-4 flex items-start gap-3">
                  <ClipboardList className="mt-1 h-4 w-4 shrink-0 text-cinstit-brown/60 sm:h-5 sm:w-5" />
                  <div className="min-w-0">
                    <p className="section-kicker text-cinstit-browndeschis/72">Comenzi</p>
                    <h2 className="text-xl font-semibold text-cinstit-brown sm:text-2xl">
                      Istoric comenzi
                    </h2>
                    <p className="mt-1.5 max-w-xl text-[13px] leading-5 text-cinstit-browndeschis/76 sm:text-sm sm:leading-6">
                      Fiecare comanda porneste compact si afiseaza detaliile doar la cerere.
                    </p>
                  </div>
                </div>

                {account.orders.length === 0 ? (
                  <div className="rounded-[1.3rem] border border-dashed border-cinstit-brown/18 bg-cinstit-secondary/45 px-5 py-8 text-center text-cinstit-browndeschis/78">
                    Nu exista comenzi asociate contului tau inca.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {account.orders.map((order) => {
                      const statusMeta = ORDER_STATUS_META[order.status];
                      const isExpanded = expandedOrderId === order.id;

                      return (
                        <div
                          key={order.id}
                          className="overflow-hidden rounded-[1.35rem] border border-cinstit-brown/10 bg-white/88 shadow-[0_20px_45px_-38px_rgba(78,31,0,0.22)]"
                        >
                          <button
                            type="button"
                            aria-expanded={isExpanded}
                            aria-controls={`account-order-${order.id}`}
                            onClick={() => handleOrderToggle(order.id)}
                            className={cn(
                              "flex w-full flex-col gap-3 px-4 py-3 text-left transition sm:flex-row sm:items-center sm:justify-between",
                              isExpanded ? "bg-cinstit-secondary/55" : "hover:bg-cinstit-secondary/35",
                            )}
                          >
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="text-sm font-semibold text-cinstit-brown sm:text-base">
                                  Comanda #{order.id}
                                </p>
                                <span
                                  className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] sm:text-xs ${statusMeta.className}`}
                                >
                                  {statusMeta.label}
                                </span>
                              </div>

                              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[12px] text-cinstit-browndeschis/72 sm:text-[13px]">
                                <span>Plasata pe {formatDate(order.createdAt)}</span>
                                <span className="text-cinstit-browndeschis/45">•</span>
                                <span>{order.itemsCount} produse</span>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 self-end sm:self-auto">
                              <span className="inline-flex h-9 items-center rounded-full bg-white px-3.5 text-sm font-semibold text-cinstit-brown shadow-[0_10px_24px_-20px_rgba(78,31,0,0.35)]">
                                {formatMoney(order.total)}
                              </span>
                              <span className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-cinstit-brown/10 bg-white text-cinstit-brown">
                                {isExpanded ? (
                                  <ChevronUp className="h-4 w-4" />
                                ) : (
                                  <ChevronDown className="h-4 w-4" />
                                )}
                              </span>
                            </div>
                          </button>

                          {isExpanded ? (
                            <div
                              id={`account-order-${order.id}`}
                              className="border-t border-cinstit-brown/8 px-4 py-4"
                            >
                              <div className="rounded-[1rem] border border-cinstit-brown/10 bg-cinstit-secondary/45 px-3.5 py-3 text-sm text-cinstit-browndeschis/82">
                                <span className="font-semibold text-cinstit-brown">Livrare:</span>{" "}
                                {order.addressSummary}
                              </div>

                              <div className="mt-3 space-y-2">
                                {order.items.slice(0, 3).map((item) => (
                                  <div
                                    key={item.id}
                                    className="flex items-center gap-3 rounded-[1rem] border border-cinstit-brown/10 bg-white p-2.5"
                                  >
                                    <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-[0.9rem] border border-cinstit-brown/10 bg-white">
                                      {item.image ? (
                                        <Image
                                          src={getCloudinaryPresetImageUrl(item.image, "cartThumb")}
                                          alt={item.name}
                                          fill
                                          className="object-contain p-1.5"
                                          sizes="48px"
                                          unoptimized={
                                            getCloudinaryPresetImageUrl(item.image, "cartThumb") !== item.image
                                          }
                                        />
                                      ) : (
                                        <div className="flex h-full items-center justify-center text-cinstit-brown/45">
                                          <Package className="h-5 w-5" />
                                        </div>
                                      )}
                                    </div>

                                    <div className="min-w-0 flex-1">
                                      <p className="line-clamp-2 text-[13px] font-semibold leading-4 text-cinstit-brown sm:text-sm sm:leading-5">
                                        {item.name}
                                      </p>
                                      <p className="mt-1 text-[11px] text-cinstit-browndeschis/72 sm:text-xs">
                                        Cantitate: {item.quantity} • {formatMoney(item.unitPrice)}
                                      </p>
                                    </div>

                                    {item.productSlug ? (
                                      <Link
                                        href={`/product/${item.productSlug}`}
                                        className="inline-flex h-9 shrink-0 items-center rounded-full border border-cinstit-brown/12 px-3 text-[12px] font-semibold text-cinstit-brown transition hover:bg-cinstit-secondary sm:text-[13px]"
                                      >
                                        Vezi
                                      </Link>
                                    ) : null}
                                  </div>
                                ))}
                              </div>

                              {order.items.length > 3 ? (
                                <p className="mt-3 text-[12px] text-cinstit-browndeschis/70 sm:text-[13px]">
                                  +{order.items.length - 3} produse suplimentare in aceasta comanda.
                                </p>
                              ) : null}
                            </div>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : null}

            {activeSection === "addresses" ? (
              <div className="rounded-[1.75rem] border border-cinstit-brown/8 bg-white/60 p-4 shadow-[0_24px_60px_-44px_rgba(78,31,0,0.36)] sm:p-6">
                <div className="mb-4 border-b border-cinstit-brown/8 pb-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <MapPin className="mt-1 h-4 w-4 shrink-0 text-cinstit-brown/60 sm:h-5 sm:w-5" />
                      <div className="min-w-0">
                        <p className="section-kicker text-cinstit-browndeschis/72">Adrese</p>
                        <h2 className="text-xl font-semibold text-cinstit-brown sm:text-2xl">
                          Date livrare
                        </h2>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => beginAddressEdit()}
                      className="inline-flex h-10 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full border border-cinstit-brown/12 bg-white px-4 text-sm font-semibold text-cinstit-brown transition hover:bg-cinstit-secondary"
                    >
                      <Plus className="h-4 w-4" />
                      Adauga
                    </button>
                  </div>

                  <div className="mt-1.5 pl-7 sm:pl-8">
                    <p className="max-w-none text-[13px] leading-5 text-cinstit-browndeschis/76 sm:text-sm sm:leading-6">
                      Editeaza adresele frecvente si seteaza rapid una implicita pentru checkout.
                    </p>
                  </div>
                </div>

                {addressMessage ? (
                  <div className="mb-4 rounded-[1rem] border border-cinstit-brown/10 bg-white px-4 py-3 text-sm text-cinstit-brown">
                    {addressMessage}
                  </div>
                ) : null}

                {editingAddressId !== null ? (
                  <form
                    className="mb-4 grid gap-4 rounded-[1.45rem] border border-cinstit-brown/10 bg-white p-4 shadow-[0_20px_45px_-36px_rgba(78,31,0,0.22)] sm:p-5"
                    onSubmit={handleAddressSave}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-base font-semibold text-cinstit-brown sm:text-lg">
                          {editingAddressId === "new" ? "Adauga adresa" : "Editeaza adresa"}
                        </h3>
                        <p className="text-sm text-cinstit-browndeschis/72">
                          Completeaza datele pentru livrare.
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={cancelAddressEdit}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-cinstit-brown/12 text-cinstit-brown transition hover:bg-cinstit-secondary"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                      {[
                        ["label", "Eticheta", "Acasa"],
                        ["numeDestinatar", "Destinatar", "Nume Prenume"],
                        ["telefon", "Telefon", "+373 ..."],
                        ["oras", "Oras", "Chisinau"],
                        ["strada", "Strada", "Str. Exemplu 10"],
                        ["regiune", "Regiune", "Centru"],
                        ["codPostal", "Cod postal", "MD-2001"],
                        ["tara", "Tara", "MD"],
                      ].map(([field, label, placeholder]) => (
                        <label
                          key={field}
                          className={field === "strada" ? "block md:col-span-2" : "block"}
                        >
                          <span className="mb-2 block text-sm font-semibold text-cinstit-brown">
                            {label}
                          </span>
                          <input
                            type="text"
                            value={addressForm[field as keyof AddressFormState] as string}
                            onChange={(event) =>
                              setAddressForm((current) => ({
                                ...current,
                                [field]: event.target.value,
                              }))
                            }
                            placeholder={placeholder}
                            className="w-full rounded-[1rem] border border-cinstit-brown/10 bg-cinstit-secondary/65 px-4 py-3 text-cinstit-brown outline-none focus:ring-2 focus:ring-cinstit-brown/20"
                          />
                        </label>
                      ))}
                    </div>

                    <label className="flex items-center gap-3 text-sm font-semibold text-cinstit-brown">
                      <input
                        type="checkbox"
                        checked={addressForm.esteDefault}
                        onChange={(event) =>
                          setAddressForm((current) => ({
                            ...current,
                            esteDefault: event.target.checked,
                          }))
                        }
                        className="h-4 w-4 accent-cinstit-brown"
                      />
                      Seteaza ca adresa implicita
                    </label>

                    <div>
                      <button
                        type="submit"
                        disabled={addressPending}
                        className="inline-flex min-h-[2.9rem] w-full items-center justify-center gap-2 rounded-full bg-cinstit-brown px-5 py-3 text-sm font-bold text-cinstit-secondary transition hover:bg-cinstit-browndeschis disabled:opacity-70"
                      >
                        <Save className="h-4 w-4" />
                        {addressPending ? "Se salveaza..." : "Salveaza adresa"}
                      </button>
                    </div>
                  </form>
                ) : null}

                {account.addresses.length === 0 && editingAddressId === null ? (
                  <div className="rounded-[1.3rem] border border-dashed border-cinstit-brown/18 bg-cinstit-secondary/45 px-5 py-8 text-center text-cinstit-browndeschis/78">
                    Nu ai adrese salvate inca.
                  </div>
                ) : null}

                <div className="space-y-3">
                  {account.addresses.map((address) => {
                    const primaryLine = formatAddressPrimary(address);
                    const secondaryLine = formatAddressSecondary(address);

                    return (
                      <div
                        key={address.id}
                        className="rounded-[1.25rem] border border-cinstit-brown/10 bg-white/85 px-4 py-3 shadow-[0_20px_45px_-38px_rgba(78,31,0,0.18)]"
                      >
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-sm font-semibold text-cinstit-brown sm:text-base">
                                {address.label || "Adresa"}
                              </p>
                              {address.esteDefault ? (
                                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-emerald-800">
                                  <Check className="h-3.5 w-3.5" />
                                  Implicita
                                </span>
                              ) : null}
                            </div>

                            {primaryLine ? (
                              <p className="mt-1.5 text-[13px] leading-5 text-cinstit-browndeschis/82 sm:text-sm">
                                {primaryLine}
                              </p>
                            ) : null}

                            {secondaryLine ? (
                              <p className="mt-1 text-[12px] text-cinstit-browndeschis/68 sm:text-[13px]">
                                {secondaryLine}
                              </p>
                            ) : null}
                          </div>

                          <div className="flex flex-wrap gap-2">
                            {!address.esteDefault ? (
                              <button
                                type="button"
                                disabled={addressPending}
                                onClick={() => void handleSetDefault(address.id)}
                                className="inline-flex h-9 items-center justify-center rounded-full border border-cinstit-brown/12 bg-white px-3.5 text-[13px] font-semibold text-cinstit-brown transition hover:bg-cinstit-secondary disabled:opacity-60"
                              >
                                Implicita
                              </button>
                            ) : null}

                            <button
                              type="button"
                              onClick={() => beginAddressEdit(address)}
                              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-cinstit-brown/12 bg-white px-3.5 text-[13px] font-semibold text-cinstit-brown transition hover:bg-cinstit-secondary"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              Editeaza
                            </button>

                            <button
                              type="button"
                              disabled={addressPending}
                              onClick={() => void handleDeleteAddress(address.id)}
                              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-red-200 bg-white px-3.5 text-[13px] font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-60"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Sterge
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {activeSection === "rewards" ? (
              <RewardsPanel rewards={account.rewards} />
            ) : null}
          </Reveal>
        </div>
      </section>
    </MotionProvider>
  );
}
