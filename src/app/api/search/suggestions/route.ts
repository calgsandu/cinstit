import { NextResponse } from "next/server";
import { searchProductSuggestions } from "@/features/catalog/server";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q")?.trim() ?? "";
  const rawLimit = Number(searchParams.get("limit") ?? "6");
  const limit = Number.isFinite(rawLimit) ? rawLimit : 6;

  if (query.length < 2) {
    return NextResponse.json({ items: [] });
  }

  const items = await searchProductSuggestions(query, limit);
  return NextResponse.json({ items });
}
