import { NextResponse } from "next/server";
import { searchItems, localCategories, STATS } from "../../../lib/items";

export const dynamic = "force-dynamic";

export async function GET(req) {
  const p = req.nextUrl.searchParams;
  const result = await searchItems({
    q: p.get("q") || "", category: p.get("category") || "", stat: p.get("stat") || "",
    min: Number(p.get("min") || 0), page: Math.max(1, Number(p.get("page") || 1)),
  });
  return NextResponse.json({ ...result, categories: localCategories(), stats: STATS });
}
