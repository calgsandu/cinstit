import { NextRequest, NextResponse } from "next/server";
import { finalizeAuthenticatedSession } from "@/features/storefront/server";
import {
  AUTH_REDIRECT_QUERY_PARAM,
  buildAuthDialogHomePath,
  sanitizeRedirectTo,
} from "@/features/storefront/lib/auth-dialog";
import { getAuthenticatedUserId } from "@/lib/server/auth-session";

const redirectToAuthDialog = (request: NextRequest, redirectTo: string) =>
  NextResponse.redirect(
    new URL(
      buildAuthDialogHomePath({
        error: "session",
        mode: "sign-in",
        redirectTo,
      }),
      request.url,
    ),
  );

export async function GET(request: NextRequest) {
  const redirectTo = sanitizeRedirectTo(
    request.nextUrl.searchParams.get(AUTH_REDIRECT_QUERY_PARAM),
  );

  const authenticatedUserId = await getAuthenticatedUserId();
  if (!authenticatedUserId) {
    return redirectToAuthDialog(request, redirectTo);
  }

  const result = await finalizeAuthenticatedSession(authenticatedUserId);
  if (!result.success) {
    return redirectToAuthDialog(request, redirectTo);
  }

  return NextResponse.redirect(new URL(redirectTo, request.url));
}
