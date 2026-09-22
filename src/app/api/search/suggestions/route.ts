import { NextResponse } from "next/server";
import { searchProductSuggestions } from "@/features/catalog/server";
import {
  enforceReadRateLimit,
  ReadRateLimitError,
} from "@/lib/security/read-rate-limit";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get("q")?.trim() ?? "";
    const rawLimit = Number(searchParams.get("limit") ?? "6");
    // Plafonul de 20 taia rezultatele bune fix cand cautarea era larga.
    const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 60) : 6;

    if (query.length < 2) {
      return NextResponse.json({ items: [] });
    }

    await enforceReadRateLimit({
      scope: "public-read",
      action: "search-suggestions",
      requestHeaders: request.headers,
      rateLimitKey: query.slice(0, 24).toLowerCase(),
      perClientMax: 25,
      globalMax: 400,
    });

    const items = await searchProductSuggestions(query, limit);
    return NextResponse.json({ items });
  } catch (error) {
    if (error instanceof ReadRateLimitError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode });
    }

    throw error;
  }
}
