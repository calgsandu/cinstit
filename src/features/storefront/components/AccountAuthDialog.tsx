"use client";

import Image from "next/image";
import { createPortal } from "react-dom";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Lock, Mail, UserRound, X } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import {
  buildAuthCallbackPath,
  buildAuthDialogHomePath,
  buildPasswordResetRedirectUrl,
  DEFAULT_AUTH_REDIRECT,
  getFriendlyAuthErrorMessage,
  getAuthDialogErrorMessage,
  getFriendlyPasswordResetError,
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
  // "auth" = tab-urile normale; "forgot"/"sent" = fluxul de resetare parola.
  const [view, setView] = useState<"auth" | "forgot" | "sent">("auth");
  const [pending, setPending] = useState<"email" | "google" | "reset" | null>(
    null,
  );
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

  const title = useMemo(() => {
    if (view === "forgot") return "Ai uitat parola?";
    if (view === "sent") return "Verifică emailul";
    return mode === "sign-in" ? "Conectare" : "Creeaza cont";
  }, [mode, view]);

  const subtitle = useMemo(() => {
    if (view === "forgot") {
      return "Îți trimitem un link de resetare pe email.";
    }
    if (view === "sent") {
      return "Dacă adresa are cont, linkul ajunge în câteva momente. Expiră în 15 minute.";
    }
    return mode === "sign-in"
      ? "Intră în contul tău pentru Favorite, comenzi și checkout mai rapid."
      : "Creează-ți contul și păstrează totul într-un singur loc.";
  }, [mode, view]);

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

  const handlePasswordResetRequest = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    resetFeedback();

    if (!email.trim()) {
      setErrorMessage("Introdu adresa de email.");
      return;
    }

    setPending("reset");

    try {
      await authClient.requestPasswordReset({
        email: email.trim(),
        redirectTo: buildPasswordResetRedirectUrl(window.location.origin),
        fetchOptions: { throw: true },
      });

      // Raspuns neutru: nu confirmam daca adresa exista sau nu.
      setView("sent");
    } catch (error) {
      setErrorMessage(getFriendlyPasswordResetError(error));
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
    >
      <div
        className="flex min-h-dvh items-center justify-center p-3 sm:p-6"
        onMouseDown={(event) => {
          if (panelRef.current?.contains(event.target as Node)) {
            return;
          }
          onClose();
        }}
      >
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="account-auth-title"
          tabIndex={-1}
          onMouseDown={(event) => {
            event.stopPropagation();
          }}
          className="relative w-full max-w-[29rem] rounded-[1.8rem] border border-cinstit-brown/10 bg-[#f7f0dd] p-4 text-cinstit-brown shadow-[0_40px_120px_-45px_rgba(78,31,0,0.45)] focus:outline-none sm:rounded-[2rem] sm:p-7"
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Inchide dialogul"
            className="absolute right-3 top-3 inline-flex h-8.5 w-8.5 items-center justify-center rounded-full border border-cinstit-brown/10 bg-white/75 transition hover:bg-white sm:right-4 sm:top-4 sm:h-10 sm:w-10"
          >
            <X className="h-4 w-4 sm:h-5 sm:w-5" />
          </button>

          <div className="space-y-3.5 sm:space-y-5">
            <div className="space-y-2.5 pr-14 sm:space-y-3 sm:pr-10">
              <h2
                id="account-auth-title"
                className="font-anton text-[2rem] leading-[0.94] tracking-[0.005em] sm:text-[2.5rem] sm:tracking-[0.01em]"
              >
                {title}
              </h2>
              <p className="max-w-[16rem] text-[13px] leading-5 text-cinstit-browndeschis/82 sm:max-w-none sm:text-sm sm:leading-6">
                {subtitle}
              </p>
            </div>

            {view === "sent" ? (
              <div className="space-y-3.5">
                <p className="rounded-[1rem] border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm leading-6 text-emerald-800">
                  Am trimis linkul către <strong>{email.trim()}</strong>. Verifică
                  și folderul Spam.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    resetFeedback();
                    setView("auth");
                  }}
                  className="inline-flex min-h-[3.2rem] w-full items-center justify-center rounded-full bg-cinstit-brown px-5 py-3 text-[15px] font-bold text-cinstit-secondary transition hover:bg-cinstit-browndeschis sm:min-h-[3.6rem] sm:text-base"
                >
                  Înapoi la conectare
                </button>
              </div>
            ) : view === "forgot" ? (
              <form className="space-y-3.5" onSubmit={handlePasswordResetRequest}>
                <label className="block">
                  <span className="mb-1.5 block text-[13px] font-semibold sm:mb-2 sm:text-sm">Email</span>
                  <span className="flex items-center gap-2.5 rounded-[1.1rem] border border-cinstit-brown/10 bg-white/80 px-3.5 py-2.5 focus-within:border-cinstit-brown/20 focus-within:ring-2 focus-within:ring-cinstit-brown/12 sm:gap-3 sm:rounded-[1.2rem] sm:px-4 sm:py-3">
                    <Mail className="h-4.5 w-4.5 text-cinstit-brown/55 sm:h-5 sm:w-5" />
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

                {errorMessage ? (
                  <p className="rounded-[1rem] border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-700">
                    {errorMessage}
                  </p>
                ) : null}

                <button
                  type="submit"
                  disabled={isPending}
                  className="inline-flex min-h-[3.2rem] w-full items-center justify-center gap-2 rounded-full bg-cinstit-brown px-5 py-3 text-[15px] font-bold text-cinstit-secondary transition hover:bg-cinstit-browndeschis focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/30 disabled:cursor-not-allowed disabled:opacity-70 sm:min-h-[3.6rem] sm:text-base"
                >
                  <span>
                    {pending === "reset" ? "Se trimite..." : "Trimite linkul"}
                  </span>
                  <ArrowRight className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    resetFeedback();
                    setView("auth");
                  }}
                  className="w-full text-[13px] font-semibold text-cinstit-browndeschis/85 underline underline-offset-4 transition hover:text-cinstit-brown sm:text-sm"
                >
                  Înapoi la conectare
                </button>
              </form>
            ) : (
              <>
            <div className="grid grid-cols-2 rounded-full border border-cinstit-brown/10 bg-white/72 p-1">
              <button
                type="button"
                onClick={() => {
                  setMode("sign-in");
                  resetFeedback();
                }}
                className={`rounded-full px-3 py-2 text-[13px] font-semibold transition sm:px-4 sm:py-2.5 sm:text-sm ${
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
                className={`rounded-full px-3 py-2 text-[13px] font-semibold transition sm:px-4 sm:py-2.5 sm:text-sm ${
                  mode === "sign-up"
                    ? "bg-cinstit-brown text-cinstit-secondary"
                    : "text-cinstit-brown hover:bg-cinstit-secondary"
                }`}
              >
                Creează cont
              </button>
            </div>

            <form className="space-y-3 sm:space-y-4" onSubmit={handleEmailSubmit}>
              {mode === "sign-up" ? (
                <label className="block">
                  <span className="mb-1.5 block text-[13px] font-semibold sm:mb-2 sm:text-sm">Nume</span>
                  <span className="flex items-center gap-2.5 rounded-[1.1rem] border border-cinstit-brown/10 bg-white/80 px-3.5 py-2.5 focus-within:border-cinstit-brown/20 focus-within:ring-2 focus-within:ring-cinstit-brown/12 sm:gap-3 sm:rounded-[1.2rem] sm:px-4 sm:py-3">
                    <UserRound className="h-4.5 w-4.5 text-cinstit-brown/55 sm:h-5 sm:w-5" />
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
                <span className="mb-1.5 block text-[13px] font-semibold sm:mb-2 sm:text-sm">Email</span>
                <span className="flex items-center gap-2.5 rounded-[1.1rem] border border-cinstit-brown/10 bg-white/80 px-3.5 py-2.5 focus-within:border-cinstit-brown/20 focus-within:ring-2 focus-within:ring-cinstit-brown/12 sm:gap-3 sm:rounded-[1.2rem] sm:px-4 sm:py-3">
                  <Mail className="h-4.5 w-4.5 text-cinstit-brown/55 sm:h-5 sm:w-5" />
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
                <span className="mb-1.5 block text-[13px] font-semibold sm:mb-2 sm:text-sm">Parola</span>
                <span className="flex items-center gap-2.5 rounded-[1.1rem] border border-cinstit-brown/10 bg-white/80 px-3.5 py-2.5 focus-within:border-cinstit-brown/20 focus-within:ring-2 focus-within:ring-cinstit-brown/12 sm:gap-3 sm:rounded-[1.2rem] sm:px-4 sm:py-3">
                  <Lock className="h-4.5 w-4.5 text-cinstit-brown/55 sm:h-5 sm:w-5" />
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
                  <span className="flex items-center gap-2.5 rounded-[1.1rem] border border-cinstit-brown/10 bg-white/80 px-3.5 py-2.5 focus-within:border-cinstit-brown/20 focus-within:ring-2 focus-within:ring-cinstit-brown/12 sm:gap-3 sm:rounded-[1.2rem] sm:px-4 sm:py-3">
                    <Lock className="h-4.5 w-4.5 text-cinstit-brown/55 sm:h-5 sm:w-5" />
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
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="flex items-center gap-2 text-[13px] text-cinstit-browndeschis/85 sm:text-sm">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(event) => setRememberMe(event.target.checked)}
                      className="h-4 w-4 accent-cinstit-brown"
                    />
                    <span>Ține-mă minte</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      resetFeedback();
                      setView("forgot");
                    }}
                    className="text-[13px] font-semibold text-cinstit-browndeschis/85 underline underline-offset-4 transition hover:text-cinstit-brown sm:text-sm"
                  >
                    Ai uitat parola?
                  </button>
                </div>
              )}

              {errorMessage ? (
                <p className="rounded-[1rem] border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-700">
                  {errorMessage}
                </p>
              ) : null}

              <button
                type="submit"
                disabled={isPending}
                className="inline-flex min-h-[3.2rem] w-full items-center justify-center gap-2 rounded-full bg-cinstit-brown px-5 py-3 text-[15px] font-bold text-cinstit-secondary transition hover:bg-cinstit-browndeschis focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/30 disabled:cursor-not-allowed disabled:opacity-70 sm:min-h-[3.6rem] sm:text-base"
              >
                <span>
                  {pending === "email"
                    ? mode === "sign-in"
                      ? "Te conectez..."
                      : "Se creează contul..."
                    : mode === "sign-in"
                      ? "Continuă"
                      : "Creează cont"}
                </span>
                <ArrowRight className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
              </button>
            </form>

            <div className="relative">
              <div className="absolute inset-x-0 top-1/2 h-px bg-cinstit-brown/10" />
              <span className="relative inline-block bg-[#f7f0dd] pr-3 text-[13px] font-semibold text-cinstit-browndeschis/78 sm:text-sm">
                sau continuă cu
              </span>
            </div>

            <button
              type="button"
              onClick={handleGoogleSubmit}
              disabled={isPending}
              className="inline-flex min-h-[3.2rem] w-full items-center justify-center gap-3 rounded-full border border-cinstit-brown/10 bg-white px-5 py-3 text-[15px] font-semibold transition hover:bg-cinstit-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/25 disabled:cursor-not-allowed disabled:opacity-70 sm:min-h-[3.6rem] sm:text-base"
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
              </>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
