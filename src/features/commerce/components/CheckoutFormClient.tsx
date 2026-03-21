"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import {
  ArrowRight,
  Check,
  Banknote,
  CreditCard,
  LoaderCircle,
  MapPin,
} from "lucide-react";
import { startCheckoutAction } from "@/features/commerce/actions/checkout";
import { GuestCodVerificationPanel } from "@/features/commerce/components/GuestCodVerificationPanel";
import { PaymentAcceptanceStrip } from "@/components/site/PaymentAcceptanceStrip";
import type { CheckoutPageData } from "@/features/commerce/server/checkout";

type CheckoutFormClientProps = {
  data: CheckoutPageData;
};

export default function CheckoutFormClient({ data }: CheckoutFormClientProps) {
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
  const [guestCodVerificationToken, setGuestCodVerificationToken] = useState("");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [idempotencyKey, setIdempotencyKey] = useState<string>(data.defaultIdempotencyKey);
  const [isPending, startTransition] = useTransition();
  const guestCodDisabled = data.isGuest && !data.guestCashOnDeliveryEnabled;
  const guestCodVerificationRequired =
    data.isGuest &&
    paymentMethod === "cash_on_delivery" &&
    data.guestCashOnDeliveryEnabled;

  const selectedAddress = useMemo(
    () => data.addresses.find((address) => address.id === savedAddressId) ?? null,
    [data.addresses, savedAddressId],
  );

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
        guestCodVerificationToken,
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
              onChange={() => {
                if (!guestCodDisabled) {
                  setPaymentMethod("cash_on_delivery");
                }
              }}
              disabled={guestCodDisabled}
              className="mt-1 h-4 w-4 border-cinstit-brown/25 text-cinstit-brown"
            />
            <Banknote className="mt-0.5 h-5 w-5 text-cinstit-brown/65" />
            <div>
              <h4 className="text-lg font-semibold text-cinstit-brown">
                Plata la livrare
              </h4>
              <p className="mt-1 text-sm leading-6 text-cinstit-browndeschis/82 sm:text-base">
                {guestCodDisabled
                  ? "Disponibila doar dupa activarea controlului de verificare pentru clienti guest."
                  : "Comanda se plaseaza imediat, iar plata se face cand primesti coletul."}
              </p>
            </div>
          </label>

          <GuestCodVerificationPanel
            checkoutOwnerId={data.checkoutOwnerId}
            email={email}
            paymentMethod={paymentMethod}
            isGuest={data.isGuest}
            guestCashOnDeliveryEnabled={data.guestCashOnDeliveryEnabled}
            verificationToken={guestCodVerificationToken}
            onVerificationTokenChange={setGuestCodVerificationToken}
          />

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
          disabled={
            isPending ||
            (!data.cart.items.length && !data.activePayment?.payUrl) ||
            (guestCodVerificationRequired && !guestCodVerificationToken)
          }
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
  );
}
