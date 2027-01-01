import { NextResponse } from "next/server";
import { listAvatars } from "../../../lib/avatars";

export const dynamic = "force-dynamic";

export async function GET(req) {
  const q = req.nextUrl.searchParams.get("q") || "";
  return NextResponse.json(await listAvatars(q));
}
