"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { ArrowRight, Banknote, Check, CreditCard, LoaderCircle } from "lucide-react";
import { createPortal } from "react-dom";
import { AccessibleDialog } from "@/components/admin/AccessibleDialog";
import {
  getQuickCheckoutDialogDataAction,
  startQuickCheckoutAction,
} from "@/features/commerce/actions/product";
import { getCloudinaryImageProps } from "@/lib/utils/cloudinary-image";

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
  const productImage = getCloudinaryImageProps(product.image, "cartThumb");
  const inputClassName =
    "w-full rounded-[1rem] border border-cinstit-brown/10 bg-cinstit-secondary/55 px-4 py-3 text-cinstit-brown outline-none transition focus:border-cinstit-brown/30 text-[15px]";
  const labelClassName = "mb-2 block text-sm font-semibold text-cinstit-brown";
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

  const handleSubmit = () => {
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

  return createPortal(
    <AccessibleDialog
      title="Comandă instant"
      onClose={onClose}
      panelClassName="max-w-2xl border-cinstit-brown/12 bg-[#f8f4e6]"
      titleClassName="text-lg font-semibold sm:text-xl"
      headerClassName="px-4 py-3 sm:px-6 sm:py-4"
    >
      <div className="space-y-4 p-4 sm:space-y-5 sm:p-6">
        <div className="rounded-[1.25rem] border border-cinstit-brown/8 bg-white/75 p-4 sm:rounded-[1.35rem]">
          <p className="text-sm font-semibold text-cinstit-browndeschis/74">Produs selectat</p>
          <div className="mt-3 flex items-center gap-3 sm:gap-4">
            <div className="relative h-14 w-14 shrink-0 self-center overflow-hidden rounded-[1rem] border border-cinstit-brown/8 bg-white sm:h-16 sm:w-16">
              <Image
                src={productImage.src}
                alt={product.title}
                fill
                className="object-contain p-2"
                sizes="64px"
                unoptimized={productImage.unoptimized}
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-3">
                <h3 className="line-clamp-3 min-w-0 flex-1 text-[0.9rem] font-bold leading-5 text-cinstit-brown sm:text-[0.96rem] sm:leading-5">
                  {product.title}
                </h3>
                <span className="shrink-0 self-center whitespace-nowrap text-[1.1rem] font-black leading-none text-cinstit-brown sm:text-[1.3rem]">
                  {product.price} LEI
                </span>
              </div>
            </div>
          </div>
        </div>

        {loadingData ? (
          <div className="flex min-h-40 items-center justify-center sm:min-h-48">
            <LoaderCircle className="h-6 w-6 animate-spin text-cinstit-brown" />
          </div>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-cinstit-brown">Email</span>
                <input
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className={inputClassName}
                  type="email"
                  placeholder="nume@exemplu.md"
                />
              </label>
              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-cinstit-brown">Telefon</span>
                <input
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  className={inputClassName}
                  placeholder="+373 XX XXX XXX"
                />
              </label>
            </div>

            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-cinstit-brown">
                Destinatar
              </span>
              <input
                value={clientName}
                onChange={(event) => setClientName(event.target.value)}
                className={inputClassName}
                placeholder="Nume și prenume"
              />
            </label>

            {data?.addresses.length ? (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setAddressMode("saved");
                      applySavedAddress(
                        selectedAddress ?? data.addresses[0] ?? null,
                        data.customer?.name ?? "",
                      );
                    }}
                    className={`min-w-0 rounded-full px-3 py-2 text-[13px] font-semibold leading-none sm:px-4 sm:py-2.5 sm:text-sm ${
                      addressMode === "saved"
                        ? "bg-cinstit-brown text-cinstit-secondary"
                        : "bg-white text-cinstit-brown"
                    }`}
                  >
                    Adresă salvată
                  </button>
                  <button
                    type="button"
                    onClick={() => setAddressMode("manual")}
                    className={`min-w-0 rounded-full px-3 py-2 text-[13px] font-semibold leading-none sm:px-4 sm:py-2.5 sm:text-sm ${
                      addressMode === "manual"
                        ? "bg-cinstit-brown text-cinstit-secondary"
                        : "bg-white text-cinstit-brown"
                    }`}
                  >
                    Adresă manuală
                  </button>
                </div>

                {addressMode === "saved" ? (
                  <select
                    value={savedAddressId ?? ""}
                    onChange={(event) => {
                      const nextAddress =
                        data.addresses.find(
                          (address) => address.id === Number(event.target.value),
                        ) ?? null;
                      applySavedAddress(nextAddress, data.customer?.name ?? "");
                    }}
                    className={inputClassName}
                  >
                    {data.addresses.map((address) => (
                      <option key={address.id} value={address.id}>
                        {[address.strada, address.oras, address.regiune].filter(Boolean).join(", ")}
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="grid gap-5 sm:grid-cols-2">
                    <label className="block">
                      <span className={labelClassName}>Oraș</span>
                      <input
                        value={oras}
                        onChange={(event) => setOras(event.target.value)}
                        placeholder="ex. Chișinău"
                        className={inputClassName}
                      />
                    </label>
                    <label className="block">
                      <span className={labelClassName}>Regiune</span>
                      <input
                        value={regiune}
                        onChange={(event) => setRegiune(event.target.value)}
                        placeholder="ex. mun. Chișinău"
                        className={inputClassName}
                      />
                    </label>
                    <label className="block sm:col-span-2">
                      <span className={labelClassName}>Stradă</span>
                      <input
                        value={strada}
                        onChange={(event) => setStrada(event.target.value)}
                        placeholder="ex. str. Ștefan cel Mare 1, ap. 5"
                        className={inputClassName}
                      />
                    </label>
                    <label className="block">
                      <span className={labelClassName}>Cod poștal</span>
                      <input
                        value={codPostal}
                        onChange={(event) => setCodPostal(event.target.value)}
                        placeholder="ex. MD-2001"
                        className={inputClassName}
                      />
                    </label>
                    <label className="block">
                      <span className={labelClassName}>Țară</span>
                      <input
                        value={tara}
                        onChange={(event) => setTara(event.target.value)}
                        placeholder="MD"
                        className={inputClassName}
                      />
                    </label>
                  </div>
                )}

              </div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2">
                <label className="block">
                  <span className={labelClassName}>Oraș</span>
                  <input
                    value={oras}
                    onChange={(event) => setOras(event.target.value)}
                    placeholder="ex. Chișinău"
                    className={inputClassName}
                  />
                </label>
                <label className="block">
                  <span className={labelClassName}>Regiune</span>
                  <input
                    value={regiune}
                    onChange={(event) => setRegiune(event.target.value)}
                    placeholder="ex. mun. Chișinău"
                    className={inputClassName}
                  />
                </label>
                <label className="block sm:col-span-2">
                  <span className={labelClassName}>Stradă</span>
                  <input
                    value={strada}
                    onChange={(event) => setStrada(event.target.value)}
                    placeholder="ex. str. Ștefan cel Mare 1, ap. 5"
                    className={inputClassName}
                  />
                </label>
                <label className="block">
                  <span className={labelClassName}>Cod poștal</span>
                  <input
                    value={codPostal}
                    onChange={(event) => setCodPostal(event.target.value)}
                    placeholder="ex. MD-2001"
                    className={inputClassName}
                  />
                </label>
                <label className="block">
                  <span className={labelClassName}>Țară</span>
                  <input
                    value={tara}
                    onChange={(event) => setTara(event.target.value)}
                    placeholder="MD"
                    className={inputClassName}
                  />
                </label>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setPaymentMethod("card")}
                className={`relative flex min-h-[5.25rem] flex-col items-center justify-center gap-1.5 rounded-[1.15rem] border px-3 py-3 text-center transition-all sm:min-h-[5.5rem] sm:gap-2 sm:px-4 sm:py-4 ${
                  paymentMethod === "card"
                    ? "border-cinstit-brown bg-cinstit-brown shadow-[0_14px_28px_-18px_rgba(78,31,0,0.55)]"
                    : "border-cinstit-brown/12 bg-white/65 hover:border-cinstit-brown/25 hover:bg-white"
                }`}
              >
                <CreditCard className={`h-4 w-4 shrink-0 sm:h-[1.05rem] sm:w-[1.05rem] ${paymentMethod === "card" ? "text-cinstit-secondary" : "text-cinstit-brown"}`} />
                <span className={`text-[0.82rem] font-semibold leading-4 sm:text-[1rem] ${paymentMethod === "card" ? "text-cinstit-secondary" : "text-cinstit-brown"}`}>Card</span>
                {paymentMethod === "card" && (
                  <span className="absolute left-2.5 top-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-cinstit-secondary/20 sm:left-3 sm:top-3">
                    <Check className="h-3 w-3 text-cinstit-secondary" />
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod("cash_on_delivery")}
                className={`relative flex min-h-[5.25rem] flex-col items-center justify-center gap-1.5 rounded-[1.15rem] border px-3 py-3 text-center transition-all sm:min-h-[5.5rem] sm:gap-2 sm:px-4 sm:py-4 ${
                  paymentMethod === "cash_on_delivery"
                    ? "border-cinstit-brown bg-cinstit-brown shadow-[0_14px_28px_-18px_rgba(78,31,0,0.55)]"
                    : "border-cinstit-brown/12 bg-white/65 hover:border-cinstit-brown/25 hover:bg-white"
                }`}
              >
                <Banknote className={`h-4 w-4 shrink-0 sm:h-[1.05rem] sm:w-[1.05rem] ${paymentMethod === "cash_on_delivery" ? "text-cinstit-secondary" : "text-cinstit-brown"}`} />
                <span className={`text-[0.82rem] font-semibold leading-4 sm:text-[1rem] ${paymentMethod === "cash_on_delivery" ? "text-cinstit-secondary" : "text-cinstit-brown"}`}>
                  Plata la livrare
                </span>
                {paymentMethod === "cash_on_delivery" && (
                  <span className="absolute left-2.5 top-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-cinstit-secondary/20 sm:left-3 sm:top-3">
                    <Check className="h-3 w-3 text-cinstit-secondary" />
                  </span>
                )}
              </button>
            </div>

            {data?.isAuthenticated ? (
              <label className="flex items-start gap-3 rounded-[1rem] border border-cinstit-brown/10 bg-white/65 px-4 py-4 text-sm text-cinstit-browndeschis/82">
                <input
                  type="checkbox"
                  checked={saveAddress}
                  onChange={(event) => setSaveAddress(event.target.checked)}
                  className="mt-1 h-4 w-4"
                />
                <span>Salvează adresa pentru comenzile viitoare.</span>
              </label>
            ) : null}

            <label className="rounded-[1rem] border border-cinstit-brown/10 bg-white/65 px-4 py-4 text-[11px] leading-5 text-cinstit-browndeschis/82 sm:flex sm:items-start sm:gap-3 sm:text-sm sm:leading-6">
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
                . {paymentMethod === "card"
                  ? "Înțeleg că plata cu cardul va fi confirmată de bancă."
                  : "Înțeleg că plata va fi încasată la livrare."}
              </span>
            </label>

            {error ? (
              <div className="rounded-[1rem] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            ) : null}

            <div className="flex">
              <button
                type="button"
                onClick={handleSubmit}
                disabled={isPending || loadingData}
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-cinstit-main px-5 py-3 text-base font-bold text-cinstit-brown shadow-[0_18px_40px_-26px_rgba(78,31,0,0.38)] transition hover:bg-cinstit-highlight hover:shadow-[0_22px_45px_-24px_rgba(78,31,0,0.42)] disabled:opacity-60"
              >
                {isPending ? (
                  <>
                    <LoaderCircle className="h-4 w-4 animate-spin" />
                    <span>Procesăm...</span>
                  </>
                ) : (
                  <>
                    <span>Plasează comanda instant</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          </>
        )}
      </div>
    </AccessibleDialog>,
    document.body,
  );
}
