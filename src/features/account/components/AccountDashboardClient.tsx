"use client";

import Image from "next/image";
import Link from "next/link";
import { startTransition, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ChevronDown,
  ClipboardList,
  Download,
  Gift,
  LayoutDashboard,
  LogOut,
  MapPin,
  Package,
  Plus,
  Trash2,
  UserRound,
} from "lucide-react";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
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
import { TextField, formatLei } from "@/features/commerce/components/form-fields";

const ORDER_STATUS_META = {
  in_asteptare: { label: "În așteptare", className: "bg-amber-100 text-amber-900" },
  platita: { label: "Plătită", className: "bg-sky-100 text-sky-900" },
  in_livrare: { label: "În livrare", className: "bg-indigo-100 text-indigo-900" },
  finalizata: { label: "Livrată", className: "bg-emerald-100 text-emerald-900" },
  anulata: { label: "Anulată", className: "bg-rose-100 text-rose-900" },
  in_retur: { label: "În retur", className: "bg-orange-100 text-orange-900" },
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

const formatDate = (value?: string | null, month: "long" | "short" = "long") => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("ro-RO", {
    day: "numeric",
    month,
    year: "numeric",
  });
};

const panelClass = "rounded-[1.75rem] border border-cinstit-brown/8 bg-white/55 p-4 sm:p-6";
const quietButtonClass =
  "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full border border-cinstit-brown/12 bg-white/80 px-3.5 text-sm font-semibold text-cinstit-brown transition hover:bg-cinstit-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/30 disabled:opacity-60";
