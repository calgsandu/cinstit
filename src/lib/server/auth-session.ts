import { createHmac } from "crypto";
import { cookies } from "next/headers";
import { auth } from "@/lib/server/neon-auth";

const AUTH_COOKIE = "auth_session";
const DEFAULT_MAX_AGE = 60 * 60 * 24 * 30;

const getSecret = () => {
  return (
    process.env.AUTH_SESSION_SECRET?.trim() ||
    process.env.DATABASE_URL?.trim() ||
    "dev-auth-secret"
  );
};

const sign = (payload: string) => {
  return createHmac("sha256", getSecret()).update(payload).digest("hex");
};

const safeEqual = (left: string, right: string) => {
  if (left.length !== right.length) return false;
  let acc = 0;
  for (let i = 0; i < left.length; i += 1) {
    acc |= left.charCodeAt(i) ^ right.charCodeAt(i);
  }
  return acc === 0;
};

export const setAuthSession = async (userId: string) => {
  const normalizedUserId = userId.trim();
  const expiresAt = Date.now() + DEFAULT_MAX_AGE * 1000;
  const payload = `${normalizedUserId}.${expiresAt}`;
  const signature = sign(payload);
  const value = `${payload}.${signature}`;

  const store = await cookies();
  store.set(AUTH_COOKIE, value, {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: DEFAULT_MAX_AGE,
  });
};

export const clearAuthSession = async () => {
  const store = await cookies();
  store.delete(AUTH_COOKIE);
};

export const getAuthenticatedUserId = async (): Promise<string | null> => {
  try {
    const { data: session } = await auth.getSession();
    const authUserId = session?.user?.id?.trim();
    if (authUserId) return authUserId;
  } catch {
    // Fall back to the legacy cookie-based session if Neon Auth is unavailable.
  }

  const store = await cookies();
  const raw = store.get(AUTH_COOKIE)?.value;
  if (!raw) return null;

  const parts = raw.split(".");
  if (parts.length < 3) return null;

  const signature = parts.pop() ?? "";
  const expiresAtRaw = parts.pop() ?? "";
  const userId = parts.join(".").trim();
  if (!userId) return null;

  const payload = `${userId}.${expiresAtRaw}`;
  if (!safeEqual(sign(payload), signature)) return null;

  const expiresAt = Number(expiresAtRaw);
  if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) return null;

  return userId;
};
