"use client";

import Image from "next/image";
import Link from "next/link";
import { startTransition, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  ClipboardList,
  Download,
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
import {
  deleteAccountAction,
  deleteAccountAddressAction,
  saveAccountAddressAction,
  setDefaultAccountAddressAction,
  updateAccountProfileAction,
} from "@/features/account/actions/account";
import type { AccountAddress, AccountData } from "@/features/account/server/account";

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

type AccountSection = "overview" | "orders" | "addresses" | "profile";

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

export function AccountDashboardClient({
  account,
  isAdmin = false,
}: {
  account: AccountData;
  isAdmin?: boolean;
}) {
  const router = useRouter();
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
  const [addressForm, setAddressForm] = useState<AddressFormState>(getInitialAddressState());
  const [activeSection, setActiveSection] = useState<AccountSection>("overview");

  const memberSince = useMemo(
    () => (account.user.createdAt ? formatDate(account.user.createdAt) : null),
    [account.user.createdAt],
  );
  const avatarLabel = (displayName || account.user.email || "C").trim().charAt(0).toUpperCase();
  const latestOrder = account.orders[0] ?? null;
  const defaultAddress = account.addresses.find((address) => address.esteDefault) ?? null;
  const sections: Array<{
    id: AccountSection;
    label: string;
    meta: string;
    icon: typeof ClipboardList;
  }> = [
    {
      id: "overview",
      label: "Rezumat",
      meta: "Cont, statistici si snapshot",
      icon: ShieldCheck,
    },
    {
      id: "orders",
      label: "Comenzi",
      meta: `${account.stats.ordersCount} inregistrate`,
      icon: ClipboardList,
    },
    {
      id: "addresses",
      label: "Adrese",
      meta: `${account.stats.addressesCount} salvate`,
      icon: MapPin,
    },
    {
      id: "profile",
      label: "Profil",
      meta: "Date cont si sesiune",
      icon: UserRound,
    },
  ];

  const beginAddressEdit = (address?: AccountAddress) => {
    setAddressMessage(null);
    setActiveSection("addresses");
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
      setSessionMessage(
        error instanceof Error ? error.message : "Deconectarea a esuat.",
      );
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
        setDeleteMessage(result.message ?? "Nu am putut sterge contul.");
        setDeleteConfirmStep("idle");
        return;
      }
      await authClient.signOut({ fetchOptions: { throw: false } });
      startTransition(() => {
        router.replace("/");
        router.refresh();
      });
    } catch {
      setDeleteMessage("A aparut o eroare. Incearca din nou.");
      setDeleteConfirmStep("idle");
    } finally {
      setDeletePending(false);
    }
  };

  return (
    <MotionProvider>
      <section className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <Reveal className="space-y-4 lg:sticky lg:top-28 lg:self-start">
          <div className="rounded-[2rem] border border-cinstit-brown/8 bg-white/60 p-4 shadow-[0_24px_60px_-44px_rgba(78,31,0,0.36)]">
            <p className="px-3 pb-3 pt-1 text-xs font-semibold uppercase tracking-[0.16em] text-cinstit-browndeschis/62">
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
                    onClick={() => setActiveSection(section.id)}
                    className={`flex w-full cursor-pointer items-start gap-3 rounded-[1.3rem] px-4 py-3 text-left transition ${
                      isActive
                        ? "bg-cinstit-brown text-cinstit-secondary shadow-[0_20px_45px_-30px_rgba(78,31,0,0.6)]"
                        : "bg-cinstit-secondary/45 text-cinstit-brown hover:bg-cinstit-secondary"
                    }`}
                  >
                    <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${isActive ? "text-cinstit-secondary" : "text-cinstit-brown/60"}`} />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold">{section.label}</div>
                      <div className={`mt-1 text-xs leading-5 ${isActive ? "text-cinstit-secondary/80" : "text-cinstit-browndeschis/70"}`}>
                        {section.meta}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {isAdmin ? (
              <div className="mt-4 border-t border-cinstit-brown/8 px-1 pt-4">
                <Link
                  href="/dashboard"
                  className="flex w-full items-start gap-3 rounded-[1.3rem] border border-cinstit-brown/14 bg-white px-4 py-3 text-left text-cinstit-brown transition hover:border-cinstit-brown/24 hover:bg-cinstit-secondary"
                >
                  <LayoutDashboard className="mt-0.5 h-4 w-4 shrink-0 text-cinstit-brown/70" />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold">Dashboard admin</div>
                    <div className="mt-1 text-xs leading-5 text-cinstit-browndeschis/70">
                      Acces rapid către panoul de administrare securizat.
                    </div>
                  </div>
                </Link>
              </div>
            ) : null}
          </div>
        </Reveal>

        <Reveal delay={0.08} className="space-y-6">
          {activeSection === "overview" ? (
            <div className="space-y-6">
                <div className="rounded-[2rem] border border-cinstit-brown/8 bg-white/60 p-6 shadow-[0_24px_60px_-44px_rgba(78,31,0,0.36)]">
                  <div className="flex items-center gap-3 sm:gap-4">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[1.15rem] bg-cinstit-brown text-lg font-bold text-cinstit-secondary sm:text-xl">
                      {avatarLabel}
                    </div>
                    <div className="min-w-0">
                      <p className="section-kicker text-cinstit-browndeschis/72">Contul meu</p>
                      <h1 className="truncate text-xl font-semibold text-cinstit-brown sm:text-2xl md:text-3xl">
                        {displayName || "Cont Client"}
                      </h1>
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-cinstit-browndeschis/78 sm:gap-3 sm:text-sm">
                        <span className="inline-flex items-center gap-2">
                          <Mail className="h-4 w-4" />
                          {account.user.email || "-"}
                        </span>
                        {memberSince ? (
                          <span className="inline-flex items-center gap-2">
                            <ShieldCheck className="h-4 w-4" />
                            Membru din {memberSince}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="rounded-[1.5rem] border border-cinstit-brown/8 bg-white/60 p-5 shadow-[0_24px_60px_-44px_rgba(78,31,0,0.3)]">
                    <p className="text-sm font-semibold uppercase tracking-[0.14em] text-cinstit-browndeschis/68">
                      Comenzi
                    </p>
                    <p className="mt-3 text-3xl font-bold text-cinstit-brown">
                      {account.stats.ordersCount}
                    </p>
                    <p className="mt-1 text-sm text-cinstit-browndeschis/72">
                      {latestOrder
                        ? `Ultima pe ${formatDate(latestOrder.createdAt)}`
                        : "Nicio comanda inca"}
                    </p>
                  </div>

                  <div className="rounded-[1.5rem] border border-cinstit-brown/8 bg-white/60 p-5 shadow-[0_24px_60px_-44px_rgba(78,31,0,0.3)]">
                    <p className="text-sm font-semibold uppercase tracking-[0.14em] text-cinstit-browndeschis/68">
                      Adrese
                    </p>
                    <p className="mt-3 text-3xl font-bold text-cinstit-brown">
                      {account.stats.addressesCount}
                    </p>
                    <p className="mt-1 text-sm text-cinstit-browndeschis/72">
                      {defaultAddress?.label || "Configureaza adresa implicita"}
                    </p>
                  </div>

                  <div className="rounded-[1.5rem] border border-cinstit-brown/8 bg-white/60 p-5 shadow-[0_24px_60px_-44px_rgba(78,31,0,0.3)]">
                    <p className="text-sm font-semibold uppercase tracking-[0.14em] text-cinstit-browndeschis/68">
                      Total cheltuit
                    </p>
                    <p className="mt-3 text-2xl font-bold text-cinstit-brown">
                      {formatMoney(account.stats.totalSpent)}
                    </p>
                    <p className="mt-1 text-sm text-cinstit-browndeschis/72">
                      Valoare cumulata a comenzilor tale
                    </p>
                  </div>
                </div>

                <div className="rounded-[2rem] border border-cinstit-brown/8 bg-white/60 p-6 shadow-[0_24px_60px_-44px_rgba(78,31,0,0.36)]">
                  <p className="section-kicker text-cinstit-browndeschis/72">Rezumat</p>
                  <h2 className="mt-1 text-2xl font-semibold text-cinstit-brown">Privire de ansamblu</h2>
                  <div className="mt-5 grid gap-3 sm:grid-cols-2">
                    <div className="rounded-[1.3rem] border border-cinstit-brown/10 bg-cinstit-secondary/45 p-4">
                      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cinstit-browndeschis/64">
                        Ultima comanda
                      </p>
                      <p className="mt-2 text-lg font-semibold text-cinstit-brown">
                        {latestOrder ? `#${latestOrder.id}` : "Nicio comanda"}
                      </p>
                      <p className="mt-1 text-sm leading-6 text-cinstit-browndeschis/76">
                        {latestOrder
                          ? `${formatMoney(latestOrder.total)} • ${formatDate(latestOrder.createdAt)}`
                          : "Cand plasezi prima comanda, apare aici."}
                      </p>
                    </div>
                    <div className="rounded-[1.3rem] border border-cinstit-brown/10 bg-cinstit-secondary/45 p-4">
                      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cinstit-browndeschis/64">
                        Adresa implicita
                      </p>
                      <p className="mt-2 text-lg font-semibold text-cinstit-brown">
                        {defaultAddress?.label || "Nesetata"}
                      </p>
                      <p className="mt-1 text-sm leading-6 text-cinstit-browndeschis/76">
                        {defaultAddress
                          ? [defaultAddress.strada, defaultAddress.oras].filter(Boolean).join(", ")
                          : "Adauga o adresa pentru checkout mai rapid."}
                      </p>
                    </div>
                  </div>
                </div>
            </div>
          ) : null}

          {activeSection === "orders" ? (
            <div className="rounded-[2rem] border border-cinstit-brown/8 bg-white/60 p-6 shadow-[0_24px_60px_-44px_rgba(78,31,0,0.36)] sm:p-7">
          <div className="mb-5 flex items-start gap-4">
            <ClipboardList className="mt-1 h-5 w-5 text-cinstit-brown/60" />
            <div>
              <p className="section-kicker text-cinstit-browndeschis/72">Comenzi</p>
              <h2 className="text-2xl font-semibold text-cinstit-brown">Istoric comenzi</h2>
              <p className="mt-2 text-sm leading-6 text-cinstit-browndeschis/76">
                Urmareste rapid ce ai comandat, statusul curent si produsele din fiecare comanda.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {account.orders.length === 0 ? (
              <div className="rounded-[1.4rem] border border-dashed border-cinstit-brown/18 bg-cinstit-secondary/45 px-5 py-8 text-center text-cinstit-browndeschis/78">
                Nu exista comenzi asociate contului tau inca.
              </div>
            ) : null}

            {account.orders.map((order) => {
              const statusMeta = ORDER_STATUS_META[order.status];
              return (
                <div
                  key={order.id}
                  className="rounded-[1.75rem] border border-cinstit-brown/10 bg-cinstit-secondary/45 p-5 shadow-[0_20px_45px_-36px_rgba(78,31,0,0.35)]"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-lg font-semibold text-cinstit-brown">
                          Comanda #{order.id}
                        </p>
                        <span
                          className={`rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-wide ${statusMeta.className}`}
                        >
                          {statusMeta.label}
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-cinstit-browndeschis/74">
                        Plasata pe {formatDate(order.createdAt)}
                      </p>
                    </div>
                    <p className="rounded-full bg-white/75 px-4 py-2 text-lg font-semibold text-cinstit-brown">
                      {formatMoney(order.total)}
                    </p>
                  </div>

                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <div className="rounded-[1.1rem] border border-cinstit-brown/10 bg-white/65 px-4 py-3 text-sm text-cinstit-browndeschis/84">
                      <span className="font-semibold text-cinstit-brown">Produse:</span>{" "}
                      {order.itemsCount}
                    </div>
                    <div className="rounded-[1.1rem] border border-cinstit-brown/10 bg-white/65 px-4 py-3 text-sm text-cinstit-browndeschis/84">
                      <span className="font-semibold text-cinstit-brown">Livrare:</span>{" "}
                      {order.addressSummary}
                    </div>
                  </div>

                  <div className="mt-4 space-y-3">
                    {order.items.slice(0, 3).map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center gap-3 rounded-[1.1rem] border border-cinstit-brown/10 bg-white/70 p-3"
                      >
                        <div className="relative h-14 w-14 overflow-hidden rounded-[1rem] border border-cinstit-brown/10 bg-white">
                          {item.image ? (
                            <Image
                              src={item.image}
                              alt={item.name}
                              fill
                              className="object-contain p-1.5"
                              sizes="56px"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center text-cinstit-brown/45">
                              <Package className="h-5 w-5" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-cinstit-brown">
                            {item.name}
                          </p>
                          <p className="mt-1 text-xs text-cinstit-browndeschis/72">
                            Cantitate: {item.quantity} • {formatMoney(item.unitPrice)}
                          </p>
                        </div>
                        {item.productSlug ? (
                          <Link
                            href={`/product/${item.productSlug}`}
                            className="text-sm font-semibold text-cinstit-brown transition hover:text-cinstit-browndeschis"
                          >
                            Vezi
                          </Link>
                        ) : null}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
            </div>
          ) : null}

          {activeSection === "addresses" ? (
            <div className="rounded-[2rem] border border-cinstit-brown/8 bg-white/60 p-6 shadow-[0_24px_60px_-44px_rgba(78,31,0,0.36)] sm:p-7">
          <div className="mb-5 flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <MapPin className="mt-1 h-5 w-5 text-cinstit-brown/60" />
              <div>
                <p className="section-kicker text-cinstit-browndeschis/72">Adrese</p>
                <h2 className="text-2xl font-semibold text-cinstit-brown">Adrese de livrare</h2>
                <p className="mt-2 text-sm leading-6 text-cinstit-browndeschis/76">
                  Salveaza adresele folosite frecvent ca sa termini checkout-ul mai repede.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => beginAddressEdit()}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-cinstit-brown/12 bg-white px-4 py-2 text-sm font-semibold text-cinstit-brown transition hover:bg-cinstit-secondary"
            >
              <Plus className="h-4 w-4" />
              Adauga
            </button>
          </div>

          {addressMessage ? (
            <div className="mb-4 rounded-[1.1rem] border border-cinstit-brown/10 bg-white px-4 py-3 text-sm text-cinstit-brown">
              {addressMessage}
            </div>
          ) : null}

          <div className="space-y-4">
            {account.addresses.length === 0 && editingAddressId === null ? (
              <div className="rounded-[1.4rem] border border-dashed border-cinstit-brown/18 bg-cinstit-secondary/45 px-5 py-8 text-center text-cinstit-browndeschis/78">
                Nu ai adrese salvate inca.
              </div>
            ) : null}

            {account.addresses.map((address) => (
              <div
                key={address.id}
                className="rounded-[1.5rem] border border-cinstit-brown/10 bg-cinstit-secondary/45 p-5 shadow-[0_20px_45px_-36px_rgba(78,31,0,0.35)]"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-lg font-semibold text-cinstit-brown">
                        {address.label || "Adresa"}
                      </p>
                      {address.esteDefault ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-emerald-800">
                          <Check className="h-3.5 w-3.5" />
                          Implicita
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-2 text-sm leading-6 text-cinstit-browndeschis/84">
                      {[
                        address.numeDestinatar,
                        address.strada,
                        address.oras,
                        address.regiune,
                        address.codPostal,
                        address.tara,
                      ]
                        .filter(Boolean)
                        .join(", ")}
                    </p>
                    {address.telefon ? (
                      <p className="mt-1 text-sm text-cinstit-browndeschis/72">
                        Telefon: {address.telefon}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {!address.esteDefault ? (
                      <button
                        type="button"
                        disabled={addressPending}
                        onClick={() => void handleSetDefault(address.id)}
                        className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-cinstit-brown/12 bg-white px-4 py-2 text-sm font-semibold text-cinstit-brown transition hover:bg-cinstit-secondary disabled:opacity-60"
                      >
                        Implicita
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => beginAddressEdit(address)}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-cinstit-brown/12 bg-white px-4 py-2 text-sm font-semibold text-cinstit-brown transition hover:bg-cinstit-secondary"
                    >
                      <Pencil className="h-4 w-4" />
                      Editeaza
                    </button>
                    <button
                      type="button"
                      disabled={addressPending}
                      onClick={() => void handleDeleteAddress(address.id)}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-red-200 bg-white px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-60"
                    >
                      <Trash2 className="h-4 w-4" />
                      Sterge
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {editingAddressId !== null ? (
            <form
              className="mt-5 grid gap-4 rounded-[1.75rem] border border-cinstit-brown/10 bg-white p-5 shadow-[0_20px_45px_-36px_rgba(78,31,0,0.28)]"
              onSubmit={handleAddressSave}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-semibold text-cinstit-brown">
                    {editingAddressId === "new" ? "Adauga adresa" : "Editeaza adresa"}
                  </h3>
                  <p className="text-sm text-cinstit-browndeschis/75">
                    Completeaza datele pentru livrare.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={cancelAddressEdit}
                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-cinstit-brown/12 text-cinstit-brown transition hover:bg-cinstit-secondary"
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

              <div className="flex flex-wrap gap-3">
                <button
                  type="submit"
                  disabled={addressPending}
                  className="inline-flex min-h-[3rem] cursor-pointer items-center gap-2 rounded-full bg-cinstit-brown px-5 py-3 text-sm font-bold text-cinstit-secondary transition hover:bg-cinstit-browndeschis disabled:opacity-70"
                >
                  <Save className="h-4 w-4" />
                  {addressPending ? "Se salveaza..." : "Salveaza adresa"}
                </button>
                <button
                  type="button"
                  onClick={cancelAddressEdit}
                  className="inline-flex min-h-[3rem] cursor-pointer items-center gap-2 rounded-full border border-cinstit-brown/12 bg-white px-5 py-3 text-sm font-semibold text-cinstit-brown transition hover:bg-cinstit-secondary"
                >
                  Renunta
                </button>
              </div>
            </form>
          ) : null}
            </div>
          ) : null}

          {activeSection === "profile" ? (
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
              <div className="rounded-[2rem] border border-cinstit-brown/8 bg-white/60 p-6 shadow-[0_24px_60px_-44px_rgba(78,31,0,0.36)]">
                <p className="section-kicker text-cinstit-browndeschis/72">Date cont</p>
                <h2 className="mt-1 text-2xl font-semibold text-cinstit-brown">Profil</h2>
                <p className="mt-2 text-sm leading-6 text-cinstit-browndeschis/76">
                  Actualizeaza numele afisat si mentine profilul pregatit pentru checkout.
                </p>
                <form className="mt-5 space-y-4" onSubmit={handleProfileSave}>
                  <label className="block">
                    <span className="mb-2 block text-sm font-semibold text-cinstit-brown">
                      Nume afisat
                    </span>
                    <span className="flex items-center gap-3 rounded-[1.05rem] border border-cinstit-brown/10 bg-cinstit-secondary/70 px-4 py-3">
                      <UserRound className="h-5 w-5 text-cinstit-brown/60" />
                      <input
                        type="text"
                        value={displayName}
                        onChange={(event) => setDisplayName(event.target.value)}
                        className="w-full bg-transparent text-cinstit-brown outline-none"
                        placeholder="Numele tau"
                      />
                    </span>
                  </label>

                  {profileMessage ? (
                    <div className="rounded-[1rem] border border-cinstit-brown/10 bg-white px-4 py-3 text-sm text-cinstit-brown">
                      {profileMessage}
                    </div>
                  ) : null}

                  <button
                    type="submit"
                    disabled={profilePending}
                    className="inline-flex min-h-[3rem] cursor-pointer items-center gap-2 rounded-full bg-cinstit-brown px-5 py-3 text-sm font-bold text-cinstit-secondary transition hover:bg-cinstit-browndeschis disabled:opacity-70"
                  >
                    <Save className="h-4 w-4" />
                    {profilePending ? "Se salveaza..." : "Salveaza"}
                  </button>
                </form>

                <div className="mt-6 border-t border-cinstit-brown/8 pt-5">
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-cinstit-browndeschis/60">
                    Portabilitatea datelor
                  </p>
                  <p className="mt-2 text-sm leading-6 text-cinstit-browndeschis/76">
                    Descarca toate datele tale personale (profil, adrese, comenzi) intr-un fisier
                    JSON, conform dreptului la portabilitate prevazut de Legea nr. 133/2011.
                  </p>
                  <a
                    href="/api/account/export-data"
                    download
                    className="mt-3 inline-flex min-h-[2.75rem] cursor-pointer items-center gap-2 rounded-full border border-cinstit-brown/15 bg-cinstit-secondary px-5 py-2.5 text-sm font-semibold text-cinstit-brown transition hover:bg-cinstit-secondary/80"
                  >
                    <Download className="h-4 w-4" />
                    Exporta datele mele
                  </a>
                </div>
              </div>

              <div className="space-y-4">
                <div className="rounded-[2rem] border border-cinstit-brown/8 bg-white/60 p-6 shadow-[0_24px_60px_-44px_rgba(78,31,0,0.36)]">
                  <p className="section-kicker text-cinstit-browndeschis/72">Securitate</p>
                  <h2 className="mt-1 text-xl font-semibold text-cinstit-brown">Sesiune</h2>
                  <p className="mt-2 text-sm leading-6 text-cinstit-browndeschis/78">
                    Închide sesiunea curentă pe acest dispozitiv dacă ai terminat lucrul.
                  </p>

                  {sessionMessage ? (
                    <div className="mt-4 rounded-[1rem] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                      {sessionMessage}
                    </div>
                  ) : null}

                  <button
                    type="button"
                    onClick={() => void handleSignOut()}
                    disabled={signOutPending}
                    className="mt-5 inline-flex min-h-[3rem] w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-red-200 bg-white px-5 py-3 text-sm font-bold text-red-700 transition hover:bg-red-50 disabled:opacity-70"
                  >
                    <LogOut className="h-4 w-4" />
                    {signOutPending ? "Se inchide sesiunea..." : "Deconectare"}
                  </button>
                </div>

                <div className="rounded-[2rem] border border-red-100 bg-red-50/50 p-6">
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-red-400">
                    Zona de pericol
                  </p>
                  <h2 className="mt-1 text-xl font-semibold text-red-700">Stergere cont</h2>
                  <p className="mt-2 text-sm leading-6 text-red-700/75">
                    Datele tale personale (adrese, profil) vor fi sterse irevocabil. Comenzile vor
                    fi pastrate conform obligatiilor legale de arhivare financiara.
                  </p>

                  {deleteMessage ? (
                    <div className="mt-4 rounded-[1rem] border border-red-200 bg-red-100 px-4 py-3 text-sm text-red-700">
                      {deleteMessage}
                    </div>
                  ) : null}

                  {deleteConfirmStep === "idle" ? (
                    <button
                      type="button"
                      onClick={() => setDeleteConfirmStep("confirm")}
                      className="mt-5 inline-flex min-h-[3rem] w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-red-300 bg-white px-5 py-3 text-sm font-bold text-red-700 transition hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                      Sterge contul
                    </button>
                  ) : (
                    <div className="mt-5 space-y-3">
                      <p className="rounded-[1rem] border border-red-200 bg-red-100 px-4 py-3 text-sm font-semibold text-red-700">
                        Esti sigur? Aceasta actiune este ireversibila.
                      </p>
                      <div className="flex gap-3">
                        <button
                          type="button"
                          onClick={() => void handleDeleteAccount()}
                          disabled={deletePending}
                          className="flex-1 inline-flex min-h-[3rem] cursor-pointer items-center justify-center gap-2 rounded-full bg-red-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-red-700 disabled:opacity-70"
                        >
                          {deletePending ? "Se sterge..." : "Da, sterge definitiv"}
                        </button>
                        <button
                          type="button"
                          disabled={deletePending}
                          onClick={() => setDeleteConfirmStep("idle")}
                          className="flex-1 inline-flex min-h-[3rem] cursor-pointer items-center justify-center rounded-full border border-cinstit-brown/15 bg-white px-5 py-3 text-sm font-semibold text-cinstit-brown transition hover:bg-cinstit-secondary disabled:opacity-70"
                        >
                          Anuleaza
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : null}
        </Reveal>
      </div>
      </section>
    </MotionProvider>
  );
}
