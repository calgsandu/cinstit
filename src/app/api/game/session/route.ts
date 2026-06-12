import { NextResponse } from "next/server";
import { createGameSession } from "@/features/game/server/sessions";
import {
  enforceReadRateLimit,
  ReadRateLimitError,
} from "@/lib/security/read-rate-limit";

export async function POST(request: Request) {
  try {
    await enforceReadRateLimit({
      scope: "public-read",
      action: "game-session-start",
      requestHeaders: request.headers,
      rateLimitKey: "start",
      perClientMax: 30,
      globalMax: 600,
    });
    const session = await createGameSession();
    return NextResponse.json(session);
  } catch (error) {
    if (error instanceof ReadRateLimitError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    }
    throw error;
  }
}
