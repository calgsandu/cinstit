import { NextResponse } from "next/server";
import { searchGameRewardProducts } from "@/features/admin-game";
import {
  assertAuthenticatedAdminUser,
  isAdminAuthorizationError,
} from "@/lib/server/admin-auth";

export async function GET(request: Request) {
  try {
    await assertAuthenticatedAdminUser();
    const query = new URL(request.url).searchParams.get("q") ?? "";
    const items = await searchGameRewardProducts(query);
    return NextResponse.json({ items });
  } catch (error) {
    if (isAdminAuthorizationError(error)) {
      return NextResponse.json({ error: "Neautorizat." }, { status: 403 });
    }
    throw error;
  }
}
