"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { CheckCircle2, LoaderCircle, MailCheck } from "lucide-react";
import {
  requestGuestCodVerificationAction,
  verifyGuestCodVerificationAction,
} from "@/features/commerce/actions/checkout";

type GuestCodVerificationPanelProps = {
  checkoutOwnerId: string;
  email: string;
  paymentMethod: "card" | "cash_on_delivery";
  isGuest: boolean;
  guestCashOnDeliveryEnabled: boolean;
  verificationToken: string;
  onVerificationTokenChange: (token: string) => void;
};

const normalizeEmail = (value: string) => value.trim().toLowerCase();

export function GuestCodVerificationPanel({
  checkoutOwnerId,
  email,
  paymentMethod,
  isGuest,
  guestCashOnDeliveryEnabled,
  verificationToken,
  onVerificationTokenChange,
}: GuestCodVerificationPanelProps) {
  const [verificationId, setVerificationId] = useState<number | null>(null);
  const [code, setCode] = useState("");
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [verifiedEmail, setVerifiedEmail] = useState<string | null>(null);
  const [isRequestPending, startRequestTransition] = useTransition();
  const [isVerifyPending, startVerifyTransition] = useTransition();

  const normalizedEmail = useMemo(() => normalizeEmail(email), [email]);
  const requiresVerification =
    isGuest && paymentMethod === "cash_on_delivery" && guestCashOnDeliveryEnabled;

  useEffect(() => {
    if (!verificationToken) {
      return;
    }

    if (!verifiedEmail || normalizedEmail !== verifiedEmail) {
      const reset = () => {
        onVerificationTokenChange("");
        setVerificationId(null);
        setCode("");
        setExpiresAt(null);
        setStatusMessage(null);
      };
      reset();
    }
  }, [normalizedEmail, onVerificationTokenChange, verificationToken, verifiedEmail]);

  if (!isGuest || paymentMethod !== "cash_on_delivery") {
    return null;
  }

  if (!guestCashOnDeliveryEnabled) {
    return (
      <div className="rounded-[1.2rem] border border-amber-200 bg-amber-50/90 p-4 text-sm text-amber-950">
        Plata la livrare pentru clienti guest este dezactivata momentan. Continuă cu plata online.
      </div>
    );
  }

  const handleRequestCode = () => {
    startRequestTransition(async () => {
      setError(null);
      setStatusMessage(null);
      setVerificationId(null);
      onVerificationTokenChange("");

      const result = await requestGuestCodVerificationAction({
        email: normalizedEmail,
        checkoutOwnerId,
      });

      if (!result.ok) {
        setError(result.message);
        return;
      }

      setVerificationId(result.verificationId);
      setExpiresAt(result.expiresAt);
      setStatusMessage("Am trimis un cod de 6 cifre pe emailul introdus.");
    });
  };

  const handleVerifyCode = () => {
    if (!verificationId) {
      setError("Solicita mai intai codul de verificare.");
      return;
    }

    startVerifyTransition(async () => {
      setError(null);
      const result = await verifyGuestCodVerificationAction({
        verificationId,
        code,
        checkoutOwnerId,
      });

      if (!result.ok) {
        setError(result.message);
        return;
      }

      setVerifiedEmail(normalizedEmail);
      setExpiresAt(result.expiresAt);
      setStatusMessage("Email confirmat. Poti finaliza comanda cu plata la livrare.");
      onVerificationTokenChange(result.token);
    });
  };

  return (
    <div className="mt-6 rounded-[1.4rem] border border-cinstit-brown/12 bg-cinstit-secondary/55 p-5">
      <div className="flex items-start gap-3">
        <MailCheck className="mt-1 h-5 w-5 text-cinstit-brown/70" />
        <div className="flex-1">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-cinstit-browndeschis/72">
            Confirmare COD
          </p>
          <p className="mt-2 text-sm leading-6 text-cinstit-browndeschis/86">
            Plata la livrare pentru clienti guest necesita confirmarea emailului. Codul este
            valabil 10 minute si poate fi folosit o singura data pentru plasarea comenzii.
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          onClick={handleRequestCode}
          disabled={!normalizedEmail || isRequestPending || isVerifyPending}
          className="inline-flex items-center justify-center rounded-full bg-cinstit-brown px-4 py-2 text-sm font-semibold text-cinstit-secondary transition disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isRequestPending ? (
            <LoaderCircle className="h-4 w-4 animate-spin" />
          ) : (
            "Trimite cod"
          )}
        </button>

        <div className="flex flex-1 gap-3">
          <input
            value={code}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
            placeholder="Cod din email"
            className="w-full rounded-[1rem] border border-cinstit-brown/10 bg-white px-4 py-3 text-cinstit-brown"
            inputMode="numeric"
          />
          <button
            type="button"
            onClick={handleVerifyCode}
            disabled={!verificationId || code.length !== 6 || isVerifyPending}
            className="inline-flex items-center justify-center rounded-full border border-cinstit-brown/18 bg-white px-4 py-2 text-sm font-semibold text-cinstit-brown transition disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isVerifyPending ? (
              <LoaderCircle className="h-4 w-4 animate-spin" />
            ) : (
              "Confirma"
            )}
          </button>
        </div>
      </div>

      {expiresAt ? (
        <p className="mt-3 text-xs uppercase tracking-[0.12em] text-cinstit-browndeschis/70">
          Expira la {new Date(expiresAt).toLocaleTimeString("ro-RO", {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </p>
      ) : null}

      {statusMessage ? (
        <div className="mt-4 flex items-start gap-2 rounded-[1rem] border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-950">
          <CheckCircle2 className="mt-0.5 h-4 w-4" />
          <span>{statusMessage}</span>
        </div>
      ) : null}

      {error ? (
        <div className="mt-4 rounded-[1rem] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
          {error}
        </div>
      ) : null}

      {requiresVerification && !verificationToken ? (
        <p className="mt-4 text-xs font-semibold uppercase tracking-[0.12em] text-cinstit-browndeschis/68">
          Comanda nu poate fi trimisa pana cand emailul nu este confirmat.
        </p>
      ) : null}
    </div>
  );
}
