"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Banknote,
  CreditCard,
  Gift,
  LoaderCircle,
  MapPin,
} from "lucide-react";
import { startCheckoutAction } from "@/features/commerce/actions/checkout";
import { PaymentAcceptanceStrip } from "@/components/site/PaymentAcceptanceStrip";
import type { CheckoutPageData } from "@/features/commerce/server/checkout";

type CheckoutFormClientProps = {
  data: CheckoutPageData;
  promoCode: string;
  onPromoCodeChange: (value: string) => void;
  onPromoCodeCommit: (value: string) => void;
};

export default function CheckoutFormClient({
  data,
  promoCode,
  onPromoCodeChange,
  onPromoCodeCommit,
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
  const [tara, setTara] = useState(defaultAddress?.tara ?? "MD");
  const [saveAddress, setSaveAddress] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"card" | "cash_on_delivery">("card");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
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

  const handleSubmit = () => {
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

  return (
    <section className="rounded-[2rem] border border-cinstit-brown/8 bg-white/60 p-5 sm:p-7">
      <div className="flex items-start gap-3 sm:gap-4">
        <MapPin className="mt-1 h-4 w-4 shrink-0 text-cinstit-brown/65 sm:h-5 sm:w-5" />
        <div className="min-w-0">
          <p className="text-[0.72rem] font-semibold uppercase tracking-[0.18em] text-cinstit-browndeschis/72 sm:section-kicker">
            Date comandă
          </p>
          <h2 className="text-[clamp(1.85rem,5.8vw,2.2rem)] font-semibold leading-[1.02] text-cinstit-brown">
            Contact și livrare
          </h2>
          <p className="mt-2 max-w-[28rem] text-sm leading-7 text-cinstit-browndeschis/82 sm:text-base sm:leading-6">
            Completezi contactul pentru comandă și adresa de livrare. În pasul următor ești
            redirecționat către portalul de plată.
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
            placeholder="+373 XX XXX XXX"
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
                        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-cinstit-brown text-cinstit-secondary">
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
              placeholder="ex. Chișinău"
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
              placeholder="ex. mun. Chișinău"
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
              placeholder="ex. str. Ștefan cel Mare 1, ap. 5"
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
              placeholder="ex. MD-2001"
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
              placeholder="ex. MD"
              className="w-full rounded-[1.1rem] border border-cinstit-brown/10 bg-cinstit-secondary/55 px-4 py-3 text-cinstit-brown outline-none transition focus:border-cinstit-brown/30"
            />
          </label>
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

      <div className="mt-8 rounded-[1.45rem] border border-cinstit-brown/10 bg-white p-5">
        <div className="space-y-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-cinstit-browndeschis/72">
              Metodă de plată
            </p>
            <h3 className="mt-1 text-xl font-semibold text-cinstit-brown">
              {isFreeOrder ? "Comandă gratuită" : "Alege cum achiți comanda"}
            </h3>
          </div>

          {isFreeOrder ? (
            <div className="flex items-start gap-3 rounded-[1.2rem] border border-emerald-200 bg-emerald-50/80 px-4 py-4 text-emerald-950 sm:gap-4">
              <Gift className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
              <div>
                <h4 className="text-base font-semibold text-cinstit-brown sm:text-lg">
                  Fără plată, doar livrare
                </h4>
                <p className="mt-1 text-sm leading-6 text-emerald-900/80 sm:text-base">
                  Premiul selectat acoperă integral produsele din coș. Comanda va fi
                  înregistrată direct și nu vei avea nimic de achitat la livrare.
                </p>
              </div>
            </div>
          ) : (
            <>
              <label
                className={`grid cursor-pointer grid-cols-[auto_auto_1fr] items-start gap-x-3 gap-y-3 rounded-[1.2rem] border px-4 py-4 transition sm:gap-x-4 ${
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
                <CreditCard className="mt-0.5 h-4.5 w-4.5 text-cinstit-brown/65 sm:h-5 sm:w-5" />
                <div className="min-w-0">
                  <h4 className="text-base font-semibold text-cinstit-brown sm:text-lg">
                    Plată cu card
                  </h4>
                </div>
                <div className="col-span-3 space-y-2 pl-0 sm:pl-8">
                  <p className="text-sm leading-6 text-cinstit-browndeschis/82 sm:text-base">
                    Plata cu cardul bancar pe portalul de plată securizat.
                  </p>
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-cinstit-browndeschis/70 sm:text-xs sm:tracking-[0.14em]">
                    Metode și sisteme acceptate
                  </p>
                  <PaymentAcceptanceStrip compact />
                </div>
              </label>

              <label
                className={`grid cursor-pointer grid-cols-[auto_auto_1fr] items-start gap-x-3 gap-y-3 rounded-[1.2rem] border px-4 py-4 transition sm:gap-x-4 ${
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
                <Banknote className="mt-0.5 h-4.5 w-4.5 text-cinstit-brown/65 sm:h-5 sm:w-5" />
                <div className="min-w-0">
                  <h4 className="text-base font-semibold text-cinstit-brown sm:text-lg">
                    Plata la livrare
                  </h4>
                </div>
                <p className="col-span-3 pl-0 text-sm leading-6 text-cinstit-browndeschis/82 sm:pl-8 sm:text-base">
                  Comanda se plasează imediat, iar plata se face când primești coletul.
                </p>
              </label>
            </>
          )}

          <div className="block">
            <span className="mb-2 block text-sm font-semibold text-cinstit-brown">
              Cod promoțional (din joc)
            </span>

            {data.gameRewards.length > 0 ? (
              <div className="mb-2 flex flex-wrap gap-2">
                {data.gameRewards.map((reward) => {
                  const selected = promoCode === reward.cod;
                  return (
                    <button
                      key={reward.cod}
                      type="button"
                      onClick={() => {
                        const nextCode = selected ? "" : reward.cod;
                        onPromoCodeChange(nextCode);
                        onPromoCodeCommit(nextCode);
                      }}
                      className={`rounded-full border px-3 py-1.5 text-left text-xs font-semibold transition ${
                        selected
                          ? "border-cinstit-brown bg-cinstit-brown text-white"
                          : "border-cinstit-brown/15 bg-white text-cinstit-brown hover:bg-cinstit-secondary"
                      }`}
                      title={
                        reward.requiresProductInCart
                          ? "Produsul-premiu trebuie să fie în coș"
                          : undefined
                      }
                    >
                      <span className="font-mono">{reward.cod}</span>
                      <span className="ml-1.5 opacity-80">· {reward.label}</span>
                    </button>
                  );
                })}
              </div>
            ) : null}

            <input
              value={promoCode}
              onChange={(event) => onPromoCodeChange(event.target.value.toUpperCase())}
              onBlur={(event) => onPromoCodeCommit(event.target.value)}
              className="w-full rounded-[1.1rem] border border-cinstit-brown/10 bg-cinstit-secondary/55 px-4 py-3 font-mono text-cinstit-brown outline-none transition focus:border-cinstit-brown/30"
              placeholder="JOC-XXXX-XXXX"
              maxLength={32}
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
            />
            <span className="mt-1 block text-xs leading-5 text-cinstit-browndeschis/72">
              {data.gameRewards.length > 0
                ? "Alege un premiu de mai sus sau scrie codul. Se aplică la total."
                : "Codul câștigat în joc se aplică la totalul comenzii."}
            </span>
          </div>

          <label className="block rounded-[1.1rem] border border-cinstit-brown/10 bg-white/80 px-4 py-4 text-[11px] leading-5 text-cinstit-browndeschis/82 sm:flex sm:items-start sm:gap-3 sm:text-sm sm:leading-6">
            <input
              type="checkbox"
              checked={consent}
              onChange={(event) => setConsent(event.target.checked)}
              className="float-left mt-0.5 mr-3 h-4 w-4 shrink-0 rounded border-cinstit-brown/25 text-cinstit-brown sm:float-none sm:mr-0"
            />
            <span className="block min-w-0">
              Am citit și accept{" "}
              <Link
                href="/termeni-si-conditii"
                className="font-semibold text-cinstit-brown underline underline-offset-2"
              >
                Termenii și Condițiile
              </Link>
              ,{" "}
              <Link
                href="/politica-de-confidentialitate"
                className="font-semibold text-cinstit-brown underline underline-offset-2"
              >
                Politica de confidențialitate
              </Link>{" "}
              și{" "}
              <Link
                href="/livrare-si-retur"
                className="font-semibold text-cinstit-brown underline underline-offset-2"
              >
                condițiile de livrare și retur
              </Link>
              . {isFreeOrder
                ? "Înțeleg că această comandă este gratuită și va fi livrată fără plată."
                : paymentMethod === "card"
                ? "Înțeleg că plata cu cardul va fi confirmată de bancă."
                : "Înțeleg că plata va fi încasată la livrare."}
            </span>
          </label>
        </div>
      </div>

      {error ? (
        <div className="mt-6 rounded-[1.1rem] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      <div className="mt-6 flex items-center gap-3">
        <Link
          href="/cart"
          className="inline-flex min-h-[3.85rem] shrink-0 items-center justify-center rounded-full border border-cinstit-brown/10 bg-white/92 px-4 py-3 text-cinstit-brown/88 transition hover:bg-cinstit-secondary sm:px-5"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>

        <button
          type="button"
          onClick={handleSubmit}
          disabled={
            isPending ||
            (!data.cart.items.length && !data.activePayment?.payUrl)
          }
          className="inline-flex min-h-[3.85rem] flex-1 items-center justify-center gap-2 rounded-full bg-cinstit-main px-4 py-4 text-[15px] font-extrabold text-cinstit-brown shadow-[0_18px_40px_-26px_rgba(78,31,0,0.38)] transition hover:bg-cinstit-highlight hover:shadow-[0_22px_45px_-24px_rgba(78,31,0,0.42)] disabled:opacity-60 sm:px-6 sm:text-base"
        >
          {isPending ? (
            <>
              <LoaderCircle className="h-4 w-4 animate-spin" />
              <span>
                {isFreeOrder
                  ? "Se înregistrează..."
                  : paymentMethod === "card"
                  ? "Se pregătește..."
                  : "Se trimite..."}
              </span>
            </>
          ) : (
            <>
              {isFreeOrder ? (
                <span>Plasează comanda gratuită</span>
              ) : paymentMethod === "card" ? (
                <>
                  <span className="sm:hidden">Continuă plata</span>
                  <span className="hidden sm:inline">Continuă plata cu cardul</span>
                </>
              ) : (
                <>
                  <span className="sm:hidden">Plasează comanda</span>
                  <span className="hidden sm:inline">Plasează comanda la livrare</span>
                </>
              )}
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </div>
    </section>
  );
}
