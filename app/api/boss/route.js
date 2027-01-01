import { NextResponse } from "next/server";
import { getSupabase, supabaseConfigured } from "../../../lib/supabase";
import { readOverrides } from "../../../lib/store";

export const dynamic = "force-dynamic";

export async function GET(req) {
  const q = req.nextUrl.searchParams.get("q") || "";
  const ov = readOverrides().bosses;
  const sb = getSupabase();
  if (sb) {
    let query = sb.from("bosdef").select("*").order("name").limit(200);
    if (q) query = query.ilike("name", `%${q}%`);
    const { data, error } = await query;
    if (!error && data) {
      const deleted = new Set(ov.deleted.map(String));
      const rows = [...ov.added, ...data.filter((r) => !deleted.has(String(r.id))).map((r) => ({ ...r, ...(ov.edited[String(r.id)] || {}) }))];
      return NextResponse.json({ source: "supabase", configured: true, bosses: rows });
    }
  }
  const rows = ov.added.filter((b) => !q || b.name.toLowerCase().includes(q.toLowerCase()));
  return NextResponse.json({ source: "lokal", configured: supabaseConfigured(), bosses: rows });
}
