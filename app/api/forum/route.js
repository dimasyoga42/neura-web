import { NextResponse } from "next/server";
import { safeSession } from "../../../lib/session";
import { getSupabase } from "../../../lib/supabase";
import { forumConfigured, isMissingTable, listTopics, authorFromSession, FORUM_MISSING_MSG } from "../../../lib/forum";

import { cleanRichText } from "../../../lib/richtext";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!forumConfigured())
    return NextResponse.json({ configured: false, missing: false, topics: [], error: "Supabase belum dikonfigurasi (NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY)." });
  try {
    return NextResponse.json({ configured: true, missing: false, topics: await listTopics() });
  } catch (e) {
    if (isMissingTable(e)) return NextResponse.json({ configured: true, missing: true, topics: [], error: FORUM_MISSING_MSG });
    return NextResponse.json({ configured: true, missing: false, topics: [], error: `Gagal memuat forum: ${e.message}` }, { status: 500 });
  }
}

export async function POST(req) {
  const session = await safeSession();
  if (!session?.user) return NextResponse.json({ error: "Login dulu untuk membuat topik." }, { status: 401 });
  if (!forumConfigured()) return NextResponse.json({ error: "Supabase belum dikonfigurasi." }, { status: 503 });
  const { title, body } = await req.json().catch(() => ({}));
  const t = String(title || "").trim();
  const b = cleanRichText(body);
  if (t.length < 3 || t.length > 160) return NextResponse.json({ error: "Judul harus 3–160 karakter." }, { status: 400 });
  if (!b || b.length > 20000) return NextResponse.json({ error: "Isi topik wajib diisi (maks 20.000 karakter)." }, { status: 400 });
  const { data, error } = await getSupabase()
    .from("forum_topics")
    .insert({ title: t, body: b, ...authorFromSession(session) })
    .select("id")
    .single();
  if (error) {
    if (isMissingTable(error)) return NextResponse.json({ error: FORUM_MISSING_MSG }, { status: 503 });
    return NextResponse.json({ error: `Gagal membuat topik: ${error.message}` }, { status: 500 });
  }
  return NextResponse.json({ ok: true, id: data.id });
}
