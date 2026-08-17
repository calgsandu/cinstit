"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Lock } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import {
  buildAuthDialogHomePath,
  getFriendlyPasswordResetError,
  MIN_PASSWORD_LENGTH,
} from "@/features/storefront/lib/auth-dialog";

const inputWrapClass =
  "flex items-center gap-2.5 rounded-[1.1rem] border border-cinstit-brown/10 bg-white px-3.5 py-2.5 focus-within:border-cinstit-brown/20 focus-within:ring-2 focus-within:ring-cinstit-brown/12 sm:gap-3 sm:rounded-[1.2rem] sm:px-4 sm:py-3";

export default function PasswordResetForm() {
  const searchParams = useSearchParams();
  // Neon Auth adauga ?token=... pe link, sau ?error=INVALID_TOKEN daca a expirat.
  const token = searchParams.get("token")?.trim() ?? "";
  const linkError = searchParams.get("error");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const signInHref = buildAuthDialogHomePath({ mode: "sign-in" });

  if (!token || linkError) {
    return (
      <div className="space-y-4">
        <p className="rounded-[1rem] border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-700">
          Linkul de resetare nu mai este valid. Cere unul nou de la
          &bdquo;Ai uitat parola?&rdquo;.
        </p>
        <Link
          href={signInHref}
          className="inline-flex min-h-[3.2rem] w-full items-center justify-center rounded-full bg-cinstit-brown px-5 py-3 text-[15px] font-bold text-cinstit-secondary transition hover:bg-cinstit-browndeschis sm:w-auto sm:min-w-[16rem] sm:text-base"
        >
          Mergi la conectare
        </Link>
      </div>
    );
  }

  if (done) {
    return (
      <div className="space-y-4">
        <p className="rounded-[1rem] border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm leading-6 text-emerald-800">
          Parola a fost schimbată. Te poți conecta cu parola nouă.
        </p>
        <Link
          href={signInHref}
          className="inline-flex min-h-[3.2rem] w-full items-center justify-center rounded-full bg-cinstit-brown px-5 py-3 text-[15px] font-bold text-cinstit-secondary transition hover:bg-cinstit-browndeschis sm:w-auto sm:min-w-[16rem] sm:text-base"
        >
          Conectează-te
        </Link>
      </div>
    );
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);

    if (password.length < MIN_PASSWORD_LENGTH) {
      setErrorMessage(
        `Parola trebuie să aibă cel puțin ${MIN_PASSWORD_LENGTH} caractere.`,
      );
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage("Parolele nu coincid.");
      return;
    }

    setPending(true);

    try {
      await authClient.resetPassword({
        newPassword: password,
        token,
        fetchOptions: { throw: true },
      });
      setDone(true);
    } catch (error) {
      setErrorMessage(getFriendlyPasswordResetError(error));
    } finally {
      setPending(false);
    }
  };

  return (
    <form className="max-w-[26rem] space-y-3.5" onSubmit={handleSubmit}>
      <label className="block">
        <span className="mb-1.5 block text-[13px] font-semibold sm:mb-2 sm:text-sm">
          Parola nouă
        </span>
        <span className={inputWrapClass}>
          <Lock className="h-4.5 w-4.5 text-cinstit-brown/55 sm:h-5 sm:w-5" />
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Minim 8 caractere"
            className="w-full bg-transparent outline-none placeholder:text-cinstit-brown/35"
            autoComplete="new-password"
            required
          />
        </span>
      </label>

      <label className="block">
        <span className="mb-1.5 block text-[13px] font-semibold sm:mb-2 sm:text-sm">
          Confirmă parola
        </span>
        <span className={inputWrapClass}>
          <Lock className="h-4.5 w-4.5 text-cinstit-brown/55 sm:h-5 sm:w-5" />
          <input
            type="password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            placeholder="Repetă parola"
            className="w-full bg-transparent outline-none placeholder:text-cinstit-brown/35"
            autoComplete="new-password"
            required
          />
        </span>
      </label>

      {errorMessage ? (
        <p className="rounded-[1rem] border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-700">
          {errorMessage}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="inline-flex min-h-[3.2rem] w-full items-center justify-center gap-2 rounded-full bg-cinstit-brown px-5 py-3 text-[15px] font-bold text-cinstit-secondary transition hover:bg-cinstit-browndeschis focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/30 disabled:cursor-not-allowed disabled:opacity-70 sm:min-h-[3.6rem] sm:text-base"
      >
        <span>{pending ? "Se salvează..." : "Salvează parola"}</span>
        <ArrowRight className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
      </button>
    </form>
  );
}