const primaryButtonClass =
  "inline-flex min-h-11 items-center justify-center rounded-full bg-cinstit-brown px-5 text-sm font-bold text-cinstit-secondary transition hover:bg-cinstit-browndeschis focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/35 disabled:opacity-70";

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
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [addressToDelete, setAddressToDelete] = useState<AccountAddress | null>(null);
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
      label: "Premii",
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
      setAddressToDelete(null);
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
      setSessionMessage(error instanceof Error ? error.message : "Deconectarea a eșuat.");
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
        setDeleteMessage(result.message ?? "Nu am putut șterge datele contului.");
        return;
      }
      await authClient.signOut({ fetchOptions: { throw: false } });
      startTransition(() => {
        router.replace("/");
        router.refresh();
      });
    } catch {
      setDeleteMessage("A apărut o eroare. Încearcă din nou.");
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

  const navItemClass = (isActive: boolean) =>
    cn(
      "border font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/30",
      isActive
        ? "border-cinstit-brown bg-cinstit-highlight/45 text-cinstit-brown"
        : "border-transparent text-cinstit-brown hover:bg-white/70",
    );

  return (
    <section className="space-y-4">
      {/* Pe telefon: bara de file de latime fixa, ca sa nu semene cu
          chips-urile de filtre (care se deruleaza) de pe paginile de categorie. */}
      <nav
        aria-label="Secțiuni cont"
        className="grid grid-cols-4 gap-1 rounded-[1.4rem] border border-cinstit-brown/8 bg-white/55 p-1 lg:hidden"
      >
        {sections.map((section) => {
          const Icon = section.icon;
          const isActive = activeSection === section.id;
          return (
            <button
              key={section.id}
              type="button"
              aria-current={isActive ? "page" : undefined}
              onClick={() => handleSectionChange(section.id)}
              className={cn(
                "flex min-h-[3.5rem] min-w-0 flex-col items-center justify-center gap-1 rounded-[1.1rem] px-1 text-[0.8rem] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/30",
                isActive
                  ? "bg-cinstit-brown text-cinstit-secondary"
                  : "text-cinstit-brown hover:bg-white/80",
              )}
            >
              <span className="relative">
                <Icon className="h-5 w-5" />
                {section.count ? (
                  <span className="absolute -right-2.5 -top-1.5 inline-flex min-w-[1.1rem] justify-center rounded-full bg-cinstit-main px-1 text-[0.65rem] font-bold leading-[1.1rem] text-cinstit-brown tabular-nums">
                    {section.count}
                  </span>
                ) : null}
              </span>
              <span className="max-w-full truncate">{section.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="grid gap-4 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-6">
        <nav aria-label="Secțiuni cont" className="hidden lg:sticky lg:top-32 lg:block lg:self-start">
          <div className="space-y-1">
            {sections.map((section) => {
              const Icon = section.icon;
              const isActive = activeSection === section.id;
              return (
                <button
                  key={section.id}
                  type="button"
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => handleSectionChange(section.id)}
                  className={cn(
                    navItemClass(isActive),
                    "flex w-full items-center gap-3 rounded-[1.1rem] px-3.5 py-2.5 text-left",
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0 text-cinstit-brown/70" />
                  <span className="flex-1">{section.label}</span>
                  {section.count ? (
                    <span className="text-sm text-cinstit-browndeschis tabular-nums">
                      {section.count}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          {isAdmin ? (
            <Link
              href="/dashboard"
              className={cn(
                navItemClass(false),
                "mt-3 flex items-center gap-3 rounded-[1.1rem] border-t-cinstit-brown/8 px-3.5 py-2.5",
              )}
            >
              <LayoutDashboard className="h-4 w-4 text-cinstit-brown/70" />
              Admin
            </Link>
          ) : null}
        </nav>

        <div className="min-w-0">
          {activeSection === "profile" ? (
            <div className={panelClass}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[1rem] bg-cinstit-brown text-lg font-bold text-cinstit-secondary">
                    {avatarLabel}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-lg font-semibold text-cinstit-brown">
                      {displayName || "Contul tău"}
                    </p>
                    {account.user.email ? (
                      <p className="truncate text-sm text-cinstit-browndeschis">
                        {account.user.email}
                      </p>
                    ) : null}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  disabled={signOutPending}
                  className={cn(quietButtonClass, "shrink-0")}
                >
                  <LogOut className="h-4 w-4" />
                  <span className="hidden sm:inline">
                    {signOutPending ? "Se deconectează" : "Deconectare"}
                  </span>
                  <span className="sr-only sm:hidden">Deconectare</span>
                </button>
              </div>

              {sessionMessage ? (
                <p role="alert" className="mt-4 rounded-[1rem] bg-red-50 px-4 py-3 text-sm text-red-700">
                  {sessionMessage}
                </p>
              ) : null}

              <form
                className="mt-6 flex flex-col gap-3 border-t border-cinstit-brown/8 pt-5 sm:flex-row sm:items-end"
                onSubmit={handleProfileSave}
              >
                <TextField
                  id="account-name"
                  label="Numele tău"
                  value={displayName}
                  onChange={setDisplayName}
                  autoComplete="name"
                  className="flex-1"
                />
                <button type="submit" disabled={profilePending} className={primaryButtonClass}>
                  {profilePending ? "Se salvează" : "Salvează"}
                </button>
              </form>

              {profileMessage ? (
                <p role="status" className="mt-3 text-sm text-cinstit-brown">
                  {profileMessage}
                </p>
              ) : null}

              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-cinstit-brown/8 pt-4 text-sm">
                {memberSince ? (
                  <span className="text-cinstit-browndeschis">Client din {memberSince}</span>
                ) : null}
                <a
                  href="/api/account/export-data"
                  download
                  className="inline-flex items-center gap-1.5 font-semibold text-cinstit-browndeschis transition hover:text-cinstit-brown"
                >
                  <Download className="h-4 w-4" />
                  Descarcă datele mele
                </a>
                {isAdmin ? (
                  <Link
                    href="/dashboard"
                    className="inline-flex items-center gap-1.5 font-semibold text-cinstit-browndeschis transition hover:text-cinstit-brown lg:hidden"
                  >
                    <LayoutDashboard className="h-4 w-4" />
                    Panou admin
                  </Link>
                ) : null}
                <button
                  type="button"
                  onClick={() => setDeleteConfirmOpen(true)}
                  className="inline-flex items-center gap-1.5 font-semibold text-cinstit-red/80 transition hover:text-cinstit-red"
                >
                  <Trash2 className="h-4 w-4" />
                  Șterge contul
                </button>
              </div>

              {deleteMessage ? (
                <p role="alert" className="mt-3 text-sm text-red-700">
                  {deleteMessage}
                </p>
              ) : null}
            </div>
          ) : null}

          {activeSection === "orders" ? (
            <div className={panelClass}>
              <h2 className="text-2xl font-semibold text-cinstit-brown">Comenzi</h2>

              {account.orders.length === 0 ? (
                <div className="py-10 text-center">
                  <ClipboardList className="mx-auto h-10 w-10 text-cinstit-browndeschis/60" />
                  <p className="mt-3 font-semibold text-cinstit-brown">Nicio comandă încă</p>
                  <Link href="/#categorii" className={cn(primaryButtonClass, "mt-4")}>
                    Vezi produsele
                  </Link>
                </div>
              ) : (
                <ul className="mt-3 divide-y divide-cinstit-brown/8">
                  {account.orders.map((order) => {
                    const statusMeta = ORDER_STATUS_META[order.status];
                    const isExpanded = expandedOrderId === order.id;

                    return (
                      <li key={order.id}>
                        <button
                          type="button"
                          aria-expanded={isExpanded}
                          aria-controls={`account-order-${order.id}`}
                          onClick={() => handleOrderToggle(order.id)}
                          className="flex w-full items-center gap-3 py-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/30"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold text-cinstit-brown">
                                Comanda #{order.id}
                              </span>
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusMeta.className}`}
                              >
                                {statusMeta.label}
                              </span>
                            </div>
                            <p className="mt-1 text-sm text-cinstit-browndeschis">
                              {formatDate(order.createdAt, "short")}, {order.itemsCount}{" "}
                              {order.itemsCount === 1 ? "produs" : "produse"}
                            </p>
                          </div>
                          <span className="shrink-0 font-bold text-cinstit-brown tabular-nums">
                            {formatLei(order.total)}
                          </span>
                          <ChevronDown
                            className={cn(
                              "h-4 w-4 shrink-0 text-cinstit-browndeschis transition-transform",
                              isExpanded && "rotate-180",
                            )}
                          />
                        </button>

                        {isExpanded ? (
                          <div id={`account-order-${order.id}`} className="pb-4">
                            {order.addressSummary ? (
                              <p className="flex items-start gap-2 text-sm text-cinstit-browndeschis">
                                <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
                                {order.addressSummary}
                              </p>
                            ) : null}

                            <ul className="mt-3 space-y-1">
                              {order.items.map((item) => {
                                const thumb = item.image
                                  ? getCloudinaryPresetImageUrl(item.image, "cartThumb")
                                  : null;
                                const content = (
                                  <>
                                    <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-[0.9rem] border border-cinstit-brown/8 bg-white">
                                      {thumb && item.image ? (
                                        <Image
                                          src={thumb}
                                          alt={item.name}
                                          fill
                                          className="object-contain p-1.5"
                                          sizes="48px"
                                          unoptimized={thumb !== item.image}
                                        />
                                      ) : (
                                        <div className="flex h-full items-center justify-center text-cinstit-brown/45">
                                          <Package className="h-5 w-5" />
                                        </div>
                                      )}
                                    </div>
                                    <div className="min-w-0 flex-1">
                                      <p className="line-clamp-2 text-sm font-semibold leading-snug text-cinstit-brown">
                                        {item.name}
                                      </p>
                                      <p className="mt-0.5 text-sm text-cinstit-browndeschis">
                                        {item.quantity > 1 ? `${item.quantity} × ` : ""}
                                        {formatLei(item.unitPrice)}
                                      </p>
                                    </div>
                                  </>
                                );

                                return (
                                  <li key={item.id}>
                                    {item.productSlug ? (
                                      <Link
                                        href={`/product/${item.productSlug}`}
                                        className="-mx-2 flex items-center gap-3 rounded-[1rem] px-2 py-1.5 transition hover:bg-white/70"
                                      >
                                        {content}
                                      </Link>
                                    ) : (
                                      <div className="flex items-center gap-3 py-1.5">{content}</div>
                                    )}
                                  </li>
                                );
                              })}
                            </ul>
                          </div>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          ) : null}

          {activeSection === "addresses" ? (
            <div className={panelClass}>
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-2xl font-semibold text-cinstit-brown">
                  {editingAddressId === "new"
                    ? "Adresă nouă"
                    : editingAddressId !== null
                    ? "Editează adresa"
                    : "Adrese"}
                </h2>
                {editingAddressId === null ? (
                  <button type="button" onClick={() => beginAddressEdit()} className={quietButtonClass}>
                    <Plus className="h-4 w-4" />
                    Adaugă adresă
                  </button>
                ) : null}
              </div>

              {addressMessage ? (
                <p role="status" className="mt-3 text-sm text-cinstit-brown">
                  {addressMessage}
                </p>
              ) : null}

              {editingAddressId !== null ? (
                <form
                  className="mt-4 grid gap-4 border-t border-cinstit-brown/8 pt-4 sm:grid-cols-2"
                  onSubmit={handleAddressSave}
                >
                  {(
                    [
                      ["numeDestinatar", "Nume destinatar", "name", "text"],
                      ["telefon", "Telefon", "tel", "tel"],
                      ["oras", "Oraș", "address-level2", "text"],
                      ["strada", "Stradă și număr", "street-address", "text"],
                      ["regiune", "Raion (opțional)", "address-level1", "text"],
                      ["codPostal", "Cod poștal (opțional)", "postal-code", "text"],
                      ["label", "Nume adresă (opțional)", "off", "text"],
                    ] as const
                  ).map(([field, label, autoComplete, type]) => (
                    <TextField
                      key={field}
                      id={`account-address-${field}`}
                      label={label}
                      value={addressForm[field]}
                      onChange={(value) =>
                        setAddressForm((current) => ({ ...current, [field]: value }))
                      }
                      autoComplete={autoComplete}
                      type={type}
                      placeholder={field === "label" ? "Acasă, Birou" : undefined}
                    />
                  ))}

                  <label className="flex cursor-pointer items-center gap-3 text-sm text-cinstit-brown sm:col-span-2">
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
                    Folosește-o implicit la comenzi
                  </label>

                  <div className="flex gap-2 sm:col-span-2">
                    <button type="submit" disabled={addressPending} className={primaryButtonClass}>
                      {addressPending ? "Se salvează" : "Salvează adresa"}
                    </button>
                    <button type="button" onClick={cancelAddressEdit} className={quietButtonClass}>
                      Renunță
                    </button>
                  </div>
                </form>
              ) : null}

              {account.addresses.length === 0 && editingAddressId === null ? (
                <div className="py-10 text-center">
                  <MapPin className="mx-auto h-10 w-10 text-cinstit-browndeschis/60" />
                  <p className="mt-3 font-semibold text-cinstit-brown">Nicio adresă salvată</p>
                  <p className="mt-1 text-sm text-cinstit-browndeschis">
                    Cu o adresă salvată, comanda se completează singură.
                  </p>
                </div>
              ) : null}

              {account.addresses.length > 0 ? (
                <ul className="mt-3 divide-y divide-cinstit-brown/8">
                  {account.addresses.map((address) => (
                    <li key={address.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-cinstit-brown">
                            {address.label || [address.strada, address.oras].filter(Boolean).join(", ")}
                          </span>
                          {address.esteDefault ? (
                            <span className="rounded-full bg-cinstit-highlight/60 px-2.5 py-0.5 text-xs font-semibold text-cinstit-brown">
                              Implicită
                            </span>
                          ) : null}
                        </div>
                        {address.label ? (
                          <p className="mt-1 text-sm text-cinstit-browndeschis">
                            {[address.strada, address.oras, address.regiune, address.codPostal]
                              .filter(Boolean)
                              .join(", ")}
                          </p>
                        ) : null}
                        {address.numeDestinatar || address.telefon ? (
                          <p className="mt-0.5 text-sm text-cinstit-browndeschis">
                            {[address.numeDestinatar, address.telefon].filter(Boolean).join(", ")}
                          </p>
                        ) : null}
                      </div>

                      <div className="flex shrink-0 flex-wrap gap-2">
                        {!address.esteDefault ? (
                          <button
                            type="button"
                            disabled={addressPending}
                            onClick={() => void handleSetDefault(address.id)}
                            className={quietButtonClass}
                          >
                            Fă implicită
                          </button>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => beginAddressEdit(address)}
                          className={quietButtonClass}
                        >
                          Editează
                        </button>
                        <button
                          type="button"
                          disabled={addressPending}
                          onClick={() => setAddressToDelete(address)}
                          aria-label="Șterge adresa"
                          className={cn(quietButtonClass, "w-10 px-0 text-cinstit-red")}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : null}

          {activeSection === "rewards" ? <RewardsPanel rewards={account.rewards} /> : null}
        </div>
      </div>

      <ConfirmDialog
        open={deleteConfirmOpen}
        title="Ștergi contul?"
        description="Datele personale și adresele se șterg definitiv. Comenzile rămân arhivate anonim, cum cere legea."
        confirmLabel="Șterge contul"
        cancelLabel="Renunță"
        tone="danger"
        pending={deletePending}
        onConfirm={handleDeleteAccount}
        onClose={() => setDeleteConfirmOpen(false)}
      />

      <ConfirmDialog
        open={addressToDelete !== null}
        title="Ștergi adresa?"
        description={
          addressToDelete
            ? [addressToDelete.strada, addressToDelete.oras].filter(Boolean).join(", ")
            : ""
        }
        confirmLabel="Șterge adresa"
        cancelLabel="Renunță"
        tone="danger"
        pending={addressPending}
        onConfirm={() => (addressToDelete ? handleDeleteAddress(addressToDelete.id) : undefined)}
        onClose={() => setAddressToDelete(null)}
      />
    </section>
  );
}
