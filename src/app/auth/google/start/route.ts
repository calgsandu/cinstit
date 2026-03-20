import { NextRequest, NextResponse } from "next/server";
import {
  AUTH_REDIRECT_QUERY_PARAM,
  buildAuthCallbackPath,
  buildAuthDialogHomePath,
  sanitizeRedirectTo,
} from "@/features/storefront/lib/auth-dialog";

const redirectToGoogleError = (request: NextRequest, redirectTo: string) =>
  NextResponse.redirect(
    new URL(
      buildAuthDialogHomePath({
        error: "google",
        mode: "sign-in",
        redirectTo,
      }),
      request.url,
    ),
  );

const appendSetCookieHeaders = (
  source: Headers,
  target: Headers,
) => {
  const getSetCookie =
    "getSetCookie" in source && typeof source.getSetCookie === "function"
      ? source.getSetCookie.bind(source)
      : null;

  for (const cookie of getSetCookie?.() ?? []) {
    target.append("Set-Cookie", cookie);
  }
};

export async function GET(request: NextRequest) {
  const redirectTo = sanitizeRedirectTo(
    request.nextUrl.searchParams.get(AUTH_REDIRECT_QUERY_PARAM),
  );
  const callbackUrl = new URL(buildAuthCallbackPath(redirectTo), request.url);
  const errorCallbackUrl = new URL(
    buildAuthDialogHomePath({
      error: "google",
      mode: "sign-in",
      redirectTo,
    }),
    request.url,
  );

  let signInResponse: Response;

  try {
    signInResponse = await fetch(new URL("/api/auth/sign-in/social", request.url), {
      method: "POST",
      headers: {
        "content-type": "application/json",
        cookie: request.headers.get("cookie") ?? "",
      },
      body: JSON.stringify({
        provider: "google",
        callbackURL: callbackUrl.toString(),
        errorCallbackURL: errorCallbackUrl.toString(),
        newUserCallbackURL: callbackUrl.toString(),
        requestSignUp: true,
      }),
      cache: "no-store",
      redirect: "manual",
    });
  } catch {
    return redirectToGoogleError(request, redirectTo);
  }

  if (!signInResponse.ok) {
    return redirectToGoogleError(request, redirectTo);
  }

  const data = (await signInResponse.json().catch(() => null)) as
    | { url?: string; redirect?: boolean }
    | null;

  if (!data?.url || data.redirect !== true) {
    return redirectToGoogleError(request, redirectTo);
  }

  const response = NextResponse.redirect(data.url);
  appendSetCookieHeaders(signInResponse.headers, response.headers);
  return response;
}
