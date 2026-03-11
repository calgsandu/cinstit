"use client";

import Image from "next/image";
import { startTransition, useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Lock, Mail, User } from "lucide-react";
import { createPortal } from "react-dom";
import { AccessibleDialog } from "@/components/admin/AccessibleDialog";
import { mergeGuestCommerceAction } from "@/app/(site)/auth/actions";
import { useNavbar } from "@/context/NavbarContext";
import { authClient } from "@/lib/auth-client";

const POST_AUTH_SYNC_KEY = "post_auth_sync_pending";

const NavbarAccountDialog = () => {
  const { accountDialogOpen, closeAccountDialog, openAccountDialog } = useNavbar();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const session = authClient.useSession();
  const mergedSessionUserIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!accountDialogOpen) {
      return;
    }

    setErrorMessage(null);
  }, [accountDialogOpen, mode]);

  const resetForm = useCallback(() => {
    setName("");
    setEmail("");
    setPassword("");
    setConfirmPassword("");
    setErrorMessage(null);
  }, []);

  const handleClose = useCallback(() => {
    resetForm();
    closeAccountDialog();
  }, [closeAccountDialog, resetForm]);

  const completePostAuthFlow = useCallback(() => {
    handleClose();

    if (typeof window !== "undefined") {
      window.location.replace("/");
      return;
    }

    router.replace("/");
  }, [handleClose, router]);

  useEffect(() => {
    const sessionUserId = session.data?.user?.id?.trim();
    const hasPendingPostAuthSync =
      typeof window !== "undefined" &&
      window.sessionStorage.getItem(POST_AUTH_SYNC_KEY) === "1";

    if (
      !sessionUserId ||
      !hasPendingPostAuthSync ||
      mergedSessionUserIdRef.current === sessionUserId
    ) {
      return;
    }

    mergedSessionUserIdRef.current = sessionUserId;

    void (async () => {
      try {
        await mergeGuestCommerceAction();
      } catch {
        // Merge failures should not block the auth flow.
      } finally {
        if (typeof window !== "undefined") {
          window.sessionStorage.removeItem(POST_AUTH_SYNC_KEY);
        }
        completePostAuthFlow();
      }
    })();
  }, [completePostAuthFlow, session.data?.user?.id]);

  useEffect(() => {
    if (pathname !== "/") return;
    if (searchParams.get("openAccountDialog") !== "1") return;

    openAccountDialog();

    const params = new URLSearchParams(searchParams.toString());
    params.delete("openAccountDialog");
    const query = params.toString();
    const target = query ? `/?${query}` : "/";

    startTransition(() => {
      router.replace(target);
    });
  }, [openAccountDialog, pathname, router, searchParams]);

  if (!accountDialogOpen || typeof document === "undefined") {
    return null;
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);

    if (mode === "signup" && password !== confirmPassword) {
      setErrorMessage("Parolele nu coincid.");
      return;
    }

    setIsSubmitting(true);

    try {
      if (mode === "login") {
        if (typeof window !== "undefined") {
          window.sessionStorage.setItem(POST_AUTH_SYNC_KEY, "1");
        }

        const result = await authClient.signIn.email({
          email,
          password,
        });

        if (result?.error) {
          if (typeof window !== "undefined") {
            window.sessionStorage.removeItem(POST_AUTH_SYNC_KEY);
          }
          setErrorMessage(result.error.message || "Autentificarea a esuat.");
          return;
        }
      } else {
        if (typeof window !== "undefined") {
          window.sessionStorage.setItem(POST_AUTH_SYNC_KEY, "1");
        }

        const result = await authClient.signUp.email({
          email,
          password,
          name,
        });

        if (result?.error) {
          if (typeof window !== "undefined") {
            window.sessionStorage.removeItem(POST_AUTH_SYNC_KEY);
          }
          setErrorMessage(result.error.message || "Crearea contului a esuat.");
          return;
        }

        const signInResult = await authClient.signIn.email({
          email,
          password,
        });

        if (signInResult?.error) {
          if (typeof window !== "undefined") {
            window.sessionStorage.removeItem(POST_AUTH_SYNC_KEY);
          }
          setErrorMessage(
            signInResult.error.message ||
              "Contul a fost creat, dar autentificarea automata a esuat.",
          );
          return;
        }
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "A aparut o eroare neasteptata.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleAuth = async () => {
    setErrorMessage(null);

    try {
      if (typeof window !== "undefined") {
        window.sessionStorage.setItem(POST_AUTH_SYNC_KEY, "1");
      }

      await authClient.signIn.social({
        provider: "google",
        callbackURL: `${window.location.origin}/`,
      });
    } catch (error) {
      if (typeof window !== "undefined") {
        window.sessionStorage.removeItem(POST_AUTH_SYNC_KEY);
      }
      setErrorMessage(
        error instanceof Error ? error.message : "Autentificarea cu Google a esuat.",
      );
    }
  };

  const handleSignOut = async () => {
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      await authClient.signOut();
      handleClose();
      startTransition(() => {
        router.replace("/");
        router.refresh();
      });
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Deconectarea a esuat.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return createPortal(
    <AccessibleDialog
      title={session.data?.user ? "Contul Meu" : "Intra in cont"}
      onClose={handleClose}
      panelClassName="max-w-[34rem] rounded-[2rem] border border-cinstit-brown/10 bg-cinstit-secondary shadow-[0_30px_60px_-34px_rgba(78,31,0,0.45)]"
      headerClassName="rounded-t-[2rem] border-b border-cinstit-brown/8 bg-cinstit-secondary/98 px-6 py-5"
      titleClassName="text-2xl font-semibold text-cinstit-brown"
    >
      <div className="space-y-5 p-6 pt-5 sm:p-7">
        {session.isPending ? (
          <div className="space-y-3 py-6">
            <div className="h-4 w-32 rounded-full bg-cinstit-brown/10" />
            <div className="h-12 rounded-[1.1rem] bg-cinstit-brown/8" />
            <div className="h-12 rounded-[1.1rem] bg-cinstit-brown/8" />
          </div>
        ) : session.data?.user ? (
          <div className="space-y-5">
            <div className="space-y-2">
              <p className="section-kicker text-cinstit-browndeschis/72">
                Sesiune activa
              </p>
              <p className="text-lg font-semibold text-cinstit-brown">
                {session.data.user.name || "Bine ai revenit"}
              </p>
              <p className="text-sm leading-6 text-cinstit-browndeschis/85 sm:text-base">
                {session.data.user.email}
              </p>
            </div>

            <div className="rounded-[1.4rem] border border-cinstit-brown/8 bg-white/55 p-4 text-sm leading-6 text-cinstit-browndeschis/85">
              Esti autentificat. De aici putem extinde ulterior si partea de profil,
              reset parola sau managementul sesiunilor.
            </div>

            {errorMessage && (
              <div className="rounded-[1.1rem] border border-cinstit-red/18 bg-cinstit-red/8 px-4 py-3 text-sm font-medium text-cinstit-red">
                {errorMessage}
              </div>
            )}

            <button
              type="button"
              onClick={handleSignOut}
              disabled={isSubmitting}
              className="inline-flex min-h-[3.5rem] w-full items-center justify-center gap-2 rounded-full bg-cinstit-brown px-5 py-3 text-base font-bold text-cinstit-secondary transition hover:bg-cinstit-browndeschis focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/35 disabled:cursor-not-allowed disabled:opacity-70"
            >
              <span>{isSubmitting ? "Se inchide sesiunea..." : "Deconectare"}</span>
            </button>
          </div>
        ) : (
          <>
        <div className="space-y-2">
          <p className="section-kicker text-cinstit-browndeschis/72">
            {mode === "login" ? "Autentificare" : "Creare cont"}
          </p>
          <p className="text-sm leading-6 text-cinstit-browndeschis/85 sm:text-base">
            {mode === "login"
              ? "Intra in cont pentru a vedea comenzile, favoritele si pasii urmatori din checkout."
              : "Creeaza rapid un cont nou ca sa salvezi produse, sa urmaresti comenzile si sa continui checkout-ul mai usor."}
          </p>
        </div>

        <div className="grid grid-cols-2 rounded-full border border-cinstit-brown/10 bg-white/55 p-1">
          <button
            type="button"
            onClick={() => setMode("login")}
            className={`rounded-full px-4 py-2.5 text-sm font-semibold transition ${
              mode === "login"
                ? "bg-cinstit-brown text-cinstit-secondary"
                : "text-cinstit-brown/70 hover:bg-cinstit-secondary/70"
            }`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => setMode("signup")}
            className={`rounded-full px-4 py-2.5 text-sm font-semibold transition ${
              mode === "signup"
                ? "bg-cinstit-brown text-cinstit-secondary"
                : "text-cinstit-brown/70 hover:bg-cinstit-secondary/70"
            }`}
          >
            Creeaza cont
          </button>
        </div>

        <form className="space-y-4" onSubmit={handleSubmit}>
          {mode === "signup" && (
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-cinstit-brown">
                Nume
              </span>
              <span className="flex items-center gap-3 rounded-[1.1rem] border border-cinstit-brown/10 bg-white/78 px-4 py-3 focus-within:ring-2 focus-within:ring-cinstit-brown/20">
                <User className="h-5 w-5 text-cinstit-brown/60" />
                <input
                  type="text"
                  placeholder="Numele tau"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  className="w-full bg-transparent text-cinstit-brown outline-none placeholder:text-cinstit-brown/40"
                />
              </span>
            </label>
          )}

          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-cinstit-brown">
              Email
            </span>
              <span className="flex items-center gap-3 rounded-[1.1rem] border border-cinstit-brown/10 bg-white/78 px-4 py-3 focus-within:ring-2 focus-within:ring-cinstit-brown/20">
                <Mail className="h-5 w-5 text-cinstit-brown/60" />
                <input
                  type="email"
                  placeholder="nume@exemplu.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="w-full bg-transparent text-cinstit-brown outline-none placeholder:text-cinstit-brown/40"
                />
              </span>
          </label>

          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-cinstit-brown">
              Parola
            </span>
              <span className="flex items-center gap-3 rounded-[1.1rem] border border-cinstit-brown/10 bg-white/78 px-4 py-3 focus-within:ring-2 focus-within:ring-cinstit-brown/20">
                <Lock className="h-5 w-5 text-cinstit-brown/60" />
                <input
                  type="password"
                  placeholder="Introdu parola"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="w-full bg-transparent text-cinstit-brown outline-none placeholder:text-cinstit-brown/40"
                />
              </span>
          </label>

          {mode === "signup" && (
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-cinstit-brown">
                Confirma parola
              </span>
              <span className="flex items-center gap-3 rounded-[1.1rem] border border-cinstit-brown/10 bg-white/78 px-4 py-3 focus-within:ring-2 focus-within:ring-cinstit-brown/20">
                <Lock className="h-5 w-5 text-cinstit-brown/60" />
                <input
                  type="password"
                  placeholder="Repeta parola"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  className="w-full bg-transparent text-cinstit-brown outline-none placeholder:text-cinstit-brown/40"
                />
              </span>
            </label>
          )}

          {errorMessage && (
            <div className="rounded-[1.1rem] border border-cinstit-red/18 bg-cinstit-red/8 px-4 py-3 text-sm font-medium text-cinstit-red">
              {errorMessage}
            </div>
          )}

          <div className="space-y-3 pt-1">
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex min-h-[3.5rem] w-full items-center justify-center gap-2 rounded-full bg-cinstit-brown px-5 py-3 text-base font-bold text-cinstit-secondary transition hover:bg-cinstit-browndeschis focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/35"
            >
              <span>
                {isSubmitting
                  ? mode === "login"
                    ? "Se autentifica..."
                    : "Se creeaza contul..."
                  : mode === "login"
                    ? "Continua"
                    : "Creeaza contul"}
              </span>
              <ArrowRight className="h-5 w-5" />
            </button>

            {mode === "login" && (
              <button
                type="button"
                className="w-full text-center text-sm font-semibold text-cinstit-brown/75 transition hover:text-cinstit-brown"
              >
                Ai uitat parola?
              </button>
            )}
          </div>
        </form>

        <div className="relative flex items-center justify-center py-1">
          <div className="absolute inset-x-0 top-1/2 h-px bg-cinstit-brown/10" />
          <span className="relative inline-flex bg-cinstit-secondary px-3 text-sm font-semibold text-cinstit-browndeschis">
            sau
          </span>
        </div>

        <button
          type="button"
          onClick={handleGoogleAuth}
          className="inline-flex min-h-[3.5rem] w-full items-center justify-center gap-3 rounded-full border border-cinstit-brown/10 bg-white px-5 py-3 text-base font-semibold text-cinstit-brown transition hover:bg-cinstit-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/25"
        >
          <Chrome className="h-5 w-5" />
          <span>{mode === "login" ? "Continua cu Google" : "Creeaza cont cu Google"}</span>
        </button>
          </>
        )}
      </div>
    </AccessibleDialog>,
    document.body,
  );
};

export default NavbarAccountDialog;
