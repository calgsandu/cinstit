"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import {
  ArrowRight,
  Check,
  Banknote,
  CreditCard,
  LoaderCircle,
  LockKeyhole,
  MapPin,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { MotionProvider, Reveal } from "@/components/site/MotionPrimitives";
import { startCheckoutAction } from "@/features/commerce/actions/checkout";
import { PaymentAcceptanceStrip } from "@/components/site/PaymentAcceptanceStrip";
import type { CheckoutPageData } from "@/features/commerce/types";

const formatMoney = (value?: string | number | null, currency = "MDL") => {
  const numeric = Number(value ?? 0);
  return new Intl.NumberFormat("ro-RO", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(numeric);
};

const formatShortDateTime = (value?: string | null) => {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleString("ro-RO", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
};

type CheckoutPageClientProps = {
  data: CheckoutPageData;
};

export default function CheckoutPageClient({ data }: CheckoutPageClientProps) {
  const defaultAddress = data.addresses.find((address) => address.esteDefault) ?? data.addresses[0];
  const [addressMode, setAddressMode] = useState<"saved" | "manual">(
    defaultAddress ? "saved" : "manual",
  );
  const [savedAddressId, setSavedAddressId] = useState<number | undefined>(defaultAddress?.id);
  const [email, setEmail] = useState(data.customer?.email ?? "");
  const [phone, setPhone] = useState(defaultAddress?.telefon ?? "");
  const [clientName, setClientName] = useState(
    defaultAddress?.numeDestinatar ?? data.customer?.name ?? "",
  );
  const [oras, setOras] = useState(defaultAddress?.oras ?? "");
  const [strada, setStrada] = useState(defaultAddress?.strada ?? "");
  const [regiune, setRegiune] = useState(defaultAddress?.regiune ?? "");
  const [codPostal, setCodPostal] = useState(defaultAddress?.codPostal ?? "");
  const [tara, setTara] = useState(defaultAddress?.tara ?? "MD");
  const [saveAddress, setSaveAddress] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"card" | "cash_on_delivery">("card");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [idempotencyKey, setIdempotencyKey] = useState<string>(data.defaultIdempotencyKey);
  const [isPending, startTransition] = useTransition();

  const selectedAddress = useMemo(
    () => data.addresses.find((address) => address.id === savedAddressId) ?? null,
    [data.addresses, savedAddressId],
  );

  const displayTotal = data.cart.items.length
    ? data.cart.subtotal
    : Number(data.activePayment?.total ?? 0);
  const displayCurrency = data.activePayment?.currency ?? "MDL";

  const handleSubmit = () => {
    startTransition(async () => {
      setError(null);
      const result = await startCheckoutAction({
        idempotencyKey,
        paymentMethod,
        addressMode,
        savedAddressId: addressMode === "saved" ? savedAddressId : undefined,
        email,
        phone,
        clientName,
        oras,
        strada,
        regiune,
        codPostal,
        tara,
        saveAddress,
        consent,
      });

      if (!result.ok) {
        setError(result.message);
        setIdempotencyKey(globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-retry`);
        return;
      }

      window.location.assign(result.redirectUrl);
    });
  };

  const handleResumeActivePayment = () => {
    if (!data.activePayment?.payUrl) return;
    window.location.assign(data.activePayment.payUrl);
  };

  return (
    <MotionProvider>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_24rem] xl:gap-8">
      <div className="space-y-6">
        <Reveal>
          <section className="relative overflow-hidden rounded-[2rem] border border-cinstit-brown/8 bg-[linear-gradient(140deg,rgba(255,255,255,0.86),rgba(248,244,225,0.94))] p-6 sm:p-8">
          <div className="pointer-events-none absolute -right-8 -top-8 h-40 w-40 rounded-full bg-cinstit-main/16 blur-3xl" />
          <div className="pointer-events-none absolute bottom-0 right-0 hidden h-56 w-56 md:block">
            <Image
              src="/heroresized.png"
              alt="Pachet checkout"
              fill
              className="object-contain opacity-85"
            />
          </div>

          <div className="relative max-w-[42rem]">
            <p className="section-kicker text-cinstit-browndeschis/74">Checkout securizat</p>
            <h1 className="mt-2 font-anton text-[clamp(2.3rem,5vw,4.8rem)] leading-[0.94] text-cinstit-brown">
              Finalizezi comanda la MAIB, nu introduci cardul la noi.
            </h1>
            <p className="mt-4 max-w-[55ch] text-base leading-7 text-cinstit-browndeschis/88 sm:text-lg">
              Cinstit inițiază plata, iar detaliile cardului sunt completate exclusiv în
              checkout-ul securizat MAIB. Confirmarea reală a plății se face server-side.
            </p>

            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              <div className="rounded-[1.25rem] border border-cinstit-brown/8 bg-white/75 px-4 py-4">
                <ShieldCheck className="h-5 w-5 text-cinstit-brown" />
                <p className="mt-3 font-semibold text-cinstit-brown">Semnătură verificată</p>
                <p className="mt-1 text-sm leading-6 text-cinstit-browndeschis/80">
                  Callback-ul MAIB este validat criptografic înainte de update în DB.
                </p>
              </div>
              <div className="rounded-[1.25rem] border border-cinstit-brown/8 bg-white/75 px-4 py-4">
                <LockKeyhole className="h-5 w-5 text-cinstit-brown" />
                <p className="mt-3 font-semibold text-cinstit-brown">Date de card izolate</p>
                <p className="mt-1 text-sm leading-6 text-cinstit-browndeschis/80">
                  Cardul nu trece prin frontend-ul sau backend-ul aplicației.
                </p>
              </div>
              <div className="rounded-[1.25rem] border border-cinstit-brown/8 bg-white/75 px-4 py-4">
                <Truck className="h-5 w-5 text-cinstit-brown" />
                <p className="mt-3 font-semibold text-cinstit-brown">Stoc rezervat controlat</p>
                <p className="mt-1 text-sm leading-6 text-cinstit-browndeschis/80">
                  Produsele sunt rezervate pe durata checkout-ului și se eliberează la eșec.
                </p>
              </div>
            </div>
          </div>
          </section>
        </Reveal>

        {data.activePayment?.payUrl ? (
          <Reveal delay={0.06}>
            <section className="rounded-[1.75rem] border border-amber-300/70 bg-[linear-gradient(135deg,rgba(254,186,23,0.14),rgba(255,255,255,0.95))] p-5 sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-2">
                <p className="section-kicker text-cinstit-browndeschis/72">Sesiune activă</p>
                <h2 className="text-2xl font-semibold text-cinstit-brown">
                  Ai deja o sesiune MAIB deschisă pentru această comandă.
                </h2>
                <p className="max-w-[54ch] text-sm leading-6 text-cinstit-browndeschis/84 sm:text-base">
                  Reia plata fără să creezi o comandă nouă. Dacă sesiunea expiră, coșul este
                  restaurat și poți încerca din nou.
                </p>
                <div className="flex flex-wrap gap-3 text-sm text-cinstit-browndeschis/80">
                  <span className="rounded-full bg-white/80 px-3 py-1.5">
                    Comanda: {data.activePayment.orderPublicId ?? "în curs"}
                  </span>
                  {data.activePayment.expiresAt ? (
                    <span className="rounded-full bg-white/80 px-3 py-1.5">
                      Expiră: {formatShortDateTime(data.activePayment.expiresAt)}
                    </span>
                  ) : null}
                </div>
              </div>

              <button
                type="button"
                onClick={handleResumeActivePayment}
                className="inline-flex min-h-[3.5rem] items-center justify-center gap-2 rounded-full bg-cinstit-brown px-6 py-3 text-base font-bold text-cinstit-secondary hover:bg-cinstit-browndeschis"
              >
                <span>Reia plata</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
            </section>
          </Reveal>
        ) : null}

        <Reveal delay={0.1}>
          <section className="rounded-[2rem] border border-cinstit-brown/8 bg-white/60 p-6 sm:p-7">
          <div className="flex items-start gap-4">
            <MapPin className="mt-1 h-5 w-5 text-cinstit-brown/65" />
            <div>
              <p className="section-kicker text-cinstit-browndeschis/72">Date comandă</p>
              <h2 className="text-2xl font-semibold text-cinstit-brown">
                Contact și livrare
              </h2>
              <p className="mt-2 text-sm leading-6 text-cinstit-browndeschis/82 sm:text-base">
                Completezi contactul pentru comandă și adresa de livrare. În pasul următor ești
                redirecționat către MAIB.
              </p>
            </div>
          </div>

          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-cinstit-brown">
                Email
              </span>
              <input
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="w-full rounded-[1.1rem] border border-cinstit-brown/10 bg-cinstit-secondary/55 px-4 py-3 text-cinstit-brown outline-none transition focus:border-cinstit-brown/30"
                placeholder="nume@exemplu.md"
                type="email"
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-cinstit-brown">
                Telefon
              </span>
              <input
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                className="w-full rounded-[1.1rem] border border-cinstit-brown/10 bg-cinstit-secondary/55 px-4 py-3 text-cinstit-brown outline-none transition focus:border-cinstit-brown/30"
                placeholder="+373 6X XXX XXX"
              />
            </label>

            <label className="block sm:col-span-2">
              <span className="mb-2 block text-sm font-semibold text-cinstit-brown">
                Destinatar
              </span>
              <input
                value={clientName}
                onChange={(event) => setClientName(event.target.value)}
                className="w-full rounded-[1.1rem] border border-cinstit-brown/10 bg-cinstit-secondary/55 px-4 py-3 text-cinstit-brown outline-none transition focus:border-cinstit-brown/30"
                placeholder="Nume și prenume"
              />
            </label>
          </div>

          {data.addresses.length > 0 ? (
            <div className="mt-8">
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => setAddressMode("saved")}
                  className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                    addressMode === "saved"
                      ? "bg-cinstit-brown text-cinstit-secondary"
                      : "border border-cinstit-brown/12 bg-white text-cinstit-brown"
                  }`}
                >
                  Adresă salvată
                </button>
                <button
                  type="button"
                  onClick={() => setAddressMode("manual")}
                  className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                    addressMode === "manual"
                      ? "bg-cinstit-brown text-cinstit-secondary"
                      : "border border-cinstit-brown/12 bg-white text-cinstit-brown"
                  }`}
                >
                  Adresă nouă
                </button>
              </div>

              {addressMode === "saved" ? (
                <div className="mt-4 grid gap-3">
                  {data.addresses.map((address) => {
                    const selected = address.id === savedAddressId;
                    return (
                      <button
                        type="button"
                        key={address.id}
                        onClick={() => {
                          setSavedAddressId(address.id);
                          setPhone(address.telefon ?? "");
                          setClientName(address.numeDestinatar ?? clientName);
                        }}
                        className={`rounded-[1.3rem] border px-4 py-4 text-left transition ${
                          selected
                            ? "border-cinstit-brown bg-cinstit-secondary/75 shadow-[0_18px_35px_-28px_rgba(78,31,0,0.45)]"
                            : "border-cinstit-brown/10 bg-white/80 hover:border-cinstit-brown/25"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <p className="font-semibold text-cinstit-brown">
                              {address.label || "Adresă salvată"}
                            </p>
                            <p className="mt-1 text-sm text-cinstit-browndeschis/82">
                              {[
                                address.strada,
                                address.oras,
                                address.regiune,
                                address.codPostal,
                                address.tara,
                              ]
                                .filter(Boolean)
                                .join(", ")}
                            </p>
                          </div>
                          {selected ? (
                            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-cinstit-brown text-cinstit-secondary">
                              <Check className="h-4 w-4" />
                            </span>
                          ) : null}
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>
          ) : null}

          {addressMode === "manual" ? (
            <div className="mt-8 grid gap-5 sm:grid-cols-2">
              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-cinstit-brown">
                  Oraș
                </span>
                <input
                  value={oras}
                  onChange={(event) => setOras(event.target.value)}
                  className="w-full rounded-[1.1rem] border border-cinstit-brown/10 bg-cinstit-secondary/55 px-4 py-3 text-cinstit-brown outline-none transition focus:border-cinstit-brown/30"
                />
              </label>

              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-cinstit-brown">
                  Regiune
                </span>
                <input
                  value={regiune}
                  onChange={(event) => setRegiune(event.target.value)}
                  className="w-full rounded-[1.1rem] border border-cinstit-brown/10 bg-cinstit-secondary/55 px-4 py-3 text-cinstit-brown outline-none transition focus:border-cinstit-brown/30"
                />
              </label>

              <label className="block sm:col-span-2">
                <span className="mb-2 block text-sm font-semibold text-cinstit-brown">
                  Stradă
                </span>
                <input
                  value={strada}
                  onChange={(event) => setStrada(event.target.value)}
                  className="w-full rounded-[1.1rem] border border-cinstit-brown/10 bg-cinstit-secondary/55 px-4 py-3 text-cinstit-brown outline-none transition focus:border-cinstit-brown/30"
                />
              </label>

              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-cinstit-brown">
                  Cod poștal
                </span>
                <input
                  value={codPostal}
                  onChange={(event) => setCodPostal(event.target.value)}
                  className="w-full rounded-[1.1rem] border border-cinstit-brown/10 bg-cinstit-secondary/55 px-4 py-3 text-cinstit-brown outline-none transition focus:border-cinstit-brown/30"
                />
              </label>

              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-cinstit-brown">
                  Țară
                </span>
                <input
                  value={tara}
                  onChange={(event) => setTara(event.target.value)}
                  className="w-full rounded-[1.1rem] border border-cinstit-brown/10 bg-cinstit-secondary/55 px-4 py-3 text-cinstit-brown outline-none transition focus:border-cinstit-brown/30"
                />
              </label>
            </div>
          ) : selectedAddress ? (
            <div className="mt-6 rounded-[1.35rem] border border-cinstit-brown/10 bg-cinstit-secondary/50 px-4 py-4 text-sm leading-6 text-cinstit-browndeschis/82">
              {[
                selectedAddress.strada,
                selectedAddress.oras,
                selectedAddress.regiune,
                selectedAddress.codPostal,
                selectedAddress.tara,
              ]
                .filter(Boolean)
                .join(", ")}
            </div>
          ) : null}

          {data.isAuthenticated && addressMode === "manual" ? (
            <label className="mt-6 flex items-start gap-3 rounded-[1.1rem] border border-cinstit-brown/10 bg-cinstit-secondary/45 px-4 py-4 text-sm leading-6 text-cinstit-browndeschis/82">
              <input
                type="checkbox"
                checked={saveAddress}
                onChange={(event) => setSaveAddress(event.target.checked)}
                className="mt-1 h-4 w-4 rounded border-cinstit-brown/25 text-cinstit-brown"
              />
              <span>Salvează această adresă în cont pentru comenzile viitoare.</span>
            </label>
          ) : null}

          <div className="mt-8 rounded-[1.45rem] border border-cinstit-brown/10 bg-[linear-gradient(135deg,rgba(255,255,255,0.9),rgba(248,244,225,0.75))] p-5">
            <div className="space-y-4">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.14em] text-cinstit-browndeschis/72">
                  Metodă de plată
                </p>
                <h3 className="mt-1 text-xl font-semibold text-cinstit-brown">
                  Alege cum achiți comanda
                </h3>
              </div>

              <label
                className={`flex cursor-pointer items-start gap-4 rounded-[1.2rem] border px-4 py-4 transition ${
                  paymentMethod === "card"
                    ? "border-cinstit-brown/22 bg-white shadow-[0_18px_36px_-30px_rgba(78,31,0,0.42)]"
                    : "border-cinstit-brown/10 bg-white/70"
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === "card"}
                  onChange={() => setPaymentMethod("card")}
                  className="mt-1 h-4 w-4 border-cinstit-brown/25 text-cinstit-brown"
                />
                <CreditCard className="mt-0.5 h-5 w-5 text-cinstit-brown/65" />
                <div className="space-y-3">
                  <div>
                    <h4 className="text-lg font-semibold text-cinstit-brown">
                      Card bancar prin checkout găzduit MAIB
                    </h4>
                    <p className="mt-1 text-sm leading-6 text-cinstit-browndeschis/82 sm:text-base">
                      Plata se inițiază din Cinstit, apoi continui în pagina securizată MAIB.
                    </p>
                  </div>
                  <div className="space-y-2">
                    <p className="text-xs font-bold uppercase tracking-[0.14em] text-cinstit-browndeschis/70">
                      Metode si sisteme afisate
                    </p>
                    <PaymentAcceptanceStrip compact />
                  </div>
                </div>
              </label>

              <label
                className={`flex cursor-pointer items-start gap-4 rounded-[1.2rem] border px-4 py-4 transition ${
                  paymentMethod === "cash_on_delivery"
                    ? "border-cinstit-brown/22 bg-white shadow-[0_18px_36px_-30px_rgba(78,31,0,0.42)]"
                    : "border-cinstit-brown/10 bg-white/70"
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === "cash_on_delivery"}
                  onChange={() => setPaymentMethod("cash_on_delivery")}
                  className="mt-1 h-4 w-4 border-cinstit-brown/25 text-cinstit-brown"
                />
                <Banknote className="mt-0.5 h-5 w-5 text-cinstit-brown/65" />
                <div>
                  <h4 className="text-lg font-semibold text-cinstit-brown">
                    Plata la livrare
                  </h4>
                  <p className="mt-1 text-sm leading-6 text-cinstit-browndeschis/82 sm:text-base">
                    Comanda se plasează imediat, iar plata se face când primești coletul.
                  </p>
                </div>
              </label>

              <label className="flex items-start gap-3 rounded-[1.1rem] border border-cinstit-brown/10 bg-white/80 px-4 py-4 text-sm leading-6 text-cinstit-browndeschis/82">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(event) => setConsent(event.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-cinstit-brown/25 text-cinstit-brown"
                />
                <span>
                  Am citit si accept{" "}
                  <Link
                    href="/termeni-si-conditii"
                    className="font-semibold text-cinstit-brown underline underline-offset-2"
                  >
                    Termenii si Conditiile
                  </Link>
                  ,{" "}
                  <Link
                    href="/politica-de-confidentialitate"
                    className="font-semibold text-cinstit-brown underline underline-offset-2"
                  >
                    Politica de confidentialitate
                  </Link>{" "}
                  si{" "}
                  <Link
                    href="/livrare-si-retur"
                    className="font-semibold text-cinstit-brown underline underline-offset-2"
                  >
                    conditiile de livrare si retur
                  </Link>
                  . {paymentMethod === "card"
                    ? "Inteleg ca plata cu cardul este confirmata final doar dupa validarea server-side MAIB."
                    : "Inteleg ca plata va fi incasata la livrare."}
                </span>
              </label>
            </div>
          </div>

          {error ? (
            <div className="mt-6 rounded-[1.1rem] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          ) : null}

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={handleSubmit}
              disabled={isPending || (!data.cart.items.length && !data.activePayment?.payUrl)}
              className="inline-flex min-h-[3.6rem] flex-1 items-center justify-center gap-2 rounded-full bg-cinstit-brown px-6 py-4 text-base font-bold text-cinstit-secondary transition hover:bg-cinstit-browndeschis disabled:opacity-60"
            >
              {isPending ? (
                <>
                  <LoaderCircle className="h-4 w-4 animate-spin" />
                  <span>
                    {paymentMethod === "card"
                      ? "Pregătim redirect-ul către MAIB..."
                      : "Plasăm comanda..."}
                  </span>
                </>
              ) : (
                <>
                  <span>
                    {paymentMethod === "card"
                      ? "Continuă către MAIB"
                      : "Plasează comanda cu plata la livrare"}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>

            <Link
              href="/cart"
              className="inline-flex min-h-[3.4rem] items-center justify-center rounded-full border border-cinstit-brown/10 bg-white px-6 py-3 text-sm font-semibold text-cinstit-brown hover:bg-cinstit-secondary"
            >
              Revino la coș
            </Link>
          </div>
          </section>
        </Reveal>
      </div>

      <Reveal delay={0.12} className="space-y-5 xl:sticky xl:top-24 xl:self-start">
        <section className="overflow-hidden rounded-[2rem] border border-cinstit-brown/8 bg-white/70">
          <div className="border-b border-cinstit-brown/8 px-5 py-5">
            <p className="section-kicker text-cinstit-browndeschis/72">Sumar comandă</p>
            <h2 className="mt-2 text-2xl font-semibold text-cinstit-brown">
              Ce trimiți la plată
            </h2>
          </div>

          <div className="space-y-4 px-5 py-5">
            {data.cart.items.length > 0 ? (
              data.cart.items.map((item) => (
                <div
                  key={item.variantId}
                  className="flex items-center gap-3 rounded-[1.25rem] border border-cinstit-brown/8 bg-cinstit-secondary/45 p-3"
                >
                  <div className="relative h-16 w-16 overflow-hidden rounded-[1rem] bg-white/90">
                    <Image
                      src={item.image}
                      alt={item.title}
                      fill
                      className="object-contain p-2"
                      sizes="64px"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-sm font-semibold text-cinstit-brown">
                      {item.title}
                    </p>
                    <p className="mt-1 text-xs text-cinstit-browndeschis/75">
                      {item.quantity} x {formatMoney(item.price)}
                    </p>
                  </div>
                  <p className="text-sm font-bold text-cinstit-brown">
                    {formatMoney(item.lineTotal)}
                  </p>
                </div>
              ))
            ) : (
              <div className="rounded-[1.25rem] border border-cinstit-brown/8 bg-cinstit-secondary/45 px-4 py-4 text-sm leading-6 text-cinstit-browndeschis/80">
                Coșul local este gol deoarece sesiunea activă a fost deja pregătită pentru plată.
                Poți continua direct către MAIB din cardul de mai sus.
              </div>
            )}

            <div className="space-y-3 rounded-[1.4rem] border border-cinstit-brown/8 bg-white/85 p-4">
              <div className="flex items-center justify-between text-sm text-cinstit-browndeschis/82">
                <span>Produse</span>
                <span>{formatMoney(displayTotal, displayCurrency)}</span>
              </div>
              <div className="flex items-center justify-between text-sm text-cinstit-browndeschis/82">
                <span>Livrare</span>
                <span className="font-semibold text-emerald-700">Gratuit</span>
              </div>
              <div className="border-t border-cinstit-brown/8 pt-3">
                <div className="flex items-center justify-between">
                  <span className="text-base font-bold text-cinstit-brown">Total</span>
                  <span className="text-2xl font-extrabold text-cinstit-brown">
                    {formatMoney(displayTotal, displayCurrency)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-[1.75rem] border border-cinstit-brown/8 bg-[linear-gradient(150deg,rgba(78,31,0,0.94),rgba(116,81,45,0.96))] p-5 text-cinstit-secondary">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-cinstit-secondary/70">
            Protecție operațională
          </p>
          <ul className="mt-4 space-y-3 text-sm leading-6 text-cinstit-secondary/88">
            <li className="flex gap-3">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
              <span>Redirect-ul nu marchează comanda plătită fără confirmarea server-to-server.</span>
            </li>
            <li className="flex gap-3">
              <LockKeyhole className="mt-0.5 h-4 w-4 shrink-0" />
              <span>Evenimentele duplicate sunt procesate idempotent, fără facturi sau stoc dublat.</span>
            </li>
            <li className="flex gap-3">
              <CreditCard className="mt-0.5 h-4 w-4 shrink-0" />
              <span>Secretele MAIB rămân strict în backend și nu ajung în UI sau loguri.</span>
            </li>
          </ul>
        </section>
      </Reveal>
      </div>
    </MotionProvider>
  );
}
