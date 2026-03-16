import { NextResponse } from "next/server";
import { ensureAccountWelcomeEmailForUser } from "@/lib/server/account-welcome";
import { getAuthenticatedUserId } from "@/lib/server/auth-session";

export async function POST() {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return new NextResponse(null, { status: 204 });
  }

  await ensureAccountWelcomeEmailForUser(userId);
  return new NextResponse(null, { status: 204 });
}
