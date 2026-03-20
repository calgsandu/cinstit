import type { NextRequest } from "next/server";
import { buildAuthDialogHomePath } from "@/features/storefront/lib/auth-dialog";
import { auth } from "@/lib/server/neon-auth";

const getRedirectTarget = (request: NextRequest) =>
  `${request.nextUrl.pathname}${request.nextUrl.search}`;

export default async function middleware(request: NextRequest) {
  const loginUrl = buildAuthDialogHomePath({
    mode: "sign-in",
    redirectTo: getRedirectTarget(request),
  });
  return auth.middleware({ loginUrl })(request);
}

export const config = {
  matcher: ["/account/:path*", "/dashboard/:path*", "/auth/callback"],
};
