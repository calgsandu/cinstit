"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, useTransition, type InputHTMLAttributes } from "react";
import { ArrowRight, Banknote, CreditCard, LoaderCircle } from "lucide-react";
import { createPortal } from "react-dom";
import { AccessibleDialog } from "@/components/admin/AccessibleDialog";
import {
  getQuickCheckoutDialogDataAction,
  startQuickCheckoutAction,
} from "@/features/commerce/actions/product";
import { getCatalogImageProps } from "@/lib/utils/catalog-image";

type QuickOrderDialogProps = {
  open: boolean;
  onClose: () => void;
  product: {
    variantId: number;
    title: string;
    price: number;
    image: string;
  };
};

type QuickDialogData = Awaited<ReturnType<typeof getQuickCheckoutDialogDataAction>>;

export default function QuickOrderDialog({
  open,
  onClose,
  product,
}: QuickOrderDialogProps) {
  const productImage = getCatalogImageProps(product.image, "cartThumb");
  const [data, setData] = useState<QuickDialogData | null>(null);
  const [loadingData, setLoadingData] = useState(true);
  const [addressMode, setAddressMode] = useState<"saved" | "manual">("manual");
  const [savedAddressId, setSavedAddressId] = useState<number | undefined>();
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [clientName, setClientName] = useState("");
  const [oras, setOras] = useState("");
  const [strada, setStrada] = useState("");
  const [regiune, setRegiune] = useState("");
  const [codPostal, setCodPostal] = useState("");
  const [tara, setTara] = useState("MD");
  const [saveAddress, setSaveAddress] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"card" | "cash_on_delivery">("card");
  const [consent, setConsent] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [showErrors, setShowErrors] = useState(false);
  const [isPending, startTransition] = useTransition();

  const selectedAddress =
    data?.addresses.find((address) => address.id === savedAddressId) ?? null;

  const applySavedAddress = (
    address: NonNullable<QuickDialogData>["addresses"][number] | null,
    customerName?: string | null,
  ) => {
    if (!address) {
      return;
    }

    setSavedAddressId(address.id);
    setPhone(address.telefon ?? "");
    setClientName(address.numeDestinatar ?? customerName ?? "");
    setOras(address.oras ?? "");
    setStrada(address.strada ?? "");
    setRegiune(address.regiune ?? "");
    setCodPostal(address.codPostal ?? "");
    setTara(address.tara ?? "MD");
  };

  useEffect(() => {
    let isCancelled = false;

    void getQuickCheckoutDialogDataAction()
      .then((payload) => {
        if (isCancelled) {
          return;
        }

        setData(payload);
        const defaultAddress =
          payload.addresses.find((address) => address.esteDefault) ?? payload.addresses[0];
        setAddressMode(defaultAddress ? "saved" : "manual");
        setEmail(payload.customer?.email ?? "");
        applySavedAddress(defaultAddress ?? null, payload.customer?.name ?? "");
        if (!defaultAddress) {
          setPhone("");
          setClientName(payload.customer?.name ?? "");
          setOras("");
          setStrada("");
          setRegiune("");
          setCodPostal("");
          setTara("MD");
        }
        setIdempotencyKey(payload.defaultIdempotencyKey);
        setLoadingData(false);
      })
      .catch(() => {
        if (isCancelled) {
          return;
        }

        setError("Nu am putut pregati comanda instant.");
        setLoadingData(false);
      });

    return () => {
      isCancelled = true;
    };
  }, []);

  if (!open || typeof document === "undefined") {
    return null;
  }

  // Aceleasi reguli ca schema de pe server; acolo mesajul se pierde intr-o
  // eroare generica, deci le aratam aici langa camp.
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
      document.getElementById(`quick-order-${firstInvalid}`)?.focus();
      return;
    }

    startTransition(async () => {
      setError(null);
      try {
        const result = await startQuickCheckoutAction({
          variantId: product.variantId,
          quantity: 1,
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
          setIdempotencyKey(globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-instant`);
          return;
        }

        window.location.assign(result.redirectUrl);
      } catch (submissionError) {
        setError(
          submissionError instanceof Error
            ? submissionError.message
            : "Nu am putut plasa comanda instant.",
        );
        setIdempotencyKey(globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-instant`);
      }
    });
  };

  const addressFields = (
    <div className="grid gap-4 sm:grid-cols-2">
      <TextField
        id="quick-order-oras"
        label="Oraș"
        value={oras}
        onChange={setOras}
        error={visibleError("oras")}
        autoComplete="address-level2"
        placeholder="Chișinău"
      />
      <TextField
        id="quick-order-strada"
        label="Stradă și număr"
        value={strada}
        onChange={setStrada}
        error={visibleError("strada")}
        autoComplete="street-address"
        placeholder="str. Ștefan cel Mare 1, ap. 5"
      />
    </div>
  );

  return createPortal(
    <AccessibleDialog
      title="Comandă instant"
      onClose={onClose}
      variant="sheet"
      panelClassName="max-w-xl border-cinstit-brown/12 bg-[#f8f4e6]"
      titleClassName="text-lg font-semibold sm:text-xl"
      headerClassName="bg-[#f8f4e6]/96 px-4 py-3 sm:px-6 sm:py-4"
    >
      <div className="flex items-center gap-3 border-b border-cinstit-brown/8 px-4 py-4 sm:px-6">
        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-[1rem] border border-cinstit-brown/8 bg-white">
          <Image
            src={productImage.src}
            alt={product.title}
            fill
            className="object-contain p-1.5"
            sizes="56px"
            unoptimized={productImage.unoptimized}
          />
        </div>
        <p className="line-clamp-2 min-w-0 text-[0.95rem] font-semibold leading-snug text-cinstit-brown">
          {product.title}
        </p>
      </div>

      {loadingData ? (
        <div className="flex min-h-64 items-center justify-center">
          <LoaderCircle className="h-6 w-6 animate-spin text-cinstit-brown" />
        </div>
      ) : (
        <div className="space-y-5 px-4 py-5 sm:px-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              id="quick-order-clientName"
              label="Nume și prenume"
              value={clientName}
              onChange={setClientName}
              error={visibleError("clientName")}
              autoComplete="name"
              className="sm:col-span-2"
            />
            <TextField
              id="quick-order-phone"
              label="Telefon"
              value={phone}
              onChange={setPhone}
              error={visibleError("phone")}
              type="tel"
              autoComplete="tel"
              placeholder="+373 XX XXX XXX"
            />
            <TextField
              id="quick-order-email"
              label="Email (opțional)"
              value={email}
              onChange={setEmail}
              type="email"
              autoComplete="email"
              placeholder="nume@exemplu.md"
            />
          </div>

          {data?.addresses.length ? (
            <div className="space-y-3">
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
                    onClick={() => {
                      setAddressMode(mode);
                      if (mode === "saved") {
                        applySavedAddress(
                          selectedAddress ?? data.addresses[0] ?? null,
                          data.customer?.name ?? "",
                        );
                      } else {
                        // Campurile astea nu apar in dialog; nu trimitem
                        // regiunea adresei salvate cu un oras nou.
                        setRegiune("");
                        setCodPostal("");
                        setTara("MD");
                      }
                    }}
                    className={choiceClass(addressMode === mode, "min-h-10 flex-1 px-3 text-sm")}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {addressMode === "saved" ? (
                <select
                  aria-label="Adresă salvată"
                  value={savedAddressId ?? ""}
                  onChange={(event) => {
                    const nextAddress =
                      data.addresses.find(
                        (address) => address.id === Number(event.target.value),
                      ) ?? null;
                    applySavedAddress(nextAddress, data.customer?.name ?? "");
                  }}
                  className={inputClass(false)}
                >
                  {data.addresses.map((address) => (
                    <option key={address.id} value={address.id}>
                      {[address.strada, address.oras, address.regiune].filter(Boolean).join(", ")}
                    </option>
                  ))}
                </select>
              ) : (
                addressFields
              )}
            </div>
          ) : (
            addressFields
          )}

          <fieldset>
            <legend className="mb-2 text-sm font-semibold text-cinstit-brown">Plată</legend>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  ["card", "Card online", CreditCard],
                  ["cash_on_delivery", "La livrare", Banknote],
                ] as const
              ).map(([method, label, Icon]) => (
                <button
                  key={method}
                  type="button"
                  aria-pressed={paymentMethod === method}
                  onClick={() => setPaymentMethod(method)}
                  className={choiceClass(paymentMethod === method, "min-h-12 gap-2 px-3 text-[0.95rem]")}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {label}
                </button>
              ))}
            </div>
          </fieldset>

          <div className="space-y-3">
            {data?.isAuthenticated ? (
              <label className="flex cursor-pointer items-start gap-3 text-sm text-cinstit-brown">
                <input
                  type="checkbox"
                  checked={saveAddress}
                  onChange={(event) => setSaveAddress(event.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-cinstit-brown"
                />
                <span>Salvează adresa pentru data viitoare</span>
              </label>
            ) : null}

            <div>
              <label className="flex cursor-pointer items-start gap-3 text-sm leading-6 text-cinstit-browndeschis">
                <input
                  id="quick-order-consent"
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
          </div>

          {error ? (
            <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </p>
          ) : null}
        </div>
      )}

      <div className="sticky bottom-0 flex items-center justify-between gap-4 border-t border-cinstit-brown/10 bg-[#f8f4e6]/96 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur-sm sm:px-6 sm:pb-4">
        <div className="shrink-0">
          <p className="text-sm text-cinstit-browndeschis">Total, livrare gratuită</p>
          <p className="text-xl font-extrabold leading-tight text-cinstit-brown tabular-nums">
            {formatPrice(product.price)} LEI
          </p>
        </div>
        <button
          type="button"
          onClick={handleSubmit}
          disabled={isPending || loadingData}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-cinstit-main px-5 text-base font-bold text-cinstit-brown transition hover:bg-cinstit-highlight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/30 disabled:opacity-60"
        >
          {isPending ? (
            <>
              <LoaderCircle className="h-4 w-4 animate-spin" />
              Se trimite
            </>
          ) : (
            <>
              Comandă
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </div>
    </AccessibleDialog>,
    document.body,
  );
}

const formatPrice = (price: number) => price.toLocaleString("ro-RO");

const legalLinkClass = "font-semibold text-cinstit-brown underline underline-offset-2";

// text-base: sub 16px Safari pe iPhone face zoom pe camp la focus.
const inputClass = (invalid: boolean) =>
  `w-full rounded-xl border bg-white/80 px-4 py-3 text-base text-cinstit-brown outline-none transition placeholder:text-cinstit-browndeschis/60 focus:border-cinstit-brown/40 focus:ring-2 focus:ring-cinstit-brown/15 ${
    invalid ? "border-cinstit-red/60" : "border-cinstit-brown/12"
  }`;

const choiceClass = (selected: boolean, extra: string) =>
  `inline-flex items-center justify-center rounded-full border font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/30 ${extra} ${
    selected
      ? "border-cinstit-brown bg-cinstit-highlight/55 text-cinstit-brown"
      : "border-cinstit-brown/12 bg-white/70 text-cinstit-brown hover:border-cinstit-brown/30"
  }`;

function TextField({
  id,
  label,
  value,
  onChange,
  error,
  className,
  ...inputProps
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string | null;
  className?: string;
} & Pick<InputHTMLAttributes<HTMLInputElement>, "type" | "autoComplete" | "placeholder">) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-cinstit-brown">
        {label}
      </label>
      <input
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className={inputClass(Boolean(error))}
        {...inputProps}
      />
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-sm font-medium text-cinstit-red">
          {error}
        </p>
      ) : null}
    </div>
  );
}
