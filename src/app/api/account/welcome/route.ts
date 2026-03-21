import { NextResponse } from "next/server";
import {
  PublicMutationError,
  createPublicMutationGuard,
} from "@/lib/security/public-mutation";
import { ensureAccountWelcomeEmailForUser } from "@/lib/server/account-welcome";
import { getAuthenticatedUserId } from "@/lib/server/auth-session";

const accountWelcomeRouteGuard = createPublicMutationGuard({
  scope: "account-welcome-route",
  maxPayloadBytes: 1024,
  perClientMax: 5,
  globalMax: 100,
});

export async function POST(request: Request) {
  try {
    await accountWelcomeRouteGuard.runWithHeaders(
      {
        action: "accountWelcomeRoute",
        rateLimitKey: "welcome-email",
      },
      request.headers,
      async () => {
        const userId = await getAuthenticatedUserId();
        if (!userId) {
          return;
        }

        await ensureAccountWelcomeEmailForUser(userId);
      },
    );

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    if (error instanceof PublicMutationError) {
      return new NextResponse(null, { status: error.statusCode });
    }

    console.error({
      scope: "account-welcome-route",
      event: "failed",
      message: error instanceof Error ? error.message : String(error),
    });
    return new NextResponse(null, { status: 500 });
  }
}
