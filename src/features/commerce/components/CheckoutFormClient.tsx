"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { ArrowRight, Banknote, CreditCard, Gift, LoaderCircle, ShieldCheck } from "lucide-react";
import { startCheckoutAction } from "@/features/commerce/actions/checkout";
import { PaymentAcceptanceStrip } from "@/components/site/PaymentAcceptanceStrip";
import type { CheckoutPageData } from "@/features/commerce/server/checkout";
import {
  TextField,
  choiceClass,
  inputClass,
  legalLinkClass,
} from "@/features/commerce/components/form-fields";

type CheckoutFormClientProps = {
  data: CheckoutPageData;
  promoCode: string;
  onPromoCodeChange: (value: string) => void;
  onPromoCodeCommit: (value: string) => void;
  totalLabel: string;
};

export default function CheckoutFormClient({
  data,
  promoCode,
  onPromoCodeChange,
  onPromoCodeCommit,
  totalLabel,
}: CheckoutFormClientProps) {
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
  // Livram doar in Moldova; campul nu mai apare in formular.
  const [tara] = useState(defaultAddress?.tara ?? "MD");
  const [saveAddress, setSaveAddress] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"card" | "cash_on_delivery">("card");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showErrors, setShowErrors] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState<string>(data.defaultIdempotencyKey);
  const [isPending, startTransition] = useTransition();
  const selectedReward = data.gameRewards.find(
    (reward) => reward.cod === promoCode.trim().toUpperCase(),
  );
  const isFreeOrder =
    data.cart.items.length > 0 &&
    data.cart.subtotal > 0 &&
    (selectedReward?.discountValue ?? 0) >= data.cart.subtotal;
  const effectivePaymentMethod = isFreeOrder ? "cash_on_delivery" : paymentMethod;

  // Aceleasi reguli ca schema de pe server, aratate langa camp inainte de
  // trimitere.
  const fieldErrors = {
    clientName: clientName.trim().length < 2 ? "Scrie numele destinatarului." : null,
    phone: phone.trim().length < 5 ? "Scrie numărul de telefon." : null,
    oras: addressMode === "manual" && !oras.trim() ? "Scrie orașul." : null,
    strada: addressMode === "manual" && !strada.trim() ? "Scrie strada și numărul." : null,
    consent: consent ? null : "Bifează acordul ca să trimiți comanda.",
  };
  const visibleError = (field: keyof typeof fieldErrors) =>
    showErrors ? fieldErrors[field] : null;

  const handleSubmit = () => {
    const firstInvalid = (Object.keys(fieldErrors) as Array<keyof typeof fieldErrors>).find(
      (field) => fieldErrors[field],
    );
    if (firstInvalid) {
      setShowErrors(true);
      const field = document.getElementById(`checkout-${firstInvalid}`);
      field?.scrollIntoView({ block: "center", behavior: "smooth" });
      field?.focus({ preventScroll: true });
      return;
    }

    startTransition(async () => {
      setError(null);
      const result = await startCheckoutAction({
        idempotencyKey,
        paymentMethod: effectivePaymentMethod,
        promoCode: promoCode.trim() || undefined,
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

  const paymentOptions = [
    {
      value: "card" as const,
      label: "Card online",
      hint: "Plătești acum pe pagina securizată maib.",
      Icon: CreditCard,
    },
    {
      value: "cash_on_delivery" as const,
      label: "La livrare",
      hint: "Plătești când primești coletul.",
      Icon: Banknote,
    },
  ];

  return (
    <section className="rounded-[1.75rem] border border-cinstit-brown/8 bg-white/55">
      <div className="space-y-5 p-4 sm:p-6">
        <h2 className="text-2xl font-semibold text-cinstit-brown">Livrare</h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            id="checkout-clientName"
            label="Nume și prenume"
            value={clientName}
            onChange={setClientName}
            error={visibleError("clientName")}
            autoComplete="name"
            className="sm:col-span-2"
          />
          <TextField
            id="checkout-phone"
            label="Telefon"
            value={phone}
            onChange={setPhone}
            error={visibleError("phone")}
            type="tel"
            autoComplete="tel"
            placeholder="+373 XX XXX XXX"
          />
          <TextField
            id="checkout-email"
            label="Email (opțional)"
            value={email}
            onChange={setEmail}
            type="email"
            autoComplete="email"
            placeholder="nume@exemplu.md"
          />
        </div>

        {data.addresses.length > 0 ? (
          <div className="flex gap-2">
            {(
              [
                ["saved", "Adresă salvată"],
                ["manual", "Altă adresă"],
              ] as const
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                aria-pressed={addressMode === mode}
                onClick={() => setAddressMode(mode)}
                className={choiceClass(addressMode === mode, "min-h-10 flex-1 px-3 text-sm sm:flex-none sm:px-4")}
              >
                {label}
              </button>
            ))}
          </div>
        ) : null}

        {addressMode === "saved" && data.addresses.length > 0 ? (
          <div className="grid gap-2">
            {data.addresses.map((address) => {
              const selected = address.id === savedAddressId;
              return (
                <button
                  type="button"
                  key={address.id}
                  aria-pressed={selected}
                  onClick={() => {
                    setSavedAddressId(address.id);
                    setPhone(address.telefon ?? "");
                    setClientName(address.numeDestinatar ?? clientName);
                  }}
                  className={`rounded-[1.1rem] border px-4 py-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/30 ${
                    selected
                      ? "border-cinstit-brown bg-cinstit-highlight/35"
                      : "border-cinstit-brown/12 bg-white/70 hover:border-cinstit-brown/30"
                  }`}
                >
                  <span className="block font-semibold text-cinstit-brown">
                    {address.label || "Adresă salvată"}
                  </span>
                  <span className="mt-0.5 block text-sm text-cinstit-browndeschis">
                    {[address.strada, address.oras, address.regiune, address.codPostal]
                      .filter(Boolean)
                      .join(", ")}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              id="checkout-oras"
              label="Oraș"
              value={oras}
              onChange={setOras}
              error={visibleError("oras")}
              autoComplete="address-level2"
              placeholder="Chișinău"
            />
            <TextField
              id="checkout-strada"
              label="Stradă și număr"
              value={strada}
              onChange={setStrada}
              error={visibleError("strada")}
              autoComplete="street-address"
              placeholder="str. Ștefan cel Mare 1, ap. 5"
            />
            <TextField
              id="checkout-regiune"
              label="Raion (opțional)"
              value={regiune}
              onChange={setRegiune}
              autoComplete="address-level1"
            />
            <TextField
              id="checkout-codPostal"
              label="Cod poștal (opțional)"
              value={codPostal}
              onChange={setCodPostal}
              autoComplete="postal-code"
              placeholder="MD-2001"
            />
          </div>
        )}

        {data.isAuthenticated && addressMode === "manual" ? (
          <label className="flex cursor-pointer items-start gap-3 text-sm text-cinstit-brown">
            <input
              type="checkbox"
              checked={saveAddress}
              onChange={(event) => setSaveAddress(event.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 accent-cinstit-brown"
            />
            <span>Salvează adresa în cont</span>
          </label>
        ) : null}
      </div>

      <div className="space-y-4 border-t border-cinstit-brown/8 p-4 sm:p-6">
        <h2 className="text-2xl font-semibold text-cinstit-brown">Plată</h2>

        {isFreeOrder ? (
          <p className="flex items-start gap-3 rounded-[1.1rem] bg-emerald-50 px-4 py-3 text-sm leading-6 text-emerald-900">
            <Gift className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
            Premiul acoperă tot coșul: nu plătești nimic, doar primești coletul.
          </p>
        ) : (
          <div className="grid gap-2" role="radiogroup" aria-label="Metodă de plată">
            {paymentOptions.map(({ value, label, hint, Icon }) => {
              const selected = paymentMethod === value;
              return (
                <label
                  key={value}
                  className={`flex cursor-pointer items-start gap-3 rounded-[1.1rem] border px-4 py-3 transition ${
                    selected
                      ? "border-cinstit-brown bg-cinstit-highlight/35"
                      : "border-cinstit-brown/12 bg-white/70 hover:border-cinstit-brown/30"
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={selected}
                    onChange={() => setPaymentMethod(value)}
                    className="mt-1 h-4 w-4 shrink-0 accent-cinstit-brown"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2 font-semibold text-cinstit-brown">
                      <Icon className="h-4 w-4 shrink-0" />
                      {label}
                    </span>
                    <span className="mt-0.5 block text-sm text-cinstit-browndeschis">{hint}</span>
                    {value === "card" && selected ? (
                      <span className="mt-3 block">
                        <PaymentAcceptanceStrip compact />
                      </span>
                    ) : null}
                  </span>
                </label>
              );
            })}
          </div>
        )}

        {!isFreeOrder && paymentMethod === "card" ? (
          <p className="flex items-start gap-2 text-sm leading-6 text-cinstit-browndeschis">
            <ShieldCheck className="mt-1 h-4 w-4 shrink-0 text-emerald-700" />
            Datele cardului merg direct la bancă, nu la noi. Nu poți fi taxat de două ori
            pentru aceeași comandă.
          </p>
        ) : null}

        <div>
          <label htmlFor="checkout-promo" className="mb-1.5 block text-sm font-semibold text-cinstit-brown">
            Cod din joc (opțional)
          </label>

          {data.gameRewards.length > 0 ? (
            <div className="mb-2 flex flex-wrap gap-2">
              {data.gameRewards.map((reward) => {
                const selected = promoCode === reward.cod;
                return (
                  <button
                    key={reward.cod}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      const nextCode = selected ? "" : reward.cod;
                      onPromoCodeChange(nextCode);
                      onPromoCodeCommit(nextCode);
                    }}
                    className={choiceClass(selected, "min-h-9 gap-2 px-3 text-sm")}
                    title={
                      reward.requiresProductInCart
                        ? "Produsul-premiu trebuie să fie în coș"
                        : undefined
                    }
                  >
                    {reward.label}
                    <span className="font-mono text-xs opacity-75">{reward.cod}</span>
                  </button>
                );
              })}
            </div>
          ) : null}

          <input
            id="checkout-promo"
            value={promoCode}
            onChange={(event) => onPromoCodeChange(event.target.value.toUpperCase())}
            onBlur={(event) => onPromoCodeCommit(event.target.value)}
            className={`${inputClass(false)} font-mono`}
            placeholder="JOC-XXXX-XXXX"
            maxLength={32}
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
          />
        </div>

        <div>
          <label className="flex cursor-pointer items-start gap-3 text-sm leading-6 text-cinstit-browndeschis">
            <input
              id="checkout-consent"
              type="checkbox"
              checked={consent}
              onChange={(event) => setConsent(event.target.checked)}
              aria-invalid={Boolean(visibleError("consent"))}
              className="mt-1 h-4 w-4 shrink-0 accent-cinstit-brown"
            />
            <span>
              Accept{" "}
              <Link href="/termeni-si-conditii" className={legalLinkClass}>
                termenii
              </Link>
              ,{" "}
              <Link href="/politica-de-confidentialitate" className={legalLinkClass}>
                confidențialitatea
              </Link>{" "}
              și{" "}
              <Link href="/livrare-si-retur" className={legalLinkClass}>
                livrarea și returul
              </Link>
            </span>
          </label>
          {visibleError("consent") ? (
            <p className="mt-1.5 pl-7 text-sm font-medium text-cinstit-red">
              {visibleError("consent")}
            </p>
          ) : null}
        </div>

        {error ? (
          <p role="alert" className="rounded-[1.1rem] bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        ) : null}
      </div>

      {/* Pe telefon bara ramane jos cat derulezi formularul, cu totalul la
          vedere; pe desktop totalul sta in rezumatul din dreapta. */}
      <div className="sticky bottom-0 flex items-center justify-between gap-4 rounded-b-[1.75rem] border-t border-cinstit-brown/10 bg-cinstit-secondary/96 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur-sm sm:px-6 sm:pb-4 xl:static xl:bg-transparent xl:backdrop-blur-none">
        <div className="shrink-0 xl:hidden">
          <p className="text-sm text-cinstit-browndeschis">Total</p>
          <p className="text-xl font-extrabold leading-tight text-cinstit-brown tabular-nums">
            {totalLabel}
          </p>
        </div>
        <button
          type="button"
          onClick={handleSubmit}
          disabled={isPending || (!data.cart.items.length && !data.activePayment?.payUrl)}
          className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full bg-cinstit-main px-5 text-base font-bold text-cinstit-brown transition hover:bg-cinstit-highlight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/30 disabled:opacity-60 sm:min-h-14"
        >
          {isPending ? (
            <>
              <LoaderCircle className="h-4 w-4 animate-spin" />
              {isFreeOrder ? "Se înregistrează" : paymentMethod === "card" ? "Se pregătește plata" : "Se trimite"}
            </>
          ) : (
            <>
              {isFreeOrder
                ? "Trimite comanda"
                : paymentMethod === "card"
                ? "Plătește cu cardul"
                : "Trimite comanda"}
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </div>
    </section>
  );
}
