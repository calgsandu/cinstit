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
      return "Autentificarea cu Google nu a fost finalizată. Incearcă din nou sau folosește email și parola.";
    case "session":
      return "Sesiunea nu a putut fi finalizată. Reia autentificarea dacă problema continuă.";
    default:
      return null;
  }
};

const extractErrorMessage = (error: unknown): string | null => {
  if (!error) {
    return null;
  }

  if (typeof error === "string") {
    const trimmed = error.trim();
    if (!trimmed) {
      return null;
    }

    try {
      const parsed = JSON.parse(trimmed) as Record<string, unknown>;
      if (typeof parsed.message === "string" && parsed.message.trim()) {
        return parsed.message.trim();
      }
    } catch {
      return trimmed;
    }

    return trimmed;
  }

  if (error instanceof Error) {
    return extractErrorMessage(error.message);
  }

  if (typeof error === "object") {
    const maybeObject = error as Record<string, unknown>;

    if (typeof maybeObject.message === "string" && maybeObject.message.trim()) {
      return maybeObject.message.trim();
    }

    if (typeof maybeObject.error === "string" && maybeObject.error.trim()) {
      return maybeObject.error.trim();
    }
  }

  return null;
};

const includesAny = (value: string, patterns: string[]) =>
  patterns.some((pattern) => value.includes(pattern));

export const getFriendlyAuthErrorMessage = (
  error: unknown,
  mode: AuthDialogMode | "google",
) => {
  const rawMessage = extractErrorMessage(error);
  const normalized = rawMessage?.toLowerCase() ?? "";

  if (
    includesAny(normalized, [
      "too many requests",
      "rate limit",
      "too many attempts",
      "try again later",
    ])
  ) {
    return "Ai incercat prea des intr-un timp scurt. Asteapta putin si incearca din nou.";
  }

  if (
    includesAny(normalized, [
      "failed to fetch",
      "network",
      "networkerror",
      "fetch failed",
      "load failed",
      "connection",
    ])
  ) {
    return "Conexiunea a esuat. Verifica reteaua si incearca din nou.";
  }

  if (mode === "sign-up") {
    if (
      includesAny(normalized, [
        "user already exists",
        "already exists",
        "email already",
        "already registered",
        "already taken",
        "duplicate",
      ])
    ) {
      return "Exista deja un cont cu acest email. Intra in cont sau foloseste recuperarea parolei daca este necesar.";
    }

    if (includesAny(normalized, ["invalid email", "email is invalid"])) {
      return "Adresa de email nu este valida.";
    }

    if (
      includesAny(normalized, [
        "password",
        "minimum length",
        "at least 8",
        "too short",
        "weak password",
      ])
    ) {
      return "Parola nu respecta cerintele minime. Foloseste cel putin 8 caractere.";
    }

    return rawMessage?.trim() || "Contul nu a putut fi creat acum. Incearca din nou.";
  }

  if (mode === "sign-in") {
    if (
      includesAny(normalized, [
        "invalid credentials",
        "invalid email or password",
        "wrong password",
        "incorrect password",
        "user not found",
        "invalid login",
        "bad credentials",
      ])
    ) {
      return "Emailul sau parola nu sunt corecte.";
    }

    if (includesAny(normalized, ["banned", "suspended", "blocked", "disabled"])) {
      return "Acest cont este restrictionat. Contacteaza suportul pentru asistenta.";
    }

    if (includesAny(normalized, ["email not verified", "verify your email"])) {
      return "Adresa de email nu este verificata inca.";
    }

    return rawMessage?.trim() || "Autentificarea a esuat. Verifica datele si incearca din nou.";
  }

  if (
    includesAny(normalized, [
      "popup closed",
      "closed by the user",
      "cancelled",
      "canceled",
      "aborted",
    ])
  ) {
    return "Autentificarea cu Google a fost inchisa inainte de finalizare.";
  }

  return (
    rawMessage?.trim() ||
    "Autentificarea cu Google nu a putut fi finalizata. Incearca din nou."
  );
};

export const PASSWORD_RESET_PATH = "/parola-noua";
export const MIN_PASSWORD_LENGTH = 8;

/**
 * Neon Auth (Better Auth) trimite linkul de resetare catre
 * `${origin}${PASSWORD_RESET_PATH}?token=...`, iar linkul expira in 15 minute.
 * Originea trebuie sa fie in trusted_origins-ul proiectului Neon.
 */
export const buildPasswordResetRedirectUrl = (origin: string) =>
  `${origin}${PASSWORD_RESET_PATH}`;

export const getFriendlyPasswordResetError = (error: unknown) => {
  const rawMessage = extractErrorMessage(error);
  const normalized = rawMessage?.toLowerCase() ?? "";

  if (
    includesAny(normalized, [
      "too many requests",
      "rate limit",
      "too many attempts",
    ])
  ) {
    return "Ai cerut prea multe linkuri intr-un timp scurt. Asteapta putin si incearca din nou.";
  }

  if (includesAny(normalized, ["invalid token", "token", "expired"])) {
    return "Linkul de resetare a expirat sau a fost deja folosit. Cere unul nou.";
  }

  if (
    includesAny(normalized, [
      "failed to fetch",
      "network",
      "fetch failed",
      "load failed",
    ])
  ) {
    return "Conexiunea a esuat. Verifica reteaua si incearca din nou.";
  }

  return rawMessage?.trim() || "Parola nu a putut fi schimbata. Incearca din nou.";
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
