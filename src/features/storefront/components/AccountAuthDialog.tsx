"use client";

import Image from "next/image";
import { createPortal } from "react-dom";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Lock, Mail, UserRound, X } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import {
  buildAuthCallbackPath,
  buildAuthDialogHomePath,
  DEFAULT_AUTH_REDIRECT,
  getFriendlyAuthErrorMessage,
  getAuthDialogErrorMessage,
  POST_AUTH_REDIRECT_KEY,
  POST_AUTH_SYNC_KEY,
  sanitizeRedirectTo,
  type AuthDialogErrorCode,
  type AuthDialogMode,
} from "@/features/storefront/lib/auth-dialog";

type AccountAuthDialogProps = {
  initialErrorCode?: AuthDialogErrorCode | null;
  initialMode?: AuthDialogMode;
  onClose: () => void;
  redirectTo?: string | null;
};

const focusableSelector =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export default function AccountAuthDialog({
  initialErrorCode = null,
  initialMode = "sign-in",
  onClose,
  redirectTo = DEFAULT_AUTH_REDIRECT,
}: AccountAuthDialogProps) {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const previousFocusedRef = useRef<HTMLElement | null>(null);
  const [mounted, setMounted] = useState(false);
  const [mode, setMode] = useState<AuthDialogMode>(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [pending, setPending] = useState<"email" | "google" | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(
    getAuthDialogErrorMessage(initialErrorCode),
  );

  const sanitizedRedirectTo = useMemo(
    () => sanitizeRedirectTo(redirectTo, DEFAULT_AUTH_REDIRECT),
    [redirectTo],
  );

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    previousFocusedRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusFirstElement = () => {
      const panel = panelRef.current;
      if (!panel) return;
      const focusables = Array.from(
        panel.querySelectorAll<HTMLElement>(focusableSelector),
      );
      const first = focusables[0];
      if (first) {
        first.focus();
        return;
      }
      panel.focus();
    };

    const frameId = window.requestAnimationFrame(focusFirstElement);

    const onKeyDown = (event: KeyboardEvent) => {
      const panel = panelRef.current;
      if (!panel) return;

      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key !== "Tab") return;

      const focusables = Array.from(
        panel.querySelectorAll<HTMLElement>(focusableSelector),
      );
      if (focusables.length === 0) {
        event.preventDefault();
        panel.focus();
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;

      if (event.shiftKey) {
        if (active === first || !panel.contains(active)) {
          event.preventDefault();
          last.focus();
        }
        return;
      }

      if (active === last || !panel.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);

    return () => {
      cancelAnimationFrame(frameId);
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      const previousFocused = previousFocusedRef.current;
      if (previousFocused && previousFocused.isConnected) {
        previousFocused.focus();
      }
    };
  }, [onClose]);

  const subtitle = useMemo(
    () =>
      mode === "sign-in"
        ? "Intra in contul tau pentru Favorite, comenzi si checkout mai rapid."
        : "Creeaza-ti contul si pastreaza totul intr-un singur loc.",
    [mode],
  );

  const isPending = pending !== null;

  const resetFeedback = () => {
    setErrorMessage(null);
  };

  const markPostAuthSyncPending = () => {
    if (typeof window === "undefined") {
      return;
    }

    window.sessionStorage.setItem(POST_AUTH_SYNC_KEY, "1");
    window.sessionStorage.setItem(POST_AUTH_REDIRECT_KEY, sanitizedRedirectTo);
  };

  const clearPostAuthSyncPending = () => {
    if (typeof window === "undefined") {
      return;
    }

    window.sessionStorage.removeItem(POST_AUTH_SYNC_KEY);
    window.sessionStorage.removeItem(POST_AUTH_REDIRECT_KEY);
  };

  const validate = () => {
    if (!email.trim()) return "Introdu adresa de email.";
    if (!password.trim()) return "Introdu parola.";
    if (mode === "sign-up") {
      if (!name.trim()) return "Introdu numele.";
      if (password.length < 8) return "Parola trebuie sa aiba cel putin 8 caractere.";
      if (password !== confirmPassword) return "Parolele nu coincid.";
    }
    return null;
  };

  const handleEmailSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    resetFeedback();

    const validationError = validate();
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    setPending("email");

    try {
      if (mode === "sign-in") {
        markPostAuthSyncPending();

        await authClient.signIn.email({
          email: email.trim(),
          password,
          rememberMe,
          fetchOptions: { throw: true },
        });
        return;
      }

      markPostAuthSyncPending();

      await authClient.signUp.email({
        name: name.trim(),
        email: email.trim(),
        password,
        fetchOptions: { throw: true },
      });

      await authClient.signIn.email({
        email: email.trim(),
        password,
        fetchOptions: { throw: true },
      });
    } catch (error) {
      clearPostAuthSyncPending();
      setErrorMessage(getFriendlyAuthErrorMessage(error, mode));
    } finally {
      setPending(null);
    }
  };

  const handleGoogleSubmit = async () => {
    resetFeedback();
    setPending("google");

    try {
      markPostAuthSyncPending();

      const callbackPath = buildAuthCallbackPath(sanitizedRedirectTo);
      const errorPath = buildAuthDialogHomePath({
        error: "google",
        mode: "sign-in",
        redirectTo: sanitizedRedirectTo,
      });

      await authClient.signIn.social({
        provider: "google",
        callbackURL: callbackPath,
        errorCallbackURL: errorPath,
        newUserCallbackURL: callbackPath,
        requestSignUp: true,
      });
    } catch (error) {
      clearPostAuthSyncPending();
      setErrorMessage(getFriendlyAuthErrorMessage(error, "google"));
      setPending(null);
    }
  };

  if (!mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[140] bg-black/45 backdrop-blur-[2px]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="flex min-h-dvh items-center justify-center p-4 sm:p-6">
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="account-auth-title"
          tabIndex={-1}
          className="relative w-full max-w-[29rem] rounded-[2rem] border border-cinstit-brown/10 bg-[#f7f0dd] p-6 text-cinstit-brown shadow-[0_40px_120px_-45px_rgba(78,31,0,0.45)] focus:outline-none sm:p-7"
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Inchide dialogul"
            className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-full border border-cinstit-brown/10 bg-white/75 transition hover:bg-white"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="space-y-5">
            <div className="space-y-3 pr-10">
              <p className="text-sm font-semibold uppercase tracking-[0.16em] text-cinstit-browndeschis/72">
                Cinstit Account
              </p>
              <h2
                id="account-auth-title"
                className="font-anton text-[2.5rem] leading-[0.92] tracking-[0.01em]"
              >
                {mode === "sign-in" ? "Conectare" : "Creeaza cont"}
              </h2>
              <p className="text-sm leading-6 text-cinstit-browndeschis/82">
                {subtitle}
              </p>
            </div>

            <div className="grid grid-cols-2 rounded-full border border-cinstit-brown/10 bg-white/72 p-1">
              <button
                type="button"
                onClick={() => {
                  setMode("sign-in");
                  resetFeedback();
                }}
                className={`rounded-full px-4 py-2.5 text-sm font-semibold transition ${
                  mode === "sign-in"
                    ? "bg-cinstit-brown text-cinstit-secondary"
                    : "text-cinstit-brown hover:bg-cinstit-secondary"
                }`}
              >
                Conectare
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("sign-up");
                  resetFeedback();
                }}
                className={`rounded-full px-4 py-2.5 text-sm font-semibold transition ${
                  mode === "sign-up"
                    ? "bg-cinstit-brown text-cinstit-secondary"
                    : "text-cinstit-brown hover:bg-cinstit-secondary"
                }`}
              >
                Creeaza cont
              </button>
            </div>

            <form className="space-y-4" onSubmit={handleEmailSubmit}>
              {mode === "sign-up" ? (
                <label className="block">
                  <span className="mb-2 block text-sm font-semibold">Nume</span>
                  <span className="flex items-center gap-3 rounded-[1.2rem] border border-cinstit-brown/10 bg-white/80 px-4 py-3 focus-within:border-cinstit-brown/20 focus-within:ring-2 focus-within:ring-cinstit-brown/12">
                    <UserRound className="h-5 w-5 text-cinstit-brown/55" />
                    <input
                      type="text"
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      placeholder="Numele tau"
                      className="w-full bg-transparent outline-none placeholder:text-cinstit-brown/35"
                      autoComplete="name"
                    />
                  </span>
                </label>
              ) : null}

              <label className="block">
                <span className="mb-2 block text-sm font-semibold">Email</span>
                <span className="flex items-center gap-3 rounded-[1.2rem] border border-cinstit-brown/10 bg-white/80 px-4 py-3 focus-within:border-cinstit-brown/20 focus-within:ring-2 focus-within:ring-cinstit-brown/12">
                  <Mail className="h-5 w-5 text-cinstit-brown/55" />
                  <input
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="nume@exemplu.com"
                    className="w-full bg-transparent outline-none placeholder:text-cinstit-brown/35"
                    autoComplete="email"
                    required
                  />
                </span>
              </label>

              <label className="block">
                <span className="mb-2 block text-sm font-semibold">Parola</span>
                <span className="flex items-center gap-3 rounded-[1.2rem] border border-cinstit-brown/10 bg-white/80 px-4 py-3 focus-within:border-cinstit-brown/20 focus-within:ring-2 focus-within:ring-cinstit-brown/12">
                  <Lock className="h-5 w-5 text-cinstit-brown/55" />
                  <input
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder={
                      mode === "sign-in" ? "Introdu parola" : "Alege o parola sigura"
                    }
                    className="w-full bg-transparent outline-none placeholder:text-cinstit-brown/35"
                    autoComplete={
                      mode === "sign-in" ? "current-password" : "new-password"
                    }
                    required
                  />
                </span>
              </label>

              {mode === "sign-up" ? (
                <label className="block">
                  <span className="mb-2 block text-sm font-semibold">
                    Confirma parola
                  </span>
                  <span className="flex items-center gap-3 rounded-[1.2rem] border border-cinstit-brown/10 bg-white/80 px-4 py-3 focus-within:border-cinstit-brown/20 focus-within:ring-2 focus-within:ring-cinstit-brown/12">
                    <Lock className="h-5 w-5 text-cinstit-brown/55" />
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(event) => setConfirmPassword(event.target.value)}
                      placeholder="Repeta parola"
                      className="w-full bg-transparent outline-none placeholder:text-cinstit-brown/35"
                      autoComplete="new-password"
                      required
                    />
                  </span>
                </label>
              ) : (
                <label className="flex items-center gap-2 text-sm text-cinstit-browndeschis/85">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(event) => setRememberMe(event.target.checked)}
                    className="h-4 w-4 accent-cinstit-brown"
                  />
                  <span>Tine-ma minte</span>
                </label>
              )}

              {errorMessage ? (
                <p className="rounded-[1rem] border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-700">
                  {errorMessage}
                </p>
              ) : null}

              <button
                type="submit"
                disabled={isPending}
                className="inline-flex min-h-[3.6rem] w-full items-center justify-center gap-2 rounded-full bg-cinstit-brown px-5 py-3 text-base font-bold text-cinstit-secondary transition hover:bg-cinstit-browndeschis focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/30 disabled:cursor-not-allowed disabled:opacity-70"
              >
                <span>
                  {pending === "email"
                    ? mode === "sign-in"
                      ? "Te conectez..."
                      : "Se creeaza contul..."
                    : mode === "sign-in"
                      ? "Continua"
                      : "Creeaza cont"}
                </span>
                <ArrowRight className="h-5 w-5" />
              </button>
            </form>

            <div className="relative">
              <div className="absolute inset-x-0 top-1/2 h-px bg-cinstit-brown/10" />
              <span className="relative inline-block bg-[#f7f0dd] pr-3 text-sm font-semibold text-cinstit-browndeschis/78">
                sau continua cu
              </span>
            </div>

            <button
              type="button"
              onClick={handleGoogleSubmit}
              disabled={isPending}
              className="inline-flex min-h-[3.6rem] w-full items-center justify-center gap-3 rounded-full border border-cinstit-brown/10 bg-white px-5 py-3 text-base font-semibold transition hover:bg-cinstit-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/25 disabled:cursor-not-allowed disabled:opacity-70"
            >
              <Image
                src="/google.png"
                alt="Google"
                width={20}
                height={20}
                className="h-5 w-5 object-contain"
              />
              <span>{pending === "google" ? "Se deschide Google..." : "Google"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
