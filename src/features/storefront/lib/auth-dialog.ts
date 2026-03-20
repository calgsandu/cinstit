export type AuthDialogMode = "sign-in" | "sign-up";
export type AuthDialogErrorCode = "google" | "session";

export const AUTH_CALLBACK_PATH = "/auth/callback";
export const AUTH_GOOGLE_START_PATH = "/auth/google/start";
export const AUTH_DIALOG_QUERY_PARAM = "authDialog";
export const AUTH_MODE_QUERY_PARAM = "authMode";
export const AUTH_REDIRECT_QUERY_PARAM = "redirectTo";
export const AUTH_ERROR_QUERY_PARAM = "authError";
export const DEFAULT_AUTH_REDIRECT = "/account";

export const AUTH_DIALOG_QUERY_KEYS = [
  AUTH_DIALOG_QUERY_PARAM,
  AUTH_MODE_QUERY_PARAM,
  AUTH_REDIRECT_QUERY_PARAM,
  AUTH_ERROR_QUERY_PARAM,
] as const;

export const POST_AUTH_SYNC_KEY = "post_auth_sync_pending";
export const POST_AUTH_REDIRECT_KEY = "post_auth_redirect_to";

const APP_ORIGIN_PLACEHOLDER = "https://cinstit.local";

export const sanitizeRedirectTo = (
  value?: string | null,
  fallback = DEFAULT_AUTH_REDIRECT,
) => {
  const trimmed = value?.trim();
  if (!trimmed || !trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return fallback;
  }

  try {
    const normalized = new URL(trimmed, APP_ORIGIN_PLACEHOLDER);
    return `${normalized.pathname}${normalized.search}${normalized.hash}`;
  } catch {
    return fallback;
  }
};

export const parseAuthDialogMode = (value?: string | null): AuthDialogMode =>
  value === "sign-up" ? "sign-up" : "sign-in";

export const parseAuthDialogErrorCode = (
  value?: string | null,
): AuthDialogErrorCode | null => {
  if (value === "google" || value === "session") {
    return value;
  }

  return null;
};

export const getAuthDialogErrorMessage = (
  errorCode?: AuthDialogErrorCode | null,
) => {
  switch (errorCode) {
    case "google":
      return "Autentificarea cu Google a esuat.";
    case "session":
      return "Sesiunea nu a putut fi finalizata. Incearca din nou.";
    default:
      return null;
  }
};

export const buildAuthCallbackPath = (redirectTo?: string | null) => {
  const params = new URLSearchParams({
    [AUTH_REDIRECT_QUERY_PARAM]: sanitizeRedirectTo(redirectTo),
  });

  return `${AUTH_CALLBACK_PATH}?${params.toString()}`;
};

export const buildGoogleAuthStartPath = (redirectTo?: string | null) => {
  const params = new URLSearchParams({
    [AUTH_REDIRECT_QUERY_PARAM]: sanitizeRedirectTo(redirectTo),
  });

  return `${AUTH_GOOGLE_START_PATH}?${params.toString()}`;
};

export const buildAuthDialogHomePath = ({
  mode = "sign-in",
  redirectTo = DEFAULT_AUTH_REDIRECT,
  error,
}: {
  mode?: AuthDialogMode;
  redirectTo?: string | null;
  error?: AuthDialogErrorCode | null;
} = {}) => {
  const params = new URLSearchParams({
    [AUTH_DIALOG_QUERY_PARAM]: "1",
    [AUTH_MODE_QUERY_PARAM]: mode,
    [AUTH_REDIRECT_QUERY_PARAM]: sanitizeRedirectTo(redirectTo),
  });

  if (error) {
    params.set(AUTH_ERROR_QUERY_PARAM, error);
  }

  return `/?${params.toString()}`;
};
