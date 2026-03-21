"use client";

import {
  Suspense,
  createContext,
  useRef,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import AccountAuthDialog from "@/features/storefront/components/AccountAuthDialog";
import { authClient } from "@/lib/auth-client";
import { mergeGuestCommerceAction } from "@/features/commerce/actions/auth";
import {
  AUTH_DIALOG_QUERY_KEYS,
  AUTH_DIALOG_QUERY_PARAM,
  AUTH_ERROR_QUERY_PARAM,
  AUTH_MODE_QUERY_PARAM,
  AUTH_REDIRECT_QUERY_PARAM,
  DEFAULT_AUTH_REDIRECT,
  POST_AUTH_REDIRECT_KEY,
  POST_AUTH_SYNC_KEY,
  type AuthDialogErrorCode,
  type AuthDialogMode,
  parseAuthDialogErrorCode,
  parseAuthDialogMode,
  sanitizeRedirectTo,
} from "@/features/storefront/lib/auth-dialog";

type OpenAuthDialogOptions = {
  mode?: AuthDialogMode;
  redirectTo?: string | null;
  error?: AuthDialogErrorCode | null;
};

type AuthDialogContextValue = {
  closeAuthDialog: () => void;
  isAuthDialogOpen: boolean;
  openAuthDialog: (options?: OpenAuthDialogOptions) => void;
};

type AuthDialogState = {
  error: AuthDialogErrorCode | null;
  isOpen: boolean;
  mode: AuthDialogMode;
  redirectTo: string;
  version: number;
};

const AuthDialogContext = createContext<AuthDialogContextValue | null>(null);

const initialState: AuthDialogState = {
  error: null,
  isOpen: false,
  mode: "sign-in",
  redirectTo: DEFAULT_AUTH_REDIRECT,
  version: 0,
};

export function AuthDialogProvider({ children }: { children: ReactNode }) {
  const session = authClient.useSession();
  const [dialogState, setDialogState] = useState<AuthDialogState>(initialState);
  const syncedSessionUserIdRef = useRef<string | null>(null);

  const openAuthDialog = useCallback((options: OpenAuthDialogOptions = {}) => {
    setDialogState((current) => ({
      error: options.error ?? null,
      isOpen: true,
      mode: options.mode ?? "sign-in",
      redirectTo: sanitizeRedirectTo(
        options.redirectTo,
        DEFAULT_AUTH_REDIRECT,
      ),
      version: current.version + 1,
    }));
  }, []);

  const closeAuthDialog = useCallback(() => {
    setDialogState((current) => ({
      ...current,
      error: null,
      isOpen: false,
    }));
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const sessionUserId = session.data?.user?.id?.trim() || null;
    const hasPendingPostAuthSync =
      window.sessionStorage.getItem(POST_AUTH_SYNC_KEY) === "1";

    if (
      !sessionUserId ||
      !hasPendingPostAuthSync ||
      syncedSessionUserIdRef.current === sessionUserId
    ) {
      return;
    }

    syncedSessionUserIdRef.current = sessionUserId;

    const redirectTo = sanitizeRedirectTo(
      window.sessionStorage.getItem(POST_AUTH_REDIRECT_KEY),
      DEFAULT_AUTH_REDIRECT,
    );

    void (async () => {
      try {
        await mergeGuestCommerceAction();
      } catch (error) {
        console.error(
          "[auth] Failed to merge guest commerce after authentication.",
          error,
        );
      } finally {
        window.sessionStorage.removeItem(POST_AUTH_SYNC_KEY);
        window.sessionStorage.removeItem(POST_AUTH_REDIRECT_KEY);
        closeAuthDialog();
        window.location.replace(redirectTo);
      }
    })();
  }, [closeAuthDialog, session.data?.user?.id]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    if (session.data?.user?.id?.trim()) {
      return;
    }

    if (window.sessionStorage.getItem(POST_AUTH_SYNC_KEY) !== "1") {
      return;
    }

    let cancelled = false;
    let timerId = 0;
    let attempts = 0;

    const pollSession = async () => {
      attempts += 1;

      try {
        await authClient.getSession({
          query: { disableCookieCache: true },
          fetchOptions: { throw: true },
        });
      } catch {
        // Ignore transient session fetch failures and retry a few times.
      }

      if (cancelled || attempts >= 12) {
        return;
      }

      timerId = window.setTimeout(pollSession, 400);
    };

    timerId = window.setTimeout(pollSession, 150);

    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
    };
  }, [session.data?.user?.id]);

  const contextValue = useMemo<AuthDialogContextValue>(
    () => ({
      closeAuthDialog,
      isAuthDialogOpen: dialogState.isOpen,
      openAuthDialog,
    }),
    [closeAuthDialog, dialogState.isOpen, openAuthDialog],
  );

  return (
    <AuthDialogContext.Provider value={contextValue}>
      {children}
      <Suspense fallback={null}>
        <AuthDialogQuerySync openAuthDialog={openAuthDialog} />
      </Suspense>
      {dialogState.isOpen ? (
        <AccountAuthDialog
          key={dialogState.version}
          initialErrorCode={dialogState.error}
          initialMode={dialogState.mode}
          onClose={closeAuthDialog}
          redirectTo={dialogState.redirectTo}
        />
      ) : null}
    </AuthDialogContext.Provider>
  );
}

function AuthDialogQuerySync({
  openAuthDialog,
}: {
  openAuthDialog: (options?: OpenAuthDialogOptions) => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (searchParams.get(AUTH_DIALOG_QUERY_PARAM) !== "1") {
      return;
    }

    const frameId = window.requestAnimationFrame(() =>
      openAuthDialog({
        error: parseAuthDialogErrorCode(searchParams.get(AUTH_ERROR_QUERY_PARAM)),
        mode: parseAuthDialogMode(searchParams.get(AUTH_MODE_QUERY_PARAM)),
        redirectTo: searchParams.get(AUTH_REDIRECT_QUERY_PARAM),
      }),
    );

    const nextParams = new URLSearchParams(searchParams.toString());
    AUTH_DIALOG_QUERY_KEYS.forEach((key) => nextParams.delete(key));

    const query = nextParams.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });

    return () => {
      window.cancelAnimationFrame(frameId);
    };
  }, [openAuthDialog, pathname, router, searchParams]);

  return null;
}

export function useAuthDialog() {
  const context = useContext(AuthDialogContext);
  if (!context) {
    throw new Error("useAuthDialog must be used inside AuthDialogProvider");
  }

  return context;
}
