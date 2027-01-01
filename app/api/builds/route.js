import { NextResponse } from "next/server";
import { safeSession } from "../../../lib/session";
import { getSupabase } from "../../../lib/supabase";
import { forumConfigured, isMissingTable, authorFromSession } from "../../../lib/forum";
import { listBuilds, validBuildData, BUILD_MISSING_MSG } from "../../../lib/builds";

import { cleanRichText } from "../../../lib/richtext";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await safeSession();
  if (!forumConfigured())
    return NextResponse.json({ configured: false, missing: false, builds: [], error: "Supabase belum dikonfigurasi (NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY)." });
  try {
    return NextResponse.json({ configured: true, missing: false, builds: await listBuilds(session) });
  } catch (e) {
    if (isMissingTable(e)) return NextResponse.json({ configured: true, missing: true, builds: [], error: BUILD_MISSING_MSG });
    return NextResponse.json({ configured: true, missing: false, builds: [], error: `Gagal memuat build: ${e.message}` }, { status: 500 });
  }
}

export async function POST(req) {
  const session = await safeSession();
  if (!session?.user) return NextResponse.json({ error: "Login dulu untuk menyimpan build." }, { status: 401 });
  if (!forumConfigured()) return NextResponse.json({ error: "Supabase belum dikonfigurasi." }, { status: 503 });
  const { name, description, data } = await req.json().catch(() => ({}));
  const n = String(name || "").trim();
  const desc = cleanRichText(description);
  const clean = validBuildData(data);
  if (n.length < 3 || n.length > 120) return NextResponse.json({ error: "Nama build harus 3–120 karakter." }, { status: 400 });
  if (desc.length > 10000) return NextResponse.json({ error: "Deskripsi maks 10.000 karakter." }, { status: 400 });
  if (!clean) return NextResponse.json({ error: "Konfigurasi build tidak valid atau terlalu besar." }, { status: 400 });
  const { data: row, error } = await getSupabase()
    .from("web_builds")
    .insert({ name: n, description: desc, data: clean, ...authorFromSession(session) })
    .select("id")
    .single();
  if (error) {
    if (isMissingTable(error)) return NextResponse.json({ error: BUILD_MISSING_MSG }, { status: 503 });
    return NextResponse.json({ error: `Gagal menyimpan build: ${error.message}` }, { status: 500 });
  }
  return NextResponse.json({ ok: true, id: row.id });
}
